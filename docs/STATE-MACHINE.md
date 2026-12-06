# STATE-MACHINE.md

> The formal state machine for a Between Us session: states, events, guards,
> transitions, and the bugs this design prevents.

**Related:** [AGE-GATING.md](./AGE-GATING.md) · [GAME-ENGINE.md](./GAME-ENGINE.md) · [BETWEEN-US.md](./BETWEEN-US.md) · [ANIMATION.md](./ANIMATION.md) · [REALTIME.md](./REALTIME.md)

---

## 1. States

| State | Meaning | User can |
|---|---|---|
| `MODE_SELECT` | Choosing a deck | Select mode |
| `DECK_INTRO` | Deck materialising, options shown | Choose length, start, back |
| `SHUFFLING` | Shuffle animation running | Nothing (all controls disabled) |
| `READY` | Deck settled, awaiting draw | Draw, pause, exit |
| `DRAWING` | Draw animation running | Nothing |
| `FLIPPING` | Flip animation running | Nothing |
| `CHALLENGE_ACTIVE` | Card revealed, challenge live | Complete, pass, start timer, pause |
| `TIMER_ACTIVE` | Timer counting | Pause timer, complete, pass |
| `COMPLETE` | Completion animation | Nothing |
| `PASS` | Pass animation | Nothing |
| `CONDITION_CHECK` | Rolling for a condition | Nothing (instant) |
| `CONDITION_REVEAL` | Condition presentation | Acknowledge |
| `CONDITION_ACTIVE` | Condition applied, returning to play | Nothing (transient) |
| `ROUND_TRANSITION` | Between cards | Nothing |
| `PAUSED` | Session paused | Resume, restart, exit |
| `SESSION_COMPLETE` | Summary | Play again, change mode, exit |

---

## 2. Diagram

```
MODE_SELECT
    | SELECT_MODE
    v
DECK_INTRO
    | START_SESSION
    v
SHUFFLING ---(animation done)---> READY <-------------------+
                                    | DRAW                  |
                                    v                       |
                                 DRAWING                    |
                                    | (animation done)      |
                                    v                       |
                                 FLIPPING                   |
                                    | (animation done)      |
                                    v                       |
                          CHALLENGE_ACTIVE <--> TIMER_ACTIVE|
                             |            |                 |
                     COMPLETE|            |PASS             |
                             v            v                 |
                          COMPLETE      PASS                |
                             |            |                 |
                             +-----+------+                 |
                                   v                        |
                            CONDITION_CHECK                 |
                              |          |                  |
                        no    |          | yes              |
                              |          v                  |
                              |   CONDITION_REVEAL          |
                              |          | ACKNOWLEDGE      |
                              |          v                  |
                              |   CONDITION_ACTIVE          |
                              |          |                  |
                              v          v                  |
                          ROUND_TRANSITION ------------------+
                                   |
                                   | (deck empty or target reached)
                                   v
                            SESSION_COMPLETE

Any interruptible state --PAUSE--> PAUSED --RESUME--> (previous state)
```

---

## 3. Events

| Event | Payload | Valid in |
|---|---|---|
| `SELECT_MODE` | `{ mode }` | `MODE_SELECT` |
| `START_SESSION` | `{ length }` | `DECK_INTRO` |
| `ANIMATION_DONE` | `{ name }` | `SHUFFLING`, `DRAWING`, `FLIPPING`, `COMPLETE`, `PASS`, `ROUND_TRANSITION` |
| `DRAW` | — | `READY` |
| `COMPLETE_CARD` | — | `CHALLENGE_ACTIVE`, `TIMER_ACTIVE` |
| `PASS_CARD` | — | `CHALLENGE_ACTIVE`, `TIMER_ACTIVE` |
| `START_TIMER` | — | `CHALLENGE_ACTIVE` |
| `PAUSE_TIMER` | — | `TIMER_ACTIVE` |
| `TIMER_END` | — | `TIMER_ACTIVE` |
| `ACKNOWLEDGE_CONDITION` | — | `CONDITION_REVEAL` |
| `PAUSE` | — | any interruptible |
| `RESUME` | — | `PAUSED` |
| `RESTART` | — | `PAUSED`, `SESSION_COMPLETE` |
| `EXIT` | — | any |

**Any event received in an invalid state is dropped silently** and logged in
development. This single rule eliminates an entire class of bugs.

---

## 4. Transition table

| From | Event | Guard | To | Side effects |
|---|---|---|---|---|
| `MODE_SELECT` | `SELECT_MODE` | **age tier declared for this level** | `DECK_INTRO` | load content, preload first 3 images, retheme |
| `MODE_SELECT` | `SELECT_MODE` | age tier **not** declared | `MODE_SELECT` (no change) | open the age gate for that level |
| `DECK_INTRO` | `START_SESSION` | — | `SHUFFLING` | build deck from seed, `animateShuffle()` |
| `SHUFFLING` | `ANIMATION_DONE` | — | `READY` | enable Draw |
| `READY` | `DRAW` | `drawPile.length > 0` | `DRAWING` | pop card, `animateDraw()`, SFX |
| `READY` | `DRAW` | `drawPile.length === 0` | `SESSION_COMPLETE` | — |
| `DRAWING` | `ANIMATION_DONE` | — | `FLIPPING` | mount card content, `animateFlip()` |
| `FLIPPING` | `ANIMATION_DONE` | — | `CHALLENGE_ACTIVE` | `animateReveal()`, preload next 2 |
| `CHALLENGE_ACTIVE` | `START_TIMER` | card has duration | `TIMER_ACTIVE` | start interval |
| `TIMER_ACTIVE` | `PAUSE_TIMER` | — | `CHALLENGE_ACTIVE` | stop interval |
| `TIMER_ACTIVE` | `TIMER_END` | — | `CHALLENGE_ACTIVE` | chime; **no auto-advance** |
| `CHALLENGE_ACTIVE` / `TIMER_ACTIVE` | `COMPLETE_CARD` | — | `COMPLETE` | record result, `animateComplete()` |
| `CHALLENGE_ACTIVE` / `TIMER_ACTIVE` | `PASS_CARD` | — | `PASS` | record pass, `animatePass()` |
| `COMPLETE` / `PASS` | `ANIMATION_DONE` | — | `CONDITION_CHECK` | discard card |
| `CONDITION_CHECK` | auto | `shouldTrigger() === false` | `ROUND_TRANSITION` | `cardsSinceCondition++` |
| `CONDITION_CHECK` | auto | `shouldTrigger() === true` | `CONDITION_REVEAL` | pull from pool, `animateConditionReveal()` |
| `CONDITION_REVEAL` | `ACKNOWLEDGE_CONDITION` | — | `CONDITION_ACTIVE` | apply condition, show chip |
| `CONDITION_ACTIVE` | auto | — | `ROUND_TRANSITION` | reset counter |
| `ROUND_TRANSITION` | `ANIMATION_DONE` | cards remain and target not met | `READY` | tick condition duration |
| `ROUND_TRANSITION` | `ANIMATION_DONE` | deck empty or target met | `SESSION_COMPLETE` | persist summary |
| any interruptible | `PAUSE` | — | `PAUSED` | freeze timer, remember previous |
| `PAUSED` | `RESUME` | — | previous state | restore |
| `PAUSED` / `SESSION_COMPLETE` | `RESTART` | — | `SHUFFLING` | rebuild deck, new seed |
| any | `EXIT` | — | `MODE_SELECT` | save or discard, kill timelines |

Non-interruptible states (`SHUFFLING`, `DRAWING`, `FLIPPING`, `COMPLETE`,
`PASS`, `CONDITION_REVEAL`) queue a pause request and apply it on arrival at the
next stable state.

---

## 5. Bugs this prevents

| Bug | Prevention |
|---|---|
| Double-click draws two cards | `DRAW` is only valid in `READY`; the first click leaves `READY` immediately |
| Drawing during a flip | `DRAW` invalid in `FLIPPING` |
| Passing during shuffle | `PASS_CARD` invalid in `SHUFFLING` |
| Completing before reveal | `COMPLETE_CARD` invalid until `CHALLENGE_ACTIVE` |
| Duplicate condition events | `CONDITION_CHECK` is entered exactly once per card |
| Two conditions at once | Engine blocked while `active !== null` |
| Timer running after exit | `EXIT` clears intervals in its side effect |
| Resume into a broken state | `PAUSED` stores and restores the exact previous state |
| Entering a level without an age declaration | `SELECT_MODE` guard keeps the machine in `MODE_SELECT` |

---

## 6. Implementation Hint

Either a reducer or XState. Reducer version:

```ts
type State =
  | { name: 'READY' }
  | { name: 'DRAWING'; card: Card }
  | { name: 'CHALLENGE_ACTIVE'; card: Card; timer?: TimerState }
  | { name: 'PAUSED'; previous: State }
  | ...;

const VALID: Record<State['name'], Event['type'][]> = {
  READY: ['DRAW', 'PAUSE', 'EXIT'],
  DRAWING: ['ANIMATION_DONE', 'EXIT'],
  FLIPPING: ['ANIMATION_DONE', 'EXIT'],
  CHALLENGE_ACTIVE: ['COMPLETE_CARD', 'PASS_CARD', 'START_TIMER', 'PAUSE', 'EXIT'],
  // ...
};

export function reduce(state: State, ev: Event): State {
  if (!VALID[state.name].includes(ev.type)) {
    if (import.meta.env.DEV) console.warn(`[FSM] ${ev.type} ignored in ${state.name}`);
    return state;
  }
  // ... transitions
}
```

The `VALID` map is the guard. Write it before writing transitions.

### Async side effects

Side effects run **outside** the reducer. The pattern:

```ts
async function onEnter(state: State, dispatch: Dispatch) {
  switch (state.name) {
    case 'DRAWING':
      await anim.animateDraw();
      dispatch({ type: 'ANIMATION_DONE', name: 'draw' });
      break;
    case 'FLIPPING':
      await anim.animateFlip();
      dispatch({ type: 'ANIMATION_DONE', name: 'flip' });
      break;
  }
}
```

Every awaited animation has a timeout — see
[ANIMATION.md](./ANIMATION.md#safety-contract).

---

## 7. Realtime overlay

In long-distance play the **host** owns the machine. The guest's machine is a
follower.

| Concern | Rule |
|---|---|
| Draw | Either player may request; host validates and broadcasts `cardDrawn` |
| Condition roll | Host only |
| Complete/pass | Either; host confirms and broadcasts |
| Animation | Runs locally on both, started optimistically |
| Divergence | Guest reconciles to host state on any mismatch |

Details: [REALTIME.md](./REALTIME.md#6-authoritative-events).

---

## Acceptance criteria

- [ ] Invalid events are dropped, never throw, and are logged in dev.
- [ ] Rapidly clicking Draw ten times draws exactly one card.
- [ ] Pause during an animation applies at the next stable state.
- [ ] Resume returns to the exact prior state including timer value.
- [ ] Exit always clears timers and animation timelines.
- [ ] A full session can be driven end-to-end by dispatching events in a test.
