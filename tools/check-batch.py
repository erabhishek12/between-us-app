#!/usr/bin/env python3
"""
check-batch.py — validate a hand-authored batch BEFORE it is merged.

This runs every rule in CONTENT-AUTHORING-SPEC.md against a JSON array of new
items, so a bad batch is caught in seconds instead of after it has been merged
into a live content file.

    python3 tools/check-batch.py incoming/cc-sensual.json
    python3 tools/check-batch.py incoming/dm-soft.json --merge

Without --merge it only reports. With --merge it appends to the real content
file, but only if there are zero errors.
"""
import argparse, glob, json, os, re, sys
from collections import Counter

def _glob_norm(pattern, recursive=False):
    """glob with forward slashes on every OS — Windows returns
    backslashes and every '/'-based path test fails silently."""
    import glob as _g, os as _o
    return [p.replace(_o.sep, "/") for p in _g.glob(pattern, recursive=recursive)]



MAX_LEN = 180
EMOJI = re.compile(
    "[\U0001F300-\U0001FAFF\U0001F1E6-\U0001F1FF\U00002600-\U000027BF"
    "\U0001F900-\U0001F9FF\U0001FA70-\U0001FAFF\u2764\u2b50\u2728\ufe0f]")
MARKUP = re.compile(r"<[^>]+>|\*\*|__|\[.+?\]\(.+?\)")
DEVANAGARI = re.compile(r"[\u0900-\u097F]")
COERCION = re.compile(
    r"\b(make them|force|don'?t let them|no backing out|you must|"
    r"not allowed to (?:stop|refuse)|cannot refuse|lose a point if)\b", re.I)
ALLOWED_DURATIONS = {10, 30, 60, 120, 180, 300, 600, 900}

# prefix -> (content file, band-scoped?, extra required fields)
GAMES = {
    "cc":  ("confession-cherry.json",  True,  set()),
    "dm":  ("dare-me.json",            True,  set()),
    "tt":  ("truth-or-tease.json",     True,  {"kind"}),
    "wyr": ("would-you-rather.json",   True,  {"optionA", "optionB"}),
    "bq":  ("blush-quiz.json",         True,  {"choices"}),
    "toc": ("truth-or-challenge.json", False, {"kind"}),
    "dw":  ("draw-together.words.json", False, {"category", "difficulty"}),
}
KINDS = {"tt": {"truth", "tease"}, "toc": {"truth", "challenge"}}

errors, warns = [], []
def err(i, m): errors.append(f"  [{i}] {m}")
def warn(i, m): warns.append(f"  [{i}] {m}")


def existing_text():
    """
    Every English string already live in content/, so a batch cannot silently
    re-introduce a prompt that already exists in a different file. Duplicates
    across games matter as much as duplicates within one: a player meets the
    whole library, not one pool.
    """
    txt = {}
    for f in _glob_norm("content/*.json"):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        def walk(o):
            if isinstance(o, dict):
                if "id" in o:
                    if isinstance(o.get("en"), str):
                        txt[o["en"].strip().lower()] = o["id"]
                    if isinstance(o.get("optionA"), dict) and isinstance(o.get("optionB"), dict):
                        k = (o["optionA"].get("en", "") + " | " +
                             o["optionB"].get("en", "")).strip().lower()
                        txt[k] = o["id"]
                for v in o.values():
                    walk(v)
            elif isinstance(o, list):
                for x in o:
                    walk(x)
        walk(d)
    return txt


def sibling_text(current):
    """Same, but for the OTHER batches sitting in incoming/ and not yet merged."""
    txt = {}
    for f in _glob_norm("incoming/*.json"):
        if os.path.abspath(f) == os.path.abspath(current):
            continue
        try:
            items = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(items, list):
            continue
        for o in items:
            if not isinstance(o, dict) or "id" not in o:
                continue
            if isinstance(o.get("en"), str):
                txt.setdefault(o["en"].strip().lower(), o["id"])
            if isinstance(o.get("optionA"), dict) and isinstance(o.get("optionB"), dict):
                k = (o["optionA"].get("en", "") + " | " +
                     o["optionB"].get("en", "")).strip().lower()
                txt.setdefault(k, o["id"])
    return txt


def existing_ids(exclude_file=None):
    """Every id already live in content/, so we can catch collisions."""
    ids = {}
    for f in _glob_norm("content/*.json"):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        def walk(o):
            if isinstance(o, dict):
                if isinstance(o.get("id"), str):
                    ids[o["id"]] = os.path.basename(f)
                for v in o.values():
                    walk(v)
            elif isinstance(o, list):
                for x in o:
                    walk(x)
        walk(d)
    return ids


def check_text(where, obj, key):
    v = obj.get(key)
    if not isinstance(v, str) or not v.strip():
        err(where, f"'{key}' missing or empty")
        return None
    if len(v) > MAX_LEN:
        err(where, f"'{key}' is {len(v)} chars (max {MAX_LEN})")
    if EMOJI.search(v):
        err(where, f"'{key}' contains an emoji")
    if MARKUP.search(v):
        err(where, f"'{key}' contains HTML or markdown")
    if COERCION.search(v):
        err(where, f"'{key}' uses coercion framing -> {COERCION.search(v).group(0)!r}")
    return v


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--merge", action="store_true")
    a = ap.parse_args()

    items = json.load(open(a.path, encoding="utf-8"))
    if not isinstance(items, list):
        print("FAIL: top level must be a JSON array of items")
        return 1
    if not items:
        print("FAIL: array is empty")
        return 1

    first_id = items[0].get("id", "")
    prefix = first_id.split("-")[0] if "-" in first_id else first_id
    if prefix not in GAMES:
        print(f"FAIL: unknown id prefix {prefix!r}. Expected one of {sorted(GAMES)}")
        return 1
    fname, banded, extra = GAMES[prefix]
    live = existing_ids()
    live_text = existing_text()
    sib_text = sibling_text(a.path)

    seen_here, seen_en = {}, {}
    cats, kinds, bands = Counter(), Counter(), Counter()
    nums = []

    for i, it in enumerate(items):
        where = it.get("id", f"index {i}")
        if not isinstance(it, dict):
            err(where, "not an object"); continue

        # ---- id
        iid = it.get("id")
        if not isinstance(iid, str):
            err(where, "missing 'id'")
        else:
            if iid in live:
                err(where, f"id already exists in {live[iid]}")
            if iid in seen_here:
                err(where, "duplicate id inside this batch")
            seen_here[iid] = True
            m = re.match(rf"^{prefix}-(?:(soft|sensual|wild)-)?(\d{{3,4}})$", iid)
            if not m:
                err(where, f"id does not match {prefix}-[band-]NNN")
            else:
                if banded and not m.group(1):
                    err(where, "id is missing its band segment")
                if not banded and m.group(1):
                    err(where, "this game is unbanded; id must not contain a band")
                nums.append(int(m.group(2)))

        # ---- band
        if banded:
            b = it.get("band")
            if b not in ("soft", "sensual", "wild"):
                err(where, f"band must be soft/sensual/wild, got {b!r}")
            elif iid and f"-{b}-" not in iid:
                err(where, f"band {b!r} does not match the id")
            bands[b] += 1
        elif "band" in it:
            err(where, "this game is unbanded; remove the 'band' field")

        # ---- category
        if not isinstance(it.get("category"), str) or not it["category"]:
            err(where, "missing 'category'")
        else:
            cats[it["category"]] += 1

        # ---- per-game shape
        if prefix == "wyr":
            if "en" in it or "hi" in it:
                err(where, "Would You Rather must NOT have top-level en/hi")
            for side in ("optionA", "optionB"):
                o = it.get(side)
                if not isinstance(o, dict):
                    err(where, f"'{side}' missing or not an object"); continue
                en = check_text(where, o, "en")
                hi = check_text(where, o, "hi")
                if hi and not DEVANAGARI.search(hi):
                    err(where, f"{side}.hi has no Devanagari")
                if en and len(en.split()) > 9:
                    warn(where, f"{side} is {len(en.split())} words; keep options short")
            oa, ob = it.get("optionA"), it.get("optionB")
            if isinstance(oa, dict) and isinstance(ob, dict):
                if oa.get("en", "").strip().lower() == ob.get("en", "").strip().lower():
                    err(where, "optionA and optionB are identical")
                pair = (oa.get("en", "") + " | " + ob.get("en", "")).strip().lower()
                if pair in seen_en:
                    err(where, f"duplicate option pair (same as {seen_en[pair]})")
                elif pair in live_text:
                    err(where, f"option pair already live as {live_text[pair]}")
                elif pair in sib_text:
                    err(where, f"option pair duplicated in another batch ({sib_text[pair]})")
                seen_en[pair] = iid
        else:
            en = check_text(where, it, "en")
            hi = check_text(where, it, "hi")
            if hi and not DEVANAGARI.search(hi):
                err(where, "'hi' has no Devanagari (romanised Hindi is not allowed)")
            if en and hi:
                r = len(hi) / max(len(en), 1)
                if r < 0.45 or r > 2.2:
                    warn(where, f"hi/en length ratio {r:.2f} looks off")
                k = en.strip().lower()
                if k in seen_en:
                    err(where, f"duplicate English text (same as {seen_en[k]})")
                elif k in live_text:
                    err(where, f"text already live in content/ as {live_text[k]}")
                elif k in sib_text:
                    err(where, f"text duplicated in another incoming batch ({sib_text[k]})")
                seen_en[k] = iid

        if prefix == "bq":
            ch = it.get("choices")
            if not isinstance(ch, list) or len(ch) != 4:
                err(where, f"'choices' must have exactly 4 entries, got "
                           f"{len(ch) if isinstance(ch, list) else 'none'}")
            else:
                for j, c in enumerate(ch):
                    if not isinstance(c, dict):
                        err(where, f"choice {j} is not an object"); continue
                    cen = check_text(where, c, "en")
                    chi = check_text(where, c, "hi")
                    if chi and not DEVANAGARI.search(chi):
                        err(where, f"choice {j} hi has no Devanagari")
                    if cen and len(cen.split()) > 5:
                        warn(where, f"choice {j} is long; keep to 1-4 words")
                labels = [c.get("en", "").lower() for c in ch if isinstance(c, dict)]
                if len(set(labels)) != len(labels):
                    err(where, "choices contain a duplicate")

        if prefix in KINDS:
            k = it.get("kind")
            if k not in KINDS[prefix]:
                err(where, f"'kind' must be one of {sorted(KINDS[prefix])}, got {k!r}")
            else:
                kinds[k] += 1

        if "durationSec" in it:
            d = it["durationSec"]
            if d not in ALLOWED_DURATIONS:
                err(where, f"durationSec {d} not in {sorted(ALLOWED_DURATIONS)}")

        for f in extra - {"kind", "optionA", "optionB", "choices", "category", "difficulty"}:
            if f not in it:
                err(where, f"missing required field '{f}'")

    # ---- id sequence
    if nums:
        exp = list(range(min(nums), min(nums) + len(nums)))
        if sorted(nums) != exp:
            missing = sorted(set(exp) - set(nums))
            err("sequence", f"ids are not consecutive; gaps at {missing[:8]}")

    # ---- report
    print(f"\n{'='*62}\n  {os.path.basename(a.path)} -> {fname}")
    print(f"  {len(items)} items, ids {items[0].get('id')} .. {items[-1].get('id')}")
    print(f"{'='*62}")
    if bands:
        print("  bands     :", dict(bands))
    if kinds:
        print("  kinds     :", dict(kinds))
        if prefix in KINDS and len(kinds) == 2:
            lo, hi_ = min(kinds.values()), max(kinds.values())
            if hi_ - lo > max(2, len(items) * 0.1):
                warn("split", f"kind split is uneven: {dict(kinds)} (aim for 50-50)")
    print("  categories:", dict(cats.most_common()))

    if warns:
        print(f"\n  {len(warns)} WARNING(S) — review, not blocking:")
        for w in warns[:25]:
            print(w)
        if len(warns) > 25:
            print(f"  ... and {len(warns)-25} more")
    if errors:
        print(f"\n  {len(errors)} ERROR(S) — must fix:")
        for e in errors[:40]:
            print(e)
        if len(errors) > 40:
            print(f"  ... and {len(errors)-40} more")
        print("\nNOT MERGED.\n")
        return 1

    print("\n  BATCH OK — no errors.\n")

    if a.merge:
        path = os.path.join("content", fname)
        d = json.load(open(path, encoding="utf-8"))
        if banded:
            band = items[0]["band"]
            d["bands"][band] = d["bands"][band] + items
            n = len(d["bands"][band])
        else:
            key = [k for k, v in d.items() if isinstance(v, list)][0]
            d[key] = d[key] + items
            n = len(d[key])
        json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(f"  MERGED into {fname} -> pool is now {n} items.\n")
    else:
        print("  Re-run with --merge to append it.\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
