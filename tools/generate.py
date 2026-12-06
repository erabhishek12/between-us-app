#!/usr/bin/env python3
"""
generate.py — Batch image generator driven by prompts.json.

Reads tools/prompts.json, assembles SYSTEM BLOCK + SUBJECT + NEGATIVES for
each asset, and calls an image model. Whatever backend you use, the prompt
assembly is identical — that is what keeps 229 assets looking like one set.

Backends
--------
  --backend openai    OpenAI Images API      (needs OPENAI_API_KEY)
  --backend print     Print the assembled prompts and exit (no API, no cost)

`print` is the default so you can paste prompts into ANY tool
(ChatGPT, Midjourney, ComfyUI, Leonardo, whatever made your 180 cards).

Usage
-----
    # See every prompt, grouped, without calling anything:
    python tools/generate.py --group icons --backend print

    # Write each prompt to its own .txt file for manual pasting:
    python tools/generate.py --group all --backend print --dump prompts-out/

    # Actually generate with OpenAI:
    export OPENAI_API_KEY=sk-...
    python tools/generate.py --group icons --backend openai -o raw/

Groups: marks, icons, ui, reactions, emblems, keyart, hero, all

After generating
----------------
    python tools/cutout.py  raw/mark.png raw/logo.png -o public/assets/ui -s 512
    python tools/cutout.py  raw/ic-*.png raw/ui-*.png -o public/assets/ui -s 256
    python tools/cutout.py  raw/rx-*.png              -o public/assets/ui -s 192
    python tools/towebp.py  raw/key-*.png -o public/assets/keyart --size 1024x1536
    python tools/validate-assets.py --skip-cards
"""
import argparse
import base64
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
PROMPTS_FILE = os.path.join(HERE, "prompts.json")


def load_prompts():
    if not os.path.exists(PROMPTS_FILE):
        sys.exit(f"Missing {PROMPTS_FILE}")
    with open(PROMPTS_FILE, encoding="utf-8") as fh:
        return json.load(fh)


def assemble(spec: dict, data: dict) -> str:
    """SYSTEM BLOCK + SUBJECT + NEGATIVES — never paraphrase the blocks."""
    system = data["systems"][spec["system"]]
    parts = [system.strip(), spec["subject"].strip()]
    if spec.get("extra"):
        parts.append(spec["extra"].strip())
    neg = data["negatives"].get(spec["system"], "")
    if neg:
        parts.append("AVOID: " + neg.strip())
    return "\n\n".join(parts)


# ------------------------------------------------------------------ backends

def backend_print(name, prompt, outdir, spec, dump):
    if dump:
        os.makedirs(dump, exist_ok=True)
        with open(os.path.join(dump, f"{name}.txt"), "w", encoding="utf-8") as fh:
            fh.write(prompt)
        print(f"  wrote {dump}/{name}.txt")
    else:
        print("\n" + "=" * 70)
        print(f"### {name}   [{spec['size']}]")
        print("=" * 70)
        print(prompt)


def backend_openai(name, prompt, outdir, spec, dump):
    try:
        from openai import OpenAI
    except ImportError:
        sys.exit("pip install openai")
    if not os.environ.get("OPENAI_API_KEY"):
        sys.exit("Set OPENAI_API_KEY first")

    client = OpenAI()
    os.makedirs(outdir, exist_ok=True)
    dest = os.path.join(outdir, f"{name}.png")
    if os.path.exists(dest):
        print(f"  skip {name} (already exists)")
        return

    for attempt in range(1, 4):
        try:
            r = client.images.generate(
                model="gpt-image-1",
                prompt=prompt,
                size=spec["size"],
                quality="high",
                n=1,
            )
            with open(dest, "wb") as fh:
                fh.write(base64.b64decode(r.data[0].b64_json))
            kb = os.path.getsize(dest) / 1024
            print(f"  OK   {name:<24} {spec['size']}  {kb:6.1f} KB")
            return
        except Exception as exc:
            msg = str(exc)[:110]
            print(f"  retry {attempt}/3 {name}: {msg}")
            time.sleep(3 * attempt)
    print(f"  FAIL {name} — refused or errored 3x. See PROMPT.md refusal ladder.")


BACKENDS = {"print": backend_print, "openai": backend_openai}


# ---------------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--group", default="all",
                    help="marks | icons | ui | reactions | emblems | keyart | hero | all")
    ap.add_argument("--backend", default="print", choices=list(BACKENDS))
    ap.add_argument("-o", "--outdir", default="raw")
    ap.add_argument("--dump", default="", help="with --backend print, write .txt files here")
    ap.add_argument("--only", default="", help="comma-separated asset names to generate")
    args = ap.parse_args()

    data = load_prompts()
    only = {s.strip() for s in args.only.split(",") if s.strip()}

    items = []
    for group, specs in data["assets"].items():
        if args.group not in ("all", group):
            continue
        for name, spec in specs.items():
            if only and name not in only:
                continue
            items.append((group, name, spec))

    if not items:
        sys.exit(f"Nothing matched group='{args.group}' only='{args.only}'")

    print(f"{len(items)} asset(s) · backend={args.backend}\n")
    fn = BACKENDS[args.backend]
    current = None
    for group, name, spec in items:
        if group != current:
            current = group
            print(f"\n--- {group} ---")
        fn(name, assemble(spec, data), args.outdir, spec, args.dump)

    print("\nDone.")


if __name__ == "__main__":
    main()
