#!/usr/bin/env python3
"""
make_android_icons.py — generate every Android icon and splash asset from the
project's own artwork.

Reproducible on purpose: change public/assets/ui/mark.png and re-run this, and
all 30-odd density variants regenerate consistently. Hand-made density folders
always drift.

What it produces (Phase 4.3 of the conversion spec):

  mipmap-*/ic_launcher.png               legacy launcher icon
  mipmap-*/ic_launcher_round.png         legacy round variant (pre-Android 8)
  mipmap-*/ic_launcher_foreground.png    adaptive foreground (108dp canvas)
  mipmap-*/ic_launcher_monochrome.png    Android 13+ themed icon silhouette
  mipmap-anydpi-v26/*.xml               adaptive-icon manifests
  values/ic_launcher_background.xml     the background colour
  drawable*/splash.png                   light splash, all densities/orientations
  drawable-night*/splash.png             dark splash

Colours come from tokens.css so the splash cannot drift from the app:
  light background  #FFE9F1   (--surface-top)
  dark background   #1A1017   (--surface-top, dark)
"""
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'android/app/src/main/res')
MARK = os.path.join(ROOT, 'public/assets/ui/mark.png')

LIGHT = (255, 233, 241)   # --surface-top
DARK = (26, 16, 23)       # --surface-top dark
ACCENT = (255, 45, 120)   # --pink-500

# density -> scale factor (mdpi = 1x)
DENSITIES = {
    'mdpi': 1.0, 'hdpi': 1.5, 'xhdpi': 2.0, 'xxhdpi': 3.0, 'xxxhdpi': 4.0,
}

# Icon sizes in dp
LEGACY_ICON_DP = 48      # launcher icon
ADAPTIVE_DP = 108        # adaptive icon canvas
SAFE_ZONE = 66 / 108     # the part of an adaptive icon that is never cropped


def load_mark():
    im = Image.open(MARK).convert('RGBA')
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def fit(im, box_w, box_h):
    """Scale to fit inside a box, preserving aspect."""
    w, h = im.size
    s = min(box_w / w, box_h / h)
    return im.resize((max(1, int(w * s)), max(1, int(h * s))), Image.LANCZOS)


def gradient(size, top, bottom):
    """Vertical gradient — the app's own background shape, flattened."""
    g = Image.new('RGB', (1, size), top)
    px = g.load()
    for y in range(size):
        t = y / max(1, size - 1)
        px[0, y] = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
    return g.resize((size, size), Image.BILINEAR)


def centred(canvas_px, mark, coverage):
    """Place `mark` centred on a square canvas, scaled to `coverage` of width."""
    canvas = Image.new('RGBA', (canvas_px, canvas_px), (0, 0, 0, 0))
    target = int(canvas_px * coverage)
    m = fit(mark, target, target)
    canvas.paste(m, ((canvas_px - m.width) // 2, (canvas_px - m.height) // 2), m)
    return canvas


def heart_path(size):
    """A crisp heart silhouette on a transparent square canvas.

    Drawn from two circles and a triangle rather than a font glyph, so it is
    identical on every machine and needs no font file.
    """
    n = int(size)
    S = 4096  # supersample, then downscale: smooth edges at 24dp
    im = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(im)
    r = S * 0.26
    cy = S * 0.34
    d.ellipse((S * 0.5 - 2 * r + S * 0.02, cy - r, S * 0.5 + S * 0.02, cy + r), fill=255)
    d.ellipse((S * 0.5 - S * 0.02, cy - r, S * 0.5 + 2 * r - S * 0.02, cy + r), fill=255)
    d.polygon(
        [
            (S * 0.5 - 2 * r + S * 0.02 + r * 0.08, cy + r * 0.55),
            (S * 0.5 + 2 * r - S * 0.02 - r * 0.08, cy + r * 0.55),
            (S * 0.5, S * 0.90),
        ],
        fill=255,
    )
    im = im.resize((n, n), Image.LANCZOS)
    out = Image.new('RGBA', (n, n), (255, 255, 255, 0))
    out.putalpha(im)
    return out


def ensure(path):
    os.makedirs(path, exist_ok=True)


def main():
    mark = load_mark()
    print('source mark:', mark.size)

    # ---------------------------------------------------------- launcher icons
    for d, f in DENSITIES.items():
        px = int(LEGACY_ICON_DP * f)
        folder = os.path.join(RES, f'mipmap-{d}')
        ensure(folder)

        # Legacy square icon: soft pink gradient ground + the mark.
        bg = gradient(px, (255, 246, 249), (255, 216, 231)).convert('RGBA')
        icon = centred(px, mark, 0.86)
        bg.alpha_composite(icon)
        bg.convert('RGB').save(os.path.join(folder, 'ic_launcher.png'))

        # Legacy round icon: same art, circular mask.
        round_bg = gradient(px, (255, 246, 249), (255, 216, 231)).convert('RGBA')
        round_bg.alpha_composite(centred(px, mark, 0.78))
        mask = Image.new('L', (px, px), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, px - 1, px - 1), fill=255)
        out = Image.new('RGBA', (px, px), (0, 0, 0, 0))
        out.paste(round_bg, (0, 0), mask)
        out.save(os.path.join(folder, 'ic_launcher_round.png'))

        # Adaptive foreground: transparent, art inside the 66/108 safe zone.
        apx = int(ADAPTIVE_DP * f)
        centred(apx, mark, SAFE_ZONE * 0.98).save(
            os.path.join(folder, 'ic_launcher_foreground.png'))

        # Adaptive monochrome (Android 13+ themed icons).
        #
        # NOT a silhouette of the couple artwork: at 24dp that reads as an
        # anonymous blob. A heart is the one shape that still says what this
        # app is when the launcher has recoloured it to a single flat tint.
        mono = Image.new('RGBA', (apx, apx), (0, 0, 0, 0))
        heart = heart_path(apx * SAFE_ZONE * 0.92)
        mono.alpha_composite(heart, ((apx - heart.width) // 2, (apx - heart.height) // 2))
        mono.save(os.path.join(folder, 'ic_launcher_monochrome.png'))

        print('  mipmap-%s: %dpx legacy, %dpx adaptive' % (d, px, apx))

    # ------------------------------------------------- adaptive icon manifests
    anydpi = os.path.join(RES, 'mipmap-anydpi-v26')
    ensure(anydpi)
    adaptive = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome" />
</adaptive-icon>
'''
    for name in ('ic_launcher.xml', 'ic_launcher_round.xml'):
        with open(os.path.join(anydpi, name), 'w') as f:
            f.write(adaptive)
    print('  mipmap-anydpi-v26: adaptive-icon manifests + monochrome')

    # Background: a soft pink gradient, drawn as a vector so it is crisp at any
    # density and costs no image bytes.
    with open(os.path.join(RES, 'values/ic_launcher_background.xml'), 'w') as f:
        f.write('''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Matches the app's tile tint, not the status-bar colour: the icon sits
         next to other apps on a launcher, not under a status bar. -->
    <color name="ic_launcher_background">#FFF6F9</color>
</resources>
''')

    # ---------------------------------------------------------------- splash
    # One square source at 2732px (the largest common device resolution) with
    # the mark centred at a modest coverage, so CENTER_CROP behaves the same on
    # a 5" phone and a 7" tablet.
    def splash(bg_rgb, out_paths):
        size = 2732
        canvas = Image.new('RGB', (size, size), bg_rgb)
        art = centred(size, mark, 0.20)
        canvas.paste(art, (0, 0), art)
        for p in out_paths:
            ensure(os.path.dirname(p))
            canvas.save(p, 'PNG', optimize=True)

    light_targets = [os.path.join(RES, 'drawable/splash.png')]
    dark_targets = [os.path.join(RES, 'drawable-night/splash.png')]
    for d in DENSITIES:
        for orient in ('port', 'land'):
            # Android qualifier ORDER is fixed: orientation comes BEFORE
            # ui-mode, and density last. `drawable-night-land-mdpi` is
            # rejected by aapt2 as an invalid directory name; the correct
            # spelling is `drawable-land-night-mdpi`.
            light_targets.append(os.path.join(RES, f'drawable-{orient}-{d}/splash.png'))
            dark_targets.append(os.path.join(RES, f'drawable-{orient}-night-{d}/splash.png'))

    splash(LIGHT, light_targets)
    splash(DARK, dark_targets)
    print('  splash: %d light + %d dark variants' % (len(light_targets), len(dark_targets)))

    # The 2732px master is heavy; downscale the per-density copies so the APK
    # does not carry 26 copies at full resolution (that alone was ~30 MB).
    for p in light_targets[1:] + dark_targets[1:]:
        d = next((k for k in DENSITIES if f'-{k}/' in p), 'xhdpi')
        target = int(2732 * DENSITIES[d] / 4.0)  # xxxhdpi -> 2732
        im = Image.open(p)
        if im.width > target:
            im.resize((target, target), Image.LANCZOS).save(p, 'PNG', optimize=True)

    total = 0
    for dirpath, _, files in os.walk(RES):
        for fn in files:
            if fn.endswith(('.png', '.webp')):
                total += os.path.getsize(os.path.join(dirpath, fn))
    print('  res image bytes: %.1f MB' % (total / 1048576))


if __name__ == '__main__':
    main()
