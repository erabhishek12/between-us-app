# MICROINTERACTIONS.md

> The small details: press feedback, hovers, toggles, haptics, and the moments
> that make the product feel alive rather than assembled.

**Related:** [ANIMATION.md](./ANIMATION.md) · [DESIGN.md](./DESIGN.md) · [SOUND-SFX.md](./SOUND-SFX.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md)

---

## 1. Button press

| Phase | Motion | Duration |
|---|---|---|
| Pointer down | `scale(.985)`, shadow lg to md | `--dur-instant` (80ms) |
| Pointer up | Return with a slight overshoot | 140ms `--ease-settle` |
| Sound | `ui-tap` on **down**, not up | — |
| Haptic | `tap()` (10ms) on down | — |

Sound and haptic fire on **press**, not release. Confirming the input at the
moment of contact is what makes an interface feel responsive.

```css
.button { transition: transform var(--dur-instant) var(--ease-standard); }
.button:active { transform: scale(.985); }
```

For a primary action, add a 320ms radial ripple from the press point at 8%
white — subtle, never a Material splash.

---

## 2. Hover

Pointer devices only: `@media (hover: hover) and (pointer: fine)`.

| Element | Hover |
|---|---|
| Button | Lightness +6%, `translateY(-1px)` |
| Content card | `translateY(-2px)`, shadow md to lg |
| Nav item | Icon accent, label to 600 |
| Playing card | Tilt toward pointer, `translateZ(28px)`, sheen tracks |
| Mode deck | Tilt, `translateZ(40px)`, accent glow to 100% |
| Memory tile | Cover `scale(1.03)` inside a fixed frame |

Duration `--dur-fast` in, `--dur-base` out. Leaving is always slower than
entering — it feels calmer.

---

## 3. Focus

Focus is never subtle.

```css
:focus-visible {
  box-shadow: var(--focus-ring);
  transition: box-shadow var(--dur-fast) var(--ease-out-soft);
}
```

Keyboard focus on the playing card also applies the hover tilt at half
magnitude, so keyboard users perceive the same physicality.

---

## 4. Toggles and switches

| Phase | Motion |
|---|---|
| Thumb travel | 180ms `--ease-settle`, slight squash mid-travel |
| Track colour | 180ms crossfade |
| Icon (if any) | Crossfade + 90deg rotate |
| Sound | `ui-toggle` |
| Haptic | `tap()` |

The thumb overshoots by 2px then settles. That tiny overshoot is what separates
a physical switch from a colour change.

---

## 5. The favourite toggle

A signature moment, used in Memories.

| Time | Motion |
|---|---|
| 0-80 | Glyph `scale(1 to .85)` — anticipation |
| 80-200 | `scale(.85 to 1.3)`, fill sweeps in from bottom |
| 200-280 | Settle to `scale(1)` |
| 120-320 | A single soft ring expands and fades |

No particles, no confetti, no burst of hearts. One ring.

---

## 6. Input fields

| State | Treatment |
|---|---|
| Rest | Hairline border |
| Focus | Border to accent, ring appears, label lifts 140ms |
| Filled | Label stays lifted |
| Error | Border to danger, message slides down 160ms, icon appears |
| Success | Brief check glyph, 240ms, then fades |

The label lift is a `translateY` and `scale`, animated together so the text does
not appear to jump.

Errors never shake the field. Shake reads as scolding.

---

## 7. Loading

| Context | Treatment |
|---|---|
| Button action | Inline spinner replaces the label, width preserved |
| Screen | Skeletons matching the real layout |
| Image | Blurhash to sharp crossfade, 240ms |
| Game module | `GameSkeleton` with the deck silhouette |
| Never | A full-screen spinner over an empty page |

Skeletons pulse with an opacity oscillation between .5 and .8 over 1.4s —
never a sliding shimmer gradient, which reads as cheap.

---

## 8. The condition chip

When a condition becomes active, the reveal card shrinks into the HUD:

| Time | Motion |
|---|---|
| 0-420 | Card scales to .3 and travels to the chip position |
| 380-560 | Chip appears at `scale(.9 to 1)` with the emblem |
| Every 4s while active | Emblem rotates 8deg and back over 900ms — a slow breath |
| On expiry | Chip fades and shrinks, 260ms, plus `condition-end` sound |

The idle breath is the only continuous animation permitted in the HUD.

---

## 9. Progress rail

The rail advances between cards.

| Time | Motion |
|---|---|
| 0-200 | Width tween to the new value, `--ease-out-soft` |
| 120-320 | A light sweep travels the new segment once |

Never animate `width` on a large element — the rail is small and inexpensive, but
prefer `transform: scaleX()` with `transform-origin: left` where feasible.

---

## 10. Turn change

In Together Mode the turn indicator must be impossible to miss:

| Time | Motion |
|---|---|
| 0-160 | Outgoing avatar ring fades, name dims |
| 140-380 | Incoming avatar ring draws around the circle (stroke-dashoffset) |
| 300-460 | Name slides in and brightens |
| Haptic | `impact()` (20ms) |

---

## 11. Reactions

| Phase | Motion |
|---|---|
| Send | Tray item `scale(1.2)` then back, 200ms |
| Float | Rises 120px over 1.8s with a gentle sine drift, fading from 60% |
| Receive | Same float, entering from the partner's side |
| Stagger | Multiple reactions offset horizontally by 8-16px randomly |

Maximum 6 floats on screen; older ones are removed early.

---

## 12. Haptics

Only where supported, always subordinate to the visual.

| Event | Pattern |
|---|---|
| Button press | 10ms |
| Toggle | 10ms |
| Card draw | 15ms |
| Card flip | 12ms at the halfway point |
| Complete | `[20, 40, 20]` |
| Condition | `[30, 60, 30, 60, 30]` |
| Timer warning | 15ms per second in the final 5 |
| Error | `[40, 30, 40]` |

```ts
function vibrate(pattern: number | number[]) {
  if (!settings.hapticsEnabled) return;
  if (!('vibrate' in navigator)) return;
  try { navigator.vibrate(pattern); } catch {}
}
```

Never required. Never the only feedback. Off by a single settings toggle.

---

## 13. Pull and swipe

| Gesture | Response |
|---|---|
| Sheet swipe down | Follows the finger 1:1; dismisses past 30% or on fast flick |
| Gallery swipe | Follows with rubber-band resistance at the ends |
| Pull to refresh | **Not used** — content is push-updated |
| Card swipe | **Not used** in MVP; Complete/Pass are explicit buttons |

Deliberate choice: swiping a card to pass would make accidental passes easy on
an intimate, unhurried game.

---

## 14. Empty and first-use

The first time a surface is empty, its emblem draws itself once (stroke
dash, 700ms) rather than simply appearing. On subsequent visits it is static.

---

## 15. Reduced motion

| Interaction | Reduced behaviour |
|---|---|
| Press | Opacity change only |
| Hover | Colour change only, no transform |
| Toggle | Instant thumb move, colour crossfade |
| Favourite | Fill change, no scale |
| Skeleton | Static, no pulse |
| Condition chip breath | Removed |
| Reaction float | Fade in place, no travel |
| Emblem draw | Appears instantly |

Feedback is preserved; movement is not.

---

## Acceptance criteria

- [ ] Press feedback fires on pointer-down, never on release.
- [ ] Hover effects never run on touch devices.
- [ ] Keyboard focus produces a visible, physical response on the card.
- [ ] No shake animation exists anywhere.
- [ ] No confetti, burst, or particle effect exists anywhere.
- [ ] Haptics are optional and never the sole feedback.
- [ ] Skeletons match the layout they replace, with no layout shift.
- [ ] Reduced motion preserves all feedback while removing movement.
