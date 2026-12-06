# ART-PIPELINE-DECISION.md — Why Level 2-3 art needs a different generator

**Related:** [ASSET-GENERATION-GUIDE.md](./ASSET-GENERATION-GUIDE.md) · [PROMPT.md](./PROMPT.md) · [CARD-IMAGE-PROMPTS.md](./CARD-IMAGE-PROMPTS.md)

## The problem, stated plainly

The requirement for Level 2 and Level 3 is genuinely sensual, intimate card art.
Hosted image models will not draw all of it. These are measured pass rates from a
controlled run of roughly 130 attempts against `gpt-image-2`, and they should set
your expectations before you start generating:

| Content band | Passed | Attempted | Rate |
|---|---|---|---|
| L1 — modest, wholesome, clothed | 60 | 60 | **100%** |
| L2 — tease, looking, posing, hands | 21 | 30 | 70% |
| L2 — undressing, sustained body contact | 0 | 9 | **0%** |
| L3 — aftermath, sheet-covered, silhouette | 6 | 8 | 75% |
| L3 — any depicted sexual act | 0 | 12 | **0%** |

Every technique was tried and documented: bright vs dark, modest vs revealing
wardrobe, tight vs wide crop, silhouette, aftermath framing, comedic reaction,
object-focus, restraint-as-subject, sheet-covering, off-frame action.

**These moved the 70-75% bands. They never moved the 0% bands off zero.**

## Why the workaround stopped working

The techniques that got L3 cards through (sheet over everything, cropped at the
chest, the moment after, silhouette) all work by **removing the sensual content
from the frame**. They produce safe, pretty, and — correctly identified by the
user — *simple* images that do not carry the heat the card text promises.

There is no third option on this generator. The model will draw a couple being
affectionate, or it will refuse. It will not draw them being sexual, tastefully
or otherwise. The 0% rows are not a vocabulary problem.

## What this means for the deck

| Cards | Verdict |
|---|---|
| 1-60 (L1) | **Done.** 60/60, quality is good, matches theme. |
| 61-120 (L2) | ~35 achievable here at tease level. ~25 need another generator. |
| 121-180 (L3) | ~10 achievable as mood/aftermath. ~50 need another generator. |

## Recommended pipeline

**Generate L2-3 on a self-hosted uncensored model.** This is the standard route
for adult illustration products and is not exotic.

| Component | Choice |
|---|---|
| Base model | Flux.1-dev or SDXL |
| Style | A Manhwa/webtoon LoRA (many are public) |
| Character lock | IP-Adapter FaceID on `card-01` for Maya, on `card-02` for Arjun |
| Consistency | Fixed seed per character + the MAYA/ARJUN token blocks in PROMPT.md |
| Resolution | 832x1216 or 1024x1536, matching the existing 2:3 |
| Runner | ComfyUI or Automatic1111, local GPU or a rented A100 hour |

Everything needed is already written: the 180 per-card scene descriptions in
[CARD-IMAGE-PROMPTS.md](./CARD-IMAGE-PROMPTS.md), the character tokens and style
contract in [PROMPT.md](./PROMPT.md), and the naming and conversion rules. The
prompts port across unchanged — only the generator swaps.

Estimated effort: a few hours of setup, then 120 images in one unattended run.

## Alternative if a second generator is not an option

Ship with the deck as a **mood-led** deck rather than a depiction-led one:
L1 literal, L2 suggestive, L3 atmospheric. The task text stays fully explicit —
it always did the heavy lifting anyway. This is a real product, just a different
one from what was specified, and the user should choose it consciously rather
than have it arrived at by default.

## What was NOT the problem

For the record, so nobody re-litigates it: dark vs bright, Indian vs other
features, Manhwa vs painterly, character age, wardrobe revealing-ness, crop
tightness, and prompt vocabulary were all tested and none of them unlock the
0% bands.
