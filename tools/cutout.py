#!/usr/bin/env python3
"""
cutout.py — White-to-alpha cutout for Candy Sticker (System A) assets.

Implements ASSET-GENERATION-GUIDE.md section 4 exactly:
  1. Background mask: min(r,g,b) > 232 AND (max-min) < 18  -> alpha 0
  2. Feather pass:    min(r,g,b) > 205 AND (max-min) < 26  -> alpha 150
  3. Trim to bounding box of alpha > 12, pad 6px
  4. Resize LANCZOS, centre on a square transparent canvas

Flood-fill from the border is used so that white *inside* the subject
(specular highlights, white pointer arrows, cream card faces) is preserved.

Usage:
    python tools/cutout.py assets-raw/mark.png            -o out/ -s 512
    python tools/cutout.py assets-raw/ic-*.png            -o out/ -s 256
    python tools/cutout.py assets-raw/rx-*.png            -o out/ -s 192

Requires: pillow numpy      ->  pip install pillow numpy
"""
import argparse
import os
import sys
from collections import deque

try:
    import numpy as np
    from PIL import Image
except ImportError:
    sys.exit("Install dependencies first:  pip install pillow numpy")


BG_MIN_LEVEL = 232      # step 1 threshold
BG_MAX_CHROMA = 18
FEATHER_LEVEL = 205     # step 2 threshold
FEATHER_CHROMA = 26
FEATHER_ALPHA = 150
TRIM_ALPHA = 12
PAD = 6


def build_masks(rgb: np.ndarray):
    """Return (hard_bg, soft_bg) boolean masks from an HxWx3 uint8 array."""
    mn = rgb.min(axis=2).astype(np.int16)
    mx = rgb.max(axis=2).astype(np.int16)
    chroma = mx - mn
    hard = (mn > BG_MIN_LEVEL) & (chroma < BG_MAX_CHROMA)
    soft = (mn > FEATHER_LEVEL) & (chroma < FEATHER_CHROMA)
    return hard, soft


def flood_from_border(mask: np.ndarray) -> np.ndarray:
    """
    Keep only the region of `mask` connected to the image border.
    This protects white highlights and white shapes inside the subject.
    """
    h, w = mask.shape
    out = np.zeros_like(mask)
    q = deque()

    for x in range(w):
        for y in (0, h - 1):
            if mask[y, x] and not out[y, x]:
                out[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if mask[y, x] and not out[y, x]:
                out[y, x] = True
                q.append((y, x))

    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not out[ny, nx]:
                out[ny, nx] = True
                q.append((ny, nx))
    return out


def cutout(path: str, size: int, outdir: str, verbose: bool = True) -> str:
    img = Image.open(path).convert("RGB")
    rgb = np.asarray(img)

    hard, soft = build_masks(rgb)

    # Only remove background regions reachable from the border.
    hard_bg = flood_from_border(hard)
    soft_bg = flood_from_border(soft) & ~hard_bg

    alpha = np.full(rgb.shape[:2], 255, dtype=np.uint8)
    alpha[soft_bg] = FEATHER_ALPHA
    alpha[hard_bg] = 0

    rgba = np.dstack([rgb, alpha])
    out = Image.fromarray(rgba, "RGBA")

    # Step 3 — trim to bbox of alpha > TRIM_ALPHA, pad
    ys, xs = np.where(alpha > TRIM_ALPHA)
    if len(xs) == 0:
        sys.exit(f"{path}: everything was transparent, check thresholds")
    x0, x1 = max(0, xs.min() - PAD), min(out.width, xs.max() + 1 + PAD)
    y0, y1 = max(0, ys.min() - PAD), min(out.height, ys.max() + 1 + PAD)
    out = out.crop((x0, y0, x1, y1))

    # Step 4 — fit inside a square transparent canvas, centred
    scale = min(size / out.width, size / out.height)
    nw, nh = max(1, round(out.width * scale)), max(1, round(out.height * scale))
    out = out.resize((nw, nh), Image.LANCZOS)

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(out, ((size - nw) // 2, (size - nh) // 2), out)

    os.makedirs(outdir, exist_ok=True)
    dest = os.path.join(outdir, os.path.splitext(os.path.basename(path))[0] + ".png")
    canvas.save(dest, "PNG", optimize=True)

    if verbose:
        kb = os.path.getsize(dest) / 1024
        print(f"  {os.path.basename(path):<22} -> {os.path.basename(dest):<22} {size}x{size}  {kb:6.1f} KB")
    return dest


def main():
    ap = argparse.ArgumentParser(description="White-to-alpha cutout for candy sticker icons")
    ap.add_argument("inputs", nargs="+", help="source PNG files generated on white")
    ap.add_argument("-o", "--outdir", default="out", help="output directory")
    ap.add_argument("-s", "--size", type=int, default=256,
                    help="square canvas size: 512 marks, 256 icons, 192 reactions")
    args = ap.parse_args()

    print(f"Cutting out {len(args.inputs)} file(s) at {args.size}x{args.size}")
    for path in args.inputs:
        cutout(path, args.size, args.outdir)
    print("Done.")


if __name__ == "__main__":
    main()
