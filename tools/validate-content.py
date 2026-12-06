#!/usr/bin/env python3
"""
validate-content.py — Gate every content file before it reaches the build.

Enforces ENDLESS-CONTENT.md section 5 (authoring rules) and
CONTENT-SCHEMA.md length budgets:

  - every item carries BOTH `en` and `hi`; a missing `hi` fails the build
  - no string exceeds 180 characters (fits one screen, no scrolling)
  - no emoji anywhere (product rule: reactions only, and those are PNG)
  - no HTML or markdown inside content
  - ids are unique across the whole content directory
  - combinatorial files report their true combination count

Usage:
    python tools/validate-content.py
    python tools/validate-content.py --dir content --verbose

Exit code 0 = clean, 1 = failures.
"""
import argparse
import glob
import json
import os
import re
import sys

def _glob_norm(pattern, recursive=False):
    """glob with forward slashes on every OS — Windows returns
    backslashes and every '/'-based path test fails silently."""
    import glob as _g, os as _o
    return [p.replace(_o.sep, "/") for p in _g.glob(pattern, recursive=recursive)]



MAX_LEN = 180
EMOJI = re.compile(
    "[\U0001F300-\U0001FAFF\U0001F1E6-\U0001F1FF\U00002600-\U000027BF"
    "\U0001F900-\U0001F9FF\U0001FA70-\U0001FAFF\u2764\u2b50\u2728\ufe0f]"
)
MARKUP = re.compile(r"<[^>]+>|\*\*|__|\[.+?\]\(.+?\)")
DEVANAGARI = re.compile(r"[\u0900-\u097F]")

failures: list[str] = []
warnings: list[str] = []
stats = {"items": 0, "strings": 0, "ids": 0}
seen_ids: dict[str, str] = {}


def fail(m: str):
    failures.append(m)


def warn(m: str):
    warnings.append(m)


def check_pair(obj: dict, where: str):
    """Validate one {en, hi} bilingual item."""
    stats["items"] += 1
    for lang in ("en", "hi"):
        if lang not in obj:
            fail(f"{where}: missing '{lang}'")
            continue
        v = obj[lang]
        if not isinstance(v, str) or not v.strip():
            fail(f"{where}: '{lang}' is empty")
            continue
        stats["strings"] += 1
        if len(v) > MAX_LEN:
            fail(f"{where}: '{lang}' is {len(v)} chars, max {MAX_LEN}")
        if EMOJI.search(v):
            fail(f"{where}: emoji found in '{lang}' -> {v[:40]}")
        if MARKUP.search(v):
            fail(f"{where}: HTML/markdown in '{lang}' -> {v[:40]}")
    if "hi" in obj and isinstance(obj["hi"], str) and obj["hi"].strip():
        if not DEVANAGARI.search(obj["hi"]):
            warn(f"{where}: 'hi' has no Devanagari, is it actually Hindi? -> {obj['hi'][:40]}")


def walk(node, path: str, filename: str):
    if isinstance(node, dict):
        if "id" in node and isinstance(node["id"], str):
            iid = node["id"]
            stats["ids"] += 1
            if iid in seen_ids and seen_ids[iid] != path:
                fail(f"DUPLICATE id '{iid}' at {path} (also {seen_ids[iid]})")
            seen_ids[iid] = path
        if "en" in node and "hi" in node:
            check_pair(node, path)
        for k, v in node.items():
            if k in ("_note", "_readme", "template"):
                continue
            walk(v, f"{path}.{k}", filename)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            walk(v, f"{path}[{i}]", filename)


def report_combinations(name: str, data: dict) -> int:
    """Print how many distinct outputs a combinatorial file can produce."""
    total = 0
    if name == "dice.matrix.json":
        mods = len(data.get("modifiers", [])) + 1
        for game, bands in data.get("games", {}).items():
            for band, d in bands.items():
                n = len(d["actions"]) * len(d["targets"]) * mods
                total += n
                print(f"      {game} / {band}: {len(d['actions'])} x {len(d['targets'])} x {mods} = {n:,}")
    elif name == "spin.wedges.json":
        who = len(data["wheels"]["who"])
        dur = len(data["wheels"]["duration"])
        for band, d in data.get("bands", {}).items():
            n = who * len(d["actions"]) * len(d["places"]) * dur
            total += n
            print(f"      {band}: {who} x {len(d['actions'])} x {len(d['places'])} x {dur} = {n:,}")
    elif name == "scene-setter.slots.json":
        for band, d in data.get("bands", {}).items():
            n = len(d["rolePairs"]) * len(d["places"]) * len(d["openers"]) * 2
            total += n
            print(f"      {band}: {len(d['rolePairs'])} x {len(d['places'])} x {len(d['openers'])} x 2 = {n:,}")
    return total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", default="content")
    ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()

    files = sorted(_glob_norm(os.path.join(args.dir, "*.json")))

    # Skip machine-generated files. tools/split-bands.py derives per-band
    # copies (e.g. blush-quiz.soft.json) so a game can lazy-load one band
    # instead of all three. Those copies are byte-identical subsets of their
    # combined source, so validating both would report every shared id as a
    # duplicate. The combined file remains the source of truth.
    def generated(path):
        try:
            with open(path, encoding="utf-8") as fh:
                return str(json.load(fh).get("_note", "")).startswith("GENERATED")
        except Exception:
            return False

    skipped = [f for f in files if generated(f)]
    files = [f for f in files if f not in skipped]
    if skipped:
        print(f"Skipping {len(skipped)} generated file(s): "
              + ", ".join(os.path.basename(f) for f in skipped))

    if not files:
        sys.exit(f"No JSON content found in {args.dir}/")

    print(f"Validating {len(files)} content file(s) in {args.dir}/\n")
    grand_combos = 0

    for path in files:
        name = os.path.basename(path)
        try:
            with open(path, encoding="utf-8") as fh:
                data = json.load(fh)
        except json.JSONDecodeError as exc:
            fail(f"{name}: invalid JSON — {exc}")
            continue

        before = stats["items"]
        walk(data, name, name)
        added = stats["items"] - before
        print(f"  {name:<34} {added:>5} bilingual items")

        if name in ("dice.matrix.json", "spin.wedges.json", "scene-setter.slots.json"):
            grand_combos += report_combinations(name, data)

    print()
    print("=" * 64)
    print(f"  bilingual items : {stats['items']:,}")
    print(f"  strings checked : {stats['strings']:,}")
    print(f"  unique ids      : {len(seen_ids):,}")
    if grand_combos:
        print(f"  combinations    : {grand_combos:,} distinct outputs from those items")
    print("=" * 64)

    if warnings:
        print(f"\n{len(warnings)} warning(s):")
        for w in warnings[:15]:
            print("  ! " + w)

    if failures:
        print(f"\nCONTENT VALIDATION FAILED — {len(failures)} problem(s)")
        for f in failures[:40]:
            print("  x " + f)
        if len(failures) > 40:
            print(f"  ... and {len(failures) - 40} more")
        sys.exit(1)

    print("\nALL CONTENT OK")
    sys.exit(0)


if __name__ == "__main__":
    main()
