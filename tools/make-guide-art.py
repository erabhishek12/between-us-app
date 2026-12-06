# -*- coding: utf-8 -*-
"""make-guide-art.py — the tour illustrations.

WHY THESE ARE DRAWN, NOT AI-GENERATED
-------------------------------------
An image model cannot render legible text, cannot match the app's exact
colours, and cannot draw the app's actual screens. The first attempt gave
vague pink phones with no instructions on them at all.

These are composed with Pillow instead:
  - the app's real tokens from src/styles/tokens.css
  - the app's real fonts (Baloo 2, Nunito) converted from public/fonts/
  - the app's real screen layouts, drawn to scale
  - numbered step badges and readable labels in English AND Hindi

So every pixel is deliberate and the type is pixel-crisp.

Run:  python3 tools/make-guide-art.py
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

OUT = 'public/assets/guide'
F = '/tmp/fonts'
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- app tokens
PINK_50   = (255, 243, 247)
PINK_100  = (255, 228, 238)
PINK_200  = (252, 202, 213)
PINK_300  = (255, 179, 209)
PINK_500  = (255, 45, 120)
PINK_700  = (194, 24, 91)
LILAC     = (199, 155, 232)
CYAN      = (70, 184, 206)
SUNNY     = (255, 194, 75)
MINT      = (127, 209, 168)
INK       = (58, 31, 43)
INK_SOFT  = (122, 90, 102)
WHITE     = (255, 255, 255)
AMBER     = (255, 160, 0)

W, H = 1200, 900

_fc = {}
def font(name, size):
    k = (name, size)
    if k not in _fc:
        _fc[k] = ImageFont.truetype(f'{F}/{name}.ttf', size)
    return _fc[k]

def latin(size, bold=True):
    return font('baloo2-latin-800' if bold else 'baloo2-latin-600', size)

def deva(size, bold=True):
    return font('baloo2-devanagari-800' if bold else 'baloo2-devanagari-600', size)

def body(size, w=400):
    return font(f'nunito-latin-{w}', size)


# ---------------------------------------------------------------------------
# PRIMITIVES
# ---------------------------------------------------------------------------

# ---------------------------------------------------------------------------
# MIXED SCRIPT TEXT
# ---------------------------------------------------------------------------
# Baloo 2's latin and devanagari subsets are DISJOINT: the devanagari file has
# no A-Z at all. So a Hindi sentence containing an English UI word — "Join
# दबाओ", "Settings खोलो" — renders those letters as tofu boxes.
#
# Every Hindi string here is drawn run by run, choosing the font that
# actually has each character.
from fontTools.ttLib import TTFont as _TTF
_cmaps = {}

def _has(fname, ch):
    if fname not in _cmaps:
        _cmaps[fname] = set(_TTF(f'{F}/{fname}.ttf').getBestCmap())
    return ord(ch) in _cmaps[fname]


def _runs(text, dev, lat):
    """Split into (chunk, font_name) pairs by which font can draw them."""
    out, cur, curf = [], '', None
    for ch in text:
        f = dev if _has(dev, ch) else (lat if _has(lat, ch) else dev)
        if ch == ' ' and curf:
            f = curf
        if f != curf and cur:
            out.append((cur, curf))
            cur = ''
        cur += ch
        curf = f
    if cur:
        out.append((cur, curf))
    return out


def hi_text(d, xy, text, size, fill, dev='baloo2-devanagari-600', lat='baloo2-latin-600'):
    """Draw a Hindi line that may contain English words."""
    x, y = xy
    for chunk, fname in _runs(text, dev, lat):
        f = font(fname, size)
        d.text((x, y), chunk, font=f, fill=fill)
        x += d.textlength(chunk, font=f)
    return x - xy[0]


def hi_width(d, text, size, dev='baloo2-devanagari-600', lat='baloo2-latin-600'):
    return sum(d.textlength(c, font=font(fn, size)) for c, fn in _runs(text, dev, lat))


def hi_wrap(d, text, size, max_w, **kw):
    words, lines, cur = text.split(), [], ''
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if hi_width(d, t, size, **kw) <= max_w:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def rr(d, box, radius, fill=None, outline=None, width=2):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def soft_shadow(img, box, radius, blur=18, offset=(0, 8), alpha=52):
    """A real blurred shadow, composited. Gives the mockups depth."""
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    dd = ImageDraw.Draw(layer)
    b = [box[0] + offset[0], box[1] + offset[1], box[2] + offset[0], box[3] + offset[1]]
    dd.rounded_rectangle(b, radius=radius, fill=(194, 24, 91, alpha))
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))


def phone(img, x, y, w, h, screen=PINK_50):
    """A phone frame with a screen area. Returns the inner screen box."""
    d = ImageDraw.Draw(img)
    soft_shadow(img, (x, y, x + w, y + h), 34)
    rr(d, (x, y, x + w, y + h), 34, fill=WHITE, outline=(226, 176, 198), width=3)
    inner = (x + 9, y + 9, x + w - 9, y + h - 9)
    rr(d, inner, 27, fill=screen)
    # status bar
    rr(d, (x + 26, y + 24, x + 26 + 52, y + 32), 4, fill=(238, 185, 206))
    d.ellipse((x + w - 40, y + 22, x + w - 26, y + 36), fill=(238, 185, 206))
    return inner


def highlight(img, box, radius=14, step=None, pulse=True):
    """
    Amber ring marking the control to press, with a numbered badge.

    The badge sits on the ring's top-left corner so it never covers the
    control it is pointing at — an earlier version put it centred above and
    it hid the very thing being highlighted.
    """
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = box
    if pulse:
        rr(d, (x0 - 11, y0 - 11, x1 + 11, y1 + 11), radius + 11,
           outline=(255, 194, 75, 255), width=3)
    rr(d, (x0 - 5, y0 - 5, x1 + 5, y1 + 5), radius + 5, outline=AMBER, width=6)

    if step is not None:
        bx, by = x0 - 6, y0 - 6
        r = 26
        d.ellipse((bx - r, by - r, bx + r, by + r), fill=AMBER)
        d.ellipse((bx - r, by - r, bx + r, by + r), outline=WHITE, width=4)
        f = latin(30)
        t = str(step)
        tw = d.textlength(t, font=f)
        bb = f.getbbox(t)
        d.text((bx - tw / 2, by - bb[3] / 2 - 4), t, font=f, fill=WHITE)


def caption(img, x, y, en, hi, max_w=430, step=None):
    """A numbered instruction block: step badge, English, Hindi."""
    d = ImageDraw.Draw(img)
    cy = y

    if step is not None:
        r = 25
        d.ellipse((x, cy, x + r * 2, cy + r * 2), fill=PINK_500)
        f = latin(30)
        t = str(step)
        tw = d.textlength(t, font=f)
        d.text((x + r - tw / 2, cy + 8), t, font=f, fill=WHITE)
        tx = x + r * 2 + 20
        # The badge indents the text, so the wrap width must shrink by the
        # same amount or lines overrun the canvas edge.
        max_w -= (tx - x)
    else:
        tx = x

    # Never let a line reach the canvas edge.
    max_w = min(max_w, W - tx - 54)

    fe = latin(38)
    for line in wrap(d, en, fe, max_w):
        d.text((tx, cy), line, font=fe, fill=INK)
        cy += 46
    cy += 6

    for line in hi_wrap(d, hi, 31, max_w):
        hi_text(d, (tx, cy), line, 31, PINK_700)
        cy += 44
    return cy


def wrap(d, text, f, max_w):
    words, lines, cur = text.split(), [], ''
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if d.textlength(t, font=f) <= max_w:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def canvas():
    img = Image.new('RGBA', (W, H), (255, 248, 251, 255))
    d = ImageDraw.Draw(img)
    # A soft wash so the card is not a flat slab.
    g = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(g)
    gd.ellipse((-260, -320, 620, 420), fill=(255, 228, 238, 150))
    gd.ellipse((W - 520, H - 460, W + 260, H + 240), fill=(199, 155, 232, 70))
    img.alpha_composite(g.filter(ImageFilter.GaussianBlur(130)))
    return img, d


def title(d, text_en, text_hi):
    d.text((60, 46), text_en, font=latin(52), fill=INK)
    hi_text(d, (60, 108), text_hi, 40, PINK_700,
            dev='baloo2-devanagari-800', lat='baloo2-latin-800')


def save(img, name):
    img.convert('RGB').save(f'{OUT}/{name}.webp', 'WEBP', quality=90, method=6)
    kb = os.path.getsize(f'{OUT}/{name}.webp') // 1024
    print(f'  {name}.webp  {W}x{H}  {kb} KB')


# ===========================================================================
# 1. LONG DISTANCE
# ===========================================================================
def g_longdistance():
    img, d = canvas()
    title(d, 'Play from two phones', 'दो फ़ोन से खेलो')

    # --- left phone: host picks a game and gets a code
    s = phone(img, 74, 205, 250, 470)
    d.text((s[0] + 22, s[1] + 44), 'Your phone', font=body(24, 700), fill=INK_SOFT)
    for i in range(3):
        yy = s[1] + 84 + i * 62
        rr(d, (s[0] + 20, yy, s[2] - 20, yy + 50), 14,
           fill=WHITE if i else PINK_500, outline=None if i == 0 else PINK_200, width=2)
        rr(d, (s[0] + 34, yy + 20, s[0] + 34 + (74 if i == 0 else 60), yy + 30), 5,
           fill=(255, 255, 255, 220) if i == 0 else PINK_200)
    # the code chip
    code_box = (s[0] + 20, s[1] + 290, s[2] - 20, s[1] + 356)
    rr(d, code_box, 16, fill=PINK_100, outline=PINK_300, width=3)
    fc = latin(40)
    d.text((s[0] + 46, s[1] + 302), 'K7M2QX', font=fc, fill=PINK_700)
    highlight(img, code_box, 16, step=1)

    # --- right phone: guest types only the code
    s2 = phone(img, 480, 205, 250, 470)
    d.text((s2[0] + 22, s2[1] + 44), "Partner's phone", font=body(24, 700), fill=INK_SOFT)
    entry = (s2[0] + 20, s2[1] + 96, s2[2] - 20, s2[1] + 162)
    rr(d, entry, 16, fill=WHITE, outline=PINK_300, width=3)
    for i in range(6):
        bx = s2[0] + 36 + i * 30
        rr(d, (bx, s2[1] + 116, bx + 20, s2[1] + 144), 5, fill=PINK_700 if i < 6 else PINK_200)
    highlight(img, entry, 16, step=2)
    join = (s2[0] + 20, s2[1] + 196, s2[2] - 20, s2[1] + 252)
    rr(d, join, 28, fill=PINK_500)
    fj = latin(30)
    tw = d.textlength('Join', font=fj)
    d.text((s2[0] + (250 - 18 - tw) / 2, s2[1] + 208), 'Join', font=fj, fill=WHITE)
    highlight(img, join, 28, step=3)

    # connector between the two phones
    for i in range(9):
        cx = 348 + i * 15
        d.ellipse((cx, 430, cx + 7, 437), fill=PINK_300)

    # instructions on the right
    # 760 and a wider column: at x=780/400 the Hindi wrapped to two lines
    # and the third caption ran past the bottom edge.
    y = 210
    y = caption(img, 760, y, 'One picks a game, gets a code.',
                'एक जन खेल चुनता है, कोड मिलता है।', 420, 1) + 30
    y = caption(img, 760, y, 'The other types that code.',
                'दूसरा वही कोड डालता है।', 420, 2) + 30
    caption(img, 760, y, 'Tap Join. Same game, both phones.',
            'Join दबाओ। दोनों पर वही खेल।', 420, 3)

    save(img, 'g-longdistance')


# ===========================================================================
# 2. PROFILE
# ===========================================================================
def g_profile():
    img, d = canvas()
    title(d, 'Set up your profile', 'अपनी प्रोफ़ाइल बनाओ')

    s = phone(img, 90, 205, 300, 500)
    # avatar with a camera badge
    cx, cy = (s[0] + s[2]) // 2, s[1] + 118
    d.ellipse((cx - 62, cy - 62, cx + 62, cy + 62), fill=PINK_100, outline=PINK_300, width=4)
    d.ellipse((cx - 26, cy - 34, cx + 26, cy + 16), fill=PINK_300)
    d.ellipse((cx - 40, cy + 10, cx + 40, cy + 80), fill=PINK_300)
    badge = (cx + 30, cy + 28, cx + 78, cy + 76)
    d.ellipse(badge, fill=PINK_500, outline=WHITE, width=4)
    rr(d, (cx + 42, cy + 44, cx + 66, cy + 62), 5, fill=WHITE)
    highlight(img, (cx - 66, cy - 66, cx + 82, cy + 80), 74, step=1)

    # name field
    name = (s[0] + 26, s[1] + 226, s[2] - 26, s[1] + 288)
    rr(d, name, 16, fill=WHITE, outline=PINK_300, width=3)
    d.text((s[0] + 44, s[1] + 244), 'Your name', font=body(26), fill=INK_SOFT)
    highlight(img, name, 16, step=2)

    # avatar choices
    d.text((s[0] + 26, s[1] + 316), 'or pick one', font=body(22, 700), fill=INK_SOFT)
    for i in range(4):
        ax = s[0] + 30 + i * 66
        ay = s[1] + 352
        on = i == 1
        d.ellipse((ax, ay, ax + 52, ay + 52),
                  fill=[PINK_200, LILAC, MINT, SUNNY][i],
                  outline=PINK_500 if on else WHITE, width=4 if on else 3)

    y = 230
    y = caption(img, 470, y, 'Tap the picture to upload your own photo.',
                'अपनी फ़ोटो लगाने के लिए तस्वीर दबाओ।', 640, 1) + 30
    y = caption(img, 470, y, 'Type the name your partner will see.',
                'वो नाम लिखो जो पार्टनर को दिखेगा।', 640, 2) + 30
    caption(img, 470, y, 'No photo? Choose one of the built-in avatars.',
            'फ़ोटो नहीं? दिए हुए अवतार में से एक चुन लो।', 640, 3)

    save(img, 'g-profile')


# ===========================================================================
# 3. TOGETHER DATE
# ===========================================================================
def g_date():
    img, d = canvas()
    title(d, 'Your date, on every phone', 'तुम्हारी तारीख़, हर फ़ोन पर')

    s = phone(img, 90, 210, 300, 490)
    # Inset by 34, not 24: the highlight ring adds 11px on each side and was
    # spilling outside the phone frame.
    cal = (s[0] + 34, s[1] + 46, s[2] - 34, s[1] + 262)
    rr(d, cal, 18, fill=WHITE, outline=PINK_200, width=3)
    rr(d, (cal[0], cal[1], cal[2], cal[1] + 44), 18, fill=PINK_500)
    d.rectangle((cal[0], cal[1] + 30, cal[2], cal[1] + 44), fill=PINK_500)
    for r_ in range(4):
        for c in range(7):
            dx = cal[0] + 22 + c * 30
            dy = cal[1] + 66 + r_ * 42
            marked = (r_ == 2 and c == 3)
            if marked:
                d.ellipse((dx - 5, dy - 5, dx + 21, dy + 21), fill=PINK_500)
            else:
                d.ellipse((dx, dy, dx + 16, dy + 16), fill=PINK_200)
    highlight(img, cal, 18, step=1)

    save_btn = (s[0] + 24, s[1] + 300, s[2] - 24, s[1] + 358)
    rr(d, save_btn, 29, fill=PINK_500)
    fs = latin(30)
    tw = d.textlength('Save', font=fs)
    d.text((s[0] + (300 - 18 - tw) / 2, s[1] + 312), 'Save', font=fs, fill=WHITE)
    highlight(img, save_btn, 29, step=2)

    # small partner phone showing the same date
    p2 = phone(img, 470, 400, 180, 300)
    d.text((p2[0] + 16, p2[1] + 40), "Partner", font=body(20, 700), fill=INK_SOFT)
    rr(d, (p2[0] + 16, p2[1] + 74, p2[2] - 16, p2[1] + 150), 14, fill=PINK_100)
    fd = latin(40)
    d.text((p2[0] + 34, p2[1] + 90), '365', font=fd, fill=PINK_700)
    d.text((p2[0] + 34, p2[1] + 134), 'days', font=body(19), fill=INK_SOFT)
    for i in range(4):
        ax = 404 + i * 16
        d.ellipse((ax, 540, ax + 7, 547), fill=PINK_300)

    y = 210
    y = caption(img, 700, y, 'Pick the day you got together.',
                'जिस दिन साथ हुए, वो दिन चुनो।', 470, 1) + 24
    y = caption(img, 700, y, 'Tap Save. It saves to your account, not the phone.',
                'Save दबाओ। ये अकाउंट में सेव होती है।', 470, 2) + 24
    caption(img, 700, y, 'Both of you see it, on any device.',
            'दोनों को दिखेगी, किसी भी डिवाइस पर।', 470, 3)

    save(img, 'g-date')


# ===========================================================================
# 4. REACTIONS AND MESSAGES
# ===========================================================================
def g_reactions():
    img, d = canvas()
    title(d, 'React while you play', 'खेलते-खेलते जवाब दो')

    s = phone(img, 90, 205, 290, 500)
    # a game card in progress
    rr(d, (s[0] + 22, s[1] + 46, s[2] - 22, s[1] + 210), 16, fill=WHITE, outline=PINK_200, width=3)
    for i in range(3):
        rr(d, (s[0] + 40, s[1] + 80 + i * 30, s[2] - 40 - i * 26, s[1] + 92 + i * 30), 6, fill=PINK_200)

    # incoming bubble
    bub = (s[0] + 22, s[1] + 240, s[0] + 200, s[1] + 296)
    rr(d, bub, 18, fill=WHITE, outline=PINK_200, width=2)
    d.text((s[0] + 40, s[1] + 256), 'your turn', font=body(24), fill=INK)

    # the dock
    f1 = (s[2] - 130, s[1] + 380, s[2] - 78, s[1] + 432)
    f2 = (s[2] - 68, s[1] + 380, s[2] - 16, s[1] + 432)
    for box, col in ((f1, PINK_500), (f2, LILAC)):
        d.ellipse(box, fill=WHITE, outline=PINK_200, width=3)
        ccx, ccy = (box[0] + box[2]) // 2, (box[1] + box[3]) // 2
        if col == PINK_500:
            d.ellipse((ccx - 12, ccy - 12, ccx + 12, ccy + 12), fill=PINK_500)
        else:
            rr(d, (ccx - 13, ccy - 10, ccx + 13, ccy + 8), 5, fill=LILAC)
    highlight(img, (f1[0] - 6, f1[1] - 6, f2[2] + 6, f2[3] + 6), 32, step=1)

    # stickers flying to the partner phone
    p2 = phone(img, 470, 330, 170, 290)
    b2 = (p2[0] + 14, p2[1] + 60, p2[2] - 14, p2[1] + 112)
    rr(d, b2, 16, fill=PINK_500)
    d.text((p2[0] + 30, p2[1] + 74), 'miss you', font=body(20), fill=WHITE)
    for i, (dx, dy, r_, col) in enumerate([(400, 300, 20, PINK_500), (432, 262, 15, LILAC),
                                            (460, 240, 11, SUNNY)]):
        d.ellipse((dx, dy, dx + r_ * 2, dy + r_ * 2), fill=col)

    y = 205
    y = caption(img, 700, y, 'Two buttons sit at the bottom right.',
                'नीचे दाईं तरफ़ दो बटन हैं।', 470, 1) + 24
    y = caption(img, 700, y, 'Left sends a sticker, right a message.',
                'बायाँ स्टिकर, दायाँ संदेश।', 470, 2) + 24
    caption(img, 700, y, 'Your partner sees it straight away.',
            'पार्टनर को तुरंत दिख जाता है।', 470, 3)

    save(img, 'g-reactions')


# ===========================================================================
# 5. SOUND AND MUSIC
# ===========================================================================
def g_sound():
    img, d = canvas()
    title(d, 'Sound and music', 'आवाज़ और संगीत')

    s = phone(img, 90, 210, 300, 470)
    d.text((s[0] + 26, s[1] + 44), 'Settings', font=latin(32), fill=INK)

    rows = [('Music', True), ('Sound effects', True), ('Vibration', False)]
    boxes = []
    for i, (label, on) in enumerate(rows):
        ry = s[1] + 100 + i * 88
        box = (s[0] + 22, ry, s[2] - 22, ry + 68)
        rr(d, box, 16, fill=WHITE, outline=PINK_200, width=3)
        d.text((s[0] + 42, ry + 22), label, font=body(24, 600), fill=INK)
        tx1 = s[2] - 96
        rr(d, (tx1, ry + 20, tx1 + 58, ry + 52), 16, fill=PINK_500 if on else (214, 205, 210))
        knob = tx1 + 32 if on else tx1 + 4
        d.ellipse((knob, ry + 24, knob + 24, ry + 48), fill=WHITE)
        boxes.append(box)

    highlight(img, boxes[0], 16, step=1)

    y = 245
    y = caption(img, 500, y, 'Music and sound are on when you start.',
                'शुरू में म्यूज़िक और साउंड चालू रहते हैं।', 620, 1) + 30
    y = caption(img, 500, y, 'Open Settings and tap a switch to turn it off.',
                'Settings खोलो और स्विच दबाकर बंद कर दो।', 620, 2) + 30
    caption(img, 500, y, 'Handy for a quiet round late at night.',
            'रात में चुपचाप खेलना हो तो काम आता है।', 620, 3)

    save(img, 'g-sound')


if __name__ == '__main__':
    print('\nBuilding guide art...\n')
    g_longdistance()
    g_profile()
    g_date()
    g_reactions()
    g_sound()
    print('\nDone.\n')
