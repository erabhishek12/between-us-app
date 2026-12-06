# ERROR-STATES.md

> Every failure and empty state, with exact copy, visual treatment, and recovery.

**Related:** [DESIGN.md](./DESIGN.md) · [ASSETS.md](./ASSETS.md) · [REALTIME.md](./REALTIME.md) · [UX-FLOWS.md](./UX-FLOWS.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md)

---

## 1. Principles

1. **Never show a raw error.** No stack traces, no HTTP codes, no
   `TypeError: undefined`.
2. **Say what happened, then what to do.** Two sentences maximum.
3. **Always offer a way forward.** Retry, go back, or continue differently.
4. **Never blame the user.** "That code didn't work" not "You entered an
   invalid code".
5. **Preserve their work.** Failure must not discard a draft or a session.
6. **Log the detail, show the summary.** Engineers get the trace; users get
   plain language.

### Anatomy

```
[ emblem or thin line icon ]
Short title (max 6 words)
One sentence of guidance.
[ Primary action ]   [ Secondary ]
```

---

## 2. Error catalogue

| State | Title | Body | Actions |
|---|---|---|---|
| Network offline | "You're offline" | "We'll keep everything saved and sync when you're back." | Dismiss |
| Request failed | "That didn't go through" | "Check your connection and try again." | Retry, Cancel |
| Server error | "Something went wrong on our side" | "We've been notified. Please try again in a moment." | Retry |
| Timeout | "This is taking longer than usual" | "Try again, or come back shortly." | Retry, Cancel |
| Session expired | "You've been signed out" | "Sign in again to pick up where you left off." | Sign in |
| Not authorised | "You don't have access to this" | "It may belong to a different account." | Go home |
| Rate limited | "Slow down a moment" | "Try again in a few seconds." | (auto-retry) |
| Upload failed | "That photo didn't upload" | "It's saved here — tap to try again." | Retry, Remove |
| Storage full | "Not enough space" | "Free up some space on your device and try again." | Dismiss |

---

## 3. Missing card artwork

The most important failure in the product, because a silent fallback would show
the **wrong card** for a challenge.

### Development / CI

Hard failure. Build halts with the report in
[ASSETS.md](./ASSETS.md#failure-output). Never a fallback image.

### Production

A deliberate, styled state — never a broken-image icon:

```
+---------------------------+
|  [metal frame]            |
|                           |
|      [ mode emblem ]      |
|                           |
|   Artwork unavailable     |
|                           |
|   Card 127 - Wild         |
|   [challenge text still   |
|    fully readable]        |
+---------------------------+
```

Rules:

- The **challenge text still renders** — the game remains playable.
- The card frame, emblem and mode styling are intact, so it still looks
  deliberate.
- The failure is logged to telemetry with the card id.
- **Never** substitute a different card's image.

```tsx
<img
  src={assets.cardById(card.id)}
  alt=""
  onError={(e) => {
    telemetry.assetMissing(card.id);
    e.currentTarget.dataset.failed = 'true';
  }}
/>
```

---

## 4. Audio failure

Sound is non-essential. Every audio failure is silent.

| Failure | Behaviour |
|---|---|
| Context blocked | App continues; unlocks on next gesture |
| File 404 | `play()` no-ops; logged once |
| Decode error | Sound disabled for that id only |
| Device muted | Nothing; the OS is in charge |

**No error message ever appears for audio.** A user with no sound must not be
interrupted by a dialog.

---

## 5. Empty states

| Surface | Emblem | Title | Body | Action |
|---|---|---|---|---|
| No memories | Photo frame | "No memories yet" | "Save your first moment together." | Add memory |
| No dates | Calendar | "No dates saved" | "Add your anniversary to start a countdown." | Add date |
| No surprises | Gift | "Nothing waiting" | "Create a surprise for them to open later." | Create |
| No achievements | Medal | "Nothing unlocked yet" | "Play a game together to get started." | Play |
| No history | Clock | "No sessions yet" | "Your played games will appear here." | Play |
| No partner | Two rings | "Just you for now" | "Invite your partner to unlock shared features." | Invite |
| Deck finished | Empty deck | "You've been through the whole deck" | "Start again, or try another mode." | Play again, Change mode |
| Search empty | Magnifier | "Nothing found" | "Try a different word." | Clear |

Every empty state offers exactly **one** primary action. Never zero, never three.

---

## 6. Partner disconnected

Calm, informative, never alarming.

```
        [ pulsing connection glyph ]

        Waiting for Kummu

        They lost connection. We'll reconnect
        automatically.

        Reconnecting... 42s

        [ Keep waiting ]  [ Continue solo ]  [ End session ]
```

Behaviour:

- Session auto-pauses; the timer freezes.
- The stage dims but stays visible — the card is not hidden.
- A grace countdown runs for 60s.
- "Continue solo" converts to a local session, preserving progress.
- Never freeze the UI with no explanation.

---

## 7. Room errors

| Code | Title | Body | Action |
|---|---|---|---|
| `ROOM_NOT_FOUND` | "We couldn't find that room" | "Double-check the code and try again." | Try again |
| `ROOM_FULL` | "That room is full" | "Two people are already playing." | Go back |
| `ROOM_EXPIRED` | "That room has closed" | "Ask for a new code, or start your own." | Create room |
| `NOT_PARTNER` | "This room is for someone else" | "Only connected partners can join." | Go back |
| `DECK_MISMATCH` | (silent) | Auto-recovers by rebuilding from the seed | — |

`DECK_MISMATCH` is never shown — it self-heals.

---

## 8. Form validation

- Inline, below the field, with an icon and text.
- Appears on blur, not on every keystroke.
- Clears the moment the input becomes valid.
- The submit button stays enabled; pressing it focuses the first error.

| Field | Message |
|---|---|
| Empty required | "This can't be empty" |
| Email format | "That doesn't look like an email address" |
| Password short | "Use at least 10 characters" |
| Name too long | "Keep it under 32 characters" |
| Date in future | "Pick a date in the past" |
| Code wrong length | "Codes are 6 characters" |

Never "Invalid input". Always say what is expected.

---

## 9. Boundary failures

| Level | Presentation |
|---|---|
| **App** | Full-screen: "Something went wrong", Reload, report id shown small |
| **Screen** | In-place: "This section didn't load", Retry; navigation still works |
| **Game** | "This game hit a problem", session saved, Back to games, Try again |

Every boundary reports with a short id the user can quote in support.

---

## 10. Destructive confirmations

| Action | Confirmation |
|---|---|
| Delete photo | Inline undo toast, 6s |
| Delete memory | One dialog, "Delete" / "Cancel" |
| Bulk delete | One dialog with the count |
| Disconnect partner | Dialog explaining data consequences |
| Delete account | Typed `DELETE`, plus a 30-day grace explanation |
| Discard session | One dialog, "Discard" / "Keep playing" |

Friction is proportional to consequence. A single photo gets an undo; an account
gets a typed confirmation.

---

## 11. Accessibility of errors

- Errors announce in an `assertive` live region.
- Focus moves to the error summary on submit failure.
- Never colour alone — always icon plus text.
- Toasts persist at least 6s and are dismissible.
- Errors are reachable and readable by screen readers.

---

## Acceptance criteria

- [ ] No raw technical error is visible anywhere in the UI.
- [ ] A missing card image never shows another card's art.
- [ ] A missing card image still allows the challenge to be read and played.
- [ ] Audio failures produce no user-facing message.
- [ ] Every empty state has exactly one primary action.
- [ ] Partner disconnection offers three clear choices with a countdown.
- [ ] Failures never discard a draft or an in-progress session.
- [ ] All errors are announced to screen readers.
