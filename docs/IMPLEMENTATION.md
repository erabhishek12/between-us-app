# IMPLEMENTATION.md

> Build order, coding conventions, and the practical hints a developer needs to
> start on day one.

**Related:** [ARCHITECTURE.md](./ARCHITECTURE.md) · [ROADMAP.md](./ROADMAP.md) · [COMPONENTS.md](./COMPONENTS.md) · [TESTING.md](./TESTING.md) · [CARD-SYSTEM.md](./CARD-SYSTEM.md)

---

## 1. Build order

Strictly sequential. Each phase produces something demonstrable.

| Phase | Deliverable | Depends on |
|---|---|---|
| **0** | Tokens, base CSS, materials | [DESIGN-TOKENS.md](./DESIGN-TOKENS.md) |
| **1** | Asset registry + validation, card registry from JSON | [ASSETS.md](./ASSETS.md), [CARD-SYSTEM.md](./CARD-SYSTEM.md) |
| **2** | Static 3D card — correct geometry, both faces, masked back | [3D.md](./3D.md) |
| **3** | Deck stack, hover/tilt | [3D.md](./3D.md) |
| **4** | Flip animation with full choreography | [ANIMATION.md](./ANIMATION.md) |
| **5** | State machine, no animation | [STATE-MACHINE.md](./STATE-MACHINE.md) |
| **6** | Wire machine to animations (draw, reveal, discard) | [GAME-ENGINE.md](./GAME-ENGINE.md) |
| **7** | Shuffle | [ANIMATION.md](./ANIMATION.md#5-shuffle) |
| **8** | Condition engine | [BETWEEN-US.md](./BETWEEN-US.md#7-condition-engine) |
| **9** | HUD, controls, timer, responsive layout | [RESPONSIVE.md](./RESPONSIVE.md) |
| **10** | Mode select, deck intro, session summary | [BETWEEN-US.md](./BETWEEN-US.md) |
| **11** | Sound | [SOUND-SFX.md](./SOUND-SFX.md) |
| **12** | Persistence + resume | [GAME-ENGINE.md](./GAME-ENGINE.md#6-persistence-and-resume) |
| **13** | Accessibility pass | [ACCESSIBILITY.md](./ACCESSIBILITY.md) |
| **14** | App shell, nav, Home | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| **15** | Profile, partner connection, dates | [PROFILE-RELATIONSHIP.md](./PROFILE-RELATIONSHIP.md) |
| **16** | Memories | [MEMORIES.md](./MEMORIES.md) |
| **17** | Second game (XO) to prove the interface | [GAMES.md](./GAMES.md) |
| **18** | Realtime | [REALTIME.md](./REALTIME.md) |
| **19** | Remaining games | [GAMES.md](./GAMES.md) |
| **20** | Progress, achievements, surprises | [ROADMAP.md](./ROADMAP.md) |

> **Do not start phase 4 before phase 2 looks right when static.** Animating a
> card that has no physical presence produces a fast-moving flat rectangle.

---

## 2. Day one

```bash
npm create vite@latest couple-app -- --template react-ts
cd couple-app
npm i gsap zustand zod
npm i -D vitest @testing-library/react @playwright/test size-limit
```

Then, in order:

1. Copy `content/between-us.cards.json` into `src/content/`.
2. Write `assetRegistry.ts` with extension discovery.
3. Write the validation routine and run it — **before any UI**.
4. Confirm the console prints `180/180 assets OK`.

If step 4 fails, stop and fix the asset pipeline. Everything downstream depends
on it.

---

## 3. Conventions

### Naming

| Thing | Convention | Example |
|---|---|---|
| Component file | PascalCase | `PlayingCard.tsx` |
| Hook | camelCase, `use` prefix | `useCardTilt.ts` |
| Service | PascalCase class, camelCase instance | `SoundManager` / `sound` |
| Type | PascalCase | `CardRegistry` |
| Constant | SCREAMING_SNAKE | `MODE_OFFSET` |
| CSS class | kebab-case, BEM-ish | `.card-back__mask` |
| Custom property | kebab-case, scoped prefix | `--card-radius` |
| Test file | `*.test.ts` beside source | `deck.test.ts` |

### TypeScript

```jsonc
{
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "exactOptionalPropertyTypes": true,
  "noImplicitOverride": true
}
```

Rules: no `any` (use `unknown` and narrow); no non-null `!` except immediately
after a checked guard; discriminated unions for state; `as const` for literal
maps; runtime validation with zod at every boundary (JSON, API, storage).

### Imports

Order: node builtins, external, internal aliases, relative, styles. Enforced by
`eslint-plugin-import`.

---

## 4. Lint rules that enforce the spec

```js
// eslint.config.js — project-specific guards
rules: {
  // No raw randomness inside games
  'no-restricted-properties': [2, {
    object: 'Math', property: 'random',
    message: 'Use ctx.rng from the seeded session RNG.'
  }],
  // No hardcoded asset paths outside the registry
  'no-restricted-syntax': [2, {
    selector: "Literal[value=/^\\/assets\\//]",
    message: 'Use assetRegistry, never a literal asset path.'
  }],
}
```

Plus a stylelint rule banning hex colours, px radii, ms durations and numeric
`z-index` inside `components/`.

---

## 5. Critical implementation notes

### Card padding

```ts
const cardBaseName = (n: number) =>
  n < 100 ? `card-${String(n).padStart(2, '0')}` : `card-${n}`;
```

`padStart(3, '0')` is wrong. It yields `card-001`, which does not exist.

### Face orientation

The deck rests showing the **back**, so:

```css
.card-back  { transform: rotateY(0deg); }
.card-front { transform: rotateY(180deg); }
```

Reversing these makes the challenge visible at rest — a critical content leak.

### Never mount content early

```tsx
{state.name !== 'READY' && <CardContent card={card} />}
```

The prompt must not exist in the DOM until the flip begins.

### Always resolve animation promises

```ts
await Promise.race([animation.finished, timeout(duration + 150)]);
```

A dropped `transitionend` must never freeze the game.

### Remove will-change

```ts
try { await run(); } finally { el.style.willChange = ''; }
```

Use `finally` so it is cleared even if the animation throws.

---

## 6. Recommended component skeleton

```tsx
export function PlayingCard({ card, flipped, onFlipEnd }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const tilt = useCardTilt(ref);          // writes custom properties only
  const src = assets.cardById(card.id);

  return (
    <article
      ref={ref}
      className="playing-card"
      role="group"
      aria-labelledby={`t-${card.id}`}
      {...tilt.handlers}
    >
      <div className="card-shadow" aria-hidden="true" />
      <div className="playing-card-inner" data-flipped={flipped}>
        <div className="card-face card-back" aria-hidden="true">
          <img className="card-art" src={src} alt="" />
          <div className="card-mask" />
          <div className="card-pattern" />
          <ModeEmblem mode={card.mode} className="card-emblem" />
          <div className="card-frame" />
          <div className="card-sheen" />
        </div>
        <div className="card-face card-front">
          <img className="card-art" src={src} alt=""
               decoding="async" fetchPriority="high" />
          <div className="card-frame" />
          <div className="card-sheen" />
          <div className="card-content-scrim" />
          {flipped && <CardContent card={card} titleId={`t-${card.id}`} />}
        </div>
        <CardEdge />
      </div>
    </article>
  );
}
```

Note: one `src` for both faces; content gated on `flipped`; back is `aria-hidden`.

---

## 7. Git workflow

| Aspect | Convention |
|---|---|
| Branches | `feat/`, `fix/`, `docs/`, `perf/`, `a11y/` |
| Commits | Conventional Commits |
| PR size | Under ~400 changed lines where possible |
| Required checks | typecheck, lint, unit, asset validation, size-limit |
| Review | One approval; two for anything touching the card system |

---

## 8. Definition of done

A task is done when:

- [ ] It matches the specification in the relevant document.
- [ ] Unit tests cover the logic.
- [ ] It works at 360px and 1920px with no scroll during gameplay.
- [ ] It is keyboard operable and screen-reader labelled.
- [ ] It respects reduced motion.
- [ ] It holds 60fps on the reference device.
- [ ] No new lint or type errors.
- [ ] No hardcoded visual literals or asset paths.
- [ ] Cleanup is implemented (listeners, timers, timelines).

---

## 9. Common pitfalls

| Pitfall | Consequence | Prevention |
|---|---|---|
| Flat card with only `rotateY` | Cheap-looking; fails the 3D spec | Build edges and shadow first |
| `padStart(3)` on card names | 404s on cards 1-99 | Use the boundary-aware helper |
| Content mounted before flip | Challenge leak | Gate on state |
| Animating `box-shadow` | Jank | Separate shadow element |
| Permanent `will-change` | GPU exhaustion on mobile | Clear in `finally` |
| Preloading a full mode | 12MB burst | Preload 2-3 ahead |
| `100vh` on mobile | Controls clipped by URL bar | Use `100svh` |
| Conditions in the draw pile | Wrong pacing | Keep a separate pool |
| Client-side surprise hiding | Content visible in DevTools | Gate server-side |
| Forgetting `min-height: 0` in flex | Stage overflows, page scrolls | Set it on the flex child |

---

## Acceptance criteria

- [ ] Asset validation passes before any UI work begins.
- [ ] Phases are built in order; each is demonstrable.
- [ ] Lint rules block raw randomness and literal asset paths.
- [ ] The static card looks physical before animation is added.
- [ ] Every PR passes the required checks.
