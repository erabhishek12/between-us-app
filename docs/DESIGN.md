# DESIGN.md

> **Palette superseded.** The product now uses the bright candy theme in
> [THEME.md](./THEME.md). Dark-ground colours described below are historical;
> structure, spacing and motion guidance still apply.

> Complete visual design system for the Couple Game Web App.
> Literal values live in [DESIGN-TOKENS.md](./DESIGN-TOKENS.md) — this document
> defines *meaning, hierarchy, materials and rules*.

**Related:** [DESIGN-TOKENS.md](./DESIGN-TOKENS.md) · [IMAGE-PROMPTS.md](./IMAGE-PROMPTS.md) · [ANIMATION.md](./ANIMATION.md) · [3D.md](./3D.md) · [COMPONENTS.md](./COMPONENTS.md) · [RESPONSIVE.md](./RESPONSIVE.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md)

---

## 1. Design intent

The product is a **private, cinematic space for two people**. Every surface should
feel like it was made for an audience of exactly two.

### The three adjectives

| Adjective | What it means concretely |
|---|---|
| **Intimate** | Dark grounds, warm pooled light, tight crops, generous negative space. Never bright flat white. |
| **Physical** | Objects have thickness, weight, shadow, and inertia. Nothing teleports. |
| **Restrained** | One focal point per screen. Ornament is metallic and thin, never loud. |

### Anti-patterns — explicitly forbidden

- Generic SaaS dashboard (sidebar + table + KPI cards)
- Bootstrap/Material default components used as-is
- Childish cartoon styling, comic fonts, emoji as primary iconography
- Neon cyberpunk glow spam
- Particle explosions, confetti bursts on every action
- Flat white cards on a grey page
- Purple-on-white "startup landing page" gradients

If a screen could be screenshotted into a B2B admin tool without anyone noticing,
it has failed.

---

## 2. Light model

The entire app assumes **one warm key light above and slightly in front** of the
user, with a cool ambient fill.

Consequences that must be respected everywhere:

- Top edges of raised objects are lighter, bottom edges darker.
- Shadows fall **down and slightly back**, never up.
- Specular highlights sit on the **upper third** of a curved/metal surface.
- A card tilted toward the light brightens; tilted away, it dims.
  See [3D.md](./3D.md#7-specular-highlight).

This is why `--shadow-inset-bevel` has a light top inset and dark bottom inset.
Do not invert it.

---

## 3. Surface hierarchy

Four levels. Never more.

| Level | Token | Use | Treatment |
|---|---|---|---|
| 0 — Ground | `--bg-app` | Page background | Deepest, may carry a very subtle radial vignette |
| 1 — Stage | `--bg-stage` | Game area | Slightly lifted, holds the pooled light |
| 2 — Surface | `--surface-base` | Panels, sheets | Hairline border, `--shadow-md` |
| 3 — Raised | `--surface-raised` | Cards, popovers, active items | `--shadow-lg`, bevel inset |

**Overlay** (`--surface-overlay`) is not a level — it is a scrim that sits between
any two levels.

### Vignette rule

The stage carries a radial gradient that concentrates attention centre-screen:

```css
.stage {
  background:
    radial-gradient(120% 90% at 50% 38%,
      color-mix(in oklab, var(--bg-stage) 88%, white 12%) 0%,
      var(--bg-stage) 55%,
      var(--bg-app) 100%);
}
```

This is what makes the board feel like a lit table rather than a coloured `div`.

---

## 4. Materials

Four defined materials. A component picks exactly one.

### 4.1 Velvet (default panel)

Matte, absorbs light, very slight noise texture.

```css
.mat-velvet {
  background: var(--surface-base);
  box-shadow: var(--shadow-md), var(--shadow-inset-bevel);
  border: 1px solid var(--border-hairline);
}
```

Noise: a 128x128 tiling PNG at `opacity: .035`, `mix-blend-mode: overlay`.
Never animate the noise.

### 4.2 Glass (HUD, overlays)

Translucent, blurred, thin bright rim.

```css
.mat-glass {
  background: color-mix(in oklab, var(--surface-raised) 62%, transparent);
  backdrop-filter: blur(18px) saturate(1.15);
  border: 1px solid rgba(255,255,255,.10);
  box-shadow: var(--shadow-md);
}
```

**Fallback:** if `backdrop-filter` is unsupported, use `--surface-raised` at 94%
opacity. Never leave content unreadable.

### 4.3 Metal (frames, dividers, emblem)

Anisotropic gradient, not a flat gold fill.

```css
.mat-metal {
  background: linear-gradient(145deg,
    var(--c-gold-600) 0%,
    var(--c-gold-400) 22%,
    var(--c-gold-200) 38%,
    var(--c-gold-500) 54%,
    var(--c-gold-600) 78%,
    var(--c-gold-400) 100%);
}
```

Used for: card frame, mode emblem, achievement rim, divider ornament. Never for
large fills or text backgrounds.

### 4.4 Ink (typography surfaces)

No background at all. Text sits directly on a surface with correct contrast.

---

## 5. Mode themes

Between Us has three modes. Each retheme is **tier-2 tokens only**
(see [DESIGN-TOKENS.md](./DESIGN-TOKENS.md#3-colour--tier-2-semantic)).

### Soft Romance — `data-mode="soft"`

| Aspect | Direction |
|---|---|
| Mood | Warm, gentle, elegant, affectionate |
| Ground | Midnight navy |
| Accent | Dusty rose |
| Metal | Champagne |
| Secondary | Soft lavender |
| Light | Diffuse, wide, forgiving |
| Motion | Gentle, slightly slower settles |
| Texture | Fine linen |

### Sensual Passion — `data-mode="sensual"`

| Aspect | Direction |
|---|---|
| Mood | Dramatic, intimate, luxurious |
| Ground | Deep wine / near-black plum |
| Accent | Dark rose to burgundy |
| Metal | Warm bronze |
| Light | Narrower pool, stronger falloff |
| Motion | Deliberate, more weight |
| Texture | Satin sheen |

### Wild Intimacy — `data-mode="wild"`

| Aspect | Direction |
|---|---|
| Mood | Bold, intense, cinematic |
| Ground | Near black |
| Accent | Deep crimson |
| Metal | Antique gold, restrained |
| Light | Hard rim light, deep shadow |
| Motion | Sharper attack, quicker settle |
| Texture | Matte charcoal |

> **Rule:** intensity is expressed through *light, contrast and colour depth* —
> never through explicit imagery, never through cheapness. No mode may look
> tawdry. See [BETWEEN-US.md](./BETWEEN-US.md#3-tone-guardrails).

---

## 6. Typography system

### Roles

| Role | Font | Size token | Weight | Tracking |
|---|---|---|---|---|
| Mode hero | display | `--fs-display-1` | 600 | `--ls-tight` |
| Card title | display | `--fs-display-2` | 600 | `--ls-tight` |
| Section heading | display | `--fs-title` | 600 | normal |
| Challenge prompt | body | `--fs-body-lg` | 400 | normal, `--lh-relaxed` |
| Body | body | `--fs-body` | 400 | normal |
| Meta / card number | body | `--fs-caption` | 500 | `--ls-wide` |
| Mode marker | body | `--fs-micro` | 700 | `--ls-wider`, uppercase |
| Timer | mono | `--fs-title` | 500 | tabular figures |

### Rules

- **Measure:** 42-64 characters for prompts. Enforce with `max-inline-size: 34ch`.
- **Never** centre a paragraph longer than three lines.
- **Numerals:** `font-variant-numeric: tabular-nums` on timers and countdowns so
  digits do not jitter.
- **No text shadow** except over card artwork, where `0 1px 2px rgba(0,0,0,.7)`
  is permitted for legibility.

### Text over artwork

Challenge text sits on a scrim, never raw on the image:

```css
.card-content-scrim {
  background: linear-gradient(to top,
    rgba(0,0,0,.88) 0%, rgba(0,0,0,.72) 38%,
    rgba(0,0,0,.28) 68%, transparent 100%);
}
```

Minimum contrast 4.5:1 measured against the **lightest** pixel region the text
can overlap. See [ACCESSIBILITY.md](./ACCESSIBILITY.md#4-contrast).

---

## 7. Iconography

- **Style:** 1.5px stroke, rounded caps, 24x24 grid, geometric.
- **Colour:** `currentColor` always. Never a baked fill.
- **Sizes:** 16 / 20 / 24 / 32.
- **No emoji anywhere in the product, with exactly one exception: the fixed set
  of 8 reactions.** No emoji in navigation, buttons, headings, empty states,
  errors, onboarding, the launch disclaimer, age gates, card titles, profiles,
  achievements, or notifications. A user's personal accent is an **icon from the
  drawn set**, not an emoji. Full policy:
  [IMAGE-PROMPTS.md](./IMAGE-PROMPTS.md#14-emoji-policy).
- Mode emblems are custom SVG glyphs in `.mat-metal`, not icons from a set.

---

## 8. Buttons

| Variant | Use | Rest | Hover | Active | Disabled |
|---|---|---|---|---|---|
| **Primary** | Draw, Start, Confirm | Accent fill, metal hairline | +6% lightness, `--shadow-lg`, `translateY(-1px)` | `translateY(0) scale(.985)` | 38% opacity, no shadow |
| **Secondary** | Pass, Back | Transparent, hairline border | Border to accent-soft, bg 8% accent | `scale(.985)` | 38% opacity |
| **Ghost** | Tertiary | Text only | Text to primary, bg 6% white | `scale(.985)` | 38% opacity |
| **Danger** | Delete, End | `--c-danger` outline | Filled danger | `scale(.985)` | 38% opacity |

Rules:
- Minimum hit area `--tap-target-min` (44px) even if the visual is smaller.
- Height: 44px mobile, 48px desktop primary.
- Radius `--radius-md`, pill only for filter chips.
- **Every** button has a visible focus ring `--focus-ring`.
- Press feedback is `--dur-instant`. See [MICROINTERACTIONS.md](./MICROINTERACTIONS.md#1-button-press).

---

## 9. Cards (UI cards, not playing cards)

> The **playing card** is a distinct 3D object — see [3D.md](./3D.md) and
> [CARD-SYSTEM.md](./CARD-SYSTEM.md). This section covers content cards
> (memory tiles, game tiles, achievement rows).

- Material: velvet.
- Radius `--radius-lg`.
- Padding `--space-5` mobile, `--space-6` desktop.
- Hover (pointer devices only): `translateY(-2px)`, shadow md to lg, `--dur-fast`.
- Media inside uses `--radius-md` and `object-fit: cover`.
- Never place more than one primary action inside a content card.

---

## 10. Navigation

**Mobile:** bottom tab bar, glass material, 5 items max, safe-area padded.
**Desktop:** left rail, 72px collapsed / 240px expanded, glass, icon + label.

Active state: accent icon, 2px accent indicator bar, label weight 600.
Never rely on colour alone — the indicator bar is the redundant signal.

During Between Us gameplay, navigation is **hidden** to protect the no-scroll
stage. Exit is via an explicit control. See [UX-FLOWS.md](./UX-FLOWS.md#7-leaving-a-session).

---

## 11. Overlays and modals

| Type | Enter | Scrim | Dismiss |
|---|---|---|---|
| Sheet (mobile) | Slide up `--dur-slow` `--ease-out-soft` | 60% | Swipe down, backdrop tap, close button |
| Dialog (desktop) | Fade + `scale(.96 to 1)` `--dur-base` | 68% | Esc, backdrop tap, close button |
| Condition reveal | Bespoke — see [ANIMATION.md](./ANIMATION.md#9-condition-reveal) | 78% | Explicit acknowledge only |
| Toast | Slide + fade `--dur-base` | none | Auto after 4s |

Rules: focus trapped, focus restored on close, `aria-modal="true"`, background
`inert`. Scroll lock on body while open.

---

## 12. Status indicators

| State | Visual |
|---|---|
| Connected | Small filled dot `--c-success` + label "Connected" |
| Reconnecting | Pulsing dot `--c-warning` + label, 1.6s pulse |
| Disconnected | Hollow dot `--c-danger` + label |
| Partner turn | Avatar ring in accent + name + "their turn" |
| Your turn | Avatar ring accent, filled, + "your turn" |

Always dot **plus** text. See [ERROR-STATES.md](./ERROR-STATES.md).

---

## 13. Empty states

Every empty state has: a thin line illustration or metal emblem, a one-line
title, one sentence of guidance, and exactly one action. Never a bare
"No data found."

Catalogue in [ERROR-STATES.md](./ERROR-STATES.md#5-empty-states).

---

## 14. Layout grid

| Breakpoint | Columns | Gutter | Max content |
|---|---|---|---|
| `xs`-`sm` | 4 | 16px | 100% |
| `md` | 8 | 24px | 720px |
| `lg` | 12 | 24px | 960px |
| `xl`+ | 12 | 32px | 1200px |

The **game stage ignores the grid** — it is a centred flex column filling the
viewport. See [RESPONSIVE.md](./RESPONSIVE.md#3-game-stage-layout).

---

## 15. Implementation Hint

```
styles/
  tokens/
    primitives.css      tier 1
    semantic.css        tier 2 + [data-mode] blocks
    components.css      tier 3
  base/
    reset.css
    typography.css
  materials/
    velvet.css  glass.css  metal.css
  patterns/
    button.css  card.css  overlay.css  nav.css
```

Load order: primitives, semantic, components, base, materials, patterns.

Guard rule (CI lint): fail the build if a file under `components/` contains a
hex colour, a `px` radius, a `ms` duration, or a numeric `z-index`.

---

## Acceptance criteria

- [ ] Every screen has exactly one clear focal point.
- [ ] Switching `data-mode` retints the entire app with no layout shift.
- [ ] No component file contains a raw visual literal.
- [ ] All four materials render correctly, and glass degrades gracefully.
- [ ] Text over artwork meets 4.5:1 against worst-case background.
- [ ] No emoji appears anywhere except the 8-item reaction set.
- [ ] Shadows fall downward on every raised element.
- [ ] A designer can screenshot any screen and it is unmistakably *this product*.
