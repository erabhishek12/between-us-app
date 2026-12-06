# ACCESSIBILITY.md

> Keyboard, screen reader, contrast, motion, targets, and the rules that keep a
> heavily animated 3D game usable by everyone.

**Related:** [DESIGN.md](./DESIGN.md) · [3D.md](./3D.md) · [ANIMATION.md](./ANIMATION.md) · [RESPONSIVE.md](./RESPONSIVE.md) · [SOUND-SFX.md](./SOUND-SFX.md)

---

## 1. Target

**WCAG 2.2 Level AA** across the product. Level AAA for text contrast where
practical.

Accessibility is not a settings page. It is a property of every component.

---

## 2. Keyboard

Everything must be operable without a pointer.

### Global

| Key | Action |
|---|---|
| `Tab` / `Shift+Tab` | Move focus |
| `Enter` / `Space` | Activate |
| `Escape` | Close overlay, cancel |
| `?` | Keyboard shortcut help |

### Between Us gameplay

| Key | Action |
|---|---|
| `Space` or `D` | Draw |
| `Enter` or `C` | Complete |
| `P` | Pass |
| `T` | Start / pause timer |
| `Escape` | Pause menu |
| `Arrow keys` | Move between mode decks on Mode Select |

Shortcuts are discoverable via `?` and listed in the pause sheet. They are
disabled while a text field has focus.

### Focus rules

- **Never** remove the focus outline. Use `--focus-ring`.
- `:focus-visible` for pointer users, always-visible for keyboard.
- Focus order follows visual order. No positive `tabindex`.
- Overlays trap focus and restore it to the trigger on close.
- On route change, focus moves to the new `<h1>`.
- The drawn card receives focus when it becomes active.

```css
:where(a, button, [role="button"], input, select, textarea, [tabindex]):focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
  border-radius: var(--radius-sm);
}
```

### Skip link

A "Skip to main content" link is the first focusable element on every page.

---

## 3. Screen readers

### The card

The playing card is the hardest element. It must read as one coherent object.

```html
<article class="playing-card"
         role="group"
         aria-labelledby="card-title-7"
         aria-describedby="card-prompt-7">
  <div class="card-face card-back" aria-hidden="true">...</div>
  <div class="card-face card-front">
    <p class="mode-marker">Sensual Passion</p>
    <p class="card-number">Card 7 of 20</p>
    <h2 id="card-title-7">Naughty Whisper</h2>
    <p id="card-prompt-7">Lean in and whisper something...</p>
  </div>
</article>
```

Rules:

- The **back face is entirely `aria-hidden`** — its art is decorative and its
  content must not leak.
- Card art carries `alt=""` (decorative). The challenge text is the content.
- Before the flip, the card announces only "Face-down card. Press Draw to reveal."

### Live regions

| Event | Region | Politeness |
|---|---|---|
| Card revealed | `#game-status` | `polite` |
| Condition triggered | `#game-status` | `assertive` |
| Timer warning | `#game-status` | `polite` |
| Partner connected/disconnected | `#connection-status` | `polite` |
| Error | `#error-status` | `assertive` |

```html
<div id="game-status" role="status" aria-live="polite" class="sr-only"></div>
```

Announce **state changes**, never decorative motion. Never announce every timer
tick — only the warning threshold and completion.

### Labels

- Every icon-only button has `aria-label`.
- Decorative SVG has `aria-hidden="true"`.
- Form fields have real `<label>` elements, not placeholders.
- Progress uses `role="progressbar"` with `aria-valuenow/min/max`.

---

## 4. Contrast

| Content | Minimum |
|---|---|
| Body text | 4.5:1 |
| Large text (>= 24px or >= 19px bold) | 3:1 |
| UI component boundaries | 3:1 |
| Focus indicator | 3:1 against both adjacent colours |
| Disabled | Exempt, but should remain legible |

### Text over card artwork

This is the highest-risk area. The scrim in
[DESIGN.md](./DESIGN.md#text-over-artwork) is mandatory, and contrast must be
measured against the **lightest** pixel region the text can overlap — not the
average.

Verification: sample the 10 brightest cards, place the longest prompt, and
measure. All must pass 4.5:1.

---

## 5. Reduced motion

`prefers-reduced-motion: reduce` is respected globally, plus an in-app override
(`System / On / Off`) because some users cannot change the OS setting.

```ts
const reduced =
  settings.reducedMotion === 'on' ||
  (settings.reducedMotion === 'system' &&
   window.matchMedia('(prefers-reduced-motion: reduce)').matches);
```

| Animation | Reduced behaviour |
|---|---|
| Shuffle | Instant; brief opacity dip only |
| Draw | 120ms crossfade to centre |
| Flip | Instant face swap |
| Reveal | Stagger kept, opacity only, 120ms steps |
| Condition | Simple fade, no camera move |
| Idle motion, parallax, tilt | Removed |
| Countdown digits | Still update; no odometer roll |

> **Critical:** reduced motion removes *movement*, not *information*. The reveal
> order is preserved because the sequence itself communicates structure.

Nothing in the product flashes more than 3 times per second, under any setting.

---

## 6. Touch targets

Minimum 44x44 CSS px for every interactive element, with at least 8px between
adjacent targets. Visual size may be smaller if the hit area is padded — see
[RESPONSIVE.md](./RESPONSIVE.md#7-touch-targets).

---

## 7. No audio-only signals

Every sound has a visual equivalent.

| Sound | Visual counterpart |
|---|---|
| `timer-warning` | Ring turns to warning colour |
| `condition` | Full-screen condition reveal |
| `partner-join` | Status chip updates |
| `error` | Inline message |
| `card-complete` | Card animates away |

The app is fully playable in silence. Deafness must cost no information.

---

## 8. No colour-only signals

| Meaning | Colour | Redundant signal |
|---|---|---|
| Connected | Green dot | Filled shape + "Connected" |
| Disconnected | Red dot | Hollow shape + "Disconnected" |
| Your turn | Accent ring | "Your turn" label |
| Timer warning | Amber | Ring shape change + tick sound |
| Error | Red | Icon + text |
| Mode | Palette | Mode name + emblem always present |

Verify by rendering the app in greyscale — all state must remain distinguishable.

---

## 9. Text and zoom

- Base font size 16px; never below 12px for any readable text.
- All type in `rem`, respecting the user's browser setting.
- Layout survives 200% zoom with no loss of function and no horizontal scroll.
- `user-scalable=no` is **forbidden** in the viewport meta.
- Line height at least 1.5 for body copy.
- Text can be resized to 200% without clipping.

---

## 10. Forms

- Label every input; never rely on placeholder text.
- Errors are announced, associated via `aria-describedby`, and shown inline with
  an icon and text.
- Required fields are marked in text, not by colour or an asterisk alone.
- Autocomplete attributes on name, email, and one-time codes.
- Never disable paste on password fields.

---

## 11. Cognitive accessibility

| Principle | Application |
|---|---|
| Predictability | Controls stay in the same place; disabled, not removed |
| Forgiveness | Every destructive action is confirmable and, where possible, undoable |
| No time pressure | Timers are optional and never force an advance |
| Plain language | No jargon in user-facing copy |
| One task per screen | Especially during onboarding |
| No penalties | Passing a card costs nothing |

---

## 12. Testing

### Automated (CI)

- axe-core on every route: zero critical or serious violations.
- Contrast checks against the token palette.
- Lint: missing `alt`, missing labels, positive `tabindex`.

### Manual (each release)

| Test | Tool |
|---|---|
| Full session with keyboard only | — |
| Full session with VoiceOver | iOS / macOS |
| Full session with TalkBack | Android |
| Full session with NVDA | Windows |
| Greyscale pass | DevTools rendering |
| 200% zoom pass | Browser zoom |
| Reduced motion pass | OS setting + in-app toggle |
| Silence pass | Sound off |

A release is blocked if a full Between Us session cannot be completed with a
keyboard and a screen reader.

---

## Acceptance criteria

- [ ] A full session is completable using only the keyboard.
- [ ] A full session is completable using only a screen reader.
- [ ] The back face is `aria-hidden` and leaks no challenge content.
- [ ] All text meets 4.5:1, including over the brightest card art.
- [ ] Reduced motion removes movement but preserves reveal order.
- [ ] Greyscale rendering loses no state information.
- [ ] Every interactive element is at least 44x44px.
- [ ] 200% zoom introduces no horizontal scroll or clipping.
- [ ] Nothing flashes more than 3 times per second.
- [ ] axe-core reports zero critical or serious issues on every route.
