# DESIGN-TOKENS.md

> **Source of truth for every literal visual value in the product.**
> No component may invent a colour, radius, duration, or z-index. If a value is
> needed and not here, add it here first.

**Related:** [DESIGN.md](./DESIGN.md) · [ANIMATION.md](./ANIMATION.md) · [3D.md](./3D.md) · [RESPONSIVE.md](./RESPONSIVE.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md)

---

## 1. Token architecture

Three tiers. Components consume **tier 3 only**.

```
Tier 1  primitive     --c-rose-500, --space-4, --dur-400
                      raw values, no meaning
        ↓
Tier 2  semantic      --surface-raised, --text-primary, --motion-flip
                      meaning, theme-independent
        ↓
Tier 3  component     --card-radius, --deck-offset-y, --hud-height
                      what a component actually reads
```

Mode theming (Soft / Sensual / Wild) re-points **tier 2** only. Tier 1 never
changes; tier 3 never hardcodes.

### Implementation Hint

```css
:root { /* tier 1 + tier 3 */ }
[data-mode="soft"]    { /* tier 2 overrides */ }
[data-mode="sensual"] { /* tier 2 overrides */ }
[data-mode="wild"]    { /* tier 2 overrides */ }
```

Switching mode = setting one attribute on `<body>`. No JS restyling, no class
storms. See [DESIGN.md](./DESIGN.md#mode-themes).

---

## 2. Colour — tier 1 primitives

### Neutrals (shared by all modes)

| Token | Value | Use |
|---|---|---|
| `--c-ink-950` | `#08060A` | Deepest background |
| `--c-ink-900` | `#0E0B12` | App background |
| `--c-ink-850` | `#141019` | Panel background |
| `--c-ink-800` | `#1B1622` | Raised surface |
| `--c-ink-700` | `#282130` | Border, divider |
| `--c-ink-600` | `#3A3145` | Muted stroke |
| `--c-ink-400` | `#6B5F7A` | Disabled text |
| `--c-ink-200` | `#A99CB8` | Secondary text |
| `--c-ink-100` | `#D6CEE0` | Body text |
| `--c-ink-050` | `#F3EFF7` | High-emphasis text |

### Metallics (premium framing)

| Token | Value | Use |
|---|---|---|
| `--c-gold-600` | `#8C6D3F` | Frame shadow side |
| `--c-gold-500` | `#C9A227` | Frame base |
| `--c-gold-400` | `#E3C566` | Frame highlight |
| `--c-gold-200` | `#F5E4A8` | Specular peak |
| `--c-silver-400` | `#B8B3C4` | Alt frame |

### Mode hues

| Token | Value | Mode |
|---|---|---|
| `--c-rose-600` | `#8E4B63` | Soft — deep |
| `--c-rose-500` | `#C97B92` | Soft — base (dusty rose) |
| `--c-rose-300` | `#E9B9C6` | Soft — light |
| `--c-navy-700` | `#151B33` | Soft — midnight navy ground |
| `--c-champagne-300` | `#EBD9BC` | Soft — champagne |
| `--c-lavender-300` | `#C9BDE4` | Soft — accent |
| `--c-wine-700` | `#4A0E22` | Sensual — deep wine |
| `--c-wine-500` | `#7B1533` | Sensual — burgundy |
| `--c-wine-300` | `#B23A5A` | Sensual — dark rose |
| `--c-ember-400` | `#C46A3D` | Sensual — warm metallic |
| `--c-crimson-600` | `#5C0A18` | Wild — deep crimson |
| `--c-crimson-500` | `#8E1226` | Wild — crimson |
| `--c-crimson-300` | `#C2313F` | Wild — highlight |
| `--c-char-950` | `#050406` | Wild — near black |

### Status

| Token | Value | Meaning |
|---|---|---|
| `--c-success` | `#4E9A6B` | Complete, connected |
| `--c-warning` | `#C99A3F` | Timer warning |
| `--c-danger` | `#B3453F` | Error, disconnect |
| `--c-info` | `#4F7BA8` | Neutral notice |

> Status colour is **never the only signal** — always paired with icon or text.
> See [ACCESSIBILITY.md](./ACCESSIBILITY.md#no-colour-only-communication).

---

## 3. Colour — tier 2 semantic

Declared once per mode. Component code reads only these.

| Semantic token | Soft | Sensual | Wild |
|---|---|---|---|
| `--bg-app` | `--c-navy-700` | `--c-ink-900` | `--c-char-950` |
| `--bg-stage` | `#101529` | `#160A11` | `#070406` |
| `--surface-base` | `--c-ink-850` | `#1E1017` | `#12080B` |
| `--surface-raised` | `--c-ink-800` | `#26141C` | `#180A0F` |
| `--surface-overlay` | `rgba(16,21,41,.86)` | `rgba(22,10,17,.88)` | `rgba(7,4,6,.90)` |
| `--accent` | `--c-rose-500` | `--c-wine-300` | `--c-crimson-500` |
| `--accent-strong` | `--c-rose-600` | `--c-wine-500` | `--c-crimson-600` |
| `--accent-soft` | `--c-rose-300` | `#D98BA0` | `--c-crimson-300` |
| `--accent-contrast` | `--c-champagne-300` | `--c-ember-400` | `--c-gold-400` |
| `--frame-metal` | `--c-champagne-300` | `--c-ember-400` | `--c-gold-500` |
| `--glow` | `rgba(201,123,146,.35)` | `rgba(178,58,90,.40)` | `rgba(142,18,38,.45)` |
| `--text-primary` | `--c-ink-050` | `--c-ink-050` | `--c-ink-050` |
| `--text-secondary` | `--c-ink-200` | `--c-ink-200` | `--c-ink-200` |
| `--text-muted` | `--c-ink-400` | `--c-ink-400` | `--c-ink-400` |
| `--border-hairline` | `rgba(243,239,247,.08)` | `rgba(243,239,247,.09)` | `rgba(243,239,247,.10)` |

---

## 4. Typography

| Token | Value |
|---|---|
| `--font-display` | `"Fraunces", "Playfair Display", Georgia, serif` |
| `--font-body` | `"Inter", "SF Pro Text", system-ui, sans-serif` |
| `--font-mono` | `"JetBrains Mono", ui-monospace, monospace` |

**Display** is used only for: mode names, card titles, session headings, countdown
numerals. Everything else is **body**. Mono is for timers and debug only.

### Scale (fluid, `clamp()`)

| Token | Value | Use |
|---|---|---|
| `--fs-display-1` | `clamp(2.25rem, 1.6rem + 3.2vw, 4rem)` | Mode select hero |
| `--fs-display-2` | `clamp(1.75rem, 1.3rem + 2.2vw, 2.75rem)` | Card title |
| `--fs-title` | `clamp(1.25rem, 1.05rem + 1vw, 1.625rem)` | Section heading |
| `--fs-body-lg` | `clamp(1rem, .95rem + .35vw, 1.125rem)` | Challenge prompt |
| `--fs-body` | `1rem` | Default |
| `--fs-body-sm` | `.875rem` | Secondary |
| `--fs-caption` | `.75rem` | Meta, card number |
| `--fs-micro` | `.6875rem` | Badge, legal |

### Weight / spacing / leading

| Token | Value |
|---|---|
| `--fw-regular` / `--fw-medium` / `--fw-semibold` / `--fw-bold` | `400` / `500` / `600` / `700` |
| `--lh-tight` / `--lh-snug` / `--lh-normal` / `--lh-relaxed` | `1.1` / `1.25` / `1.5` / `1.7` |
| `--ls-tight` / `--ls-normal` / `--ls-wide` / `--ls-wider` | `-.02em` / `0` / `.04em` / `.12em` |

`--ls-wider` is reserved for the mode marker and small caps labels.

---

## 5. Spacing

4px base, geometric after `--space-6`.

| Token | px | Token | px |
|---|---|---|---|
| `--space-0` | 0 | `--space-6` | 24 |
| `--space-1` | 4 | `--space-8` | 32 |
| `--space-2` | 8 | `--space-10` | 40 |
| `--space-3` | 12 | `--space-12` | 48 |
| `--space-4` | 16 | `--space-16` | 64 |
| `--space-5` | 20 | `--space-20` | 80 |

Gutters: `--gutter-mobile: var(--space-4)`, `--gutter-tablet: var(--space-6)`,
`--gutter-desktop: var(--space-8)`.

---

## 6. Radius

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | `4px` | Badge |
| `--radius-sm` | `8px` | Input, chip |
| `--radius-md` | `12px` | Button |
| `--radius-lg` | `18px` | Panel |
| `--radius-xl` | `24px` | Modal |
| `--radius-card` | `clamp(14px, 2.2cqw, 22px)` | **Playing card** — see [3D.md](./3D.md#geometry) |
| `--radius-pill` | `999px` | Pill button |

`--radius-card` is container-query relative so the corner stays proportional at
every card size. Never use a fixed px radius on the card.

---

## 7. Elevation and shadow

Shadows are **layered**, never a single blur. Cards additionally use a
contact-shadow pair described in [3D.md](./3D.md#shadow-system).

| Token | Value |
|---|---|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,.30), 0 2px 6px rgba(0,0,0,.18)` |
| `--shadow-md` | `0 2px 4px rgba(0,0,0,.32), 0 8px 20px rgba(0,0,0,.28)` |
| `--shadow-lg` | `0 4px 8px rgba(0,0,0,.34), 0 18px 42px rgba(0,0,0,.34)` |
| `--shadow-xl` | `0 8px 16px rgba(0,0,0,.36), 0 36px 80px rgba(0,0,0,.42)` |
| `--shadow-card-rest` | `0 2px 3px rgba(0,0,0,.42), 0 10px 24px rgba(0,0,0,.36)` |
| `--shadow-card-lift` | `0 10px 18px rgba(0,0,0,.40), 0 34px 70px rgba(0,0,0,.46)` |
| `--shadow-inset-bevel` | `inset 0 1px 0 rgba(255,255,255,.14), inset 0 -1px 0 rgba(0,0,0,.45)` |
| `--glow-accent` | `0 0 24px var(--glow)` |

---

## 8. Depth (Z) tokens

Used by the 3D layer. Full geometry in [3D.md](./3D.md).

| Token | Value | Meaning |
|---|---|---|
| `--z-perspective` | `1200px` | Stage perspective |
| `--z-perspective-mobile` | `900px` | Tighter on small screens |
| `--z-card-thickness` | `6px` | Half-thickness for edge slabs |
| `--z-deck-step` | `2.5px` | Z gap between deck layers |
| `--z-lift-hover` | `28px` | Hover translateZ |
| `--z-lift-draw` | `160px` | Draw toward camera |
| `--deck-offset-x` | `1.5px` | Per-layer X offset |
| `--deck-offset-y` | `2.5px` | Per-layer Y offset |
| `--deck-rot-jitter` | `.6deg` | Per-layer rotation |

---

## 9. Motion tokens

Full choreography in [ANIMATION.md](./ANIMATION.md).

### Duration

| Token | ms | Use |
|---|---|---|
| `--dur-instant` | 80 | Press feedback |
| `--dur-fast` | 160 | Hover, tooltip |
| `--dur-base` | 240 | Standard transition |
| `--dur-slow` | 400 | Panel, overlay |
| `--dur-flip` | 850 | **Card flip** |
| `--dur-draw` | 900 | Draw sequence |
| `--dur-shuffle` | 1500 | Shuffle timeline |
| `--dur-reveal-step` | 90 | Stagger between reveal items |
| `--dur-mode-enter` | 700 | Mode transition |

### Easing

| Token | Curve | Use |
|---|---|---|
| `--ease-standard` | `cubic-bezier(.4,0,.2,1)` | Default |
| `--ease-out-soft` | `cubic-bezier(.16,1,.3,1)` | Entrances |
| `--ease-in-soft` | `cubic-bezier(.7,0,.84,0)` | Exits |
| `--ease-card` | `cubic-bezier(.22,1,.36,1)` | Flip, draw |
| `--ease-settle` | `cubic-bezier(.34,1.28,.64,1)` | Deck settle (slight overshoot) |
| `--ease-linear` | `linear` | Timer only |

> Overshoot is permitted **only** in `--ease-settle` and only on the deck. Never
> bounce text. See [ANIMATION.md](./ANIMATION.md#prohibited-motion).

---

## 10. Z-index scale

Never write a raw z-index.

| Token | Value | Layer |
|---|---|---|
| `--zi-base` | 0 | Page |
| `--zi-stage` | 10 | Game stage |
| `--zi-deck` | 20 | Deck stack |
| `--zi-card-active` | 30 | Drawn card |
| `--zi-hud` | 40 | HUD, controls |
| `--zi-condition` | 50 | Condition reveal |
| `--zi-overlay` | 60 | Scrim |
| `--zi-modal` | 70 | Dialog |
| `--zi-toast` | 80 | Toast, reaction |
| `--zi-debug` | 90 | Dev overlay |

---

## 11. Breakpoints

| Token | Min width | Target |
|---|---|---|
| `--bp-xs` | `360px` | Small phone |
| `--bp-sm` | `480px` | Phone |
| `--bp-md` | `768px` | Tablet portrait |
| `--bp-lg` | `1024px` | Tablet landscape / small laptop |
| `--bp-xl` | `1280px` | Desktop |
| `--bp-2xl` | `1600px` | Large desktop |

Layout rules in [RESPONSIVE.md](./RESPONSIVE.md).

---

## 12. Component tokens (tier 3, excerpt)

| Token | Value |
|---|---|
| `--card-aspect` | `2 / 3` |
| `--card-w-mobile` | `min(78vw, 46svh * 2/3)` |
| `--card-w-desktop` | `min(340px, 52dvh * 2/3)` |
| `--card-frame-width` | `clamp(2px, .5cqw, 4px)` |
| `--hud-height` | `clamp(52px, 7dvh, 72px)` |
| `--controls-height` | `clamp(64px, 10dvh, 96px)` |
| `--tap-target-min` | `44px` |
| `--focus-ring` | `0 0 0 2px var(--bg-app), 0 0 0 4px var(--accent-soft)` |

---

## 13. Reduced motion

When `prefers-reduced-motion: reduce`:

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --dur-flip: 1ms;  --dur-draw: 1ms;  --dur-shuffle: 1ms;
    --dur-slow: 120ms; --dur-base: 120ms;
    --z-lift-hover: 0px; --z-lift-draw: 0px; --deck-rot-jitter: 0deg;
  }
}
```

The **information sequence is preserved** — reveal still staggers, just with
opacity instead of transform. See [ACCESSIBILITY.md](./ACCESSIBILITY.md#reduced-motion).

---

## Acceptance criteria

- [ ] No hex colour, px radius, ms duration, or z-index literal exists in any
      component file. A lint rule enforces this.
- [ ] Changing `data-mode` on `<body>` fully re-themes the app with no JS.
- [ ] Every tier-2 token resolves in all three modes.
- [ ] Reduced-motion overrides collapse all long durations.
- [ ] Token names match this document exactly.
