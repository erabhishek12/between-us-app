#!/usr/bin/env python3
"""
films.py — the four Between Us promo films, drawn frame by frame.

Each film is a pure function of time: `frame(t)` returns a Canvas. That makes
every render deterministic and makes a re-cut a code edit rather than a re-shoot.

Timings come from the ACTUAL generated voiceover (silence detection on the MP3),
not from a guess: see `BEATS` under each film.

STAGING RULE, learned the hard way on the first pass: a shot has exactly ONE
ensemble on screen at a time, and text is always drawn last, on a plate. The
earlier cut let a phone, a ring and a headline occupy the same pixels and the
contact sheets showed it immediately.

    python3 films.py 1            # render + encode film 1
    python3 films.py 1 --still 8  # one PNG at t=8s, for review
"""
from __future__ import annotations

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/lib")
from promo_lib import (  # noqa: E402
    ACCENT, BLUSH, CREAM, H, INK, INK_SOFT, MUTED, PAPER, W,
    Canvas, Shaper, circle_at, clamp, draw_on_line, ease_back, ease_in_out,
    bake_grain, ease_out, encode, ink_wobble, lerp, paper, paper_texture, rect_at,
    render_frame, render_frames_batch, torn_edge, track, watercolour, FPS,
)

# ─────────────────────────────────────────────────────── vertical layout grid ──
# 1080x1920, safe margins 90px. Every film places elements on this grid so the
# composition holds and nothing can collide.
L = {
    "top":      170,
    "kicker":   300,   # small label, baseline
    "headline": 470,   # headline line 1, baseline
    "headline2": 600,  # headline line 2, baseline
    "stage_t":  650,
    "stage_b":  1400,
    "plate":    1480,  # text plate top, used by the closing card
    "cap":      1560,  # caption line 1 baseline
    "cap2":     1630,
    "title":    1700,  # wordmark baseline
    "sub":      1770,
    "cta_y":    1800,
    "cta_h":    104,
    "foot":     1900,
}
STAGE_CY = (L["stage_t"] + L["stage_b"]) / 2
SAFE = 90

# The end card is identical in all four films: mark, tagline, one line, the ask.
# Deliberately sits high — the bottom ~15% of a 9:16 frame is covered by Reels /
# Status chrome, and a CTA that lives under a progress bar is a wasted CTA.
CLOSE = {
    "mark": 800,
    "tag":  930,
    "cap":  1060,
    "cap2": 1132,
    "cta":  1210,
    "foot": 1480,
}

S = Shaper()
OUT = os.path.dirname(os.path.abspath(__file__))


# ══════════════════════════════════════════════ timing + text helpers ══
def np_(t, a, b):
    return track(t, a, b)


def pop(t, t0, dur=0.55, s=1.9):
    """Bouncy entrance, clamped to ~[0, 1+tiny] — safe to use as a scale."""
    if t <= t0:
        return 0.0
    return ease_back(np_(t, t0, t0 + dur), s)


def plate(c, y0, y1, col=PAPER, op=0.9, pad=0):
    """A soft band that guarantees text legibility over whatever is behind it."""
    if op <= 0:
        return
    c.add(rect_at(-pad, y0, W + pad * 2, y1 - y0, col, opacity=op))


def headline(c, lines, t, t0, size=130, fill=INK_SOFT, y=None, gap=1.22,
             stagger=0.45):
    """Multi-line headline, revealed line by line."""
    y = L["headline"] if y is None else y
    for i, line in enumerate(lines):
        a = ease_out(np_(t, t0 + i * stagger, t0 + i * stagger + 0.85))
        if a <= 0:
            continue
        c.add(S.path(line, size, W / 2, y + i * size * gap + (1 - a) * 30,
                     fill=fill, opacity=a, anchor="middle"))


def caption(c, lines, t, t0, size=48, fill=MUTED, y=None, lead=1.34):
    a = ease_out(np_(t, t0, t0 + 0.8))
    if a <= 0:
        return
    y = L["cap"] if y is None else y
    c.add(S.lines(lines, size, W / 2, y, leading=lead, fill=fill,
                  anchor="middle", opacity=a))


def brand(c, t, t0, sub=None, sub_t=None, size=118, y=None, fill=INK_SOFT,
          tracking=1.0):
    a = ease_out(np_(t, t0, t0 + 0.9))
    if a <= 0:
        return
    y = L["title"] if y is None else y
    c.add(S.path("Between Us", size, W / 2, y + (1 - a) * 22, fill=fill,
                 opacity=a, anchor="middle", tracking=tracking))
    if sub:
        sa = ease_out(np_(t, sub_t if sub_t is not None else t0 + 0.5,
                          (sub_t if sub_t is not None else t0 + 0.5) + 0.8))
        if sa > 0:
            c.add(S.path(sub, 46, W / 2, L["sub"], fill=ACCENT, opacity=sa,
                         anchor="middle"))


def cta(c, t, t0, label="डाउनलोड करो", y=None):
    k = pop(t, t0, 0.7)
    if k <= 0:
        return
    y = CLOSE["cta"] if y is None else y
    h = L["cta_h"] * clamp(k, 0, 1.06)
    w = 470 * clamp(k, 0, 1.06)
    x = W / 2 - w / 2
    c.add(rect_at(x + 8, y + 10, w, h, "#E9A9C2", rx=h / 2, opacity=0.55 * clamp(k)))
    c.add(rect_at(x, y, w, h, ACCENT, rx=h / 2))
    c.add(S.path(label, 44, W / 2, y + h / 2 + 15, "#FFFFFF",
                 opacity=clamp((k - 0.35) * 2.2), anchor="middle"))


def kicker(c, text, t, bg, t_out=None):
    """Small label at the top, on its own band so nothing ghosts through it."""
    a = ease_out(np_(t, 0.0, 0.7))
    if a <= 0:
        return
    if t_out is not None:
        a *= 1 - np_(t, t_out, t_out + 0.6)
    if a <= 0:
        return
    plate(c, 244, 344, bg, a, pad=W)
    c.add(S.path(text, 40, W / 2, L["kicker"], fill=MUTED, opacity=a * 0.9,
                 anchor="middle"))


def figure(c, x, y, scale, facing, reveal, hair="bun", stroke=INK):
    """
    A faceless line-art figure, following the line-art skill's spec:
    7x9 oval head, 1.35 pen, no facial features, identity carried by hair.

    The arms are drawn OUTSIDE the coat silhouette. Drawing them inside turns the
    body into a striped rectangle, which is what the first pass looked like.
    """
    if reveal <= 0:
        return
    s = scale
    p = reveal
    head_rx, head_ry = 7 * s, 9 * s
    hy = y - 88 * s                     # head centre
    hem = y - 26 * s                    # coat hem
    top = hy + head_ry + 8 * s          # shoulder line
    half = 15 * s
    parts = []

    if p > 0.06:                        # head
        k = clamp((p - 0.06) / 0.20)
        parts.append(
            f'<ellipse cx="{x:.2f}" cy="{hy:.2f}" rx="{head_rx * k:.2f}" '
            f'ry="{head_ry * k:.2f}" fill="none" stroke="{stroke}" '
            f'stroke-width="{1.35 * s:.2f}"/>')
    if p > 0.20:                        # neck
        k = clamp((p - 0.20) / 0.10)
        parts.append(draw_on_line(
            [(x, hy + head_ry * 0.9), (x, hy + head_ry * 0.9 + 8 * s * k)],
            k, stroke, 1.35 * s))
    if p > 0.28:                        # coat: shoulders, sides, hem
        k = ease_out(clamp((p - 0.28) / 0.34))
        by = lerp(top, hem, k)
        parts.append(draw_on_line(
            [(x - half, top), (x - half - 1.2 * s, by), (x + half + 1.2 * s, by),
             (x + half, top)], k, stroke, 1.35 * s))
        parts.append(draw_on_line([(x - half, top), (x + half, top)],
                                  k, stroke, 1.35 * s))
    if p > 0.52:                        # arms, outside the silhouette
        k = ease_out(clamp((p - 0.52) / 0.30))
        for side in (-1, 1):
            ax = x + side * (half + 2.0 * s)
            parts.append(draw_on_line(
                [(x + side * half, top + 3 * s),
                 (ax + side * 1.2 * s, lerp(top + 3 * s, y - 62 * s, k))],
                k, stroke, 1.35 * s))
        # legs
        for side in (-1, 1):
            lx = x + side * 7.5 * s
            parts.append(draw_on_line(
                [(lx, lerp(hem, y - 8 * s, k)), (lx + side * 2 * s * k, y)],
                k, stroke, 1.35 * s))
    if hair == "bun" and p > 0.12:      # a bun sits behind the head
        k = clamp((p - 0.12) / 0.14)
        parts.append(circle_at(x - facing * 4.6 * s, hy - head_ry * 0.92,
                               3.9 * s * k, stroke))
    elif hair == "crop" and p > 0.12:
        k = clamp((p - 0.12) / 0.14)
        parts.append(draw_on_line(
            [(x - head_rx * 0.98 * k, hy - head_ry * 0.24),
             (x - head_rx * 0.6 * k, hy - head_ry * 0.92 * k),
             (x, hy - head_ry * 1.05 * k),
             (x + head_rx * 0.6 * k, hy - head_ry * 0.92 * k),
             (x + head_rx * 0.98 * k, hy - head_ry * 0.24)], k, stroke, 1.35 * s))
    c.add("".join(parts))


# ══════════════════════════════════════════════ FILM 1 — one-line ink ══
# «वो बातें» — a single ink line on warm paper. 22.3 s / voice-00.
# BEATS (silencedetect): 0.30 | 2.15-2.54 | 4.16-4.66 | 6.20-7.41 |
# 9.06-9.61 | 10.75-10.97 | 11.96-12.43 | 12.95-13.54 | 14.57-14.99 |
# 16.41-16.68 | 17.60-18.22 | 19.06-19.39 | 20.22-20.64 end.
#
# Shots: (1) a line walks in 0-6.5 with a phone crossed out  (2) the phone
# leaves and two figures are drawn 6.5-13.5  (3) the loop + headline 13.5-18.2
# (4) close 18.2-22.3.
def film1(t):
    c = Canvas(bg=PAPER)
    c.define(ink_wobble("ink"))
    paper(c, PAPER, 0.26)
    cx = W / 2
    ground = 1430

    kicker(c, "एक छोटी सी बात", t, PAPER, t_out=13.8)

    # ── shot 1: the line walks in, draws a phone, crosses it out ──
    fade1 = 1.0 - np_(t, 6.5, 7.3)
    if fade1 > 0:
        walk = ease_out(np_(t, 0.25, 2.1))
        c.add(draw_on_line([(30, ground - 420), (cx - 330, ground - 350),
                            (cx - 240, ground - 410)],
                           walk, INK, 9, filter_id="ink"))
        if t > 2.4:
            k = ease_out(np_(t, 2.4, 3.6))
            px, py, pw, ph = cx - 105, 880, 210, 400
            c.add(f'<rect x="{px:.1f}" y="{py:.1f}" width="{pw:.1f}" '
                  f'height="{ph * k:.1f}" rx="28" fill="none" stroke="{INK}" '
                  f'stroke-width="9" filter="url(#ink)"/>')
            c.add(draw_on_line([(px + pw / 2, py + 54), (px + pw / 2, py + 54)],
                               1, INK, 9))
            if t > 3.5:
                c.add(draw_on_line(
                    [(px - 54, py - 54), (px + pw + 54, py + ph + 54)],
                    ease_in_out(np_(t, 3.5, 4.7)), ACCENT, 14, filter_id="ink"))
        if fade1 < 1:
            plate(c, 0, H, PAPER, (1 - fade1) * 0.92, pad=W)

    # ── shot 2: two figures, the messages crowding them ──
    if 6.6 < t < 18.4:
        # bubbles first, behind the people
        bubbles = [(-320, 712, 250), (250, 712, 250), (-270, 838, 220),
                   (300, 838, 220)]
        fade2 = 1.0 - np_(t, 13.4, 14.2)
        for i, (bx, by, bw) in enumerate(bubbles):
            ap = np_(t, 9.0 + i * 0.32, 9.6 + i * 0.32) * fade2
            if ap <= 0:
                continue
            k = pop(t, 9.0 + i * 0.32, 0.5)
            c.add(f'<rect x="{cx + bx - bw / 2:.1f}" y="{by:.1f}" '
                  f'width="{bw * k:.1f}" height="{78 * k:.1f}" rx="{39 * k:.1f}" '
                  f'fill="none" stroke="{INK}" stroke-width="6" '
                  f'opacity="{ap * 0.5:.2f}" filter="url(#ink)"/>')
        figure(c, cx - 215, ground, 4.9, 1, np_(t, 6.6, 8.8), hair="bun")
        figure(c, cx + 215, ground, 4.9, -1, np_(t, 7.5, 9.7), hair="crop")
        # the closed loop between them — small, at chest height, never over the heads
        if t > 12.4:
            k = ease_in_out(np_(t, 12.4, 14.2)) * fade2
            if k > 0:
                # the loop lives in the gap between the two bodies: a tall,
                # narrow "eye" — the shape of a thing only they can see
                c.add(f'<ellipse cx="{cx}" cy="1140" rx="{62 * k:.1f}" '
                      f'ry="{152 * k:.1f}" fill="none" stroke="{ACCENT}" '
                      f'stroke-width="14" filter="url(#ink)" opacity="0.95"/>')
        if t > 11.5:
            a = np_(t, 11.5, 12.4) * fade2
            if a > 0:
                c.add(S.path("दो लोगों के बीच", 54, cx, 1610, fill=MUTED,
                             opacity=a * 0.95, anchor="middle"))

    # ── shot 3: headline over paper ──
    if t > 13.9:
        plate(c, 0, H, PAPER, 0.94 * ease_out(np_(t, 13.9, 14.8)), pad=W)
    headline(c, ["वो बातें,", "दो लोगों के बीच"], t, 14.6, size=132,
             y=L["headline"] + 190, gap=1.24, stagger=0.5)

    # ── shot 4: the close ──
    if t > 17.7:
        plate(c, 0, H, PAPER, 0.97 * ease_out(np_(t, 17.7, 18.5)), pad=W)
    brand(c, t, 18.3, size=126, y=CLOSE["mark"] + 14)
    caption(c, ["न feed, न followers,", "न कोई देखने वाला।"], t, 18.9,
            size=50, y=CLOSE["cap"])
    cta(c, t, 19.6)
    a = np_(t, 20.3, 21.2)
    if a > 0:
        c.add(S.path("…और वो बात कह दो।", 50, cx, CLOSE["foot"], fill=INK_SOFT,
                     opacity=a * 0.92, anchor="middle"))
    return c


# ══════════════════════════════════════════════ FILM 2 — papercut ══
# «सात दिन» — cut paper, torn edges, on-twos snap. 18.9 s / voice-01.
# BEATS: 0 | 1.66-2.04 | 2.61-3.05 | 3.84-4.01 | 4.84-5.11 | 5.59-6.21 |
# 7.80-8.30 | 9.14-9.40 | 10.50-10.95 | 13.16-13.65 | 17.28 end.
#
# Shots: (1) scraps fall and stack 0-5.1  (2) the 7-day ring eats them 5.1-10.9
# (3) the instruction 10.9-13.6  (4) title card 13.6-18.9.
def film2(t):
    c = Canvas(bg=CREAM)
    c.define(torn_edge("torn"))
    paper(c, CREAM, 0.30)
    cx = W / 2

    kicker(c, "रोज़ की छोटी बातें", t, CREAM, t_out=13.4)

    # ── shot 1: four scraps, one per side of the clock ──
    # Staged AROUND the ring, never inside it: the ring is what eats them, and
    # "7 दिन" has to stay legible in the middle the whole time.
    cyr = 1120
    ring_R = 240
    scraps = [(-360, 880, 300, 220, -8, "हँसी", INK_SOFT, 58),
              (360, 880, 280, 205, 7, "शिकायत", INK_SOFT, 46),
              (-360, 1290, 270, 200, 5, "सॉरी", ACCENT, 54),
              (360, 1300, 290, 215, -6, "मज़ाक", INK_SOFT, 46)]
    for i, (sx, sy, sw, sh, rot, txt, col, sz) in enumerate(scraps):
        a = np_(t, 0.15 + i * 0.45, 0.95 + i * 0.45)
        if a <= 0:
            continue
        k = ease_out(a)
        eat = ease_in_out(np_(t, 7.9 + i * 0.30, 9.0 + i * 0.30))
        sc = 1 - eat
        if sc <= 0.03:
            continue
        xx = cx + sx * (1 - eat * 0.55)
        yy = lerp(sy - 620, sy, k) - eat * (sy - cyr) * 0.6
        c.add(rect_at(xx - sw * sc / 2 + 12 * sc, yy - sh * sc / 2 + 16 * sc,
                      sw * sc, sh * sc, "#E8A9C2", rx=12, rotate=rot, cx=xx,
                      cy=yy, opacity=0.5 * sc))
        c.add(rect_at(xx - sw * sc / 2, yy - sh * sc / 2, sw * sc, sh * sc,
                      "#FFFFFF", rx=12, rotate=rot + (1 - k) * 26, cx=xx, cy=yy,
                      stroke="#F2C4D6", sw=3, opacity=clamp(sc * 1.4, 0, 1)))
        if k > 0.45 and sc > 0.25:
            c.add(S.path(txt, sz * sc, xx, yy + sz * 0.34, fill=col,
                         opacity=clamp((k - 0.45) * 2.4) * sc, anchor="middle"))

    # ── shot 2: the ring empties, seven days at a time ──
    if t > 5.1:
        rings = ease_out(np_(t, 5.1, 6.1))
        for i in range(7):
            gone = np_(t, 9.5 + i * 0.42, 10.1 + i * 0.42)
            if gone >= 1:
                continue
            a0d = -96 + i * (360 / 7) + 4
            a1d = a0d + (360 / 7) - 11
            rad = math.radians
            x0, y0 = cx + ring_R * math.cos(rad(a0d)), cyr + ring_R * math.sin(rad(a0d))
            x1, y1 = cx + ring_R * math.cos(rad(a1d)), cyr + ring_R * math.sin(rad(a1d))
            col = ACCENT if gone < 0.4 else "#EFBBD0"
            c.add(f'<path d="M {x0:.1f} {y0:.1f} A {ring_R} {ring_R} 0 0 1 '
                  f'{x1:.1f} {y1:.1f}" fill="none" stroke="{col}" '
                  f'stroke-width="38" stroke-linecap="round" '
                  f'opacity="{rings * (1 - gone * 0.8):.2f}" '
                  f'filter="url(#torn)"/>')
        if t > 5.6:
            a = rings * (1 - np_(t, 10.7, 11.4))
            c.add(S.path("7 दिन", 132, cx, cyr + 42, fill=INK_SOFT,
                         opacity=clamp(a), anchor="middle"))

    # ── shot 3: the honest instruction ──
    caption(c, ["जो रखना है,", "आज सेव कर लो।"], t, 10.9, size=74,
            fill=INK_SOFT, y=L["cap"] - 70, lead=1.3)
    if t > 12.0:
        # the one scrap you chose to keep: pinned, bigger, alone in the frame
        k = pop(t, 12.0, 0.7, 1.5)
        nw, nh = 560 * clamp(k, 0, 1.04), 250 * clamp(k, 0, 1.04)
        nx, ny = cx - nw / 2, 900 - nh / 2
        c.add(rect_at(nx + 14, ny + 18, nw, nh, "#E8A9C2", rx=14, rotate=-5,
                      cx=cx, cy=900, opacity=0.55 * clamp(k)))
        c.add(rect_at(nx, ny, nw, nh, "#FFFFFF", rx=14, rotate=-5, cx=cx, cy=900,
                      stroke="#F2C4D6", sw=3))
        # washi tape
        c.add(rect_at(cx - 90, ny - 20, 180, 46, "#FFD8E7", rx=4, rotate=-5,
                      cx=cx, cy=ny + 3, opacity=0.95 * clamp(k)))
        c.add(S.path("सॉरी", 64, cx, 918, fill=ACCENT,
                     opacity=clamp((k - 0.5) * 2), anchor="middle"))
        if t > 12.9:
            c.add(S.path("सेव हो गया", 40, cx, 1102, fill=MUTED,
                         opacity=np_(t, 12.9, 13.6) * 0.95, anchor="middle"))

    # ── shot 4: title card, cut from paper ──
    if t > 13.6:
        c.add(rect_at(0, 0, W, H, CREAM,
                      opacity=0.98 * ease_out(np_(t, 13.6, 14.4))))
    if t > 14.1:
        k = pop(t, 14.1, 0.8)
        cw, ch = 850 * clamp(k, 0, 1.05), 240 * clamp(k, 0, 1.05)
        cy0 = CLOSE["mark"] - ch / 2
        c.add(rect_at(cx - cw / 2 + 14, cy0 + 18, cw, ch, "#E8A9C2", rx=16,
                      rotate=-2.4, cx=cx, cy=cy0 + ch / 2, opacity=0.6 * clamp(k)))
        c.add(rect_at(cx - cw / 2, cy0, cw, ch, "#FFFFFF", rx=16, rotate=-2.4,
                      cx=cx, cy=cy0 + ch / 2, stroke="#F2C4D6", sw=4))
        c.add(S.path("Between Us", 128, cx, cy0 + ch / 2 + 44, ACCENT,
                     opacity=clamp((k - 0.35) * 2), anchor="middle", tracking=1.0))
        c.add(circle_at(cx + 300, cy0 - 26, 22 * clamp(k), ACCENT, 0.9))
    if t > 15.3:
        c.add(S.path("हल्का, निजी, तुम दोनों का।", 56, cx, CLOSE["cap"],
                     fill=MUTED, opacity=np_(t, 15.3, 16.2), anchor="middle"))
    cta(c, t, 16.2, "आज डाउनलोड करो")
    if t > 17.0:
        c.add(S.path("सात दिन बाद, चैट ख़ुद मिट जाती है।", 44, cx, CLOSE["foot"],
                     fill=INK_SOFT, opacity=np_(t, 17.0, 17.7) * 0.9,
                     anchor="middle"))
    return c


# ══════════════════════════════════════════════ FILM 3 — watercolour ══
# «सील» — wet washes, bloom and bleed. 18.7 s / voice-02.
# BEATS: 0-0.34 | 1.03-1.28 | 2.63-3.29 | 4.11-4.44 | 5.47-6.11 | 7.50-8.10 |
# 9.20-9.55 | 10.42-10.99 | 11.54-11.86 | 12.91-13.58 | 14.24-15.13 | 17.04 end.
#
# Shots: (1) a blank note blooms and is written on 0-7.5  (2) it folds, the wax
# seal stamps, you pick the day it opens 7.5-15.0  (3) close 15.0-18.7.
def film3(t):
    c = Canvas(bg=BLUSH)
    c.define(watercolour("wc"))
    c.add(f'<rect width="{W}" height="{H}" fill="{BLUSH}"/>')
    paper(c, BLUSH, 0.22)
    cx = W / 2

    # washes live only in the empty corners, so they can never sit behind type
    for bx, by, br, col, ph in [(60, 520, 320, "#FFD3E3", 0.0),
                                (1030, 640, 260, "#FFC2DA", 1.7),
                                (40, 1520, 300, "#FFE1EC", 3.1),
                                (1050, 1620, 240, "#FFD8E6", 4.4)]:
        pulse = 0.88 + 0.12 * math.sin(t * 0.6 + ph)
        c.add(f'<circle cx="{bx}" cy="{by}" r="{br * pulse:.1f}" fill="{col}" '
              f'opacity="0.34" filter="url(#wc)"/>')

    kicker(c, "सील", t, BLUSH, t_out=15.0)

    n_w, n_top, n_bot = 640, 660, 1300
    fade_note = 1.0 - np_(t, 15.0, 15.9)
    # the blank note and the folded note are the SAME note: as one leaves, the
    # other arrives. Drawing both at once produced two overlapping white pages.
    fold = ease_in_out(np_(t, 7.5, 9.2))
    blank = (1 - fold) * fade_note

    # ── shot 1: a blank note blooms, ink writes on it, hesitates ──
    if t > 0.1 and blank > 0:
        k = ease_out(np_(t, 0.1, 2.1))
        c.add(f'<rect x="{cx - n_w / 2:.0f}" y="{n_top}" width="{n_w}" '
              f'height="{(n_bot - n_top) * k:.1f}" rx="16" fill="#FFFDFE" '
              f'filter="url(#wc)" opacity="{(0.62 + 0.38 * k) * blank:.2f}"/>')
    if t > 2.6 and blank > 0:
        p = ease_in_out(np_(t, 2.6, 5.5))
        # handwriting, not rules: a shallow wave, so the page reads as written on
        for i, (x1, y) in enumerate([(cx + 150, 790), (cx + 190, 900),
                                     (cx + 70, 1010), (cx + 165, 1120)]):
            lp = clamp(p * 4 - i)
            if lp <= 0:
                continue
            xe = lerp(cx - 270, x1, lp)
            pts = [(cx - 270 + (xe - (cx - 270)) * u / 9,
                    y + (6 if u % 2 else -5) * math.sin(u * 1.7))
                   for u in range(10)]
            c.add(f'<g opacity="{blank:.2f}">'
                  + draw_on_line(pts, 1.0, "#5A3A46", 6) + "</g>")
        if t > 6.1:
            c.add(circle_at(cx + 235, 1190, 27 * np_(t, 6.1, 7.1) * blank,
                            "#3A1F2B", 0.42))

    # ── shot 2: it folds in half, the wax seal stamps the crease ──
    if t > 7.5 and fade_note > 0:
        nh = lerp((n_bot - n_top) * 0.5, 470, ease_out(np_(t, 7.5, 8.6)))
        ny = 830
        c.add(rect_at(cx - n_w / 2, ny, n_w, nh, "#FFFDFE", rx=16,
                      opacity=0.96 * fade_note, stroke="#F0C9D8", sw=2))
        # the writing shows faintly through the paper
        for i, y in enumerate([ny + 62, ny + 118, ny + 350, ny + 406]):
            c.add(rect_at(cx - n_w / 2 + 60, y, n_w - 120 - (i % 2) * 110, 4,
                          "#E9CBD8", rx=2, opacity=0.75 * fade_note))
        # crease
        c.add(draw_on_line([(cx - n_w / 2, ny + nh / 2), (cx + n_w / 2, ny + nh / 2)],
                           ease_out(np_(t, 8.0, 8.9)), "#E6B7CB", 2))
        # shadow that says "folded", not "flat"
        c.add(rect_at(cx - n_w / 2, ny + nh / 2, n_w, 10, "#EED3DE", rx=0,
                      opacity=0.5 * fade_note))
    if t > 8.3 and fade_note > 0:
        s2 = pop(t, 8.3, 0.7, 2.4)
        cy_seal = 1065
        c.add(circle_at(cx, cy_seal, 92 * s2 * fade_note, "#C2185B", 0.95))
        c.add(circle_at(cx, cy_seal, 66 * s2 * fade_note, "#E0246A", 0.9))
        c.add(S.path("सील", 40, cx, cy_seal + 15, "#FFE9F1",
                     opacity=clamp((s2 - 0.4) * 2) * fade_note, anchor="middle"))
    # the day strip — the app's real `openAt` picker, drawn as paper chips
    if t > 9.5 and fade_note > 0:
        k = ease_out(np_(t, 9.5, 10.4))
        chips, cw, gap = 5, 96, 20
        x0 = cx - (chips * cw + (chips - 1) * gap) / 2
        chosen = 2 if t > 11.5 else -1
        for i in range(chips):
            a = clamp(k * chips - i) * fade_note
            if a <= 0:
                continue
            x = x0 + i * (cw + gap)
            sel = i == chosen
            sc = 1.14 if sel else 1.0
            cw2, ch2 = cw * sc, 132 * sc * clamp(a, 0, 1)
            c.add(rect_at(x + cw / 2 - cw2 / 2, 1340 + (132 - ch2) / 2, cw2, ch2,
                          ACCENT if sel else "#FFFFFF", rx=14,
                          stroke=None if sel else "#F0B8CE", sw=3,
                          opacity=clamp(a)))
            if a > 0.7:
                c.add(circle_at(x + cw / 2, 1384, 9,
                                "#FFE9F1" if sel else "#F0B8CE",
                                clamp((a - 0.7) * 3)))
                c.add(rect_at(x + cw / 2 - 18, 1408, 36, 6,
                              "#FFE9F1" if sel else "#F0B8CE", rx=3,
                              opacity=clamp((a - 0.7) * 3) * 0.8))
        if t > 10.9:
            c.add(S.path("वो दिन चुनो", 46, cx, 1580, fill=INK_SOFT,
                         opacity=clamp(np_(t, 10.9, 11.5)) * fade_note,
                         anchor="middle"))

    # ── shot 3: morning, and the seal cracks ──
    if t > 12.9 and fade_note > 0:
        k = ease_in_out(np_(t, 12.9, 15.0))
        c.add(f'<circle cx="{lerp(-300, W + 300, k):.0f}" cy="640" r="300" '
              f'fill="#FFE08A" opacity="{0.34 * fade_note:.2f}" '
              f'filter="url(#wc)"/>')
        if t > 13.6:
            cr = np_(t, 13.6, 15.0) * fade_note
            c.add(draw_on_line([(cx - 42, 1128), (cx - 6, 1174),
                                (cx - 32, 1214), (cx + 14, 1258)],
                               cr, "#8A3A5C", 9))

    # ── shot 4: close ──
    if t > 15.0:
        plate(c, 0, H, BLUSH, 0.9 * ease_out(np_(t, 15.0, 15.9)), pad=W)
    headline(c, ["कुछ बातें", "वक़्त पर कहो"], t, 15.2, size=112,
             y=CLOSE["mark"] - 40, gap=1.26, stagger=0.45)
    brand(c, t, 16.2, size=92, y=CLOSE["cap"] + 4)
    cta(c, t, 16.7)
    return c


# ══════════════════════════════════════ FILM 4 — flat vector + kinetic ══
# «सत्रह» — two phones, two cities, 17 games. 17.9 s / voice-03.
# BEATS: 0-0.31 | 1.07-1.35 | 2.04-2.48 | 3.22-3.67 | 4.82-5.31 | 6.17-6.46 |
# 8.05-8.53 | 9.36-9.58 | 9.98-10.27 | 11.03-11.40 | 11.95-12.90 |
# 13.36-13.92 | 14.63-15.03 | 15.86-16.24 end.
def film4(t):
    c = Canvas(bg=CREAM)
    paper(c, CREAM, 0.28)
    cx = W / 2

    kicker(c, "दो शहर, एक शाम", t, CREAM, t_out=5.0)

    def phone(x, y, k):
        pw, ph = 300, 520
        if k <= 0.01:
            return ""
        g = [rect_at(x - pw / 2 + 14, y - ph / 2 + 20, pw, ph, "#F3BCD2", rx=38,
                     opacity=0.5 * clamp(k))]
        g.append(rect_at(x - pw / 2, y - ph / 2, pw, ph, "#FFFFFF", rx=38,
                         stroke=INK_SOFT, sw=6, opacity=clamp(k)))
        g.append(rect_at(x - pw / 2 + 20, y - ph / 2 + 38, pw - 40, ph - 110,
                         "#FFE9F1", rx=22, opacity=clamp(k) * 0.96))
        g.append(circle_at(x, y + ph / 2 - 36, 11, INK_SOFT, clamp(k) * 0.75))
        for j, (bw2, bx2, by2) in enumerate([(120, -40, -60), (150, 0, 10),
                                            (96, -30, 80)]):
            if k > 0.55 + j * 0.12:
                g.append(rect_at(x + bx2 - bw2 / 2, y + by2 - 26, bw2, 52,
                                 ["#FFD8E7", "#FFC2DA", "#FFE4EE"][j], rx=26,
                                 opacity=clamp((k - 0.55 - j * 0.12) * 3) * 0.9))
        return "".join(g)

    # ── shot 1: two phones, two cities ──
    fade1 = 1.0 - np_(t, 4.9, 5.5)
    if fade1 > 0:
        k1 = ease_out(np_(t, 0.0, 1.6))
        k2 = ease_out(np_(t, 0.45, 2.1))
        py = 1170
        c.add(phone(lerp(-340, cx - 245, k1), py, k1 * 1.4))
        c.add(phone(lerp(W + 340, cx + 245, k2), py, k2 * 1.4))
        if t > 2.4:
            k = ease_out(np_(t, 2.4, 4.2))
            for i in range(int(11 * k)):
                c.add(circle_at(cx - 150 + i * 30, 872, 8, ACCENT, 0.9))
            if t > 3.5:
                a = clamp(np_(t, 3.5, 4.4))
                c.add(S.path("दूरी है,", 82, cx, 726, fill=INK_SOFT, opacity=a,
                             anchor="middle"))
                c.add(S.path("तो क्या हुआ", 82, cx, 836, fill=ACCENT,
                             opacity=a, anchor="middle"))
        if fade1 < 1:
            plate(c, 0, H, CREAM, (1 - fade1) * 0.95, pad=W)

    # ── shot 2: 17 tiles snap in, 4 x 5 ──
    tiles_alpha = 1 - np_(t, 9.0, 9.5)
    if t > 5.2 and tiles_alpha > 0:
        cols, tw, th, gap = 4, 156, 152, 18
        gx0 = cx - (cols * tw + (cols - 1) * gap) / 2
        gy0 = 760
        shown = lerp(0, 17, ease_out(np_(t, 5.3, 8.4)))
        slots = [(gx0 + col * (tw + gap), gy0 + r * (th + gap))
                 for r in range(5) for col in range(cols)][:17]
        for idx, (x, y) in enumerate(slots):
            k = clamp((shown - idx) * 0.9)
            if k <= 0:
                continue
            sc = clamp(ease_back(k, 2.4), 0, 1.15)
            tone = ["#FFD8E7", "#FFE9F1", "#FFC2DA", "#FFE4EE"][idx % 4]
            c.add(rect_at(x + tw / 2 - tw * sc / 2, y + th / 2 - th * sc / 2,
                          tw * sc, th * sc, tone, rx=32 * sc,
                          opacity=tiles_alpha))
            if k > 0.6:
                c.add(circle_at(x + tw / 2, y + th / 2,
                                22 * clamp((k - 0.6) * 2.4), ACCENT,
                                0.6 * tiles_alpha))

    # ── shot 3: kinetic count + name ──
    # The count lives ABOVE the grid, in the empty band between the kicker and
    # the first tile row. Inside the grid it collided with tiles on every pass.
    count_a = 1 - np_(t, 9.2, 9.8)
    if t > 6.8 and count_a > 0:
        band = ease_out(np_(t, 6.8, 7.6)) * count_a
        n_done = int(round(lerp(0, 17, ease_out(np_(t, 5.3, 8.4)))))
        c.add(S.path(str(n_done), 236, cx, 620, fill=ACCENT,
                     opacity=clamp(band), anchor="middle"))
        c.add(S.path("गेम्स", 46, cx, 700, fill=MUTED,
                     opacity=clamp(band), anchor="middle"))
    if t > 9.4:
        k = pop(t, 9.4, 0.6, 2.2)
        # full-bleed plate: the kinetic title has to own the frame, not share it
        plate(c, 900, 1300, CREAM, 0.99 * clamp(k * 2), pad=W)
        c.add(S.path("सत्रह गेम्स", 138, cx, 1110, INK_SOFT,
                     opacity=clamp(k * 1.5), anchor="middle"))
        for i in range(3):
            bk = clamp((k - i * 0.1) * 2)
            if bk > 0:
                c.add(rect_at(cx - 330, 1148 + i * 22, 660 * bk, 9, ACCENT,
                              rx=4, opacity=0.85 * tiles_alpha))
    # 10.9-12.9 · three of the real games, named
    for i, label in enumerate(["सच या झूठ", "डेयर", "ड्रॉ टुगेदर"]):
        k = pop(t, 10.3 + i * 0.38, 0.5)
        if k <= 0:
            continue
        bw = 300 * clamp(k, 0, 1.05)
        bx = cx - 335 + i * 335
        by = 1330
        c.add(rect_at(bx - bw / 2 + 8, by + 10, bw, 104, "#F3BCD2", rx=26,
                      opacity=0.55 * clamp(k)))
        c.add(rect_at(bx - bw / 2, by, bw, 104, "#FFFFFF", rx=26,
                      stroke=ACCENT, sw=5, opacity=clamp(k)))
        c.add(S.path(label, 34, bx, by + 66, fill=INK_SOFT,
                     opacity=clamp((k - 0.4) * 2), anchor="middle"))

    # ── shot 4: kinetic close ──
    if t > 12.8:
        plate(c, 0, H, CREAM, 0.97 * ease_out(np_(t, 12.8, 13.6)), pad=W)
    if t > 13.1:
        k = pop(t, 13.1, 0.7, 2.6)
        c.add(S.path("Between Us", 142, cx, CLOSE["mark"] + 20, INK_SOFT,
                     opacity=clamp(k * 1.4), anchor="middle", tracking=1.0))
        for i in range(3):
            bk = clamp((k - 0.15 - i * 0.1) * 2)
            if bk > 0:
                c.add(rect_at(cx - 360, CLOSE["mark"] + 66 + i * 22, 720 * bk, 8,
                              ACCENT, rx=4, opacity=0.85))
    if t > 14.4:
        c.add(S.path("सत्रह गेम्स, दो लोगों के लिए", 48, cx, CLOSE["tag"] + 6,
                     fill=MUTED, opacity=np_(t, 14.4, 15.2), anchor="middle"))
    caption(c, ["हार जाओ, हँसो, फिर खेलो।"], t, 15.2, size=50, fill=INK_SOFT,
            y=CLOSE["cap"] + 10)
    cta(c, t, 15.9)
    a = np_(t, 16.6, 17.3)
    if a > 0:
        c.add(S.path("दो लोग, एक ऐप।", 50, cx, CLOSE["foot"], fill=MUTED,
                     opacity=a * 0.9, anchor="middle"))
    return c


GRAIN = 0.40   # paper texture strength, applied once at encode time

FILMS = {1: (film1, 22.3), 2: (film2, 18.9), 3: (film3, 18.7), 4: (film4, 17.9)}


def render(n, still=None):
    fn, dur = FILMS[n]
    if still is not None:
        svg = fn(still).to_svg()
        sp = f"/tmp/f{n}_{still}.svg"
        os.makedirs("/tmp", exist_ok=True)
        open(sp, "w").write(svg)
        pp = os.path.join(OUT, f"still-f{n}-{still}s.png")
        render_frame(sp, pp)
        # stills get the same grain the encode applies, so review == final
        print(pp)
        return
    # Frames are batched: build N SVGs, rasterise them in-process with resvg,
    # then delete them and move on. Holding 1,000 SVGs would be ~50 MB of text.
    # NOT /tmp: it is a 992 MB tmpfs, already mostly full. `build/` is on the
    # 25 GB disk and is excluded from workspace snapshots by name.
    frames_dir = os.path.join(OUT, "build", f"frames{n}")
    import shutil
    shutil.rmtree(frames_dir, ignore_errors=True)
    os.makedirs(frames_dir, exist_ok=True)
    total = int(dur * FPS)
    batch = 90
    for start in range(0, total, batch):
        paths = []
        for i in range(start, min(start + batch, total)):
            sp = f"{frames_dir}/s{i:05d}.svg"
            open(sp, "w").write(fn(i / FPS).to_svg())
            paths.append(sp)
        render_frames_batch(paths)
        for sp in paths:
            os.remove(sp)
        print(f"  film{n}: {min(start + batch, total)}/{total}", flush=True)
    # bake the static paper plate into the frames, then a clean encode
    if GRAIN > 0:
        bake_grain([f"{frames_dir}/s{i:05d}.png" for i in range(total)], GRAIN)
    vo = os.path.join(OUT, "vo", f"film{n}-vo.mp3")
    out = os.path.join(OUT, "out", f"between-us-promo-{n}.mp4")
    os.makedirs(os.path.join(OUT, "out"), exist_ok=True)
    encode(f"{frames_dir}/s%05d.png", out,
           audio=vo if os.path.exists(vo) else None, duration=dur, grain=GRAIN)
    shutil.rmtree(frames_dir, ignore_errors=True)
    print("DONE", out)


if __name__ == "__main__":
    n = int(sys.argv[1])
    still = None
    if "--still" in sys.argv:
        still = float(sys.argv[sys.argv.index("--still") + 1])
    render(n, still)
