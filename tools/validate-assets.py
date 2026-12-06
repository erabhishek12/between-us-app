#!/usr/bin/env python3
"""
validate-assets.py — Verify the full asset inventory before a build.

Enforces the hard rules from ASSETS.md / CARD-SYSTEM.md / ASSET-GENERATION-GUIDE.md:
  - all 180 cards present, named with the 99/100 padding boundary
  - cards are exactly 1024 x 1536 (2:3 portrait)
  - every icon / mark / reaction has real transparency (no white halo)
  - icons are square at their required size
  - no unexpected or misnamed files

Usage:
    python tools/validate-assets.py                 # checks ./public/assets
    python tools/validate-assets.py --root public/assets

Exit code 0 = clean, 1 = failures found.

Requires: pillow numpy      ->  pip install pillow numpy
"""
import argparse
import os
import sys

try:
    import numpy as np
    from PIL import Image
except ImportError:
    sys.exit("Install dependencies first:  pip install pillow numpy")


# ---------------------------------------------------------------- inventory

GAME_ICONS = [
    "ic-cards", "ic-xo", "ic-hearts", "ic-quiz", "ic-fork", "ic-truth",
    "ic-dice", "ic-brain", "ic-puzzle", "ic-draw", "ic-photo", "ic-gear",
    "ic-never", "ic-dare", "ic-roulette", "ic-truthdare", "ic-kiss",
    "ic-hot", "ic-ice", "ic-lock",
]

REACTIONS = [
    "rx-heart", "rx-flame", "rx-sparkle", "rx-kiss",
    "rx-note", "rx-drop", "rx-bolt", "rx-flower",
]

KEY_ART = [
    "key-between-us", "key-tic-tac-toe", "key-heart-match", "key-know-me",
    "key-would-you-rather", "key-truth-or-challenge", "key-love-dice",
    "key-brain-battle", "key-couple-puzzle", "key-draw-together",
    "key-confession-cherry", "key-dare-me", "key-spin-the-heart",
    "key-scene-setter", "key-truth-or-tease", "key-passion-dice",
    "key-blush-quiz",
]

UI_ICONS = [
    "ui-home", "ui-play", "ui-us", "ui-memories", "ui-profile", "ui-settings",
    "ui-pause", "ui-close", "ui-back", "ui-forward", "ui-check", "ui-cross",
    "ui-plus", "ui-minus", "ui-lock", "ui-unlock", "ui-sound-on",
    "ui-sound-off", "ui-info", "ui-refresh", "ui-share", "ui-trash",
    "ui-edit", "ui-camera", "ui-calendar", "ui-clock", "ui-star",
    "ui-heart-outline", "ui-link", "ui-copy", "ui-wifi-off", "ui-spinner",
    "ui-chevron", "ui-menu", "ui-search",
]

EMBLEMS = ["em-soft", "em-sensual", "em-wild", "em-rings"]
PATTERNS = ["pat-guilloche", "pat-linen", "pat-noise"]

failures: list[str] = []
warnings: list[str] = []
checked = 0


def fail(msg: str):
    failures.append(msg)


def warn(msg: str):
    warnings.append(msg)


def card_name(n: int) -> str:
    """The boundary-aware helper. NOT padStart(3,'0')."""
    return f"card-{n:02d}" if n < 100 else f"card-{n}"


def check_transparent_png(path: str, size: int, label: str):
    global checked
    if not os.path.exists(path):
        fail(f"MISSING  {label}: {path}")
        return
    checked += 1
    img = Image.open(path)
    if img.mode != "RGBA":
        fail(f"NOT RGBA {label}: {path} is {img.mode}, needs a real alpha channel")
        return
    if img.size != (size, size):
        fail(f"BAD SIZE {label}: {path} is {img.width}x{img.height}, expected {size}x{size}")
    a = np.asarray(img)[:, :, 3]
    if a.min() > 8:
        fail(f"NO ALPHA {label}: {path} has no transparent pixels (cutout not applied?)")
    corners = [a[0, 0], a[0, -1], a[-1, 0], a[-1, -1]]
    if max(corners) > 24:
        fail(f"HALO     {label}: {path} corners are opaque, white background remains")


def check_illustration(path: str, label: str, w: int = 1024, h: int = 1536):
    global checked
    if not os.path.exists(path):
        fail(f"MISSING  {label}: {path}")
        return
    checked += 1
    img = Image.open(path)
    if (img.width, img.height) != (w, h):
        fail(f"BAD SIZE {label}: {path} is {img.width}x{img.height}, expected {w}x{h} (2:3)")


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default="public/assets")
    ap.add_argument("--skip-cards", action="store_true",
                    help="skip the 180 card check (useful before they are dropped in)")
    args = ap.parse_args()
    root = args.root

    print(f"Validating asset inventory under: {root}\n")

    # --- 180 Between Us cards -------------------------------------------
    if not args.skip_cards:
        cards_dir = os.path.join(root, "between-us", "cards")
        print("[1/6] 180 Between Us cards")
        if not os.path.isdir(cards_dir):
            fail(f"MISSING  cards directory: {cards_dir}")
        else:
            present = set(os.listdir(cards_dir))
            expected = set()
            for n in range(1, 181):
                base = card_name(n)
                expected.add(base + ".webp")
                path = os.path.join(cards_dir, base + ".webp")
                if not os.path.exists(path):
                    fail(f"MISSING  card {n}: {base}.webp")
                else:
                    check_illustration(path, f"card {n}")
            for extra in sorted(present - expected):
                if extra.startswith("card-"):
                    if extra.startswith("card-0") and len(extra.split(".")[0]) == 8:
                        fail(f"BAD NAME {extra} — looks like padStart(3,'0'); "
                             f"cards 1-99 use 2 digits")
                    else:
                        warn(f"UNEXPECTED file in cards/: {extra}")
    else:
        print("[1/6] 180 Between Us cards  — SKIPPED")

    # --- app marks -------------------------------------------------------
    print("[2/6] App marks (512px transparent)")
    for name in ("mark", "logo"):
        check_transparent_png(os.path.join(root, "ui", f"{name}.png"), 512, "app mark")

    # --- game icons ------------------------------------------------------
    print("[3/6] Game icons (256px transparent)")
    for name in GAME_ICONS:
        check_transparent_png(os.path.join(root, "ui", f"{name}.png"), 256, "game icon")

    # --- UI icons + emblems ---------------------------------------------
    print("[4/6] UI icons + emblems (256px transparent)")
    for name in UI_ICONS + EMBLEMS:
        check_transparent_png(os.path.join(root, "ui", f"{name}.png"), 256, "ui icon")

    # --- reactions -------------------------------------------------------
    print("[5/6] Reactions (192px transparent)")
    for name in REACTIONS:
        check_transparent_png(os.path.join(root, "ui", f"{name}.png"), 192, "reaction")

    # --- key art ---------------------------------------------------------
    print("[6/6] Game key art + hero (1024x1536 WebP)")
    for name in KEY_ART:
        check_illustration(os.path.join(root, "keyart", f"{name}.webp"), "key art")
    check_illustration(os.path.join(root, "ui", "hero-login.webp"), "login hero")

    # --- report ----------------------------------------------------------
    print()
    print("=" * 62)
    if warnings:
        print(f"{len(warnings)} warning(s):")
        for w in warnings[:20]:
            print("  ! " + w)
        print()
    if failures:
        print(f"ASSET VALIDATION FAILED — {len(failures)} problem(s), {checked} file(s) OK")
        for f in failures[:60]:
            print("  x " + f)
        if len(failures) > 60:
            print(f"  ... and {len(failures) - 60} more")
        print("\nBuild halted. Do not fall back to another image.")
        sys.exit(1)

    print(f"ALL ASSETS OK — {checked} files validated")
    sys.exit(0)


if __name__ == "__main__":
    main()
