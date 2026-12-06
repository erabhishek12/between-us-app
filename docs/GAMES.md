# GAMES.md

> **Superseded in part.** The library is now **17 games**, not 10. Seven intimate
> games with Soft/Medium/Hard heat bands and bilingual guides are specified in
> [GAMES-EXPANDED.md](./GAMES-EXPANDED.md). The ten below remain accurate.

> The shared game interface, the mode matrix, and a specification for each game
> in the library.

**Related:** [ENDLESS-CONTENT.md](./ENDLESS-CONTENT.md) · [GAME-ENGINE.md](./GAME-ENGINE.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [BETWEEN-US.md](./BETWEEN-US.md) · [REALTIME.md](./REALTIME.md) · [CONTENT-SCHEMA.md](./CONTENT-SCHEMA.md) · [GAME-BALANCING.md](./GAME-BALANCING.md)

---

## 1. Play modes defined

| Mode | Devices | Network | Meaning |
|---|---|---|---|
| **Together** | 1 | None | Both players share one device, passing it as needed |
| **Long-Distance** | 2 | Required | Two devices in a synced room |
| **Offline** | 1 | None | A property, not a separate mode: the game works with no connectivity |
| **Realtime** | 2 | Required | A property: state syncs live rather than turn-by-turn |

Together implies Offline. Long-Distance implies Realtime.

---

## 2. GameModule interface

```ts
export type PlayMode = 'together' | 'long-distance';

export interface GameModule {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly supportedModes: PlayMode[];
  readonly minPlayers: 2;
  readonly maxPlayers: 2;
  readonly estimatedMinutes: [number, number];
  readonly requiresAgeGate?: boolean;

  start(ctx: GameContext): Promise<void>;
  pause(): void;
  resume(): void;
  reset(): void;
  destroy(): void;
  getState(): unknown;
  handleAction(action: GameAction): void;

  View: React.ComponentType;
}
```

### Contract rules

1. `start()` is idempotent — calling twice must not double-initialise.
2. `destroy()` must release **everything**. It may be called at any time.
3. `getState()` returns a serialisable snapshot for persistence.
4. `handleAction()` is the only inbound channel for shell and realtime events.
5. A game never imports another game.
6. A game never calls `Math.random()` — it uses `ctx.rng`.

---

## 3. Mode matrix

| Game | Together | Long-Distance | Notes |
|---|---|---|---|
| **Between Us** | Yes | Yes | Flagship. Age gate for modes 2-3 |
| Tic-Tac-Toe (XO) | Yes | Yes | Turn-based, trivially syncable |
| Heart Match | Yes | Yes | Memory pairs; LD uses shared board + turn lock |
| How Well Do You Know Me? | Yes | Yes | Answer hiding critical in Together |
| Would You Rather | Yes | Yes | Simultaneous reveal |
| Truth or Challenge | Yes | Yes | Similar shape to Between Us, lighter |
| Love Dice | Yes | Yes | Host rolls, result broadcast |
| Brain Battle | Yes | Yes | Simultaneous same-seed question set |
| Couple Puzzle | Yes | Yes | Shared piece positions |
| Draw Together | No | Yes | Requires two canvases; pointless on one device |

---

## 4. Between Us

Fully specified in [BETWEEN-US.md](./BETWEEN-US.md).

| Property | Value |
|---|---|
| Id | `between-us` |
| Modes | Together, Long-Distance |
| Duration | 10-30 min |
| Content | 180 cards across 3 modes |
| Age gate | Required for Sensual and Wild |

---

## 5. Tic-Tac-Toe

| Property | Value |
|---|---|
| Id | `tic-tac-toe` |
| Duration | 1-3 min |

**Rules:** standard 3x3. Best-of-N series (default 5) with a running tally.

**Presentation:** the board is a premium object — engraved grid on a velvet
surface, marks drawn with a 220ms stroke animation rather than appearing
instantly. Win line draws across in 320ms then pulses once.

**Together:** turn indicator with player colour and name.
**Long-Distance:** `playerMove` events; host validates legality.

**Draw handling:** explicit "Draw" state with a neutral animation, never a
silent reset.

---

## 6. Heart Match

| Property | Value |
|---|---|
| Id | `heart-match` |
| Duration | 3-6 min |

**Rules:** memory pairs on a 4x4 (easy), 4x5 (medium) or 6x6 (hard) grid. Tiles
show couple-relevant icons or, if permitted, memory photos.

**Presentation:** tiles use the same 3D flip primitive as Between Us
(see [3D.md](./3D.md#11-flip-mechanics)) at reduced thickness. Matched pairs
lift, glow softly, and settle flat.

**Scoring:** moves, time, best streak. No star ratings, no failure states.

**Long-Distance:** turn-locked; only the active player can flip. Board state is
authoritative on the host.

---

## 7. How Well Do You Know Me?

| Property | Value |
|---|---|
| Id | `know-me` |
| Duration | 5-10 min |

**Rules:** Player A answers about themselves; Player B guesses; reveal and
compare. Then swap.

**Together — privacy is critical.** When A answers, the screen shows a
hold-to-reveal shield. B must not see A's answer. Sequence:

1. "Pass to A" screen
2. A answers privately
3. "Pass to B" screen
4. B guesses
5. Reveal both, side by side

**Long-Distance:** both answer simultaneously on their own devices; reveal is
gated until both have submitted.

**Content:** question bank in
[CONTENT-SCHEMA.md](./CONTENT-SCHEMA.md#6-question-banks). Floor is **600
questions**, EN + HI, drawn through the seen-set in
[ENDLESS-CONTENT.md](./ENDLESS-CONTENT.md). Minimum 150 questions
across categories: favourites, habits, memories, preferences, future.

**Scoring:** matches out of total, clearly labelled as a fun score, never a
"compatibility percentage".

---

## 8. Would You Rather

| Property | Value |
|---|---|
| Id | `would-you-rather` |
| Duration | 3-8 min |

**Rules:** two options presented; both players choose; simultaneous reveal shows
whether they aligned.

**Presentation:** two large choice panels split diagonally. Selecting expands
your panel slightly and dims the other. Reveal slides both answers in.

**Content:** minimum 200 prompts, tagged by intensity tier so the bank can match
the couple's chosen comfort level.

---

## 9. Truth or Challenge

| Property | Value |
|---|---|
| Id | `truth-or-challenge` |
| Duration | 5-15 min |

**Rules:** player picks Truth or Challenge; a prompt is drawn from that pool.

**Presentation:** two-sided selector, then a card draw reusing the Between Us
card primitive at a lighter visual weight — this is the family-friendly cousin,
so it uses the Soft palette regardless of mode.

**Pass:** always available, always free.

---

## 10. Love Dice

| Property | Value |
|---|---|
| Id | `love-dice` |
| Duration | 2-5 min |

**Rules:** two dice — one **action** (kiss, hug, massage, compliment, dance,
choose), one **target/place** (hand, cheek, neck, shoulder, anywhere, partner's
choice). Roll produces a combination.

**Presentation:** genuine 3D dice using the same perspective stage. Physical
tumble of 1.4s with a settle bounce. Faces are engraved icons, not text.

**Long-Distance:** host rolls; result broadcast; both see the same tumble driven
by the shared seed.

**Content:** tiered by intensity, matching the three Between Us tiers.

---

## 11. Brain Battle

| Property | Value |
|---|---|
| Id | `brain-battle` |
| Duration | 2-5 min |

> Presented as a **fun mental calculation game**. Never claim cognitive,
> medical, or scientific benefit. No "brain training" health claims.

### Difficulty tiers

| Tier | Operations | Operand range | Time per question |
|---|---|---|---|
| Easy | `+`, `-` | 1-20 | 12s |
| Medium | `+`, `-`, `x`, `/` | 1-50 | 10s |
| Advanced | order of operations, percentages, fractions, simple algebra | 1-100 | 8s |

### Categories

arithmetic, percentage, multiplication, division, order of operations,
fractions, simple algebra, mixed.

### Procedural generation

Target is **unbounded** — Brain Battle never stores a question, it generates one
from a difficulty-parameterised template per draw. See
[ENDLESS-CONTENT.md](./ENDLESS-CONTENT.md#31-brain-battle). At minimum
**1000+ distinct valid questions** must be provably reachable. Generators must validate before
emitting.

```ts
interface Question {
  id: string;            // deterministic hash of the expression
  text: string;          // "17 x 4 + 6"
  answer: number;
  category: Category;
  difficulty: 1 | 2 | 3;
  choices?: number[];    // multiple choice variant
}

function genMultiplication(rng: () => number, d: Difficulty): Question {
  const max = d === 1 ? 10 : d === 2 ? 15 : 25;
  const a = 2 + Math.floor(rng() * max);
  const b = 2 + Math.floor(rng() * max);
  return build(`${a} x ${b}`, a * b, 'multiplication', d);
}
```

### Validation rules

- Division must produce integers (or be excluded).
- No division by zero.
- Results within a readable range (`|answer| <= 10000`).
- Fractions reduce to clean values.
- Algebra has exactly one integer solution.
- Distractor choices are plausible (near-misses), never absurd.

### Duplicate prevention

A rolling set of the last 40 question ids; regenerate on collision, with a
cap of 8 attempts before widening the operand range.

### Scoring

| Element | Rule |
|---|---|
| Base | 100 points per correct answer |
| Speed bonus | Up to +50, linear on remaining time |
| Streak | +10 per consecutive correct, caps at +100 |
| Combo | 5 in a row triggers a 1.5x multiplier for the next question |
| Wrong | Streak resets; **no negative score** |
| Accuracy | Reported at the end as correct/total |

### Difficulty progression

Every 5 correct answers, operand range widens by 15% and time per question
reduces by 300ms, down to a floor of 5s.

---

## 12. Couple Puzzle

| Property | Value |
|---|---|
| Id | `couple-puzzle` |
| Duration | 4-10 min |

**Rules:** a shared photo (from Memories, with consent) is cut into 9/16/25
pieces and must be reassembled.

**Presentation:** pieces have real bevel and drop shadow; snapping is magnetic
within 18px with a soft click SFX and a 120ms settle.

**Long-Distance:** piece positions sync on drop, not continuously. Only one
player may hold a given piece at a time (soft lock, 3s timeout).

---

## 13. Draw Together

| Property | Value |
|---|---|
| Id | `draw-together` |
| Modes | Long-Distance only |
| Duration | 3-10 min |

**Rules:** shared canvas; one player draws a prompt, the other guesses; or free
draw together.

**Sync:** stroke points batched at 50ms intervals, not per-pointer-event. Each
stroke carries an id so late joiners can replay the canvas.

**Tools:** 6 colours, 3 brush sizes, undo, clear (requires both to confirm).

**Storage:** finished drawings can be saved to Memories.

---

## 14. Adding a new game

1. Create `games/<id>/` with a module implementing `GameModule`.
2. Add content to `content/<id>.json` validated against a schema.
3. Register in the lazy game map.
4. Declare `supportedModes` honestly — do not claim Long-Distance without
   implementing sync.
5. Add to the mode matrix in this document.
6. Add acceptance tests per [TESTING.md](./TESTING.md).

---

## Acceptance criteria

- [ ] Every game implements the full interface including `destroy()`.
- [ ] No game imports another game.
- [ ] `supportedModes` is accurate for every entry.
- [ ] Together-mode games open zero network connections.
- [ ] Brain Battle generates 1000+ valid unique questions with no duplicates
      inside a 40-question window.
- [ ] Know-Me hides answers correctly during device passing.
- [ ] No game claims a scientific or medical benefit.
- [ ] Draw Together is not offered in Together Mode.
