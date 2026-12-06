# CONTENT PROGRESS

**Validation:** `python tools/validate-content.py` → **ALL CONTENT OK**
2,160 bilingual items · 4,320 strings · 1,525 unique ids · 0 duplicates · 0 emoji · 0 markup · sab ≤180 chars

---

## ✅ Phase A — Combinatorial engines (DONE)

| File | Items | Outputs | Games |
|---|---|---|---|
| `dice.matrix.json` | 152 | **7,776 rolls** | Love Dice, Passion Dice |
| `spin.wedges.json` | 131 | **36,000 outcomes** | Spin the Heart |
| `scene-setter.slots.json` | 138 | **8,640 scenarios** | Scene Setter |
| `brain-battle.templates.ts` | 16 templates | **unbounded** | Brain Battle |

Brain Battle tested: 20,000 draws → 8,084 unique questions, 0 failures, seed-deterministic.

## ✅ Phase B — Flat pools, saare 3 bands (DONE)

| Game | Soft | Sensual | Wild | Total |
|---|---|---|---|---|
| Confession Cherry | 60 | 60 | 60 | **180** |
| Dare Me | 60 | 60 | 60 | **180** |
| Would You Rather | 60 | 60 | 60 | **180 pairs** |
| Truth or Tease | 60 | 60 | 60 | **180** |
| Blush Quiz | 30 | 30 | 30 | **90 × 4 opts** |
| Truth or Challenge | — | — | — | **60** (no bands) |
| Know-Me | — | — | — | **120** (5 cat × 24) |
| Draw Together | — | — | — | **150** (3 diff × 50) |

---

## 🎮 Saare 17 games ka content status

| # | Game | Content | Status |
|---|---|---|---|
| 1 | Between Us | 180 cards EN+HI | ✅ ready |
| 2 | Tic-Tac-Toe | — | ✅ infinite by nature |
| 3 | Heart Match | icon sets pending | ⬜ art chahiye |
| 4 | How Well Do You Know Me? | 120 Q | ✅ playable (600 target) |
| 5 | Would You Rather | 180 pairs | ✅ all bands |
| 6 | Truth or Challenge | 60 | ✅ complete |
| 7 | Love Dice | 1,296/band | ✅ all bands |
| 8 | Brain Battle | unbounded | ✅ complete |
| 9 | Couple Puzzle | — | ✅ unbounded |
| 10 | Draw Together | 150 words | ✅ complete |
| 11 | Confession Cherry | 180 | ✅ all bands |
| 12 | Dare Me | 180 | ✅ all bands |
| 13 | Spin the Heart | 12,000/band | ✅ all bands |
| 14 | Scene Setter | 2,880/band | ✅ all bands |
| 15 | Truth or Tease | 180 | ✅ all bands |
| 16 | Passion Dice | 1,296/band | ✅ all bands |
| 17 | Blush Quiz | 90 | ✅ all bands |

**16/17 games ka content taiyaar.** Sirf Heart Match ko tile art chahiye.

---

## ⬜ Baaki kaam

**Phase C — Support content**
- 17 game guides JSON (GAMES-EXPANDED.md me likhe hain, convert karne hain)
- Heart Match icon sets (40)
- Age gate + terms sheet copy (3 bands)
- Error/empty state copy
- Achievement definitions

**Phase D — Depth pass (baad me, optional)**
- Flat pools ko 60 → 200 per band (ENDLESS-CONTENT.md ka floor)
- Know-Me 120 → 600
- **Abhi zaroori nahi:** seen-set 25 draws tak repeat rokta hai, aur 60/band se
  ek couple mahino khel sakta hai. Ye launch ke baad content packs se bhar denge.

---

## Content files

```
content/
  between-us.cards.json          180  ✅
  dice.matrix.json               152  ✅ 7,776 rolls
  spin.wedges.json               131  ✅ 36,000 outcomes
  scene-setter.slots.json        138  ✅ 8,640 scenarios
  brain-battle.templates.ts       16  ✅ unbounded
  confession-cherry.json         180  ✅ 60/60/60
  dare-me.json                   180  ✅ 60/60/60
  would-you-rather.json          180  ✅ 60/60/60 pairs
  truth-or-tease.json            180  ✅ 60/60/60
  blush-quiz.json                 90  ✅ 30/30/30
  truth-or-challenge.json         60  ✅
  know-me.questions.json         120  ✅
  draw-together.words.json       150  ✅
```

## Band discipline

| Band | Age | Ceiling | Kya likha gaya |
|---|---|---|---|
| **Soft** | 15+ | Flirty, clothed, sweet | Whispers, forehead kisses, hand massage, compliments |
| **Sensual** | 18+ | Clothes come off, explicit not graphic | Neck kisses, undressing, marks, teasing, hands under clothes |
| **Wild** | 21+ | Fully graphic, nothing held back | Oral, positions, control/restraint, edging, finishing |

Har band ka apna pool hai — Soft me kabhi Wild content nahi aayega.

## Authoring rules (har item pe enforced)

1. `en` + `hi` dono — missing `hi` = build fail
2. Hindi **bol-chaal**, literary nahi
3. ≤180 chars — ek screen, no scroll
4. Koi emoji, koi HTML/markdown
5. Stable ids — `<game>-<band>-<nnn>`
6. Band discipline — content smuggling nahi
7. Dono partner act karein — ek hamesha dene wala nahi
8. Pass hamesha free, koi shaming copy nahi
