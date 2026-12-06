# ANIMATION.md

> Complete motion specification: choreography, timings, easings, transforms,
> interrupt behaviour, and the promise-based animation API.

**Related:** [3D.md](./3D.md) · [DESIGN-TOKENS.md](./DESIGN-TOKENS.md) · [GAME-ENGINE.md](./GAME-ENGINE.md) · [MICROINTERACTIONS.md](./MICROINTERACTIONS.md) · [PERFORMANCE.md](./PERFORMANCE.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md)

---

## 1. Motion principles

| Principle | Rule |
|---|---|
| **Weight** | Heavy objects (deck, card) accelerate slowly and settle. Light UI (toast, chip) is quick. |
| **Continuity** | Objects travel between states. Nothing appears or disappears in place without a reason. |
| **Anticipation** | Big moves start with a small counter-move (deck compresses before a card rises). |
| **Follow-through** | Motion settles with a small overshoot on physical objects only. |
| **One focus** | Never animate two competing focal points simultaneously. |
| **Purpose** | Every animation communicates state. Decoration for its own sake is removed. |

### Prohibited motion

Explicitly banned by the product specification:

- Bouncing text
- Excessive scaling (>1.1 on content)
- Flashing / strobing
- Neon glow pulses on every element
- Childish particle explosions, confetti bursts
- Random CSS jitter as a "shuffle"
- Cards that merely fade to change state
- Instant `innerHTML` replacement of the card

---

## 2. The animation API

Every named animation returns a **Promise** so the state machine can await it.

```ts
export interface AnimationAPI {
  animateModeEnter(mode: Mode): Promise<void>;
  animateDeckIntro(): Promise<void>;
  animateShuffle(): Promise<void>;
  animateDraw(): Promise<void>;
  animateFlip(): Promise<void>;
  animateReveal(): Promise<void>;
  animateComplete(): Promise<void>;
  animatePass(): Promise<void>;
  animateConditionReveal(c: Card): Promise<void>;
  animateRoundTransition(): Promise<void>;
  animateSessionComplete(): Promise<void>;
}
```

Usage:

```ts
await anim.animateDraw();
await anim.animateFlip();
revealCard();
await anim.animateReveal();
startTimerIfAny();
```

### Safety contract

Every animation promise **must** resolve. Guard against dropped events:

```ts
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | void> {
  return Promise.race([p, new Promise<void>(r => setTimeout(r, ms))]);
}
```

Timeout = nominal duration + 150ms. A dropped `transitionend` must never
deadlock the game. See [GAME-ENGINE.md](./GAME-ENGINE.md#6-animation-gating).

### Interrupt behaviour

| Situation | Behaviour |
|---|---|
| User pauses mid-animation | Animation completes, then pause applies |
| User navigates away | Timeline killed, promise resolves immediately, DOM reset |
| Duplicate trigger | Ignored — the state machine blocks re-entry |
| Reduced motion | Timeline replaced by an instant state set, promise resolves next frame |

---

## 3. Implementation strategy

| If available | Use |
|---|---|
| GSAP | `gsap.timeline()` — preferred for shuffle and draw |
| No GSAP | Web Animations API with `Promise.all(anims.map(a => a.finished))` |
| Simple state changes | CSS transition + `transitionend` |

Do not mix approaches within a single sequence.

### GSAP timeline pattern

```ts
export function animateShuffle(deck: HTMLElement): Promise<void> {
  return new Promise(resolve => {
    const layers = [...deck.querySelectorAll<HTMLElement>('.deck-layer')];
    const tl = gsap.timeline({ onComplete: resolve, defaults: { ease: 'power2.inOut' }});
    // ... see section 5
  });
}
```

### WAAPI fallback pattern

```ts
export async function animateShuffleWAAPI(deck: HTMLElement) {
  const layers = [...deck.querySelectorAll<HTMLElement>('.deck-layer')];
  const anims = layers.map((el, i) =>
    el.animate(KEYFRAMES[i], { duration: 1500, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'none' }));
  await Promise.all(anims.map(a => a.finished));
}
```

---

## 4. Deck intro

### UX

The deck assembles itself out of the dark, as if being set down on the table.

### Timeline (760ms)

| Time | What | Transform | Easing |
|---|---|---|---|
| 0 | Shadow fades in | `opacity 0 -> .8` | linear |
| 0-420 | Layers drop in, staggered 55ms, deepest first | `translateY(-30px) -> 0`, `opacity 0 -> 1` | `--ease-out-soft` |
| 380-620 | Stack compresses slightly | `scaleY(1.04 -> 1)` | `--ease-settle` |
| 560-760 | Metal frame catches light | sheen sweep across top card | `--ease-standard` |

SFX: soft card-set sound at 420ms. See [SOUND-SFX.md](./SOUND-SFX.md).

---

## 5. Shuffle

### Requirement

The shuffle is a **major interaction**, not a transition. It must read as a real
riffle shuffle.

Explicitly forbidden: random jitter, fading cards, a single flat rotation,
instant deck replacement.

### Choreography (1500ms, within the 1200-1800ms budget)

| # | Phase | Time | Motion |
|---|---|---|---|
| 1 | Settle | 0-120 | Deck compresses `scaleY(1 -> .97)`, shadow tightens |
| 2 | Lift | 120-280 | Top 3 layers rise `translateZ(0 -> 34px)` |
| 3 | Split | 280-480 | Deck divides: even layers go left `-42px`, odd right `+42px`, each rotating `-+4deg` |
| 4 | Separate | 480-620 | Groups reach max separation, tilt `rotateY(-+12deg)` |
| 5 | Fan | 620-780 | Within each group, layers fan `rotate(-+2.5deg)` progressively |
| 6 | Interleave | 780-1080 | Groups sweep back toward centre, alternating Z so they pass through each other; slight `translateY` arc |
| 7 | Compress | 1080-1260 | All layers converge to centre, `translateZ` collapses to deck steps |
| 8 | Rotate | 1200-1360 | Whole deck `rotate(-3deg -> 0)` |
| 9 | Settle | 1300-1460 | `scaleY(.97 -> 1)` with `--ease-settle` overshoot |
| 10 | Ready | 1460-1500 | Top card sheen sweep; Draw button enables |

### Implementation Hint

```ts
export function animateShuffle(deck: HTMLElement): Promise<void> {
  const L = [...deck.querySelectorAll<HTMLElement>('.deck-layer, .deck-top')];
  const left  = L.filter((_, i) => i % 2 === 0);
  const right = L.filter((_, i) => i % 2 === 1);

  return new Promise(resolve => {
    const tl = gsap.timeline({ onComplete: resolve });

    tl.to(deck, { scaleY: .97, duration: .12, ease: 'power2.out' })
      .to(L.slice(0, 3), { z: 34, duration: .16, stagger: .02 }, 0.12)
      .to(left,  { x: -42, rotate: -4, rotateY: -12, duration: .2, stagger: .015 }, 0.28)
      .to(right, { x:  42, rotate:  4, rotateY:  12, duration: .2, stagger: .015 }, 0.28)
      .to(left,  { rotate: -2.5, stagger: .02, duration: .16 }, 0.62)
      .to(right, { rotate:  2.5, stagger: .02, duration: .16 }, 0.62)
      .to(L, {
        x: 0, rotateY: 0,
        z: (i: number) => -i * 2.5,
        duration: .3,
        stagger: { each: .012, from: 'edges' },
        ease: 'power3.inOut',
      }, 0.78)
      .to(L, { rotate: 0, duration: .18, stagger: .008 }, 1.08)
      .to(deck, { rotate: 0, duration: .16 }, 1.20)
      .to(deck, { scaleY: 1, duration: .16, ease: 'back.out(1.6)' }, 1.30);
  });
}
```

**Performance:** only `transform` properties are animated. Add
`will-change: transform` to layers on start, remove on complete.

SFX: layered riffle sound triggered at phase 6, single set-down at phase 9.

### Acceptance criteria

- [ ] Duration lands between 1.2s and 1.8s.
- [ ] All ten phases are visually distinguishable in a slow-motion capture.
- [ ] Cards visibly interleave — two groups pass through each other.
- [ ] 60fps on mid-range Android.
- [ ] Draw is disabled for the whole duration.

---

## 6. Card draw

### Requirement

The user must feel a physical card being lifted off a stack, not an
`innerHTML` swap.

### Choreography (900ms)

| # | Phase | Time | Motion |
|---|---|---|---|
| 1 | Press | 0-80 | Button `scale(.96)`, haptic tick |
| 2 | Compress | 60-180 | Deck `scaleY(1 -> .975)`, shadow tightens |
| 3 | Rise | 180-380 | Top card `translateZ(0 -> 80px)`, `translateY(0 -> -14px)`, shadow scales 1 -> 1.3 and fades .8 -> .5 |
| 4 | Separate | 320-460 | Card clears the stack; remaining layers re-seat upward by one step |
| 5 | Rotate | 380-560 | Card `rotate(-6deg -> 0)` and `rotateY(8deg -> 0)` as it turns to face the player |
| 6 | Travel | 460-720 | Card moves to stage centre along a slight arc; `translateZ` peaks at `--z-lift-draw` (160px) |
| 7 | Arrive | 700-820 | Settles to centre, `translateZ` eases to 40px, shadow returns to .7 |
| 8 | Handoff | 820-900 | Card is now the active card; flip begins |

The card **never leaves the DOM** during this transfer. The same element is
promoted from deck-top to active card by changing its parent transform context —
or, if the framework forces a remount, by using a FLIP technique to keep the
visual position continuous.

### Implementation Hint

```ts
export async function animateDraw(card: HTMLElement, deck: HTMLElement) {
  const tl = gsap.timeline();
  tl.to(deck, { scaleY: .975, duration: .12 }, 0.06)
    .to(card, { z: 80, y: -14, duration: .2, ease: 'power2.out' }, 0.18)
    .to(card, { rotate: 0, rotateY: 0, duration: .18 }, 0.38)
    .to(card, { x: 0, y: 0, z: 160, duration: .26, ease: 'power3.inOut' }, 0.46)
    .to(card, { z: 40, duration: .12, ease: 'power2.out' }, 0.70)
    .to(deck, { scaleY: 1, duration: .14 }, 0.62);
  await tl.then();
}
```

### Edge cases

| Case | Handling |
|---|---|
| Double click | Blocked by state machine; second click is a no-op |
| Deck empty | Draw disabled; empty-deck state shown |
| Slow image | Draw proceeds; card back is always renderable without the image |

---

## 7. Card flip

### Requirement

A real 3D two-face flip with depth, scale, shadow response and a light sweep.
Never a bare `rotateY`.

### Choreography (850ms)

| Property | 0% | 25% | 50% | 75% | 100% |
|---|---|---|---|---|---|
| `rotateY` | 0 | 52deg | 90deg | 140deg | 180deg |
| `translateZ` | 40px | 74px | 90px | 66px | 40px |
| `scale` | 1 | 1.035 | 1.06 | 1.03 | 1 |
| `rotateZ` | 0 | -1.6deg | 0 | 1.4deg | 0 |
| Shadow scale | 1 | 1.22 | 1.34 | 1.18 | 1 |
| Shadow opacity | .75 | .52 | .42 | .58 | .75 |
| Sheen position | 8% | 40% | 62% | 84% | 100% |
| Sheen opacity | .18 | .55 | .82 | .46 | .16 |

Easing: `--ease-card` (`cubic-bezier(.22,1,.36,1)`).

### Implementation Hint

```css
.playing-card-inner {
  transform:
    rotateY(var(--flip, 0deg))
    translateZ(var(--flip-z, 40px))
    scale(var(--flip-scale, 1))
    rotateZ(var(--flip-tilt, 0deg));
  transition: transform var(--dur-flip) var(--ease-card);
}
```

Drive `--flip-z`, `--flip-scale`, `--flip-tilt` with a parallel WAAPI animation
on the same element, or with a GSAP tween on the custom properties.

```ts
export function animateFlip(inner: HTMLElement): Promise<void> {
  return new Promise(resolve => {
    inner.style.willChange = 'transform';
    const tl = gsap.timeline({
      onComplete: () => { inner.style.willChange = ''; resolve(); }
    });
    tl.to(inner, {
      '--flip': '180deg', duration: .85, ease: 'expo.out',
    }, 0)
    .to(inner, { '--flip-z': 90, '--flip-scale': 1.06, duration: .42, ease: 'power2.out' }, 0)
    .to(inner, { '--flip-z': 40, '--flip-scale': 1, duration: .43, ease: 'power2.inOut' }, .42);
  });
}
```

SFX: a single card-flip whoosh, peaking at ~45% of the duration.

### Acceptance criteria

- [ ] Duration between 700ms and 1000ms.
- [ ] Card visibly moves toward the viewer mid-flip.
- [ ] Shadow grows and lightens as the card lifts.
- [ ] Sheen sweeps once, peaking near the halfway point.
- [ ] No flash or gap at the 90deg edge-on moment.
- [ ] Front content is not readable at any point before 90deg.

---

## 8. Card reveal

### Requirement

Information appears in a deliberate order so the eye is led, not flooded.

### Order and timing

Base delay 60ms after flip completes, then `--dur-reveal-step` (90ms) between items.

| # | Item | Delay | Motion |
|---|---|---|---|
| 1 | Mode marker | 0 | `opacity 0->1`, `translateY 6px->0` |
| 2 | Card number | 90 | same |
| 3 | Title | 180 | `opacity 0->1`, `translateY 10px->0` |
| 4 | Challenge prompt | 270 | `opacity 0->1`, `translateY 12px->0` |
| 5 | Timer (if any) | 360 | `opacity 0->1`, `scale .94->1` |
| 6 | Action controls | 450 | `opacity 0->1`, `translateY 8px->0` |

Each item: 260ms, `--ease-out-soft`.

**Never** bounce, spin, letter-stagger, or type-write these. The prompt must be
readable the instant it lands.

### Implementation Hint

```css
.reveal-item {
  opacity: 0;
  translate: 0 var(--reveal-offset, 8px);
  animation: reveal-in 260ms var(--ease-out-soft) forwards;
  animation-delay: calc(var(--reveal-index) * var(--dur-reveal-step));
}
@keyframes reveal-in { to { opacity: 1; translate: 0 0; } }
```

Set `--reveal-index` per element. Under reduced motion, drop the translate and
shorten to 120ms — but keep the stagger, because the ordering is information.

---

## 9. Condition reveal

### Requirement

Must read as a **rare event**, clearly different from a normal card.

### Choreography (1600ms)

| # | Phase | Time | Motion |
|---|---|---|---|
| 1 | Dim | 0-200 | Stage scrim `opacity 0 -> .78`; active card recedes `translateZ -60px`, blur 4px |
| 2 | Camera | 120-420 | Perspective 1200px -> 1000px |
| 3 | Rise | 200-620 | Condition card scales `.8 -> 1`, `translateY 40px -> 0`, already face-up |
| 4 | Emblem | 480-980 | SVG stroke-dashoffset draws the mode emblem |
| 5 | Title | 820-1080 | Fade + rise |
| 6 | Rule text | 940-1220 | Fade + rise |
| 7 | Duration chip | 1080-1300 | Fade + scale |
| 8 | Acknowledge | 1240-1460 | Button fades in |
| 9 | Hold | 1460-1600 | Settle; a single slow sheen sweep |

Dismissal: card scales to .3 and translates to the HUD chip position over 420ms
`--ease-in-soft`, then the chip pops in at `scale(.9 -> 1)` over 180ms.

SFX: a distinct low chime, used **only** for conditions.

### Acceptance criteria

- [ ] Visually unmistakable from a normal draw.
- [ ] Requires explicit acknowledgement — never auto-dismisses.
- [ ] Card visually travels into the HUD chip on dismiss.
- [ ] Condition SFX is unique in the sound set.

---

## 10. Complete and pass

### Complete (520ms)

| Time | Motion |
|---|---|
| 0-120 | Button press feedback; a thin accent ring sweeps the card border once |
| 100-360 | Card `rotate(4deg)`, `translateY(-10px)`, `scale(1.02)` — a small lift of satisfaction |
| 300-520 | Card `translateY(60px)`, `rotate(-8deg)`, `scale(.9)`, `opacity -> 0` |

### Pass (400ms)

| Time | Motion |
|---|---|
| 0-80 | Button press feedback |
| 60-400 | Card slides left `-70px`, `rotate(-10deg)`, `scale(.92)`, `opacity -> 0` |

**Pass has no negative styling.** No red, no shake, no down-arrow, no sad sound.
It uses the same neutral discard family as complete, in a different direction.

---

## 11. Round transition

Between discard and the next `READY` (340ms):

| Time | Motion |
|---|---|
| 0-140 | Deck top layer re-seats, `translateY 3px -> 0` |
| 100-260 | Progress rail advances with a 200ms width tween |
| 200-340 | Draw button re-enables, brief sheen across its surface |

Keep this short. Long gaps between cards kill the game's rhythm.

---

## 12. Mode enter and session complete

### Mode enter (700ms)

Chosen deck flies toward camera and dissolves into the Deck Intro; background
retints to the new mode over 400ms via token swap; emblem crossfades.

### Session complete (1200ms)

| Time | Motion |
|---|---|
| 0-300 | Stage dims, camera pulls back to 1400px |
| 200-700 | Played cards fan out in a shallow arc behind the summary panel, staggered 40ms |
| 500-900 | Summary panel rises, glass material |
| 800-1200 | Stats count up (duration, cards, streak) with 400ms numeric tweens |

Numeric count-ups use `tabular-nums` so the panel does not reflow.

---

## 13. Reduced motion

| Animation | Reduced-motion behaviour |
|---|---|
| Shuffle | 1 frame; deck simply re-renders shuffled, with a brief opacity dip |
| Draw | Card crossfades to centre, 120ms |
| Flip | Instant face swap, 1ms |
| Reveal | Stagger retained, opacity only, 120ms each |
| Condition | Scrim + panel fade, 160ms, no camera move |
| Complete/Pass | 120ms opacity fade |
| Idle motions | Removed entirely |

The **sequence and information order are preserved** in every case.
See [ACCESSIBILITY.md](./ACCESSIBILITY.md#5-reduced-motion).

---

## 14. Performance rules

- Animate `transform` and `opacity` only. Never `width`, `height`, `top`, `left`,
  `margin`, or `box-shadow` on a moving object.
- Shadow changes are applied to a **separate shadow element** via `transform`
  and `opacity`, never by tweening `box-shadow`.
- `will-change: transform` added on animation start, removed on complete.
- Never animate `filter: blur()` on a full-size surface.
- Cap concurrently animating elements at ~12.
- Kill all timelines on unmount.

Budget and measurement: [PERFORMANCE.md](./PERFORMANCE.md).

---

## Acceptance criteria

- [ ] Every animation function returns a promise that always resolves.
- [ ] A dropped `transitionend` cannot deadlock the game (timeout proven by test).
- [ ] No prohibited motion appears anywhere in the product.
- [ ] Shuffle is a true ten-phase riffle within 1.2-1.8s.
- [ ] Draw and flip together read as one continuous physical action.
- [ ] Reveal order matches section 8 exactly.
- [ ] Reduced motion removes movement but preserves sequence.
- [ ] 60fps sustained through shuffle, draw and flip on mid-range Android.
