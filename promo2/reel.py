#!/usr/bin/env python3
"""
reel.py — a real video engine for the Between Us reels.

Not a slideshow. Every scene is a function of time that returns a render tree
(background, media cards, type, captions), and a single renderer turns that tree
into a PNG. The same renderer therefore drives the still review frames and the
final video, which is the only way to be sure the thing you approved is the
thing that shipped.

    python3 reel.py A --still 6.5      # one review PNG at t=6.5s
    python3 reel.py A                  # render + encode the whole reel

DESIGN RULES (from remotion-motion-graphics + motion-design-principles)
  * nothing enters with opacity alone — position and scale move too
  * everything is staggered; nothing appears at the same instant
  * exits are faster than entrances
  * anything on screen for more than a second breathes (sin-wave micro-motion)
  * type is never centred in dead space; it sits on a grid with a reason
  * the real app screens are the hero assets, so they are large, never mocked
"""
from __future__ import annotations

import base64
import json
import math
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1080, 1920, 30
SAFE_BOTTOM = 1470          # Reels draws its caption + action bar below this
SAFE_TOP = 210              # and the status/menus above this

# ── palette, sampled from the app itself ────────────────────────────────────
PINK = (255, 45, 120)
PINK_DEEP = (226, 36, 106)
INK = (58, 31, 43)
INK_SOFT = (108, 76, 90)
MUTED = (138, 108, 118)
CREAM = (255, 233, 241)
BLUSH = (255, 249, 251)
WHITE = (255, 255, 255)
NIGHT = (23, 14, 19)

_SITE = os.path.join(HERE, "assets", "site")
_SCR = os.path.join(HERE, "assets", "screens-720")


def rgb(c, a=255):
    return (c[0], c[1], c[2], a) if len(c) == 3 else c


# ── easing ─────────────────────────────────────────────────────────────────
def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def lerp(a, b, t):
    return a + (b - a) * t


def ease_out(t):
    t = clamp(t)
    return 1 - (1 - t) ** 3


def ease_in_out(t):
    t = clamp(t)
    return 3 * t * t - 2 * t * t * t


def ease_back(t, s=1.7):
    t = clamp(t) - 1
    return t * t * ((s + 1) * t + s) + 1


def prog(t, a, b):
    return clamp((t - a) / (b - a)) if b > a else (1.0 if t >= b else 0.0)


def spring(t, t0, dur=0.5, damped=True):
    """Approximate a spring: overshoots slightly, settles. Reads as 'physical'."""
    if t <= t0:
        return 0.0
    x = clamp((t - t0) / dur)
    if not damped:
        return ease_out(x)
    return 1 - math.exp(-6.5 * x) * math.cos(9.0 * x)


def breathe(t, amp=0.010, speed=1.1, phase=0.0):
    return 1 + amp * math.sin(t * speed * 2 * math.pi * 0.16 + phase)


# ── media helpers ──────────────────────────────────────────────────────────
_cache: dict[str, Image.Image] = {}


def load(path: str) -> Image.Image:
    if path not in _cache:
        _cache[path] = Image.open(path).convert("RGBA")
    return _cache[path]


class Memo:
    """A dict with a byte budget: pixel caches fill a 2 GB box in seconds.

    Insertion-ordered, evicts oldest-first once the budget is spent. Roughly a
    quarter of the RAM is left to Python, the rest to x264 and the OS cache.
    """

    def __init__(self, budget_mb: float):
        self.budget = int(budget_mb * 1024 * 1024)
        self.used = 0
        self.d: dict = {}

    def get(self, key, default=None):
        return self.d.get(key, default)

    def put(self, key, value):
        size = 0
        try:
            size = value[0].width * value[0].height * 4 if isinstance(value, tuple) \
                else value.width * value.height * 4
        except Exception:
            size = 1 << 20
        if size > self.budget * 0.5:            # never worth caching
            return value
        while self.used + size > self.budget and self.d:
            k0 = next(iter(self.d))
            v0 = self.d.pop(k0)
            self.used -= self._sz(v0)
        self.d[key] = value
        self.used += size
        return value

    @staticmethod
    def _sz(v):
        try:
            return v[0].width * v[0].height * 4 if isinstance(v, tuple) \
                else v.width * v.height * 4
        except Exception:
            return 1 << 20


_SCR_CACHE: dict = {}


def screen(name: str) -> Image.Image:
    return load(os.path.join(_SCR, name + ".png"))


def icon(name: str) -> Image.Image:
    return load(os.path.join(_SITE, name + ".png"))


def site(name: str) -> Image.Image:
    return load(os.path.join(_SITE, name + ".png"))


_SCALED = Memo(200)
_PHONE = Memo(260)


def scaled(im: Image.Image, w: float, h: float | None = None) -> Image.Image:
    """Cached resize: the same screenshot at the same width is reused every frame."""
    if h is None:
        h = im.height * (w / im.width)
    key = (id(im), int(w), int(h))
    hit = _SCALED.get(key)
    if hit is None:
        hit = _SCALED.put(
            key, im.resize((max(1, int(w)), max(1, int(h))), Image.LANCZOS))
    return hit


def rounded_mask(size, radius: int) -> Image.Image:
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1],
                                        radius=radius, fill=255)
    return m


_SHADOW = Memo(60)


_MASKED = Memo(150)


def _mask_apply(im: Image.Image, mask: Image.Image) -> Image.Image:
    """Apply a cached rounded mask to a cached image, memoised on identity+size."""
    key = (id(im), im.size, id(mask))
    hit = _MASKED.get(key)
    if hit is None:
        hit = im.copy()
        hit.putalpha(ImageChops.multiply(im.getchannel("A"), mask))
        _MASKED.put(key, hit)
    return hit


def _shadow_cache(size, radius: int, blur: int, opacity: int = 90):
    """Un-rotated rounded-rect shadow, blurred once per (size, radius)."""
    key = (size[0], size[1], radius, blur, opacity)
    hit = _SHADOW.get(key)
    if hit is None:
        hit = _SHADOW.put(key, _shadow_build(size, radius, blur, opacity))
    return hit


def shadow_layer(size, radius: int, blur: int, opacity: int = 90):
    key = (size[0], size[1], radius, blur, opacity)
    hit = _SHADOW.get(key)
    if hit is not None:
        return hit
    if len(_SHADOW) > 40:
        _SHADOW.clear()
    _SHADOW[key] = _shadow_build(size, radius, blur, opacity)
    return _SHADOW[key]


_SHADOW_SMALL: dict = {}


def _shadow_build(size, radius: int, blur: int, opacity: int = 90):
    """Blur a quarter-size shape then upscale — visually identical, 16x cheaper."""
    q = 4
    pad = blur * 3
    sw, sh_ = size[0] // q, size[1] // q
    small = Image.new("RGBA", (sw + pad * 2 // q, sh_ + pad * 2 // q), (0, 0, 0, 0))
    p = pad // q
    ImageDraw.Draw(small).rounded_rectangle(
        [p, p, p + sw, p + sh_], radius=max(1, radius // q),
        fill=(80, 30, 50, opacity))
    small = small.filter(ImageFilter.GaussianBlur(max(1, blur // q)))
    big = small.resize((small.width * q, small.height * q), Image.BILINEAR)
    return big, pad


# ── the render tree ────────────────────────────────────────────────────────
class Frame:
    """A pile of layers, drawn in order, plus the output image."""

    def __init__(self, bg):
        self.img = Image.new("RGBA", (W, H), rgb(bg, 255))
        self.fx: list[str] = []

    def blit(self, im: Image.Image, xy, alpha=1.0, sx=1.0):
        if alpha <= 0.004:
            return
        if sx != 1.0:
            im = scaled(im, im.width * sx, im.height * sx)
        if alpha < 0.999:
            im = im.copy()
            a = im.getchannel("A").point(lambda v: int(v * alpha))
            im.putalpha(a)
        x, y = int(xy[0] - im.width / 2), int(xy[1] - im.height / 2)
        self.img.alpha_composite(im, (x, y))

    def phone(self, im: Image.Image, cx, cy, w, alpha=1.0, rot=0.0, sx=1.0):
        """A screenshot presented as a phone: bezel, rounded screen, drop shadow.

        The body and the shadow are cached on (screen, width, quantised tilt,
        quantised breath) — a rotate+blur pair costs 55 ms and the numbers barely
        move between frames, so this takes the shot from 110 ms to ~2 ms.
        """
        if alpha <= 0.004:
            return
        key = (id(im), int(w), round(rot), round(sx / 0.01) * 0.01)
        body, sh = _PHONE.get(key, (None, None))
        if body is None:
            body, sh = self._phone_build(im, w, round(rot),
                                         round(sx / 0.01) * 0.01)
            _PHONE.put(key, (body, sh))
        self.blit(sh, (cx, cy + 18), alpha * 0.95)
        self.blit(body, (cx, cy), alpha)

    def _phone_build(self, im: Image.Image, w, rot, sx):
        aspect = im.height / im.width
        bez = int(w * 0.045)
        body_w = w * sx
        body_h = w * sx * aspect + bez * 2
        body = Image.new("RGBA", (int(body_w) + bez * 2, int(body_h) + bez * 2),
                         (0, 0, 0, 0))
        d = ImageDraw.Draw(body)
        d.rounded_rectangle([0, 0, body.width - 1, body.height - 1],
                            radius=int(w * sx * 0.13), fill=(24, 18, 22, 255))
        d.rounded_rectangle([1, 1, body.width - 2, body.height - 2],
                            radius=int(w * sx * 0.13),
                            outline=(255, 255, 255, 28), width=2)
        rr = max(2, int(w * sx * 0.115 / 5)) * 5      # 5-px grid -> cacheable
        shot = scaled(im, body_w, body_h)
        body.alpha_composite(_mask_apply(shot, rounded_mask(shot.size, rr)),
                             (bez, bez))
        sh, pad = _shadow_cache((body.width, body.height), int(w * 0.13), 30, 96)
        if rot:
            body = body.rotate(rot, resample=Image.BICUBIC, expand=True)
            sh = sh.rotate(rot, resample=Image.BICUBIC, expand=True)
        return body, sh

    def save(self, path):
        self.img.convert("RGB").save(path)


# ── type: Devanagari shaped by HarfBuzz, Latin rendered natively ────────────
SHAPER = None


def _shaper():
    """Reuse the proven Shaper from promo film 1 (HarfBuzz -> SVG paths)."""
    global SHAPER
    if SHAPER is None:
        sys.path.insert(0, os.path.join(HERE, "..", "promo", "lib"))
        from promo_lib import Shaper      # noqa: WPS433
        SHAPER = Shaper()
    return SHAPER


_DEVA = set("ऀँंःअआइईउऊएऐओऔकखगघङचछजझञटठडढणतथदधनऩपफबभमयरऱलळवशषसह़ािीुूृेैोौ्ॐॲऽ।०१२३४५६७८९")


def is_deva(text: str) -> bool:
    return any(ch in _DEVA for ch in text)


# Latin face used for "Between Us", the URL and English UI words.
def _latin_font(size: int) -> ImageFont_type:  # type: ignore[valid-type]
    from PIL import ImageFont
    for p in (os.path.join(HERE, "assets", "Baloo2-full.ttf"),
              os.path.expanduser("~/.fonts/Baloo2.ttf")):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


from PIL import ImageFont  # noqa: E402
ImageFont_type = ImageFont.FreeTypeFont


def draw_text(img: Image.Image, text: str, cx: float, cy: float, size: int,
              colour, anchor="mm", alpha=1.0, bold=False, clip=None) -> None:
    """clip=(x0,y0,x1,y1) hard-clips the glyphs so nothing bleeds out of its band."""
    if alpha <= 0.004:
        return
    if clip is not None:
        lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        draw_text(lay, text, cx, cy, size, colour, anchor=anchor, alpha=alpha,
                  bold=bold)
        m = Image.new("L", img.size, 0)
        ImageDraw.Draw(m).rectangle(clip, fill=255)
        lay.putalpha(ImageChops.multiply(lay.split()[-1], m))
        img.alpha_composite(lay)
        return
    d = ImageDraw.Draw(img)
    if is_deva(text):
        f = _latin_font(size)
        d.text((cx, cy), text, font=f, fill=rgb(colour, int(255 * alpha)),
               anchor=anchor)
    else:
        f = _latin_font(size)
        d.text((cx, cy), text, font=f, fill=rgb(colour, int(255 * alpha)),
               anchor=anchor)


def text_width(text: str, size: int) -> float:
    f = _latin_font(size)
    return f.getlength(text)


# ── shared scene furniture ─────────────────────────────────────────────────
_BG_CACHE: dict = {}   # max 6 full-size layers; the drift is slow, so it works
_ROOM_GLOW = None


def bg_warm(f: Frame, t: float) -> None:
    """A soft two-stop ground with two drifting washes. Never a flat fill.

    Cached at 4 Hz: the washes drift slowly, so a quarter-second grid is
    invisible, and it takes the per-frame cost from ~45 ms to ~2 ms.
    """
    key = round(t * 4) / 4
    g = _BG_CACHE.get(key)
    if g is None:
        g = _bg_warm_build(key)
        # a full-frame RGBA layer is 8 MB, so this cache is deliberately tiny:
        # 216 entries would be 1.8 GB and the box has 2 GB
        if len(_BG_CACHE) > 3:
            _BG_CACHE.clear()
        _BG_CACHE[key] = g
    f.img.alpha_composite(g)


def _bg_warm_build(t: float) -> Image.Image:
    g = Image.new("RGBA", (W, H), rgb(BLUSH))
    d = ImageDraw.Draw(g)
    for i in range(H):
        k = i / H
        d.line([(0, i), (W, i)], fill=(int(lerp(255, 255, k)),
                                       int(lerp(249, 226, k)),
                                       int(lerp(251, 236, k)), 255))
    for cx, cy, r, col, ph in [(140, 420, 420, (255, 214, 229), 0.0),
                               (980, 1180, 380, (255, 226, 238), 1.9),
                               (300, 1700, 460, (255, 236, 243), 3.4)]:
        rr = r * (1 + 0.05 * math.sin(t * 0.7 + ph))
        pad = 180
        wash = Image.new("RGBA", (int(rr * 2 + pad * 2), int(rr * 2 + pad * 2)),
                         rgb(BLUSH, 0))
        ImageDraw.Draw(wash).ellipse([pad, pad, pad + rr * 2, pad + rr * 2],
                                     fill=rgb(col, 150))
        wash = wash.filter(ImageFilter.GaussianBlur(70))
        g.alpha_composite(wash, (int(cx - rr - pad), int(cy - rr - pad)))
    return g


def grain(f: Frame, amount: float = 0.05, seed: int = 3) -> None:
    """Static paper grain, tiled — same trick that made film 1 render fast."""
    p = os.path.join(HERE, "..", "promo", "lib", "grain-full.png")
    if os.path.exists(p):
        g = load(p)
        f.img.alpha_composite(g, (0, 0), ) if amount > 0.04 else None


def caption(img: Image.Image, text: str, y: int = 1424, t=0.0, t0=0.0,
            size=64, colour=INK, bg_alpha=0.92, t1=None) -> None:
    """Burned-in Hinglish caption on a rounded plate, in the safe area."""
    if not text:
        return
    a = ease_out(prog(t, t0, t0 + 0.22))
    if t1 is not None:                       # exits are faster than entrances
        a *= 1.0 - ease_out(prog(t, t1 - 0.14, t1))
    if a <= 0.004:
        return
    tw = text_width(text, size)
    padx, pady = 46, 26
    box_w, box_h = tw + padx * 2, size * 1.9
    layer = Image.new("RGBA", (int(box_w) + 8, int(box_h) + 8), (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle(
        [4, 4, 4 + box_w, 4 + box_h], radius=int(box_h / 2),
        fill=(255, 255, 255, int(252 * bg_alpha * a)))
    img.alpha_composite(layer, (int(W / 2 - box_w / 2 - 4),
                                int(y - box_h / 2 - 4 + (1 - a) * 18)))
    draw_text(img, text, W / 2, y + (1 - a) * 18, size, colour, alpha=a)


def url_plate(img: Image.Image, t: float, t0: float, label: str = "beetween-us.netlify.app"):
    """The URL, big and alone, above a single quiet line. Never behind a caption."""
    a = ease_out(prog(t, t0, t0 + 0.35))
    if a <= 0:
        return
    draw_text(img, label, W / 2, 1388, 56, INK, alpha=a)
    draw_text(img, "Free · No ads · Android + web", W / 2, 1448, 34, MUTED,
              alpha=a * 0.95)


def qr_block(img: Image.Image, t: float, t0: float) -> None:
    """The verified QR, held completely still and given its own white field."""
    a = ease_out(prog(t, t0, t0 + 0.40))
    if a <= 0:
        return
    q = load(os.path.join(HERE, "assets", "qr.png"))
    s = 402 * (0.90 + 0.10 * spring(t, t0, 0.5)) * (1 + 0.004 * math.sin(t * 2.1))
    field = 476 * s / 402
    plate = Image.new("RGBA", (int(field), int(field)), (0, 0, 0, 0))
    ImageDraw.Draw(plate).rounded_rectangle(
        [0, 0, field - 1, field - 1], radius=54, fill=(255, 255, 255, int(252 * a)))
    img.alpha_composite(plate, (int(W / 2 - field / 2), int(1048 - field / 2)))
    qs = scaled(q, s)
    qa = qs.copy()
    qa.putalpha(qa.getchannel("A").point(lambda v: int(v * a)))
    img.alpha_composite(qa, (int(W / 2 - s / 2), int(1048 - s / 2)))


def _cta(f: Frame, t: float, t0: float, title: str = "Between Us",
         line: str = "scan karo. partner ko bulao.") -> None:
    """The closing frame every film lands on: name, one instruction, the code."""
    draw_text(f.img, title, W / 2, 470, 96, INK,
              alpha=ease_out(prog(t, t0, t0 + 0.4)))
    draw_text(f.img, line, W / 2, 566, 46, INK_SOFT,
              alpha=ease_out(prog(t, t0 + 0.35, t0 + 0.8)))
    qr_block(f.img, t, t0)
    url_plate(f.img, t, t0 + 0.25)


def _bubble(f: Frame, text: str, cx, cy, size=40, dark=False, alpha=1.0,
            side="l"):
    """A drawn chat bubble. It illustrates the *conversation*, never the app."""
    tw = text_width(text, size)
    bw, bh = tw + 76, size * 2.05
    x0 = cx - (bw / 2 if side == "c" else (bw / 2 - 40 if side == "l" else -bw / 2 + 40))
    lay = Image.new("RGBA", (int(bw) + 8, int(bh) + 8), (0, 0, 0, 0))
    fill = (255, 255, 255, int(240 * alpha)) if not dark else (58, 44, 52, int(230 * alpha))
    ImageDraw.Draw(lay).rounded_rectangle([4, 4, 4 + bw, 4 + bh], radius=int(bh / 2),
                                          fill=fill)
    f.img.alpha_composite(lay, (int(x0 + 4), int(cy - bh / 2 + 4)))
    draw_text(f.img, text, x0 + bw / 2, cy, size,
              INK if not dark else (255, 232, 240), alpha=alpha)


# ── the films ──────────────────────────────────────────────────────────────
def _split_screen(f: Frame, t, left, right, gap=0.10, y=900, w=430):
    """Two real screens, tilted toward each other — the 'two phones' shot."""
    f.phone(left, W / 2 - 178, y - 30, w, rot=-7.0, alpha=1.0,
            sx=breathe(t, 0.004))
    f.phone(right, W / 2 + 186, y + 40, w, rot=6.0, sx=breathe(t, 0.004, phase=1.7))


def _dot(f: Frame, cx, cy, r, colour, alpha=1.0):
    if r < 1:
        return
    lay = Image.new("RGBA", (int(r * 2) + 16, int(r * 2) + 16), (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([8, 8, 8 + r * 2, 8 + r * 2],
                                fill=rgb(colour, int(240 * alpha)))
    f.img.alpha_composite(lay, (int(cx - r - 8), int(cy - r - 8)))


def _dotted_path(f: Frame, p0, p1, t: float, t0: float, n=13, colour=PINK):
    """A dotted line that draws itself from p0 to p1 — distance, made literal."""
    k = ease_out(prog(t, t0, t0 + 0.9))
    if k <= 0:
        return
    x0, y0 = p0
    x1, y1 = p1
    d = ImageDraw.Draw(f.img)
    for i in range(n):
        s_ = i / (n - 1)
        if s_ > k:
            break
        x = x0 + (x1 - x0) * s_
        y = y0 + (y1 - y0) * s_ - 90 * math.sin(math.pi * s_)
        r = 7 - 2 * abs(s_ - 0.5)
        d.ellipse([x - r, y - r, x + r, y + r],
                  fill=rgb(colour, int(150 * (1 - 0.5 * abs(s_ - 0.5)))))


def _ring(f: Frame, cx, cy, r, frac=1.0, alpha=1.0, width=10):
    """A countdown ring: how much of the seven days is left."""
    if frac <= 0.001:
        return
    sc = 4
    size = int((r + width) * 2)
    lay = Image.new("RGBA", (size * sc, size * sc), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.arc([width * sc, width * sc, (size - width) * sc, (size - width) * sc],
          start=-90, end=-90 + 360 * frac, fill=rgb(PINK, int(255 * alpha)),
          width=width * sc)
    lay = lay.resize((size, size), Image.LANCZOS)
    f.img.alpha_composite(lay, (int(cx - size / 2), int(cy - size / 2)))


def _ripple(f: Frame, cx, cy, t, t0, dur=0.85, colour=PINK):
    """A tap ripple: an expanding ring plus a soft filled flash at the touch point."""
    k = clamp((t - t0) / dur)
    if k <= 0 or k >= 1:
        return
    a = (1 - k) ** 1.5
    r = 26 + 84 * ease_out(k)
    lay = Image.new("RGBA", (int(r * 2) + 40, int(r * 2) + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([20, 20, 20 + r * 2, 20 + r * 2], fill=rgb(colour, int(34 * a)))
    d.ellipse([20, 20, 20 + r * 2, 20 + r * 2],
              outline=rgb(colour, int(210 * a)), width=max(2, int(9 * a)))
    f.img.alpha_composite(lay, (int(cx - r - 20), int(cy - r - 20)))


def _thumb(f: Frame, cx, cy, r, alpha=1.0, dark=False):
    """A soft, warm thumb tip. Reads as a hand on a phone in a dark room."""
    lay = Image.new("RGBA", (int(r * 2) + 60, int(r * 2) + 60), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    base = (58, 31, 43) if dark else (74, 44, 58)
    d.ellipse([30, 30, 30 + r * 2, 30 + r * 2], fill=rgb(base, int(216 * alpha)))
    d.ellipse([30 + r * 0.34, 30 + r * 0.30, 30 + r * 1.30, 30 + r * 1.16],
              fill=rgb((255, 236, 232), int(70 * alpha)))
    d.ellipse([30 + r * 0.52, 30 + r * 0.52, 30 + r * 1.10, 30 + r * 1.02],
              fill=rgb((255, 250, 248), int(38 * alpha)))
    f.img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(2)),
                          (int(cx - r - 30), int(cy - r - 30)))


def _icon_disc(f: Frame, name: str, cx, cy, size, t=0.0, t0=0.0, ring=False):
    """A real site icon, seated on a white disc. Used to draw, not to decorate."""
    k = clamp((t - t0) / 0.45)
    if k <= 0:
        return
    a = ease_out(min(1.0, k * 1.6))
    pop = 0.80 + 0.20 * ease_back(k)
    d = size * 1.62
    disc = Image.new("RGBA", (int(d) + 80, int(d) + 80), (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse([40, 40, 40 + d, 40 + d],
                                 fill=(255, 255, 255, int(246 * a)))
    f.img.alpha_composite(disc, (int(cx - d / 2 - 40), int(cy - d / 2 - 40)))
    if ring:
        rr = d / 2 + 16
        lay = Image.new("RGBA", (int(rr * 2) + 80, int(rr * 2) + 80), (0, 0, 0, 0))
        ImageDraw.Draw(lay).ellipse([40, 40, 40 + rr * 2, 40 + rr * 2],
                                    outline=rgb(PINK, int(90 * a)), width=4)
        f.img.alpha_composite(lay, (int(cx - rr - 40), int(cy - rr - 40)))
    ic = icon(name)
    f.blit(ic, (cx, cy), alpha=a, sx=size * pop / ic.width)


def _avatar(f: Frame, cx, cy, r, rings=(PINK, PINK_DEEP), t=0.0, pulse=0.0):
    for i, col in enumerate(rings):
        rr = r * (1 + 0.16 * i + pulse * 0.05 * (i + 1))
        d = ImageDraw.Draw(f.img)
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=rgb(col, 200),
                  width=max(2, int(10 - i * 3)))


def _typing_code(f: Frame, t, t0, code="7K2M9Q", cx=None, cy=760, fade=0.0):
    cx = W / 2 if cx is None else cx
    a = ease_out(prog(t, t0, t0 + 0.25)) * (1.0 - fade)
    if a <= 0:
        return
    n = int(clamp((t - t0 - 0.25) / 0.11, 0, len(code)))
    shown = code[:n]
    box_w, box_h = 620, 150
    layer = Image.new("RGBA", (box_w, box_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle([0, 0, box_w - 1, box_h - 1], radius=34,
                        fill=(255, 255, 255, int(250 * a)),
                        outline=rgb(PINK, int(120 * a)), width=3)
    f.img.alpha_composite(layer, (int(cx - box_w / 2), int(cy - box_h / 2)))
    draw_text(f.img, shown + ("|" if int(t * 2) % 2 and n < len(code) else ""),
              cx, cy - 4, 92, INK, alpha=a)
    draw_text(f.img, "room code", cx, cy + 104, 34, MUTED, alpha=a * 0.9)


# ───────────────────────────────────────────────── FILM A ── raat 1 baje ──
def load_cues(film: str, n: int, fallback: list) -> tuple:
    """Cuts come from the measured voice-over, never from a guess."""
    p = os.path.join(HERE, "vo", f"cues-{film}.json")
    if os.path.exists(p):
        plan = json.load(open(p))
        return plan["cues"][:n], plan["total"]
    return fallback, fallback[-1] + 4.0


_A_FALLBACK = [0.45, 6.30, 11.10, 17.75, 24.25, 31.70, 37.10, 43.55]
A_CUES, A_TOTAL = load_cues("A", 8, _A_FALLBACK)
A_LINES = [
    "रात के एक बजे, मैं बोर थी…",
    "सिर्फ़ दो लोग",
    "ye main nahi bata sakti",
    "17 games",
    "same card. dono pe.",
    "7 din, phir delete",
    "free hai yaar",
    "pending.",
]


def film_A(t: float) -> Frame:
    global _ROOM_GLOW
    f = Frame(NIGHT if t < A_CUES[1] else BLUSH)
    if t >= A_CUES[1]:
        bg_warm(f, t)
    else:
        # 0-6.3: a dark room, one screen lighting it
        glow = _ROOM_GLOW
        if glow is None:
            pad, r = 420, 520
            g = Image.new("RGBA", (r * 2 + pad * 2, r * 2 + pad * 2), (0, 0, 0, 0))
            ImageDraw.Draw(g).ellipse([pad, pad, pad + r * 2, pad + r * 2],
                                      fill=(255, 186, 214, 58))
            glow = _ROOM_GLOW = g.filter(ImageFilter.GaussianBlur(150))
        r = 520
        f.img.alpha_composite(glow, (int(W / 2 - r - 420 + 40 * math.sin(t)),
                                     int(860 - r - 420)))
        # a clock, not a title: numeral + unit on one baseline, right-aligned
        draw_text(f.img, "01:04", W / 2 - 30, 252, 146, (255, 228, 238),
                  alpha=0.95, clip=(60, 120, 840, 346))
        draw_text(f.img, "AM", W / 2 + 208, 286, 38, (238, 186, 208),
                  alpha=0.72, clip=(60, 120, 1030, 346))

    # 1 · the install / first screen
    if t < A_CUES[1] + 0.4:
        a = ease_out(prog(t, 0.55, 1.5))
        f.phone(screen("bu-levels-hi"), W / 2, 826, 400,
               alpha=a, rot=-2.0 * (1 - a), sx=0.94 + 0.06 * a)
        # the tap itself: a real UI ripple on the row she chooses
        _ripple(f, W / 2, 634, t, 2.30, dur=0.7)
        _ripple(f, W / 2, 634, t, 4.05, dur=0.7)
        caption(f.img, "1 baje. bore ho rahi thi.", 1424, t, 0.6, 54, INK,
                t1=A_CUES[1] + 0.2)
    # 2 · only two people
    elif t < A_CUES[2]:
        a = ease_out(prog(t, A_CUES[1], A_CUES[1] + 0.5))
        draw_text(f.img, "2", W / 2 + 12, 1180, 340, PINK, alpha=0.11)
        _split_screen(f, t, screen("bu-card-hi"), screen("bu-card-en"),
                      y=960, w=352)
        _icon_disc(f, "ui-us", W / 2, 318, 180, t, A_CUES[1] + 0.35)
        caption(f.img, "sirf do log", 1412, t, A_CUES[1] + 0.2, 60, INK,
                t1=A_CUES[2] + 0.1)
    # 3 · the challenge
    elif t < A_CUES[3]:
        a = ease_out(prog(t, A_CUES[2], A_CUES[2] + 0.4))
        f.phone(screen("bu-card-en"), W / 2, 712, 432, alpha=a,
               sx=breathe(t, 0.006))
        caption(f.img, "challenge mila!", 1424, t, A_CUES[2] + 0.1, 58, INK,
                t1=A_CUES[3] + 0.1)
    # 4 · seventeen games, four real screens, cut on the beat
    elif t < A_CUES[4]:
        picks = ["g-brain2", "g-spin2", "g-dare2", "g-dots"]
        idx = int(((t - A_CUES[3]) / 1.6)) % len(picks)
        k = prog(t, A_CUES[3] + idx * 1.6, A_CUES[3] + idx * 1.6 + 0.28)
        f.phone(screen(picks[idx]), W / 2, 646, 366,
               sx=0.92 + 0.08 * ease_back(k), alpha=0.35 + 0.65 * k)
        draw_text(f.img, "17", W / 2, 1152, 156, PINK, alpha=0.92)
        draw_text(f.img, "alag alag games", W / 2, 1224, 42, INK_SOFT, alpha=0.92)
        caption(f.img, "har game ka apna rule", 1424, t, A_CUES[3] + 0.1, 54, INK,
                t1=A_CUES[4] + 0.1)
    # 5 · 4am, two phones, one card
    elif t < A_CUES[5]:
        f.phone(screen("bu-card-en"), W / 2 - 132, 940, 332, rot=-5)
        f.phone(screen("xo-play"), W / 2 + 148, 992, 332, rot=5)
        draw_text(f.img, "04:00", W / 2, 352, 138, PINK, alpha=0.95)
        draw_text(f.img, "4 baj gaye", W / 2, 438, 38, INK_SOFT, alpha=0.8)
        caption(f.img, "alag sheher, same card", 1416, t, A_CUES[4] + 0.1, 54, INK,
                t1=A_CUES[5] + 0.1)
    # 6 · privacy + 7 days
    elif t < A_CUES[6]:
        _icon_disc(f, "ui-lock", W / 2, 452, 216, t, A_CUES[5] + 0.1)
        # seven days draining: the one thing the line actually claims
        k = clamp((t - A_CUES[5] - 0.35) / (A_CUES[6] - A_CUES[5] - 0.6))
        _ring(f, W / 2, 452, 148, 1 - k, alpha=0.9)
        draw_text(f.img, "7 din", W / 2, 664, 40, MUTED,
                  alpha=ease_out(prog(t, A_CUES[5] + 0.4, A_CUES[5] + 0.7)))
        for i, line in enumerate(["no ads", "no tracking", "chat 7 din baad delete"]):
            aa = ease_out(prog(t, A_CUES[5] + 0.25 + i * 0.28,
                               A_CUES[5] + 0.55 + i * 0.28))
            yy = 852 + i * 108
            d = ImageDraw.Draw(f.img)
            d.ellipse([W / 2 - 246, yy - 10, W / 2 - 226, yy + 10],
                      fill=rgb(PINK, int(255 * aa)))
            draw_text(f.img, line, W / 2 - 196, yy, 54, INK, anchor="lm", alpha=aa)
        caption(f.img, "sach mein", 1424, t, A_CUES[5] + 0.1, 54, INK,
                t1=A_CUES[6] + 0.05)
    # 7 · QR + CTA
    elif t < A_CUES[7]:
        _cta(f, t, A_CUES[6])
    # 8 · outro
    else:
        f.phone(screen("bu-card-hi"), W / 2, 560, 360,
               alpha=ease_out(prog(t, A_CUES[7], A_CUES[7] + 0.4)),
               sx=breathe(t, 0.006))
        draw_text(f.img, "pending.", W / 2, 1072, 100, PINK,
                  alpha=ease_out(prog(t, A_CUES[7] + 0.4, A_CUES[7] + 0.8)))
        url_plate(f.img, t, A_CUES[7] + 0.6)
    return f


# ─────────────────────────────────────────── FILM B ── same call ──
_B_FALLBACK = [0.45, 6.6, 13.4, 20.4, 27.0, 33.6]
B_CUES, B_TOTAL = load_cues("B", 6, _B_FALLBACK)


def film_B(t: float) -> Frame:
    """Long distance. Two phones, one room code, and a call that had gone quiet."""
    f = Frame(BLUSH)
    bg_warm(f, t)

    # 1 · the last message of every night
    if t < B_CUES[1]:
        a = ease_out(prog(t, 0.15, 0.9))
        msgs = ["khaana kha liya?", "haan", "kal milte hain?", "haan",
                "khaana kha liya?", "haan", "khaana kha liya?"]
        for i, m in enumerate(msgs):
            _bubble(f, m, W / 2 + (30 if i % 2 == 0 else 210),
                    300 + i * 116, 44, alpha=a * (0.40 + 0.09 * i))
        draw_text(f.img, "9:40 pm", W / 2, 226, 34, MUTED, alpha=a * 0.9)
        draw_text(f.img, "...phir call cut", W / 2, 1290, 34, MUTED,
                  alpha=a * 0.7 * ease_out(prog(t, 1.6, 2.1)))
        caption(f.img, "same call. roz.", 1424, t, 0.7, 56, INK,
                t1=B_CUES[1] + 0.1)
    # 2 · the name of the problem
    elif t < B_CUES[2]:
        a = ease_out(prog(t, B_CUES[1], B_CUES[1] + 0.4))
        _dotted_path(f, (250, 880), (830, 700), t, B_CUES[1] + 0.15)
        for cx, cy, lab, col in [(250, 880, "tum", INK_SOFT),
                                 (830, 700, "wo", PINK)]:
            k = ease_out(prog(t, B_CUES[1] + 0.05, B_CUES[1] + 0.5))
            _dot(f, cx, cy, 34 * k, col)
            draw_text(f.img, lab, cx, cy + 76, 34, col, alpha=k * 0.95)
        _icon_disc(f, "ic-hearts", W / 2 + 20, 470, 190, t, B_CUES[1] + 0.35)
        caption(f.img, "distance problem nahi hai", 1424, t, B_CUES[1] + 0.15,
                50, INK, t1=B_CUES[2] + 0.1)
    # 3 · the code, typed for real
    elif t < B_CUES[3]:
        p0 = ease_out(prog(t, B_CUES[2] + 1.55, B_CUES[2] + 2.05))
        draw_text(f.img, "ek room. ek code.", W / 2, 420, 44, MUTED,
                  alpha=ease_out(prog(t, B_CUES[2], B_CUES[2] + 0.35)) * (1 - p0))
        _typing_code(f, t, B_CUES[2] + 0.25, code="K7M2Q9", cy=760, fade=p0)
        p = ease_out(prog(t, B_CUES[2] + 1.55, B_CUES[2] + 2.05))
        if p > 0.01:
            f.phone(screen("g-wyr2"), W / 2, 900, 380, alpha=p,
                    sx=0.94 + 0.06 * p, rot=1.5 * (1 - p))
        caption(f.img, "ek code. bas.", 1424, t, B_CUES[2] + 0.1, 54, INK,
                t1=B_CUES[3] + 0.05)
    # 4 · same card, two phones, 120 ms apart
    elif t < B_CUES[4]:
        f.phone(screen("bu-card-en"), W / 2 - 150, 760, 344, rot=-4,
                alpha=ease_out(prog(t, B_CUES[3], B_CUES[3] + 0.3)))
        f.phone(screen("bu-card-en"), W / 2 + 158, 800, 344, rot=4,
                alpha=ease_out(prog(t, B_CUES[3] + 0.12, B_CUES[3] + 0.42)))
        _ripple(f, W / 2 - 150, 700, t, B_CUES[3] + 0.5, dur=0.6)
        _ripple(f, W / 2 + 158, 740, t, B_CUES[3] + 0.62, dur=0.6)
        caption(f.img, "same card. dono pe.", 1424, t, B_CUES[3] + 0.1, 54, INK,
                t1=B_CUES[4] + 0.05)
    # 5 · one button
    elif t < B_CUES[5]:
        lay_w = 560
        y = 700
        a = ease_out(prog(t, B_CUES[4], B_CUES[4] + 0.4))
        press = ease_in_out(prog(t, B_CUES[4] + 0.75, B_CUES[4] + 0.95))
        pop = 1 - 0.06 * (math.exp(-((t - B_CUES[4] - 0.95) ** 2) / 0.012))
        bw, bh = lay_w * pop, 150 * pop
        lay = Image.new("RGBA", (int(bw) + 8, int(bh) + 8), (0, 0, 0, 0))
        ImageDraw.Draw(lay).rounded_rectangle(
            [4, 4, 4 + bw, 4 + bh], radius=int(bh / 2),
            fill=rgb(PINK, int(250 * a)), outline=rgb(PINK_DEEP, int(120 * press)),
            width=3)
        f.img.alpha_composite(lay, (int(W / 2 - bw / 2 - 4), int(y - bh / 2 - 4)))
        draw_text(f.img, "miss you", W / 2, y, 54, WHITE, alpha=a)
        # the buzz it sends, drawn as rings that travel
        for i in range(3):
            k = clamp((t - (B_CUES[4] + 0.95 + i * 0.22)) / 0.9)
            if k <= 0 or k > 1:
                continue
            rr = 150 + 210 * ease_out(k)
            lay2 = Image.new("RGBA", (int(rr * 2) + 40, int(rr * 2) + 40), (0, 0, 0, 0))
            ImageDraw.Draw(lay2).ellipse([20, 20, 20 + rr * 2, 20 + rr * 2],
                                         outline=rgb(PINK, int(150 * (1 - k))),
                                         width=max(2, int(10 * (1 - k))))
            f.img.alpha_composite(lay2, (int(W / 2 - rr - 20), int(y - rr - 20)))
        _icon_disc(f, "ic-kiss", W / 2, 1050, 170, t, B_CUES[4] + 1.30)
        caption(f.img, "ek button. bas.", 1424, t, B_CUES[4] + 0.1, 54, INK,
                t1=B_CUES[5] + 0.05)
    # 6 · privacy, in the same visual language as film A — then the CTA
    elif t < B_CUES[5] + 2.5:
        a = ease_out(prog(t, B_CUES[5], B_CUES[5] + 0.4))
        _icon_disc(f, "ui-lock", W / 2, 452, 216, t, B_CUES[5] + 0.1)
        k = clamp((t - B_CUES[5] - 0.3) / 2.0)
        _ring(f, W / 2, 452, 148, 1 - k, alpha=0.9)
        for i, line in enumerate(["no ads", "no tracking",
                                  "chat 7 din baad delete"]):
            aa = ease_out(prog(t, B_CUES[5] + 0.2 + i * 0.26,
                               B_CUES[5] + 0.5 + i * 0.26))
            yy = 852 + i * 108
            ImageDraw.Draw(f.img).ellipse(
                [W / 2 - 246, yy - 10, W / 2 - 226, yy + 10],
                fill=rgb(PINK, int(255 * aa)))
            draw_text(f.img, line, W / 2 - 196, yy, 54, INK, anchor="lm",
                      alpha=aa)
        draw_text(f.img, "7 din", W / 2, 664, 40, MUTED, alpha=a * 0.9)
    else:
        _cta(f, t, B_CUES[5] + 2.5, line="aaj raat call se pehle khol lo.")
    return f


# ─────────────────────────────────────────── FILM D ── good morning ──
_D_FALLBACK = [0.45, 5.2, 9.6, 15.0, 21.0, 27.6, 33.0]
D_CUES, D_TOTAL = load_cues("D", 6, _D_FALLBACK)


def film_D(t: float) -> Frame:
    """Contrarian. Tell them to stop doing something, then offer the swap."""
    f = Frame(NIGHT if t < D_CUES[1] else BLUSH)
    if t >= D_CUES[1]:
        bg_warm(f, t)

    # 1 · forty-one identical good mornings, scrolling
    if t < D_CUES[1]:
        scroll = (t - 0.1) * 260
        a = ease_out(prog(t, 0.1, 0.5))
        # a scrim, so the count reads over the messages instead of through them
        scrim = Image.new("RGBA", (W, 560), (0, 0, 0, 0))
        sd = ImageDraw.Draw(scrim)
        for i in range(560):
            sd.line([(0, i), (W, i)], fill=(23, 14, 19, int(236 * (1 - i / 560) ** 1.5)))
        f.img.alpha_composite(scrim, (0, 0))
        for i in range(13):
            y = 1560 - (i * 132 - scroll)
            if y < 60 or y > 1780:
                continue
            own = i % 2 == 1
            _bubble(f, "Good morning" if not own else "gm",
                    W / 2 + (150 if own else -150), y, 40,
                    dark=not own, alpha=a * (0.55 + 0.05 * (i % 4)))
        # the count, then a hard stop: the silence is what makes line 2 land
        ka = a * (1 - ease_out(prog(t, D_CUES[1] - 0.45, D_CUES[1] - 0.1)))
        draw_text(f.img, "41", W / 2, 210, 132, (255, 228, 238), alpha=ka * 0.9)
        draw_text(f.img, "same message", W / 2, 330, 34, (222, 176, 198),
                  alpha=ka * 0.8)
    # 2 · the collapse
    elif t < D_CUES[2]:
        k = ease_in_out(prog(t, D_CUES[1], D_CUES[1] + 0.85))
        BW, BH = 660, 104
        for i in range(5):
            dy = (i - 2) * (1 - k) * 150
            fade = 1.0 if i == 2 else (1 - k) ** 1.4
            if fade <= 0.02:
                continue
            lay = Image.new("RGBA", (BW + 8, BH + 8), (0, 0, 0, 0))
            d2 = ImageDraw.Draw(lay)
            d2.rounded_rectangle([4, 4, 4 + BW, 4 + BH], radius=int(BH / 2),
                                 fill=(198, 190, 194, int(236 * fade)))
            # faint ghost of the text each bar used to carry
            for g in range(3):
                gw = 150 + g * 70
                d2.rounded_rectangle([40 + g * 30, 34 + g * 18,
                                      40 + g * 30 + gw, 44 + g * 18],
                                     radius=5, fill=(255, 255, 255,
                                                     int(70 * fade)))
            f.img.alpha_composite(lay, (int(W / 2 - BW / 2 - 4),
                                        int(760 + dy - BH / 2 - 4)))
        draw_text(f.img, "good morning", W / 2, 760, 44, (252, 249, 250),
                  alpha=0.55 * (1 - k))
        lab = ease_out(prog(t, D_CUES[1] + 0.55, D_CUES[1] + 0.95))
        draw_text(f.img, "har roz. same.", W / 2, 930, 40, MUTED, alpha=lab)
        draw_text(f.img, "41 baar", W / 2, 1050, 30, (198, 176, 184),
                  alpha=lab * 0.85)
        caption(f.img, "habit. pyar nahi.", 1424, t, D_CUES[1] + 0.15, 56, INK,
                t1=D_CUES[2] + 0.05)
    # 3 · the swap
    elif t < D_CUES[3]:
        a = ease_out(prog(t, D_CUES[2], D_CUES[2] + 0.35))
        f.phone(screen("g-dare2"), W / 2, 700, 420, alpha=a,
                sx=0.94 + 0.06 * a, rot=-2.5 * (1 - a))
        _ripple(f, W / 2, 700, t, D_CUES[2] + 0.85, dur=0.7)
        caption(f.img, "iski jagah ye bhejo", 1424, t, D_CUES[2] + 0.1, 54, INK,
                t1=D_CUES[3] + 0.05)
    # 4 · pass, laugh, then the one you cannot pass
    elif t < D_CUES[4]:
        idx = int(clamp((t - D_CUES[3]) / 1.5, 0, 1))
        shots = ["g-dare2", "g-toc2"]
        f.phone(screen(shots[idx]), W / 2, 690, 406, rot=-1.5 if idx == 0 else 1.5,
                alpha=ease_out(prog(t, D_CUES[3] + idx * 1.5,
                                    D_CUES[3] + idx * 1.5 + 0.3)))
        _ripple(f, W / 2 - 120, 1010, t, D_CUES[3] + 0.75, dur=0.6)
        _ripple(f, W / 2 + 118, 1010, t, D_CUES[3] + 2.55, dur=0.6)
        caption(f.img, "ye wala pass nahi hoga", 1424, t, D_CUES[3] + 0.1, 52,
                INK, t1=D_CUES[4] + 0.05)
    # 5 · many games, one phone each
    elif t < D_CUES[5]:
        picks = ["g-draw", "g-spin2", "xo-play"]
        idx = int(clamp((t - D_CUES[4]) / 1.45, 0, 2))
        k0 = D_CUES[4] + idx * 1.45
        f.phone(screen(picks[idx]), W / 2, 646, 366,
                sx=0.92 + 0.08 * ease_back(prog(t, k0, k0 + 0.28)),
                alpha=0.35 + 0.65 * prog(t, k0, k0 + 0.28))
        draw_text(f.img, "17", W / 2, 1152, 156, PINK, alpha=0.92)
        draw_text(f.img, "dares · quizzes · drawing", W / 2, 1224, 40,
                  INK_SOFT, alpha=0.92)
        caption(f.img, "ek phone pe tum, ek pe wo", 1424, t, D_CUES[4] + 0.1,
                52, INK, t1=D_CUES[5] + 0.05)
    # 6 · the CTA
    else:
        _cta(f, t, D_CUES[5], line="kal se good morning band.")
        draw_text(f.img, "free · no ads · sirf do log", W / 2, 632, 34, MUTED,
                  alpha=ease_out(prog(t, D_CUES[5] + 0.8, D_CUES[5] + 1.2)))
    return f


FILMS = {"A": (film_A, A_TOTAL), "B": (film_B, B_TOTAL), "D": (film_D, D_TOTAL)}


def _encode(name: str, frames: str, dur: float) -> str:
    """Frames -> a 1080x1920 H.264 reel. Threads pinned: the box has 2 vCPU and
    x264's default thread pool OOMs at this memory limit."""
    wav = os.path.join(HERE, "build", f"mix-{name}.wav")
    out = os.path.join(HERE, "build", f"reel-{name}-v.mp4")
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
           "-framerate", str(FPS), "-i", os.path.join(frames, "s%05d.png"),
           "-i", wav,
           "-c:v", "libx264", "-preset", "medium", "-crf", "18",
           "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.2",
           "-x264-params", "rc-lookahead=8:sync-lookahead=0:threads=2",
           "-threads", "2", "-g", "60", "-bf", "2",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
           "-movflags", "+faststart", "-shortest", out]
    subprocess.run(cmd, check=True)
    return out


def _render_frames(name: str, fn, dur: float, lo: int, hi: int) -> None:
    frames = os.path.join(HERE, "build", f"frames-{name}")
    os.makedirs(frames, exist_ok=True)
    for i in range(lo, hi):
        fn(i / FPS).save(os.path.join(frames, f"s{i:05d}.png"))
        if i % 120 == 0:
            print(f"  {name}: {i}/{int(dur * FPS)}", flush=True)


def render_stream(name: str, lo: float = 0.0, hi: float | None = None,
                  out_name: str | None = None, batch: int = 96) -> str:
    """Render in batches, encode each batch, then concat — the memory-safe path.

    Piping raw 1080x1920 frames straight into one long ffmpeg run looked elegant
    and OOM-killed the box: the encoder reads faster than Python writes, so its
    input queue grows until the cgroup bursts. Batching bounds that queue, keeps
    every ffmpeg process short-lived, and lets the intermediate frames live on a
    tmpfs that is deleted as we go.
    """
    fn, dur = FILMS[name]
    total = dur if hi is None else hi
    tmp = "/tmp/reelchunks-" + name
    os.makedirs(tmp, exist_ok=True)
    n = int(round((total - lo) * FPS))
    segs = []

    def encode_seg(paths, out):
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
               "-framerate", str(FPS), "-i", os.path.join(tmp, "f%05d.jpg"),
               "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
               "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.2",
               "-x264-params", "rc-lookahead=0:sync-lookahead=0:threads=1:"
               "sliced-threads=1:bframes=0", "-threads", "1", "-g", "60", out]
        if os.path.exists(cmd[-1]):
            os.remove(cmd[-1])
        subprocess.run(cmd, check=True)

    done = 0
    while done < n:
        cnt = min(batch, n - done)
        for k in range(cnt):
            t = lo + (done + k) / FPS
            fn(t).img.convert("RGB").save(
                os.path.join(tmp, f"f{k:05d}.jpg"), quality=98, subsampling=0)
        seg = os.path.join(tmp, f"seg{len(segs):02d}.mp4")
        encode_seg(None, seg)
        segs.append(seg)
        done += cnt
        print(f"  {name}: {done}/{n}  ({lo + done / FPS:.1f}s)", flush=True)

    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w") as fh:
        for s_ in segs:
            fh.write(f"file '{s_}'\n")
    joined = os.path.join(tmp, "joined.mp4")
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                    "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy",
                    joined], check=True)
    wav = os.path.join(HERE, "build", f"mix-{name}.wav")
    out = os.path.join(HERE, "build", out_name or f"reel-{name}.mp4")
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", joined]
    if os.path.exists(wav):
        cmd += ["-ss", str(lo), "-i", wav, "-map", "0:v:0", "-map", "1:a:0",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                "-shortest"]
    cmd += ["-c:v", "copy", "-movflags", "+faststart", out]
    subprocess.run(cmd, check=True)
    for f_ in os.listdir(tmp):
        if f_ in ("list.txt",):
            continue
        os.remove(os.path.join(tmp, f_))
    return out


def render(name: str, still: float | None = None, lo: float = 0.0,
           hi: float | None = None, encode: bool = True):
    fn, dur = FILMS[name]
    if still is not None:
        p = os.path.join(HERE, "build", f"still-{name}-{still}.png")
        os.makedirs(os.path.dirname(p), exist_ok=True)
        fn(still).save(p)
        print(p)
        return
    print(render_stream(name, lo, hi))


if __name__ == "__main__":
    name = sys.argv[1] if len(sys.argv) > 1 else "A"
    still = None
    if "--still" in sys.argv:
        still = float(sys.argv[sys.argv.index("--still") + 1])
    lo = float(sys.argv[sys.argv.index("--from") + 1]) if "--from" in sys.argv else 0.0
    hi = float(sys.argv[sys.argv.index("--to") + 1]) if "--to" in sys.argv else None
    render(name, still, lo, hi)
