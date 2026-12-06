# BETWEEN-US.md

> Complete specification for the flagship 3D card game.

**Related:** [AGE-GATING.md](./AGE-GATING.md) · [CARD-SYSTEM.md](./CARD-SYSTEM.md) · [3D.md](./3D.md) · [ANIMATION.md](./ANIMATION.md) · [GAME-ENGINE.md](./GAME-ENGINE.md) · [STATE-MACHINE.md](./STATE-MACHINE.md) · [ASSETS.md](./ASSETS.md) · [SOUND-SFX.md](./SOUND-SFX.md) · [RESPONSIVE.md](./RESPONSIVE.md) · [GAME-BALANCING.md](./GAME-BALANCING.md)

---

## 1. Overview

**Between Us** is a private card game for a couple. The players draw cards from a
themed deck; each card gives a challenge to perform together. Occasionally a
special **condition** card changes the rules for a while.

| Property | Value |
|---|---|
| Players | Exactly 2 |
| Modes | 3 independent decks |
| Cards per mode | 60 (50 challenges + 10 conditions) |
| Total assets | 180 |
| Session length | 10-20 cards typical, user-defined |
| Play styles | Together (one device, offline) and Long-Distance (two devices, realtime) |
| Persistence | Local by default; cloud only if the couple is connected |

---

## 2. The three modes

| Mode | Id | Theme | Card ids | Assets | Age |
|---|---|---|---|---|---|
| **01 Soft Romance** | `soft` | Warm, gentle, affectionate | `soft-01`-`soft-60` | `card-01`-`card-60` | 15+ |
| **02 Sensual Passion** | `sensual` | Dramatic, intimate, luxurious | `sensual-01`-`sensual-60` | `card-61`-`card-120` | 18+ |
| **03 Wild Intimacy** | `wild` | Bold, intense, cinematic | `wild-01`-`wild-60` | `card-121`-`card-180` | 21+ |

Modes are **independent decks**. Selecting a mode loads only that mode's content
and assets. There is no cross-mode shuffling and no unlock gating in MVP.

Visual theming per mode: [DESIGN.md](./DESIGN.md#5-mode-themes).

---

## 3. Tone guardrails

The product is romantic and adult but must never present as crude.

| Do | Do not |
|---|---|
| Express intensity through light, contrast, framing | Show explicit anatomy |
| Keep typography elegant at every tier | Use crude slang in UI chrome |
| Let Wild feel cinematic and dark | Let any mode look cheap or seedy |
| Treat consent as a first-class interaction | Push users past a boundary |

**Consent affordances are mandatory.** Every card can be passed with no penalty,
no score loss, and no shaming copy. A "Pass" is a neutral, equal-weight action
next to "Complete".

### Age tiers

Each level has its own declared minimum age:

| Level | Mode | Minimum declared age |
|---|---|---|
| 01 | Soft Romance | **15+** |
| 02 | Sensual Passion | **18+** |
| 03 | Wild Intimacy | **21+** |

Declaring a higher tier clears the lower ones. No date of birth is collected —
only a boolean per tier. A **launch disclaimer** is also shown once per device
before onboarding. Full copy, behaviour and enforcement in
[AGE-GATING.md](./AGE-GATING.md).

---

## 4. Screen inventory

| Screen | Purpose |
|---|---|
| Mode Select | Choose one of three decks |
| Deck Intro | Deck materialises, session options |
| Table (main) | Deck, active card, HUD, controls |
| Condition Reveal | Full-screen special event |
| Session Summary | Cards played, time, streak |
| Pause | Resume, restart, exit |

All gameplay screens are **no-scroll**, filling the viewport.
See [RESPONSIVE.md](./RESPONSIVE.md).

---

## 5. Mode selection screen

### Requirement

Three physical-looking decks in a cinematic environment. Not three rectangles in
a row.

### UX

The user sees three mode decks arranged in a shallow arc, floating above a dark
lit surface. Each deck idles with a slow breathing motion. Moving the pointer
parallaxes the whole arrangement slightly. Hovering a deck brings it forward and
intensifies its accent. Selecting sends the other two back into shadow while the
chosen deck advances toward the camera.

### Visual behaviour

| Element | Treatment |
|---|---|
| Deck object | Real stacked card object per [3D.md](./3D.md#10-deck-stack), 5 layers, showing back art of its first card |
| Arc layout | Centre deck at Z 0, side decks at Z -60px, rotated +-9deg on Y |
| Idle | 4s loop, `translateY` +-3px, phase-offset per deck |
| Parallax | Pointer moves the container +-6deg Y, +-4deg X |
| Label | Mode name in display font, roman numeral above, one-line descriptor below |
| Emblem | Metal glyph unique per mode |

### Animation

| Step | Motion | Duration | Easing |
|---|---|---|---|
| Enter | Decks rise from below, staggered 90ms | 700ms | `--ease-out-soft` |
| Hover | Tilt to face pointer, `translateZ(40px)`, accent glow to 100% | 240ms | `--ease-standard` |
| Unhover | Return | 320ms | `--ease-out-soft` |
| Select | Chosen deck `translateZ(180px)` + slight `scale(1.04)`; others `translateZ(-140px)`, blur 6px, opacity .35; environment darkens | 620ms | `--ease-card` |
| Exit | Chosen deck flies toward camera and fades into Deck Intro | 380ms | `--ease-in-soft` |

### Implementation Hint

```tsx
<ModeSelect>
  {MODES.map((m, i) => (
    <ModeDeck key={m.id} mode={m}
      offsetZ={i === 1 ? 0 : -60}
      rotateY={(i - 1) * 9}
      phase={i * 0.33}
      onSelect={() => selectMode(m.id)} />
  ))}
</ModeSelect>
```

Parallax writes `--px`/`--py` custom properties on the container; each deck reads
them with its own multiplier. One listener, `pointermove`, throttled to rAF.

### Edge cases

- Touch device: no parallax, no hover. Tap selects directly with a press-scale.
- Keyboard: arrow keys move focus between decks, Enter selects, focus ring visible.
- Reduced motion: no idle, no parallax; selection is a 160ms crossfade.

### Acceptance criteria

- [ ] Three decks read as physical objects with visible depth.
- [ ] Hover/idle/parallax never run on touch devices.
- [ ] Keyboard can reach and select every mode.
- [ ] Selection visibly recedes the unchosen decks.
- [ ] No layout shift when the environment darkens.

---

## 6. Table screen

### Layout regions

```
+--------------------------------------------+
| HUD: mode marker | progress | pause        |  --hud-height
+--------------------------------------------+
|                                            |
|              STAGE                         |  flex: 1
|     deck (left/back) + active card         |
|                                            |
+--------------------------------------------+
| CONTROLS: Pass | Draw | Complete           |  --controls-height
+--------------------------------------------+
```

Full responsive rules: [RESPONSIVE.md](./RESPONSIVE.md#3-game-stage-layout).

### HUD contents

| Item | Detail |
|---|---|
| Mode marker | Uppercase micro text + emblem, accent coloured |
| Progress | `07 / 20` cards, plus a thin progress rail |
| Turn indicator | Whose turn (Together mode) or partner status (Long-Distance) |
| Pause | Icon button, always reachable |

The HUD never covers the card. It is glass material.

### Controls

| Control | State availability | Action |
|---|---|---|
| **Draw** | `READY` only | Draws the top card |
| **Complete** | `CHALLENGE_ACTIVE` only | Marks done, advances |
| **Pass** | `CHALLENGE_ACTIVE` only | Skips, no penalty |
| **Timer** | Appears only if card has `durationSec` | Start/pause |

Buttons are disabled (not hidden) when unavailable, so layout never jumps.

---

## 7. Condition engine

### Requirement

Conditions are **special events**, not cards in the deck. They must feel rare
and surprising.

Hard constraints:

| Constraint | Value |
|---|---|
| Never on the first card | Minimum 3 normal cards first |
| Never consecutive | Cooldown of at least 3 normal cards after one |
| Never at fixed intervals | Probabilistic, not modular arithmetic |
| Never repeated in a session | Drawn from a pool without replacement |
| Never a permanent sidebar | Conditions surface as an event, then live in the HUD chip only while active |
| Max per session | 3 |

### Probability model

After each completed card, the engine rolls:

```ts
interface ConditionEngineState {
  cardsSinceCondition: number;
  conditionsThisSession: number;
  pool: string[];          // unused condition ids, shuffled
  active: ActiveCondition | null;
}

const MIN_GAP = 3;
const MAX_PER_SESSION = 3;
const BASE_P = 0.10;
const RAMP = 0.05;
const CAP_P = 0.32;

function shouldTrigger(s: ConditionEngineState, rnd: () => number): boolean {
  if (s.pool.length === 0) return false;
  if (s.conditionsThisSession >= MAX_PER_SESSION) return false;
  if (s.cardsSinceCondition < MIN_GAP) return false;
  const p = Math.min(CAP_P, BASE_P + (s.cardsSinceCondition - MIN_GAP) * RAMP);
  return rnd() < p;
}
```

The ramp means a condition becomes gradually more likely the longer it has been
absent, without ever being predictable. Expected spacing is roughly 6-9 cards.

Tuning table and rationale: [GAME-BALANCING.md](./GAME-BALANCING.md#3-condition-pacing).

### Lifecycle

```
CHALLENGE_ACTIVE
   -> user completes/passes
   -> CONDITION_CHECK        (roll)
        | no  -> ROUND_TRANSITION -> READY
        | yes -> CONDITION_REVEAL -> CONDITION_ACTIVE -> READY
```

An active condition persists for **N subsequent cards** (default 3, from card
data). While active:

- A small chip appears in the HUD: emblem + short label.
- The chip is **not** a panel, sidebar, or banner.
- On expiry the chip dissolves with a 260ms fade and a soft SFX.

### Condition reveal presentation

Distinct from a normal card so it reads as an event:

1. Stage dims to 78% over 200ms
2. Camera perspective tightens 1200 to 1000px
3. Condition card rises from the centre, already face-up, scaling .8 to 1
4. Metal emblem draws itself (SVG stroke dash) over 500ms
5. Title, then rule text, staggered 90ms
6. Single acknowledge button appears
7. On acknowledge, card shrinks into the HUD chip position

Total ~1.6s. Full timeline: [ANIMATION.md](./ANIMATION.md#9-condition-reveal).

### Edge cases

| Case | Handling |
|---|---|
| Pool exhausted | Engine disables silently; no repeats |
| Condition active when another triggers | Cannot happen — engine is blocked while `active !== null` |
| Session ends mid-condition | Condition is dropped, not persisted |
| Long-distance | Only the host rolls; result broadcast. See [REALTIME.md](./REALTIME.md#6-authoritative-events) |

### Acceptance criteria

- [ ] Over 200 simulated 20-card sessions: no condition before card 4, none
      consecutive, none repeated within a session, mean count 1.5-2.5.
- [ ] No permanent condition UI exists anywhere.
- [ ] Reveal is visually distinct from a normal card draw.
- [ ] In long-distance, both devices show the same condition at the same round.

---

## 8. Session flow

```
Mode Select
  -> Deck Intro       (deck materialises, choose session length)
  -> SHUFFLING        (1.2-1.8s animation)
  -> READY            (deck settled, Draw enabled)
  -> DRAWING          (card rises and travels)
  -> FLIPPING         (3D flip)
  -> CHALLENGE_ACTIVE (content revealed, timer optional)
  -> COMPLETE | PASS
  -> CONDITION_CHECK
  -> ROUND_TRANSITION -> READY   (loop)
  ...
  -> SESSION_COMPLETE (summary)
```

Formal transition table: [STATE-MACHINE.md](./STATE-MACHINE.md).

### Session length

The user picks at Deck Intro: **10 / 20 / 30 / Endless**. The progress rail
reflects the choice. Endless runs until the 50 challenges are exhausted.

---

## 9. Timer

Only cards with `durationSec` show a timer.

| Property | Value |
|---|---|
| Display | `M:SS`, mono, tabular numerals |
| Ring | Circular progress, accent stroke, depletes clockwise |
| Warning | Last 20%: stroke to `--c-warning`, soft tick SFX each second |
| Complete | Soft chime, ring pulses once, auto-advance **disabled** |
| Control | Start / Pause / Reset, user-driven |

The timer **never forces** an advance. The couple decides when to move on.

---

## 10. Together Mode (offline)

One device, two players, no network.

| Aspect | Behaviour |
|---|---|
| Turn indicator | Large, unmistakable: avatar + name + "your turn" |
| Device passing | An explicit "Pass device" step between turns for private cards |
| Privacy | For cards with a secret element, a hold-to-reveal shield covers content |
| Scoring | Local only, per session |
| Persistence | `localStorage`, per couple profile |

**No realtime code path may execute in Together Mode.** No sockets opened, no
room created, no events emitted. Enforced by module boundary — see
[ARCHITECTURE.md](./ARCHITECTURE.md#6-offline-guarantee).

---

## 11. Long-Distance Mode (realtime)

Two devices, synchronised. Full protocol in [REALTIME.md](./REALTIME.md).

Summary:

| Aspect | Behaviour |
|---|---|
| Room | 6-character code, or deep link |
| Deck sync | Single shared seed; both devices build the identical deck locally |
| Authority | Host rolls conditions and owns card advancement |
| Events | `cardDrawn`, `cardCompleted`, `conditionTriggered`, `reactionSent` |
| Latency | Animations start locally on optimistic intent, reconciled on confirm |
| Disconnect | Session pauses, "Reconnecting" state, 60s grace, then offer solo continue |

---

## 12. Persistence

| Data | Where | Lifetime |
|---|---|---|
| Session in progress | `localStorage` | Until complete or explicitly abandoned |
| Session history | Local, or cloud if connected | Retained per settings |
| Age declarations (3 tiers) | `localStorage` + server | Per device, synced |
| Launch disclaimer ack | `localStorage` | Per device |
| Mode preference | `localStorage` | Persistent |

Resume prompt appears if an unfinished session exists for the same mode.
Schema: [DATA-MODEL.md](./DATA-MODEL.md#7-game-sessions).

---

## 13. Sound

Per [SOUND-SFX.md](./SOUND-SFX.md). **No background music, ever.**
Events: shuffle, draw, flip, reveal, tick, warning, complete, pass, condition,
mode transition, session complete.

---

## 14. Implementation Hint

```
games/between-us/
  BetweenUsGame.tsx        module entry, implements GameModule
  screens/
    ModeSelect.tsx
    DeckIntro.tsx
    Table.tsx
    SessionSummary.tsx
  engine/
    machine.ts             XState or reducer-based FSM
    deck.ts                build, shuffle, draw
    conditionEngine.ts     probability + lifecycle
    registry.ts            card lookup
  components/
    Hud.tsx  Controls.tsx  ActiveCard.tsx  ConditionReveal.tsx  Timer.tsx
  content/
    between-us.cards.json
```

The game exposes the standard `GameModule` interface so the router can mount it
like any other game. See [GAMES.md](./GAMES.md#2-gamemodule-interface).

---

## Acceptance criteria

- [ ] All three modes playable start to finish.
- [ ] Exactly 50 challenges and 10 conditions per mode.
- [ ] Card images resolve for all 180 entries.
- [ ] Conditions obey every constraint in section 7.
- [ ] Pass carries no penalty and no negative copy.
- [ ] Age gates enforce 15+ / 18+ / 21+ per level.
- [ ] Launch disclaimer appears once per device and is reversible.
- [ ] Together Mode opens zero network connections.
- [ ] Session resumes correctly after a reload.
- [ ] No gameplay screen scrolls at any supported viewport.
