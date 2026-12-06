# CONTENT-SCHEMA.md

> JSON structures for cards, conditions, questions and prompts, with validation
> rules and length budgets.

**Related:** [CARD-SYSTEM.md](./CARD-SYSTEM.md) · [ASSETS.md](./ASSETS.md) · [GAMES.md](./GAMES.md) · [TESTING.md](./TESTING.md) · [ENDLESS-CONTENT.md](./ENDLESS-CONTENT.md)

---

## 1. Principles

0. **Pools must be deep enough that no game ever feels repetitive.** Minimum
   pool sizes per game per band, the procedural generators, and the seen-set draw
   algorithm are specified in [ENDLESS-CONTENT.md](./ENDLESS-CONTENT.md) for pool
   floors. Roughly 5,500 authored items across the library, every one bilingual.
1. Content lives in **JSON**, never hardcoded in components.
2. Every file is validated against a schema at build time.
3. Content is **data**, not markup — no HTML, no markdown in prompts.
4. Ids are stable forever. Text may be edited; ids may not be reused.

---

## 2. Between Us card schema

```ts
import { z } from 'zod';

export const ModeSchema = z.enum(['soft', 'sensual', 'wild']);
export const CardTypeSchema = z.enum(['challenge', 'condition']);

export const CardSchema = z.object({
  id: z.string().regex(/^(soft|sensual|wild)-\d{2}$/),
  mode: ModeSchema,
  type: CardTypeSchema,
  index: z.number().int().min(1).max(60),
  cardNumber: z.number().int().min(1).max(180),
  asset: z.string().regex(/^card-(\d{2}|1\d{2})$/),
  title: z.string().min(1).max(48),
  prompt: z.string().min(1).max(180),
  durationSec: z.number().int().min(10).max(900).optional(),
  intensity: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  appliesFor: z.number().int().min(1).max(5).optional(),   // conditions only
  tags: z.array(z.string()).max(6).optional(),
});

export const CardFileSchema = z.array(CardSchema).length(180);
```

### Cross-field rules

Validated beyond the per-field schema:

```ts
const OFFSET = { soft: 0, sensual: 60, wild: 120 } as const;

function validateCard(c: Card) {
  if (c.cardNumber !== OFFSET[c.mode] + c.index)
    throw new Error(`${c.id}: cardNumber must be ${OFFSET[c.mode] + c.index}`);

  const expected = c.cardNumber < 100
    ? `card-${String(c.cardNumber).padStart(2, '0')}`
    : `card-${c.cardNumber}`;
  if (c.asset !== expected)
    throw new Error(`${c.id}: asset must be ${expected}, got ${c.asset}`);

  const expectedType = c.index <= 50 ? 'challenge' : 'condition';
  if (c.type !== expectedType)
    throw new Error(`${c.id}: index ${c.index} must be a ${expectedType}`);

  const expectedIntensity = { soft: 1, sensual: 2, wild: 3 }[c.mode];
  if (c.intensity !== expectedIntensity)
    throw new Error(`${c.id}: intensity must be ${expectedIntensity}`);

  if (c.type === 'condition' && c.appliesFor === undefined)
    throw new Error(`${c.id}: conditions require appliesFor`);
}
```

### Example entries

```json
{
  "id": "soft-01",
  "mode": "soft",
  "type": "challenge",
  "index": 1,
  "cardNumber": 1,
  "asset": "card-01",
  "title": "Sweet Compliment",
  "prompt": "Lean close and tell them one thing you noticed about them today.",
  "intensity": 1,
  "tags": ["words", "close"]
}
```

```json
{
  "id": "soft-51",
  "mode": "soft",
  "type": "condition",
  "index": 51,
  "cardNumber": 51,
  "asset": "card-51",
  "title": "Smiling Rule",
  "prompt": "For the next three cards, neither of you may stop smiling.",
  "intensity": 1,
  "appliesFor": 3
}
```

---

## 3. Length budgets

Text must fit the card without scrolling at 360px width.

| Field | Max | Ideal | Reason |
|---|---|---|---|
| `title` | 48 | 18-32 | Two lines at `--fs-display-2` |
| `prompt` | 180 | 70-130 | Five lines at `--fs-body-lg`, 34ch measure |
| Condition `prompt` | 140 | 60-110 | Shares space with the duration chip |

A build-time check renders each prompt into a virtual card box and fails if it
overflows. Never rely on eyeballing.

---

## 4. Tone rules for content

| Rule | Reason |
|---|---|
| Second person plural where possible ("you two") | Inclusive of both players |
| No gendered assumptions | Any couple can play |
| No coercive phrasing ("you must", "don't chicken out") | Consent is the priority |
| No crude slang in titles | Titles are shown in summaries |
| Prompts are invitations, not orders | Tone of the product |
| No references to alcohol or substances | Keeps the product broadly usable |

Every prompt should read naturally when spoken aloud.

---

## 5. File layout

```
content/
  between-us.cards.json      180 entries
  would-you-rather.json
  know-me.json
  truth-or-challenge.json
  love-dice.json
  achievements.json
```

Each file has a sibling schema in `domain/schemas/`.

---

## 6. Question banks

For Know-Me and similar games.

```ts
export const QuestionSchema = z.object({
  id: z.string().regex(/^q-[a-z0-9]{6}$/),
  category: z.enum(['favorites', 'habits', 'memories', 'preferences', 'future']),
  text: z.string().min(4).max(120),
  answerType: z.enum(['text', 'choice', 'scale']),
  choices: z.array(z.string().max(40)).min(2).max(6).optional(),
  intensity: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
});
```

Rule: `answerType: 'choice'` requires `choices`. Minimum 150 questions across
categories, no category below 20.

---

## 7. Would You Rather

```ts
export const WyrSchema = z.object({
  id: z.string(),
  optionA: z.string().min(3).max(90),
  optionB: z.string().min(3).max(90),
  intensity: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  tags: z.array(z.string()).optional(),
});
```

Both options must be genuinely comparable in length so neither looks like the
"obvious" choice. Minimum 200 entries.

---

## 8. Love Dice

```ts
export const DiceFaceSchema = z.object({
  id: z.string(),
  kind: z.enum(['action', 'target']),
  label: z.string().max(20),
  icon: z.string(),                    // sprite id
  intensity: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});
```

Six faces per die per intensity tier: 36 combinations per tier, 108 total.

---

## 9. Achievements

```ts
export const AchievementSchema = z.object({
  code: z.string().regex(/^[a-z_]+$/),
  title: z.string().max(40),
  description: z.string().max(120),
  icon: z.string(),
  target: z.number().int().min(1).default(1),
  hidden: z.boolean().default(false),
  scope: z.enum(['personal', 'couple']),
});
```

Achievements are never about performance or intimacy level — only participation
and consistency. No achievement may reference completing sensitive content.

---

## 10. Validation pipeline

```
build
 ├─ parse JSON
 ├─ schema validate (zod)
 ├─ cross-field validate
 ├─ uniqueness check (ids, assets)
 ├─ completeness check (180 cards, 50+10 per mode)
 ├─ asset existence check
 ├─ length/overflow check
 └─ emit typed module
```

Any failure halts the build with a specific message naming the offending id and
field. Full routine in [ASSETS.md](./ASSETS.md#6-validation-routine).

---

## 11. Editing content safely

| Action | Allowed | Notes |
|---|---|---|
| Fix a typo in a prompt | Yes | Id unchanged |
| Reword a title | Yes | Id unchanged |
| Change intensity | No | It is derived from mode |
| Reassign an asset | No | The mapping is fixed |
| Add a card | No | The deck is exactly 180 |
| Remove a card | No | Would break the mapping |
| Reuse a retired id | **Never** | Corrupts saved sessions |

Adding content means a new pack with its own id namespace, not edits to this
file.

---

## Acceptance criteria

- [ ] `between-us.cards.json` validates: 180 entries, 60 per mode, 50+10 split.
- [ ] Every `cardNumber` equals `offset + index`.
- [ ] Every `asset` matches the padding rule.
- [ ] No prompt exceeds 180 characters or overflows the card box.
- [ ] Ids are unique and stable.
- [ ] No content contains HTML or markdown.
- [ ] Know-Me has 150+ questions with no category under 20.
- [ ] Would You Rather has 200+ balanced entries.
- [ ] Build fails with a named error on any content violation.
