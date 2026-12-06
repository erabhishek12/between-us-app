#!/usr/bin/env python3
"""
split-bands.py — derive per-band content files from a banded source file.

Why this exists
---------------
Blush Quiz carries four bilingual choices per item on top of the question, so
its JSON is roughly twice the weight of the other banded games. Once the pools
grew to 250 per band the whole file pushed the lazy game chunk past its 60 KB
gzip budget, even though a player only ever reads ONE band per session.

Splitting lets BlushQuizGame.tsx dynamically import just the band the player
picked. The combined file stays the single source of truth — every tool
(validate-content, audit, repeat-sim, check-batch) still reads it, and the
splits are regenerated from it, so the two can never drift.

Run after editing any split source:
    python3 tools/split-bands.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, 'content')

# Files that get split, and the key holding the band map.
SOURCES = [
    ('blush-quiz.json', 'bands'),
]


def split(filename: str, bands_key: str) -> int:
    src = os.path.join(CONTENT, filename)
    with open(src, encoding='utf-8') as fh:
        doc = json.load(fh)

    stem = filename[:-len('.json')]
    bands = doc.get(bands_key)
    if not isinstance(bands, dict):
        print(f'  SKIP {filename}: no "{bands_key}" object')
        return 0

    written = 0
    for band, items in bands.items():
        out = {
            'version': doc.get('version'),
            'gameId': doc.get('gameId'),
            '_note': (
                f'GENERATED from {filename} by tools/split-bands.py. '
                'Do not edit by hand — edit the combined file and re-run.'
            ),
            'band': band,
            'items': items,
        }
        path = os.path.join(CONTENT, f'{stem}.{band}.json')
        with open(path, 'w', encoding='utf-8') as fh:
            json.dump(out, fh, ensure_ascii=False, indent=2)
        size = os.path.getsize(path) // 1024
        print(f'  {stem}.{band}.json  {len(items):>4} items  {size:>4} KB')
        written += 1
    return written


def main() -> int:
    print('split-bands: deriving per-band content files')
    total = 0
    for filename, key in SOURCES:
        total += split(filename, key)
    print(f'wrote {total} files')
    return 0


if __name__ == '__main__':
    sys.exit(main())
