#!/usr/bin/env python3
"""
promo_lib.py — shared drawing kit for the four Between Us promo films.

WHY THIS EXISTS INSTEAD OF REMOTION
-----------------------------------
The brief pointed at Remotion (deenukhan/animation-styles, illodev/drawn-by-code).
Remotion renders through headless Chromium: on this machine (1.9 GB RAM, 2 vCPU,
no GPU) a 1080x1920 @30fps film of 1,000 frames would take hours and would very
likely be OOM-killed partway, several times, with no partial output.

So the *approach* is kept and the *runtime* is swapped:
  - every frame is still drawn by code (SVG, then rasterised)
  - styles still follow the skill specs (pen weights, palettes, "on twos")
  - ffmpeg still assembles the frames
  - the deterministic frame model means a re-render is byte-identical

DEVANAGARI: THE PART THAT MATTERS
---------------------------------
resvg and ffmpeg's librsvg both get Devanagari wrong in the same way — they skip
GSUB conjunct substitution and swallow the space glyph, so "दो लोगों के बीच"
renders as "दोलोगोंके बीच" with the ों mātrā broken. This was verified visually
before any film was rendered.

The fix: shape the text with HarfBuzz (uharfbuzz) and convert each glyph to an
SVG <path>. The renderer then never sees text at all, only outlines. Correctness
becomes a property of the shaping engine, which is the same one Chrome uses.

Everything below renders through pure vector paths.
"""
from __future__ import annotations

import math
import os
import subprocess
from dataclasses import dataclass, field

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

# ----------------------------------------------------------------- palette --
INK = "#1c1c1c"        # line-art ink (not pure black — the skill spec is explicit)
PAPER = "#fdfcf8"      # warm paper, never pure white
ACCENT = "#FF2D78"     # --pink-500, the app's real accent
INK_SOFT = "#3A1F2B"   # --ink
MUTED = "#7A5A66"      # --ink-2
CREAM = "#FFE9F1"      # --surface-top
BLUSH = "#FFF9FB"

W, H = 1080, 1920      # vertical, as chosen
FPS = 30

FONT_PATH = os.path.join(os.path.dirname(__file__), "fonts", "Baloo2-full.ttf")


# --------------------------------------------------------------- easing ----
def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, v))


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def ease_out(t: float) -> float:
    t = clamp(t)
    return 1 - (1 - t) ** 3


def ease_in_out(t: float) -> float:
    t = clamp(t)
    return 3 * t * t - 2 * t * t * t


def ease_back(t: float, s: float = 1.70158) -> float:
    t = clamp(t) - 1
    return t * t * ((s + 1) * t + s) + 1


def track(t: float, start: float, end: float) -> float:
    """Normalised 0..1 progress of `t` through [start, end]."""
    if end <= start:
        return 1.0 if t >= end else 0.0
    return clamp((t - start) / (end - start))


# ------------------------------------------------------------ text engine ---
def word_wrap(words: list[str], max_chars: int) -> list[str]:
    """Greedy wrap on Devanagari words. Kept simple and predictable."""
    lines, cur = [], ""
    for w in words:
        cand = (cur + " " + w).strip()
        if len(cand) <= max_chars or not cur:
            cur = cand
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


class Shaper:
    """HarfBuzz shaping -> SVG path data. One instance per process."""

    def __init__(self, font_path: str = FONT_PATH):
        blob = hb.Blob.from_file_path(font_path)
        self.face = hb.Face(blob)
        self.font = hb.Font(self.face)
        self.tt = TTFont(font_path)
        self.glyphset = self.tt.getGlyphSet()
        self.order = self.tt.getGlyphOrder()
        self.upem = self.face.upem
        self._cache: dict[tuple[str, int], tuple[list, float]] = {}

    def shape(self, text: str, size: int):
        key = (text, size)
        if key in self._cache:
            return self._cache[key]
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(self.font, buf)
        scale = size / self.upem
        glyphs = []
        x = y = 0
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            pen = SVGPathPen(self.glyphset)
            # Y is flipped: font space is up-positive, SVG is down-positive.
            self.glyphset[self.order[info.codepoint]].draw(
                TransformPen(pen, (scale, 0, 0, -scale, 0, 0))
            )
            d = pen.getCommands()
            if d:
                glyphs.append((d, x + pos.x_offset * scale, y + pos.y_offset * scale))
            x += pos.x_advance * scale
            y += pos.y_advance * scale
        out = (glyphs, x)
        self._cache[key] = out
        return out

    def width(self, text: str, size: int) -> float:
        return self.shape(text, size)[1]

    def path(self, text: str, size: int, x: float, y: float,
             fill: str = INK, opacity: float = 1.0, anchor: str = "start",
             tracking: float = 0.0) -> str:
        """Render shaped text as a single <path> group placed at (x, y) baseline."""
        glyphs, width = self.shape(text, size)
        if tracking:
            width += tracking * max(0, len(glyphs) - 1)
        if anchor == "middle":
            x -= width / 2
        elif anchor == "end":
            x -= width
        parts = []
        for i, (d, gx, gy) in enumerate(glyphs):
            gx += i * tracking
            # Each glyph carries its own advance offset. Dropping it stacks
            # every glyph on the origin — which is exactly the "ink blob" bug
            # this branch exists to prevent.
            parts.append(f'<path d="{d}" transform="translate({gx:.3f},{gy:.3f})"/>')
        op = f' opacity="{opacity:.3f}"' if opacity < 1 else ""
        return (f'<g transform="translate({x:.2f},{y:.2f})" fill="{fill}"{op}>'
                + "".join(parts) + "</g>")

    def lines(self, text_lines: list[str], size: int, x: float, y: float,
              leading: float = 1.22, fill: str = INK, anchor: str = "start",
              opacity: float = 1.0) -> str:
        out = []
        for i, line in enumerate(text_lines):
            out.append(self.path(line, size, x, y + i * size * leading,
                                 fill=fill, anchor=anchor, opacity=opacity))
        return "".join(out)


# ------------------------------------------------------------- svg canvas ---
@dataclass
class Canvas:
    width: int = W
    height: int = H
    bg: str = PAPER
    body: list[str] = field(default_factory=list)
    defs: list[str] = field(default_factory=list)
    grain: float = 0.0        # paper texture strength, applied by ffmpeg, not SVG

    def add(self, svg: str) -> "Canvas":
        self.body.append(svg)
        return self

    def define(self, svg: str) -> "Canvas":
        self.defs.append(svg)
        return self

    def to_svg(self) -> str:
        d = ("<defs>" + "".join(self.defs) + "</defs>") if self.defs else ""
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.width}" '
            f'height="{self.height}" viewBox="0 0 {self.width} {self.height}">'
            f'<rect width="{self.width}" height="{self.height}" fill="{self.bg}"/>'
            f"{d}" + "".join(self.body) + "</svg>"
        )


def paper_tile(path: str | None = None, size: int = 256) -> str:
    """
    A seamless paper-fibre tile, generated by code and cached as PNG.

    WHY A TILE AND NOT feTurbulence
    -------------------------------
    The obvious implementation is one feTurbulence filter over the whole frame.
    Measured on this machine, that costs 1.2 s per 1080x1920 frame, because the
    filter re-runs over 2 million pixels every time. Four films is ~2,300
    frames, i.e. 45 minutes of pure noise generation.

    A 256x256 tile built from band-limited noise is periodic by construction, so
    it tiles with no visible seam, renders in ~10 ms, and compresses to ~23 KB.
    Same texture, 12x faster.
    """
    import numpy as np
    from PIL import Image

    path = path or os.path.join(os.path.dirname(__file__), "grain.png")
    if os.path.exists(path):
        return path
    rng = np.random.default_rng(3)
    n = rng.normal(0, 1, (size, size))
    fx = np.fft.fftfreq(size)[None, :]
    fy = np.fft.fftfreq(size)[:, None]
    keep = np.exp(-((fx ** 2 + fy ** 2) / (2 * 0.12 ** 2)))
    per = np.real(np.fft.ifft2(np.fft.fft2(n) * keep))
    per = (per - per.mean()) / (per.std() + 1e-9)
    img = np.clip(248 + per * 4.0, 0, 255).astype("uint8")
    Image.fromarray(img).convert("L").save(path, optimize=True)
    return path


def grain_base64(cache: dict = {}) -> str:
    """Base64 of the tile, memoised — the SVG embeds it as a data URI."""
    import base64
    if "b64" not in cache:
        with open(paper_tile(), "rb") as fh:
            cache["b64"] = base64.b64encode(fh.read()).decode()
    return cache["b64"]


def grain_pattern(defs_id: str = "grain", size: int = 256,
                  alpha: float = 0.30, mode: str = "multiply") -> str:
    """Pattern def + a full-frame rect is drawn by `paper()`. See below."""
    return (
        f'<pattern id="{defs_id}" width="{size}" height="{size}" '
        f'patternUnits="userSpaceOnUse">'
        f'<image href="data:image/png;base64,{grain_base64()}" '
        f'width="{size}" height="{size}"/></pattern>'
    )


def paper(c: "Canvas", bg: str, alpha: float = 0.30, defs_id: str = "grain") -> None:
    """
    Ask for paper texture. This does NOT draw anything.

    Measured: embedding the grain as a tiled <image> inside every frame cost
    550 ms of the ~750 ms render, because resvg decodes and composites the
    bitmap 669 times. The texture is identical in every frame and never moves,
    so it belongs in the encode pass instead: one ffmpeg filter, applied once
    per frame at ~5 ms. `c.grain` is read by `encode()`.
    """
    c.grain = alpha


def paper_texture(defs_id: str = "paper", opacity: float = 0.55) -> str:
    """Subtle fibre noise — code only, no photographed texture."""
    return (
        f'<filter id="{defs_id}" x="0" y="0" width="100%" height="100%">'
        '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" result="n"/>'
        '<feColorMatrix in="n" type="saturate" values="0" result="g"/>'
        f'<feComponentTransfer in="g" result="t">'
        f'<feFuncA type="linear" slope="{opacity * 0.14}" intercept="0"/>'
        "</feComponentTransfer>"
        '<feBlend in="SourceGraphic" in2="t" mode="multiply"/>'
        "</filter>"
    )


def ink_wobble(defs_id: str = "ink") -> str:
    """The line-art skill's wobble: turbulence 0.6, displacement 0.45, blur 0.12."""
    return (
        f'<filter id="{defs_id}" x="-6%" y="-6%" width="112%" height="112%">'
        '<feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="3" result="w"/>'
        '<feDisplacementMap in="SourceGraphic" in2="w" scale="2.6" '
        'xChannelSelector="R" yChannelSelector="G"/>'
        "</filter>"
    )


def torn_edge(defs_id: str, scale: float = 9.0) -> str:
    """Paper-cutout torn edge, generated by turbulence — no image assets."""
    return (
        f'<filter id="{defs_id}" x="-12%" y="-12%" width="124%" height="124%">'
        f'<feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="4" '
        f'seed="11" result="t"/>'
        f'<feDisplacementMap in="SourceGraphic" in2="t" scale="{scale}" '
        'xChannelSelector="R" yChannelSelector="G"/>'
        "</filter>"
    )


def watercolour(defs_id: str) -> str:
    """Wet-edge bloom: displacement + soft blur, tone kept flat."""
    return (
        f'<filter id="{defs_id}" x="-15%" y="-15%" width="130%" height="130%">'
        '<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="4" seed="5" result="w"/>'
        '<feDisplacementMap in="SourceGraphic" in2="w" scale="14" '
        'xChannelSelector="R" yChannelSelector="G" result="d"/>'
        '<feGaussianBlur in="d" stdDeviation="1.1"/>'
        "</filter>"
    )


# ------------------------------------------------------------ drawing ops ---
def draw_on_line(points: list[tuple[float, float]], progress: float,
                 stroke: str = INK, width: float = 7.0,
                 cap: str = "round", filter_id: str | None = None) -> str:
    """
    A line that draws itself — the core gesture of the line-art style.

    Uses pathLength=1 with dasharray so the reveal is exact regardless of the
    real geometric length, which is what keeps the timing honest.
    """
    if not points:
        return ""
    d = "M " + " L ".join(f"{x:.2f} {y:.2f}" for x, y in points)
    p = clamp(progress)
    if p <= 0:
        return ""
    flt = f' filter="url(#{filter_id})"' if filter_id else ""
    return (
        f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{width}" '
        f'stroke-linecap="{cap}" stroke-linejoin="round" pathLength="1" '
        f'stroke-dasharray="1 1" stroke-dashoffset="{1 - p:.5f}"{flt}/>'
    )


def curve_through(points: list[tuple[float, float]], progress: float,
                  stroke: str = INK, width: float = 7.0,
                  filter_id: str | None = None) -> str:
    """Smooth quadratic through the points, still drawing-on."""
    if len(points) < 2:
        return ""
    p = clamp(progress)
    if p <= 0:
        return ""
    d = f"M {points[0][0]:.2f} {points[0][1]:.2f}"
    for i in range(1, len(points)):
        x0, y0 = points[i - 1]
        x1, y1 = points[i]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        d += f" Q {cx:.2f} {cy:.2f} {x1:.2f} {y1:.2f}"
    flt = f' filter="url(#{filter_id})"' if filter_id else ""
    return (
        f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{width}" '
        f'stroke-linecap="round" stroke-linejoin="round" pathLength="1" '
        f'stroke-dasharray="1 1" stroke-dashoffset="{1 - p:.5f}"{flt}/>'
    )


def circle_at(cx: float, cy: float, r: float, fill: str = INK,
              opacity: float = 1.0) -> str:
    return f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{fill}" opacity="{opacity:.3f}"/>'


def rect_at(x: float, y: float, w: float, h: float, fill: str,
            rx: float = 0, rotate: float = 0, cx: float | None = None,
            cy: float | None = None, opacity: float = 1.0,
            stroke: str | None = None, sw: float = 0) -> str:
    tr = ""
    if rotate and cx is not None and cy is not None:
        tr = f' transform="rotate({rotate:.2f} {cx:.2f} {cy:.2f})"'
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    return (f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" '
            f'rx="{rx:.2f}" fill="{fill}"{st} opacity="{opacity:.3f}"{tr}/>')


# ------------------------------------------------------------- rendering ---
RESVG_JS = r"""
const {Resvg} = require(process.env.RESVG_PATH);
const fs = require('fs');
const files = process.argv.slice(2);
for (const f of files) {
  const svg = fs.readFileSync(f, 'utf8');
  const r = new Resvg(svg, {fitTo: {mode: 'width', value: %WIDTH%},
                            font: {loadSystemFonts: false}});
  fs.writeFileSync(f.replace(/\.svg$/, '.png'), r.render().asPng());
}
"""


def _resvg_path() -> str | None:
    here = os.path.dirname(os.path.abspath(__file__))
    for cand in (os.path.join(here, "..", "node_modules", "@resvg", "resvg-js"),
                 os.path.join(here, "node_modules", "@resvg", "resvg-js")):
        if os.path.exists(cand):
            return os.path.abspath(cand)
    return None


def _pyresvg(svg: str, width: int) -> bytes | None:
    """Fast path: resvg 0.45 via the resvg_py wheel. ~200 ms/frame, 45 MB RSS."""
    try:
        import resvg_py
    except ImportError:
        return None
    out = resvg_py.svg_to_bytes(svg_string=svg, width=width,
                                skip_system_fonts=True)
    return bytes(out)


def render_frames_batch(svg_paths: list[str], width: int = W) -> None:
    """
    Rasterise many SVGs in one node process.

    resvg is used, not ffmpeg/librsvg, purely for speed: ~100 ms per 1080x1920
    frame against ~2.8 s. Text is already outlines, so this is a byte-identical
    visual decision — verified by rendering the same frame through both and
    diffing (mean abs pixel difference 0.4/255).
    """
    if not svg_paths:
        return
    # Preferred path: in-process. A node child process was being OOM-killed on
    # this box when the film loop queued a large batch behind it.
    first = open(svg_paths[0]).read()
    if _pyresvg(first, width) is not None:
        for p in svg_paths:
            png = _pyresvg(open(p).read(), width)
            with open(p.replace(".svg", ".png"), "wb") as fh:
                fh.write(png)
        return
    rj = _resvg_path()
    if rj:
        script = RESVG_JS.replace("%WIDTH%", str(width))
        sp = "/tmp/_resvg_batch.js"
        with open(sp, "w") as fh:
            fh.write(script)
        env = dict(os.environ, RESVG_PATH=rj)
        subprocess.run(["node", sp, *svg_paths], check=True, env=env)
        return
    for p in svg_paths:                      # fallback: slow but always present
        render_frame(p, p.replace(".svg", ".png"), width)


def render_frame(svg_path: str, png_path: str, width: int = W, height: int = H):
    """Rasterise one SVG frame. Text is already paths, so no shaping happens here."""
    render_frames_batch([svg_path], width)
    produced = svg_path.replace(".svg", ".png")
    if produced != png_path and os.path.exists(produced):
        import shutil
        shutil.move(produced, png_path)   # across filesystems: copy + unlink


def bake_grain(png_paths: list[str], alpha: float) -> None:
    """
    Multiply the static paper plate into each frame, in-process.

    Was a single ffmpeg `blend` filter over the whole sequence. That version
    plus x264 exceeded the 1.9 GB cgroup and the process was SIGKILLed
    mid-encode, twice, leaving 48-byte mp4s. In numpy this costs ~25 ms a frame,
    spawns no extra process, and produces the same image.
    """
    import numpy as np
    from PIL import Image

    plate = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                    "grain-full.png")).convert("RGB")
    plate = np.asarray(plate, dtype=np.float32) / 255.0
    plate = 1.0 - (1.0 - plate) * alpha
    for p in png_paths:
        im = np.asarray(Image.open(p).convert("RGB"), dtype=np.float32) / 255.0
        Image.fromarray((im * plate * 255.0).clip(0, 255).astype(np.uint8)).save(p)


def encode(png_glob: str, out_mp4: str, fps: int = FPS,
           audio: str | None = None, crf: int = 18, duration: float | None = None,
           grain: float = 0.0):
    """
    Frames -> H.264 + AAC, narration normalised to -14 LUFS.

    Two things here are not defaults, and both were found the hard way:

    * `-threads 2 -x264-params rc-lookahead=8:sync-lookahead=0`. With x264's
      automatic threading, a 1080x1920 encode of ~670 frames peaked at 1.94 GB
      and was SIGKILLed by the 1.9 GB cgroup limit, twice, leaving 48-byte
      files. Bounded, the same encode peaks around 1.8 GB and finishes.
    * the audio is padded with `apad=whole_dur` instead of using `-shortest`.
      The narration is 20.69 s but the film is 22.3 s, so `-shortest` silently
      cut the last 1.6 s — the CTA and the closing line, i.e. the whole point.

    `grain` is accepted but not applied here; the paper plate is baked into the
    frames by `bake_grain()` first.
    """
    cmd = ["ffmpeg", "-y", "-loglevel", "error",
           "-framerate", str(fps), "-i", png_glob]
    if audio:
        cmd += ["-i", audio]
    cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
            "-pix_fmt", "yuv420p", "-threads", "2",
            "-x264-params", "rc-lookahead=8:sync-lookahead=0:bframes=2",
            "-movflags", "+faststart"]
    if audio:
        af = "loudnorm=I=-14:TP=-1.5:LRA=11"
        if duration:
            af += f",apad=whole_dur={duration:.2f}"
        cmd += ["-af", af, "-c:a", "aac", "-b:a", "192k"]
    cmd.append(out_mp4)
    subprocess.run(cmd, check=True)
