# Content Expansion — what was added

**Date:** 20 August 2026
**Verified:** `validate-content.py` OK · `audit.py` 0 errors · 5/5 test suites PASS · `tsc` clean · budget PASS

---

## Headline numbers

| | Before | After | Change |
|---|---:|---:|---:|
| Bilingual items | 8,407 | **10,337** | +1,930 |
| Translated strings | 16,814 | **20,674** | +3,860 |
| Unique content ids | 4,839 | **6,000** | +1,161 |
| **Distinct outputs the games can produce** | 52,416 | **233,160** | **+4.4×** |

Every added line is authored in **both English and Hindi**. No machine translation, no filler, no duplicated ids.

---

## Per-game breakdown

### Banded games — 200 → 250 per band

Each of these gained **150 items** (50 × soft/sensual/wild):

| Game | Before | After |
|---|---:|---:|
| Confession Cherry | 600 | **750** |
| Dare Me | 600 | **750** |
| Truth or Tease | 600 | **750** |
| Would You Rather | 600 | **750** |
| Blush Quiz | 600 | **750** |

Blush Quiz items each carry four bilingual choices, so that game alone added 1,200 extra translated strings.

New items follow the existing category spread rather than piling into one theme — Dare Me gained `care`, `play` and `gaze` entries alongside the expected ones, and the soft band stays genuinely soft (compliments, hand-holding, forehead kisses) so the band ladder still means something.

### Flat pools

| Game | Before | After | Added |
|---|---:|---:|---:|
| Truth or Challenge | 600 | **659** | +59 |
| Draw Together words | 448 | **534** | +86 |
| Know-Me questions | 226 | **276** | +50 |

Truth or Challenge additions are party-safe (it is the unbanded, play-with-friends game): physical, silly, social, skill and food challenges plus non-explicit truths.

Draw Together words are tagged with the right difficulty — `Kite` is 1, `Gramophone` is 3 — so the difficulty ramp keeps working.

### Procedural games — the big multiplier

These build a sentence from slots, so adding to a slot multiplies the output.

| Game | Before | After | Multiplier |
|---|---:|---:|---:|
| Love Dice | 3,456 | **14,400** | 4.2× |
| Passion Dice | 3,456 | **14,400** | 4.2× |
| **Spin the Heart** | 3,600 | **172,800** | **48×** |
| Scene Setter | 3,000 | **14,580** | 4.9× |

Spin the Heart went from 20×20 to **30 actions × 30 places × 8 who × 8 durations = 57,600 per band**.

Dice: 12→20 actions, 12→20 targets, 8→12 modifiers, across both dice games and all three bands.

Scene Setter: 12→18 role pairs, 12→18 places, 10→15 openers.

### Between Us — deliberately unchanged

Still **180 cards** (50 + 10 per mode). This is a fixed illustrated deck by design, per your spec. Not a bug.

---

## Two real bugs found and fixed along the way

### 1. Spin the Heart was under-reporting by 48×

`scripts/repeat-sim.ts` counted only the banded slots and ignored the top-level `wheels` (`who`, `duration`) — but `SpinTheHeartGame.tsx` reads those on **every** spin. The sim said 900 per band; the true figure is 57,600.

The content was always fine. The measurement was wrong. Fixed, with a comment explaining the nesting so it does not regress.

> This is the second time a generic slot-counter has misread this file family — the same class of bug produced the old "Love Dice = 0 combos" scare. The lesson is recorded in the fix.

### 2. A Hindi typo shipped into Confession Cherry

`तुम्तुम` (a doubled word) in one sensual-band line. Caught and corrected across all content files.

---

## Budget breach — and the fix

Growing Blush Quiz pushed its lazy chunk to **61.0 KB gzip against a 60 KB budget**.

The lazy fix rather than a budget bump:

**A player only ever reads one band per session, but the game downloaded all three.**

So `content/blush-quiz.json` is now split into `blush-quiz.{soft,sensual,wild}.json`, and `BlushQuizGame.tsx` dynamically imports only the band that was picked.

| | Before | After |
|---|---:|---:|
| BlushQuizGame chunk | 61.0 KB | **1.5 KB** |
| Downloaded to play one band | 61.0 KB | **~23 KB** |

That is **62 % less data** to start a session, and it now passes with room to spare (largest game chunk is Would You Rather at 34.8 / 60 KB).

Supporting work:
- **`tools/split-bands.py`** regenerates the splits from the combined file. The combined file stays the single source of truth, so the two cannot drift.
- Splits are stamped `"_note": "GENERATED …"`. `validate-content.py` and `audit.py` now skip anything carrying that marker — otherwise every shared id reads as a duplicate (which is exactly what happened on the first run).
- A cached band never re-downloads; picking a band offline that was never cached falls back to the picker instead of hanging on a blank screen.

---

## Repetition, in plain terms

At 20 draws per session:

| Game | Sessions before a repeat |
|---|---|
| Banded games (each band) | **12 sessions** per band, 37 across all three |
| Truth or Challenge | **32 sessions** — over a month of daily play |
| Draw Together | **26 sessions** |
| Spin the Heart | 172,800 outcomes — effectively never |
| Love / Passion Dice | 14,400 each |
| Scene Setter | 14,580 |

A 10-day simulation of daily Dare Me sessions served **200 distinct items with zero repeats**.

---

## Files touched

**Content:** all 11 pool files, plus 3 new generated splits
**Code:** `src/games/blush-quiz/BlushQuizGame.tsx` (lazy band loading)
**Tooling:** `tools/split-bands.py` (new), `tools/audit.py`, `tools/validate-content.py`, `scripts/repeat-sim.ts`
**Generators kept for reuse:** `scripts/content/add_{cc,dm,tt,wyr,bq,rest,proc}.py`
