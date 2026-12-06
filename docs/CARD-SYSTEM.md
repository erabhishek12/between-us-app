# CARD-SYSTEM.md

> The card registry, the 180-image mapping, deck logic, draw/flip/discard, and the
> back-face masking rule.

**Related:** [ASSETS.md](./ASSETS.md) · [BETWEEN-US.md](./BETWEEN-US.md) · [3D.md](./3D.md) · [ANIMATION.md](./ANIMATION.md) · [CONTENT-SCHEMA.md](./CONTENT-SCHEMA.md) · [GAME-ENGINE.md](./GAME-ENGINE.md)

---

## 1. The asset-integrity rule

**180 card images are generated before the build** from
[CARD-IMAGE-PROMPTS.md](./CARD-IMAGE-PROMPTS.md) — see
[ASSET-GENERATION-GUIDE.md](./ASSET-GENERATION-GUIDE.md). Once generated they are
immutable input to everything below. They are named sequentially:

```
card-01, card-02, card-03, ... card-99, card-100, ... card-180
```

Absolute rules:

| Rule | Detail |
|---|---|
| Never rename | The filenames are fixed |
| Never invent new names | No `card-181`, no `soft-back`, no `placeholder` |
| Never substitute placeholders | A missing asset is an error, not a fallback |
| Never hardcode the extension | Discover it at build time (currently `.webp`) |
| Never silently fall back | Missing `card-127` must not render `card-126` |

### Zero-padding

Cards 1-99 are **two-digit zero-padded**. Cards 100-180 are **three digits, no
extra padding**. This matches the files on disk exactly.

```
card-01 ... card-09    two digits
card-10 ... card-99    two digits
card-100 ... card-180  three digits
```

```ts
export const assetBaseName = (n: number): string =>
  n < 100 ? `card-${String(n).padStart(2, '0')}` : `card-${n}`;
```

> Do not "simplify" this to `padStart(3,'0')`. That produces `card-001`, which
> does not exist on disk.

---

## 2. Verified mapping

The master prompt permits a verified existing mapping to take precedence. The
content file in this repository has been audited and **matches the canonical
block layout**, so the canonical mapping is authoritative:

| Mode | Card IDs | Image assets | Challenges | Conditions |
|---|---|---|---|---|
| Soft Romance | `soft-01` … `soft-60` | `card-01` … `card-60` | `soft-01`-`soft-50` | `soft-51`-`soft-60` |
| Sensual Passion | `sensual-01` … `sensual-60` | `card-61` … `card-120` | `sensual-01`-`sensual-50` | `sensual-51`-`sensual-60` |
| Wild Intimacy | `wild-01` … `wild-60` | `card-121` … `card-180` | `wild-01`-`wild-50` | `wild-51`-`wild-60` |

Formula:

```ts
const MODE_OFFSET = { soft: 0, sensual: 60, wild: 120 } as const;

// stable ID -> image number
export function cardNumber(mode: Mode, index: number): number {
  return MODE_OFFSET[mode] + index;   // index is 1..60
}
```

Verified totals: **180 cards, 150 challenges, 30 conditions, 180 unique assets,
180 unique IDs, zero collisions.**

The machine-readable registry is at
[`content/between-us.cards.json`](./content/between-us.cards.json).

---

## 3. Card ID scheme

A card has **two identifiers** and they must not be confused.

| Identifier | Example | Purpose | Stable? |
|---|---|---|---|
| `id` | `sensual-07` | Logical identity, save data, realtime events | Yes, forever |
| `asset` | `card-67` | Which image file to load | Yes, tied to disk |

Save files and realtime payloads reference **`id` only**. If artwork is ever
re-cut, only the asset mapping changes and existing sessions still resolve.

---

## 4. Card data shape

```ts
type Mode = 'soft' | 'sensual' | 'wild';
type CardType = 'challenge' | 'condition';

interface Card {
  id: string;            // "soft-01"
  mode: Mode;
  type: CardType;
  index: number;         // 1..60 within mode
  cardNumber: number;    // 1..180 global
  asset: string;         // "card-01" (no extension)
  title: string;         // "Sweet Compliment"
  prompt: string;        // the challenge text
  durationSec?: number;  // optional timer
  intensity: 1 | 2 | 3;  // matches mode tier
  tags?: string[];
}
```

Full schema, validation rules and length budgets in
[CONTENT-SCHEMA.md](./CONTENT-SCHEMA.md).

---

## 5. Front and back faces

> **Both faces render the SAME image asset.** This is a hard product rule.

```
.playing-card
  .playing-card-inner
    .card-front
      .card-art        <- card-07.webp
    .card-back
      .card-art        <- card-07.webp  (identical src)
```

One network request. The second `<img>` resolves from cache.

### Front face composition

| Layer | Content |
|---|---|
| Art | Full-bleed image, `object-fit: cover`, unfiltered, full quality |
| Frame | Metal border, `--card-frame-width` |
| Scrim | Bottom-weighted gradient for text legibility |
| Content | Mode marker, card number, title, prompt, timer, controls |
| Sheen | Specular sweep |

### Back face composition

| Layer | Content |
|---|---|
| Art | **Same image**, heavily treated (see below) |
| Mask | Darkening overlay |
| Pattern | Guilloche texture |
| Emblem | Mode emblem in metal |
| Frame | Metal border, identical to front |
| Sheen | Specular sweep |

**No text. No title. No prompt. No number.** Nothing readable.

---

## 6. Back-face masking

### Requirement

The back must reuse the card's own artwork so the object feels cohesive, while
making it **impossible** to infer the challenge before the flip.

### Visual treatment

```css
.card-back .card-art {
  filter: blur(14px) saturate(.55) brightness(.34) contrast(1.1);
  transform: scale(1.18);       /* prevents blur bleed at edges */
  opacity: .85;
}

.card-back .card-mask {
  position: absolute; inset: 0;
  background:
    radial-gradient(78% 62% at 50% 44%,
      rgba(0,0,0,.55) 0%, rgba(0,0,0,.80) 58%, rgba(0,0,0,.93) 100%),
    linear-gradient(160deg,
      color-mix(in oklab, var(--accent-strong) 22%, transparent) 0%,
      transparent 46%,
      color-mix(in oklab, var(--c-ink-950) 55%, transparent) 100%);
}

.card-back .card-pattern {
  position: absolute; inset: 0;
  background-image: url("/assets/between-us/patterns/guilloche.svg");
  background-size: 180px 180px;
  opacity: .06;
  mix-blend-mode: overlay;
}

.card-back .card-emblem {
  position: absolute; inset-block-start: 50%; inset-inline-start: 50%;
  translate: -50% -50%;
  inline-size: 34cqw; aspect-ratio: 1;
  opacity: .9;
}
```

### Defence in depth

Masking is **cosmetic**, not a security boundary. Three independent protections:

1. **No content in the DOM.** The back subtree contains zero challenge text.
2. **Visual mask.** Blur + darkening even if art is somehow visible.
3. **Content mounted on demand.** `.card-content` is populated only when the
   state machine enters `FLIPPING`. See
   [GAME-ENGINE.md](./GAME-ENGINE.md#4-state-table).

### Verification

Open DevTools at rest with a card in the deck. Search the card subtree for the
challenge text. **Zero matches is the pass condition.**

### Edge cases

| Case | Handling |
|---|---|
| Blur unsupported | Mask opacity raises to .95; art effectively hidden |
| Very light artwork | Mask floor of 80% opacity guarantees occlusion |
| Slow image load | Back shows frame + emblem on `--surface-raised`; never a broken icon |
| High-DPI moire from pattern | Pattern is SVG, resolution independent |

---

## 7. Deck construction

```ts
interface DeckState {
  mode: Mode;
  drawPile: string[];      // card ids, index 0 = top
  discardPile: string[];
  currentCard: string | null;
  conditionPool: string[]; // unused condition ids
  usedConditions: string[];
  seed: number;
}
```

### Build sequence

1. Take the 50 **challenge** ids for the mode.
2. Shuffle with a seeded Fisher-Yates.
3. That ordered list is `drawPile`.
4. The 10 **condition** ids go to `conditionPool`, shuffled separately.

> Conditions are **never** shuffled into the draw pile. They are injected by the
> ConditionEngine. See [BETWEEN-US.md](./BETWEEN-US.md#7-condition-engine).

### Seeded shuffle

```ts
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], seed: number): T[] {
  const rnd = mulberry32(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
```

**Why seeded:** long-distance mode must produce an identical deck on both
devices from a single shared seed, with no per-card network traffic.
See [REALTIME.md](./REALTIME.md#5-deterministic-deck).

---

## 8. Draw logic

```ts
function draw(state: DeckState): { card: Card; state: DeckState } {
  if (state.drawPile.length === 0) throw new DeckExhausted();
  const [topId, ...rest] = state.drawPile;
  return {
    card: registry.get(topId)!,
    state: {
      ...state,
      drawPile: rest,
      discardPile: state.currentCard
        ? [state.currentCard, ...state.discardPile]
        : state.discardPile,
      currentCard: topId,
    },
  };
}
```

Rules:
- A card is **never** drawn twice in a session.
- The draw pile is **not** reshuffled when exhausted — the session ends.
- Discard order is preserved for the session summary.

---

## 9. Preloading

| Priority | What | When |
|---|---|---|
| Immediate | Current card | On draw |
| High | Next 2 cards | On draw settle |
| Low | Next 3-6 | Idle callback |
| Never | Other modes | Only on mode select |

```ts
function preload(ids: string[], priority: 'high' | 'low') {
  ids.forEach(id => {
    const img = new Image();
    img.decoding = 'async';
    if ('fetchPriority' in img) (img as any).fetchPriority = priority;
    img.src = assetUrl(registry.get(id)!.asset);
  });
}
```

A mode's 60 images at ~200KB average is ~12MB. **Never preload a whole mode.**
See [PERFORMANCE.md](./PERFORMANCE.md#4-image-strategy).

---

## 10. Discard

On complete or pass, the active card leaves:

1. Card rotates `-8deg`, translates down-left 40px, scales to .92
2. Opacity to 0 over 320ms `--ease-in-soft`
3. Card is removed from DOM
4. Deck top layer re-seats

The discard pile is **not** rendered as a visible stack in MVP — it is data only.
Optional V2 feature in [ROADMAP.md](./ROADMAP.md).

---

## 11. Registry API

```ts
interface CardRegistry {
  get(id: string): Card | undefined;
  getByNumber(n: number): Card | undefined;
  byMode(mode: Mode): Card[];
  challenges(mode: Mode): Card[];
  conditions(mode: Mode): Card[];
  assetUrl(id: string): string;
  validate(): ValidationReport;
}
```

The registry is built **once** at module load from
`content/between-us.cards.json` and frozen. Never mutate it at runtime.

---

## 12. Validation

Runs in development on boot, and in CI. See
[ASSETS.md](./ASSETS.md#6-validation-routine).

Checks:

- [ ] Exactly 180 entries
- [ ] Card numbers 1-180, each present exactly once
- [ ] 60 per mode; 50 challenges + 10 conditions per mode
- [ ] All ids unique, all assets unique
- [ ] Every asset file exists on disk
- [ ] Every card has a non-empty title and prompt
- [ ] Prompt length within budget
- [ ] No id maps to two assets and no asset to two ids

Failure output must be explicit:

```
[Between Us] ASSET VALIDATION FAILED
Missing file: /assets/between-us/cards/card-127.webp
Referenced by: wild-07
Build halted. Do not fall back to another card image.
```

---

## Acceptance criteria

- [ ] `assetBaseName()` returns `card-07` for 7 and `card-127` for 127.
- [ ] All 180 assets resolve; validation passes clean.
- [ ] Front and back of a card issue exactly **one** network request.
- [ ] Searching the DOM for challenge text at rest returns zero matches.
- [ ] Conditions never appear in `drawPile`.
- [ ] Same seed produces an identical deck order on two devices.
- [ ] No card repeats within a session.
- [ ] A deliberately deleted asset halts the build with a named error.
