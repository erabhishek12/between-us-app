"""Build the graphic showcase boards.

Two boards, both made from pixels captured out of the running app (screens/
and anim/), so the marketing view can never drift from the product:

  showcase-all-games.png   11 real screens, tilted in a grid, one board
  showcase-hero.png        a single 1440x810 hero frame built for a README

Run after capture_media.py + anim.py.
"""
import glob
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

BASE = "/home/user/between-us-repo/docs/media"
SHOTS = f"{BASE}/screens"
OUT = f"{BASE}"
FONT = "/home/user/couple-game/promo2/assets/Baloo2-full.ttf"

PINK = (255, 45, 120)
PINK_DEEP = (226, 36, 106)
INK = (58, 31, 43)
CREAM = (255, 233, 241)

# only screens that carry content in a fresh install — the empty states of
# Notes/Memories/Chat would make the board look broken
TILES = [
    ("01-home.png", "Home"),
    ("02-library.png", "The library"),
    ("12-tic-tac-toe-playing.png", "Tic-Tac-Toe"),
    ("10-game-dots-and-boxes.png", "Dots and Boxes"),
    ("11-game-between-us.png", "The card deck"),
    ("07-settings.png", "Settings"),
    ("08-join.png", "Join with a code"),
    ("09-game-catch-the-feels.png", "Catch the Feels"),
]


def font(size, bold_hack=0):
    try:
        return ImageFont.truetype(FONT, size)
    except Exception:
        return ImageFont.load_default()


def backdrop(w, h):
    """The app's own ground: warm pink, a soft radial glow up top."""
    img = Image.new("RGB", (w, h), (255, 245, 248))
    glow = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(glow)
    d.ellipse([-w * 0.25, -h * 0.55, w * 1.25, h * 0.85], fill=70)
    glow = glow.filter(ImageFilter.GaussianBlur(w // 12))
    img.paste(Image.new("RGB", (w, h), (255, 255, 255)), (0, 0), glow)
    return img


def rounded(im, radius):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1],
                                           radius=radius, fill=255)
    out = im.convert("RGBA")
    out.putalpha(mask)
    return out


def shadow(im, blur=28, alpha=70):
    pad = blur * 2
    sh = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0))
    tint = Image.new("RGBA", im.size, (196, 60, 106, alpha))
    tint.putalpha(im.split()[-1].point(lambda a: a * alpha // 255))
    sh.paste(tint, (pad, pad), tint)
    return sh.filter(ImageFilter.GaussianBlur(blur))


def showcase_all_games(cols=4, tile_w=340, gap=40, pad=64, header_h=150, cap_h=56):
    tiles = []
    for name, label in TILES:
        p = f"{SHOTS}/{name}"
        if not os.path.exists(p):
            continue
        im = Image.open(p).convert("RGB")
        h = round(im.height * tile_w / im.width)
        tiles.append((im.resize((tile_w, h), Image.LANCZOS), label))
    if not tiles:
        raise SystemExit("no screenshots captured yet")

    rows = [tiles[i:i + cols] for i in range(0, len(tiles), cols)]
    # every row is as tall as its tallest screenshot, plus the caption strip
    row_heights = [max(t[0].height for t in r) + cap_h for r in rows]
    W = pad * 2 + cols * tile_w + (cols - 1) * gap
    H = pad * 2 + header_h + sum(row_heights) + (len(rows) - 1) * gap
    canvas = backdrop(W, H)
    d = ImageDraw.Draw(canvas)

    title_f, tsize = fit_font(d, "Between Us", 64, W - pad * 2 - 420)
    d.text((pad, pad - 10), "Between Us", font=title_f, fill=PINK_DEEP)
    d.text((pad + d.textlength("Between Us", font=title_f) + 26, pad + 22),
           "a private little world for two", font=font(30), fill=(138, 108, 118))

    y = pad + header_h
    for r, row in enumerate(rows):
        for c, (im, label) in enumerate(row):
            x = pad + c * (tile_w + gap)
            card = rounded(im, 20)
            sh = shadow(card, blur=26, alpha=62)
            canvas.paste(sh, (x - 52, y - 52), sh)
            canvas.paste(card, (x, y), card)
            d.rounded_rectangle([x, y, x + im.width, y + im.height], radius=20,
                                outline=(255, 214, 229), width=2)
            d.text((x + 4, y + im.height + 16), label, font=font(28), fill=INK)
        y += row_heights[r] + gap

    out = f"{OUT}/showcase-all-games.png"
    canvas.save(out, optimize=True)
    print(f"{os.path.basename(out)}: {W}x{H}, {os.path.getsize(out)/1024:.0f} KB")


# ─────────────────────────────────── hero: one big frame ──────────────────────
def wrap(d, text, f, max_w):
    """Greedy wrap by measured width, so nothing overruns its column."""
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if d.textlength(trial, font=f) <= max_w:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def fit_font(d, text, size, max_w, floor=24):
    """Shrink until the line fits."""
    while size > floor:
        f = font(size)
        if d.textlength(text, font=f) <= max_w:
            return f, size
        size -= 2
    return font(floor), floor


def showcase_hero():
    W, H = 1440, 810
    canvas = backdrop(W, H)
    d = ImageDraw.Draw(canvas)

    # the artwork owns the right half; text may never cross this line
    card_w = 700
    card_x = W - card_w - 52
    text_w = card_x - 88 - 40

    title_f, tsize = fit_font(d, "Between Us", 96, text_w)
    d.text((88, 138), "Between Us", font=title_f, fill=PINK_DEEP)

    body = font(34)
    y = 138 + tsize + 34
    for line in wrap(d, "17 games, notes, chat and memories — one private place for the two of you.",
                     body, text_w):
        d.text((90, y), line, font=body, fill=INK)
        y += 46

    y += 26
    for line in ("Windows · Android · Web", "Works offline", "No ads. No tracking."):
        d.ellipse([92, y + 10, 112, y + 30], fill=PINK)
        d.text((128, y), line, font=font(28), fill=(138, 108, 118))
        y += 52

    # right: the Games screen, tilted just enough to read as a photograph
    shot = Image.open(f"{SHOTS}/02-library.png").convert("RGB")
    shot = shot.resize((card_w, round(card_w * shot.height / shot.width)), Image.LANCZOS)
    card = rounded(shot, 24).rotate(-3.0, expand=True, resample=Image.BICUBIC)
    sh = shadow(card, blur=30, alpha=75)
    x, y0 = card_x, (H - card.height) // 2
    canvas.paste(sh, (x - 60, y0 - 60), sh)
    canvas.paste(card, (x, y0), card)

    out = f"{OUT}/showcase-hero.png"
    canvas.save(out, optimize=True)
    print(f"{os.path.basename(out)}: {W}x{H}, {os.path.getsize(out)/1024:.0f} KB")


if __name__ == "__main__":
    showcase_all_games()
    showcase_hero()
