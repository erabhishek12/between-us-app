#!/usr/bin/env python3
"""
towebp.py — Convert System B illustrations (key art, login hero, cards) to WebP.

Per ASSET-GENERATION-GUIDE.md section 4:
  - convert PNG -> WebP quality 88
  - key art / cards must be exactly 1024 x 1536 (2:3 portrait)
  - delete the source PNG afterwards (use --keep to override)

Usage:
    python tools/towebp.py raw/key-*.png -o public/assets/keyart --size 1024x1536
    python tools/towebp.py raw/hero.png  -o public/assets/ui     --size 1024x1536 --keep

Requires: pillow      ->  pip install pillow
"""
import argparse
import os
import sys

try:
    from PIL import Image
except ImportError:
    sys.exit("Install dependencies first:  pip install pillow")

QUALITY = 88


def parse_size(text: str):
    if not text:
        return None
    try:
        w, h = text.lower().split("x")
        return int(w), int(h)
    except Exception:
        sys.exit(f"Bad --size '{text}'. Use WIDTHxHEIGHT, e.g. 1024x1536")


def fit_cover(img: Image.Image, size):
    """Resize + centre-crop to exactly `size` without distorting."""
    tw, th = size
    scale = max(tw / img.width, th / img.height)
    nw, nh = round(img.width * scale), round(img.height * scale)
    img = img.resize((nw, nh), Image.LANCZOS)
    left, top = (nw - tw) // 2, (nh - th) // 2
    return img.crop((left, top, left + tw, top + th))


def convert(path: str, outdir: str, size, keep: bool) -> str:
    img = Image.open(path).convert("RGB")
    original = img.size

    if size and img.size != size:
        img = fit_cover(img, size)

    os.makedirs(outdir, exist_ok=True)
    dest = os.path.join(outdir, os.path.splitext(os.path.basename(path))[0] + ".webp")
    img.save(dest, "WEBP", quality=QUALITY, method=6)

    kb = os.path.getsize(dest) / 1024
    note = "" if original == img.size else f" (was {original[0]}x{original[1]})"
    print(f"  {os.path.basename(path):<24} -> {os.path.basename(dest):<24} "
          f"{img.width}x{img.height}  {kb:6.1f} KB{note}")

    if not keep:
        os.remove(path)
    return dest


def main():
    ap = argparse.ArgumentParser(description="Convert illustrations to WebP q88")
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("-o", "--outdir", default="out")
    ap.add_argument("--size", default="1024x1536",
                    help="exact output size, or 'none' to keep original")
    ap.add_argument("--keep", action="store_true", help="do not delete source PNGs")
    args = ap.parse_args()

    size = None if args.size.lower() == "none" else parse_size(args.size)
    print(f"Converting {len(args.inputs)} file(s) to WebP q{QUALITY}")
    for path in args.inputs:
        convert(path, args.outdir, size, args.keep)
    print("Done." + ("" if args.keep else "  Source PNGs deleted."))


if __name__ == "__main__":
    main()
