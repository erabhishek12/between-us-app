# ENDLESS-CONTENT.md — Content That Never Runs Out

**Related:** [CONTENT-SCHEMA.md](./CONTENT-SCHEMA.md) · [GAMES-EXPANDED.md](./GAMES-EXPANDED.md) · [GAME-BALANCING.md](./GAME-BALANCING.md) · [GAME-ENGINE.md](./GAME-ENGINE.md) · [DATA-MODEL.md](./DATA-MODEL.md)

> **The rule.** A couple who plays this app three nights a week for a year must
> never think *"we have had this one before"*. Every non-card game carries a
> content pool deep enough, and a repeat-avoidance system strict enough, that the
> supply feels infinite.

---

## 1. Why this document exists

A quiz game with 50 questions is exhausted in three sittings. The couple notices,
and the game dies. Depth is not a nice-to-have here — it is the whole difference
between a game they open once and a game they open on a Friday out of habit.

Two mechanisms deliver it together:

1. **A large authored pool** per game per heat band — the floor, never the target.
2. **Procedural generation** wherever the content type allows it — Brain Battle
   maths, Couple Puzzle boards, Love Dice and Passion Dice faces, Spin the Heart
   wedges. These are genuinely unbounded.

---

## 2. Minimum pool sizes

Every number below is a **floor at launch**, not a ceiling. Bands are Soft, Medium
and Hard where the game is banded.

| # | Game | Content type | Per band | Total floor | Procedural? |
|---|---|---|---|---|---|
| 1 | Between Us | Cards | 60 | **180** | No — fixed, illustrated deck |
| 2 | Tic-Tac-Toe | Board | — | — | Yes — infinite by nature |
| 3 | Heart Match | Icon sets | — | 40 sets | Yes — shuffled layouts |
| 4 | How Well Do You Know Me? | Questions | — | **600** | No |
| 5 | Would You Rather | Dilemmas | 200 | **600** | Partly — pairing engine |
| 6 | Truth or Challenge | Truths + dares | 200 | **600** | No |
| 7 | Love Dice | Face pairs | 36 | **108** | Yes — action x bodypart matrix |
| 8 | **Brain Battle** | Maths + logic | — | **Unbounded** | **Yes — fully generated** |
| 9 | Couple Puzzle | Puzzle boards | — | **Unbounded** | **Yes — from any image** |
| 10 | Draw Together | Drawing words | 150 | **450** | No |
| 11 | Confession Cherry | Confession prompts | 200 | **600** | No |
| 12 | Dare Me | Dares | 200 | **600** | No |
| 13 | Spin the Heart | Wheel wedges | 60 | **180** | Yes — wedge x target matrix |
| 14 | Scene Setter | Scenarios | 100 | **300** | Partly — slot templates |
| 15 | Truth or Tease | Truths + teases | 200 | **600** | No |
| 16 | Passion Dice | Face pairs | 36 | **108** | Yes — action x bodypart matrix |
| 17 | Blush Quiz | Quiz questions | 200 | **600** | No |

**Authored floor across the library: roughly 5,500 items, every one written in
English and everyday bol-chaal Hindi.** That is 11,000 strings.

---

## 3. Procedural generation — the genuinely infinite games

### 3.1 Brain Battle

Never store a question. Generate one from a difficulty-parameterised template at
the moment it is needed.

```ts
type MathTemplate = {
  id: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  build: (rng: RNG) => { question: string; answer: number; distractors: number[] };
};
```

Template families, each scaling with difficulty:

| Family | Difficulty 1 | Difficulty 5 |
|---|---|---|
| Arithmetic | `7 + 8` | `17 x 23 - 149` |
| Sequences | `2, 4, 6, ?` | `2, 6, 12, 20, ?` |
| Percentages | `50% of 40` | `17.5% of 240` |
| Odd one out | shapes | number properties |
| Word problems | two-step | four-step with a rate |
| Visual logic | matching | rotation plus colour rule |

Six families x five difficulties x random operands is an effectively unbounded
supply. Difficulty rises with the round index, so round 12 is genuinely harder
than round 2 rather than merely different.

### 3.2 Couple Puzzle

A puzzle is `{ sourceImage, gridSize, seed }`. Grid sizes 3x3 through 6x6, any
image from the pack or the couple's own uploaded memory photo, any shuffle seed.
Unbounded, and it becomes personal the moment they use their own photo.

### 3.3 Dice games — Love Dice and Passion Dice

A roll is the cross product of two dice, not a lookup in a list.

```
ACTIONS[band]   x   TARGETS[band]   =   pool
Soft:    12 x 12 = 144 combinations
Medium:  12 x 12 = 144
Hard:    12 x 12 = 144
```

Add a third optional modifier die — duration, "with eyes closed", "at half
speed", "hands behind your back" — and each band exceeds 1,700 distinct rolls.

### 3.4 Spin the Heart

The wheel is `wedge x whoDoesIt x duration`. Sixty wedges per band, two targets,
five durations gives 600 outcomes per band before a single repeat is structurally
possible.

### 3.5 Scene Setter

Slot templates rather than fixed paragraphs:

```
"You are {ROLE_A} and I am {ROLE_B}. We are {PLACE}. {OPENING_LINE}"
```

Twenty roles x twenty roles x fifteen places x ten opening lines is 60,000
scenarios from four short authored lists. Filter out the nonsensical pairs with a
compatibility table and there is still no realistic end.

---

## 4. Repeat avoidance — the part the player actually feels

Depth alone is not enough. A truly random draw from 600 items will repeat one
within the first thirty draws, and the couple will notice that single repeat far
more than they notice the 570 they have not seen.

### 4.1 The seen-set

```ts
type SeenSet = {
  gameId: string;
  band: 'soft' | 'medium' | 'hard';
  seenIds: string[];        // ordered, oldest first
  exhaustedAt: number | null;
};
```

Storage key: `bu:v1:seen:<gameId>:<band>`. Local-first, same as everything else.

### 4.2 The draw algorithm

1. Build `candidates = pool - seenIds`.
2. If `candidates` is empty, the pool is exhausted — go to §4.3.
3. Weight candidates by a freshness score, then draw with `mulberry32`.
4. Push the drawn id onto `seenIds`.

**Never** draw with `Math.random`. The lint rule in
[TESTING.md](./TESTING.md) bans it inside game modules.

### 4.3 Exhaustion behaviour

When every item in a band has been seen:

1. Set `exhaustedAt = Date.now()`.
2. Clear `seenIds` but keep a `recentTail` of the **last 60 ids seen**.
3. Resume drawing, excluding `recentTail`, so the first item after a reset is
   never something from last night.
4. Show a single quiet line — *"You have seen everything in this level. Starting
   fresh."* — once, and never nag about it again.

### 4.4 The no-clustering rule

Independently of the seen-set, enforce a **minimum gap of 25 draws** before any
item can reappear within a session, and never repeat a *category* more than twice
in a row. Two "kiss" prompts back to back feels repetitive even when the words
differ.

---

## 5. Authoring rules for every string

These are the same rules that govern [CARD-TASKS.md](./CARD-TASKS.md) and they
apply to all 5,500 items.

1. **Both languages, always.** `en` and `hi` on every item. A missing `hi` fails
   the build.
2. **Hindi is everyday bol-chaal**, not शुद्ध or literary. Write it the way people
   actually speak at home.
3. **No double meanings and no softening.** Say the thing plainly.
4. **Both players act.** Alternate who performs; never build a pool where one
   partner is always the subject.
5. **Length budget.** 180 characters maximum per prompt, so it fits on one screen
   without scrolling.
6. **Stable ids forever.** `<game>-<band>-<nnn>`. Text may be edited; an id may
   never be reused for different content.
7. **Band discipline.** A Soft item must be genuinely playable by a couple who
   picked Soft. Do not smuggle Medium content into the Soft pool.

---

## 6. Content file layout

```
content/
  between-us.cards.json          180 cards, illustrated
  know-me.questions.json         600
  would-you-rather.json          600
  truth-or-challenge.json        600
  draw-together.words.json       450
  confession-cherry.json         600
  dare-me.json                   600
  truth-or-tease.json            600
  blush-quiz.json                600
  scene-setter.slots.json        role / place / opener lists
  dice.matrix.json               actions x targets x modifiers, per band
  spin.wedges.json               180
  brain-battle.templates.ts      code, not data — generated at runtime
```

Every JSON file is validated against its Zod schema at build time. See
[CONTENT-SCHEMA.md](./CONTENT-SCHEMA.md).

---

## 7. Growing the pools after launch

1. Content files are plain JSON — a content update is not a code release.
2. Ship additions as a versioned pack; the seen-set is keyed by id, so new items
   simply appear as unseen and are drawn first by the freshness weighting.
3. Target a pack of roughly 200 new items per game per quarter.
4. Never renumber. Append only.

---

## 8. Acceptance criteria

- [ ] Every game meets or exceeds its floor in the §2 table.
- [ ] Every authored item has both `en` and `hi`.
- [ ] Brain Battle, Couple Puzzle, both dice games and Spin the Heart generate
      procedurally and can never exhaust.
- [ ] A seen-set exists per game per band and survives an app restart.
- [ ] No item repeats within 25 draws in a session.
- [ ] No category repeats more than twice consecutively.
- [ ] Pool exhaustion resets cleanly, holds back the last 60, and says so once.
- [ ] No game module calls `Math.random`.
- [ ] A 200-draw automated soak per game per band reports zero premature repeats.
