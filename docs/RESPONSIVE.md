# RESPONSIVE.md

> Viewport strategy, the no-scroll gameplay rule, breakpoint behaviour, and safe
> areas.

**Related:** [DESIGN.md](./DESIGN.md) · [DESIGN-TOKENS.md](./DESIGN-TOKENS.md) · [3D.md](./3D.md) · [BETWEEN-US.md](./BETWEEN-US.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md)

---

## 1. The no-scroll rule

> **Gameplay must fit the viewport. No page scrolling during a game. Ever.**

Forbidden during gameplay:

- Vertical scrollbar
- Horizontal overflow
- Content below the fold
- Large empty gaps
- Cards shrunk to unreadable size on mobile

Content screens (Memories, Settings) **may** scroll. The game stage may not.

---

## 2. Viewport units

| Unit | Use | Why |
|---|---|---|
| `100dvh` | Desktop stage height | Dynamic, correct with browser chrome |
| `100svh` | Mobile stage height | Smallest viewport — safe when URL bar is visible |
| `100lvh` | Never for gameplay | Largest viewport causes clipping when chrome shows |
| `dvw` / `svw` | Widths | Same reasoning |

```css
.game-stage {
  block-size: 100svh;             /* mobile-safe default */
  overflow: hidden;
  overscroll-behavior: none;
}

@supports (height: 100dvh) {
  @media (min-width: 1024px) {
    .game-stage { block-size: 100dvh; }
  }
}
```

`overscroll-behavior: none` prevents pull-to-refresh interrupting a drag or a
card interaction.

### Fallback chain

```css
.game-stage {
  block-size: 100vh;    /* legacy */
  block-size: 100svh;   /* modern, wins */
}
```

---

## 3. Game stage layout

Three regions in a flex column. The stage takes all remaining space.

```css
.game-root {
  display: flex;
  flex-direction: column;
  block-size: 100svh;
  padding-block-start: env(safe-area-inset-top);
  padding-block-end: env(safe-area-inset-bottom);
  overflow: hidden;
}

.game-hud       { flex: 0 0 var(--hud-height); }
.game-stage     { flex: 1 1 auto; min-block-size: 0; position: relative; }
.game-controls  { flex: 0 0 var(--controls-height); }
```

`min-block-size: 0` on the flex child is **required** — without it the stage
refuses to shrink and forces overflow.

### Card sizing

The card sizes from **available stage space**, never from content:

```css
.playing-card {
  --avail-h: calc(100svh - var(--hud-height) - var(--controls-height) - var(--space-8));
  inline-size: min(78vw, calc(var(--avail-h) * 2 / 3));
  aspect-ratio: var(--card-aspect);
  max-block-size: var(--avail-h);
}

@media (min-width: 1024px) {
  .playing-card {
    --avail-h: calc(100dvh - var(--hud-height) - var(--controls-height) - var(--space-12));
    inline-size: min(340px, calc(var(--avail-h) * 2 / 3));
  }
}
```

Because aspect ratio is fixed, constraining height implicitly constrains width.

---

## 4. Breakpoint behaviour

| Range | Name | Layout |
|---|---|---|
| < 360px | xxs | Single column, minimum card, compact HUD, icon-only controls |
| 360-479 | xs | Standard mobile |
| 480-767 | sm | Large phone; slightly larger card |
| 768-1023 | md | Tablet portrait; deck visible beside card |
| 1024-1279 | lg | Tablet landscape / laptop; full three-region layout |
| 1280-1599 | xl | Desktop; deck, card, and summary rail |
| >= 1600 | 2xl | Large desktop; capped card, wider margins |

### Mobile (< 768px)

```
+---------------------------+
| compact HUD               |  52-64px
+---------------------------+
|                           |
|      [ deck behind ]      |
|       ACTIVE CARD         |  flex 1
|                           |
+---------------------------+
| Pass |  DRAW  | Complete  |  64-88px
+---------------------------+
```

- Deck sits **behind** the active card, slightly offset up-left, at 62% scale.
- Controls are a fixed bottom row, thumb-reachable.
- HUD collapses to emblem + `07/20` + pause.

### Tablet (768-1023px)

Deck moves to the left of the card at 78% scale. Both visible simultaneously.

### Desktop (>= 1024px)

```
+------------------------------------------------+
| HUD: mode | progress rail | turn | pause       |
+------------------------------------------------+
|                                                |
|   [deck]          ACTIVE CARD        [stats]   |
|                                                |
+------------------------------------------------+
|        Pass        DRAW        Complete        |
+------------------------------------------------+
```

Optional right rail shows session stats. It is **never** required — hidden below
1280px with no loss of function.

---

## 5. Orientation

| Orientation | Handling |
|---|---|
| Portrait (default) | Primary target for mobile |
| Landscape phone | Height is scarce: HUD to 44px, controls to 56px, card sizes from height, deck hidden |
| Landscape tablet+ | Desktop layout |

```css
@media (max-height: 480px) and (orientation: landscape) {
  :root { --hud-height: 44px; --controls-height: 56px; }
  .deck { display: none; }
  .game-controls { flex-direction: row; gap: var(--space-3); }
}
```

Never lock orientation, and never show a "please rotate" screen — adapt instead.

---

## 6. Safe areas

Required on notched and gesture-bar devices.

```css
:root {
  --safe-t: env(safe-area-inset-top, 0px);
  --safe-b: env(safe-area-inset-bottom, 0px);
  --safe-l: env(safe-area-inset-left, 0px);
  --safe-r: env(safe-area-inset-right, 0px);
}

.game-root {
  padding-block: var(--safe-t) var(--safe-b);
  padding-inline: var(--safe-l) var(--safe-r);
}

.game-controls {
  padding-block-end: max(var(--space-3), var(--safe-b));
}
```

Requires `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.

Landscape notch: inline safe areas prevent controls sliding under the camera cutout.

---

## 7. Touch targets

| Element | Minimum |
|---|---|
| Any interactive control | 44 x 44 px |
| Primary game action | 56px height on mobile |
| Spacing between adjacent targets | 8px |

Visual size may be smaller than hit area — pad with a pseudo-element:

```css
.icon-button::after {
  content: '';
  position: absolute;
  inset: 50%;
  translate: -50% -50%;
  inline-size: max(100%, var(--tap-target-min));
  block-size: max(100%, var(--tap-target-min));
}
```

---

## 8. Content screens

Non-game screens follow the standard grid and **may** scroll.

| Screen | Behaviour |
|---|---|
| Home | Vertical scroll; hero sized to `min(46svh, 380px)` |
| Play library | Grid: 1 col xs, 2 sm, 3 md, 4 lg |
| Memories | Masonry: 2 cols mobile, 3 tablet, 4 desktop |
| Us | Single column, max 720px, centred |
| Settings | Single column, max 640px, grouped sections |

Bottom navigation adds `padding-block-end: calc(var(--nav-height) + var(--safe-b))`
to scroll containers so content is never trapped behind it.

---

## 9. Testing matrix

| Device class | Viewport | Must verify |
|---|---|---|
| Small phone | 360 x 640 | Card readable, no scroll, controls reachable |
| iPhone SE | 375 x 667 | Same |
| iPhone 14 Pro | 393 x 852 | Safe areas respected |
| Pixel 7 | 412 x 915 | Gesture bar clearance |
| iPad portrait | 768 x 1024 | Deck + card both visible |
| iPad landscape | 1024 x 768 | Desktop layout, no clipping |
| Laptop | 1440 x 900 | Full layout |
| Large desktop | 1920 x 1080 | Card capped, no giant gaps |
| Landscape phone | 844 x 390 | Compressed layout works |

Also test with the mobile URL bar both visible and hidden.

---

## Acceptance criteria

- [ ] No scrollbar appears on any gameplay screen at any tested viewport.
- [ ] Card is never smaller than 240px wide on a 360px viewport.
- [ ] Controls sit above the home indicator on gesture devices.
- [ ] Landscape phone remains fully playable.
- [ ] Rotating mid-session does not break layout or lose state.
- [ ] No horizontal overflow anywhere in the app.
- [ ] Showing/hiding the mobile URL bar does not clip controls.
- [ ] Every touch target is at least 44x44px.
