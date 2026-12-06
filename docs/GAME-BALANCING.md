# GAME-BALANCING.md

> Pacing, probability, difficulty curves, XP, and the metrics we deliberately
> refuse to compute.

**Related:** [BETWEEN-US.md](./BETWEEN-US.md) · [GAMES.md](./GAMES.md) · [GAME-ENGINE.md](./GAME-ENGINE.md) · [TESTING.md](./TESTING.md)

---

## 1. Philosophy

This is a **relationship app**, not a competitive game. Balancing serves
*rhythm and comfort*, never challenge or retention pressure.

| We optimise for | We never optimise for |
|---|---|
| A satisfying session rhythm | Time on device |
| Surprise without chaos | Daily-active-user streaks as pressure |
| Comfort and consent | Escalation the couple did not choose |
| Both partners participating | One partner "winning" |

---

## 2. Session pacing

| Length | Cards | Typical duration |
|---|---|---|
| Short | 10 | 8-12 min |
| Standard | 20 | 15-25 min |
| Long | 30 | 25-40 min |
| Endless | up to 50 | until they stop |

Per-card budget: draw + flip + reveal is ~2.1s of animation, then the couple
controls the pace. Round transition is 340ms — deliberately short so the rhythm
does not sag between cards.

---

## 3. Condition pacing

The tuning that matters most. Conditions must feel **rare and surprising**.

| Parameter | Value | Rationale |
|---|---|---|
| `MIN_GAP` | 3 | Never in the opening; never back to back |
| `BASE_P` | 0.10 | Low baseline |
| `RAMP` | 0.05 per card | Rises the longer it has been absent |
| `CAP_P` | 0.32 | Never near-certain |
| `MAX_PER_SESSION` | 3 | Prevents saturation |
| Pool | 10 per mode, no replacement | No repeats in a session |

### Resulting distribution

Simulated over 10,000 twenty-card sessions:

| Conditions in session | Frequency |
|---|---|
| 0 | ~4% |
| 1 | ~22% |
| 2 | ~46% |
| 3 | ~28% |

Mean ≈ 2.0, median 2. Average gap between conditions: 6-9 cards.

This is the target. If a tuning change moves the mean outside **1.5-2.5**, it is
wrong. Enforced by the test in [TESTING.md](./TESTING.md#4-condition-engine-tests).

### Why the ramp

A flat probability produces clustering — two conditions three cards apart feels
broken. The ramp guarantees a comfortable minimum gap while keeping the exact
moment unpredictable.

### Condition duration

Default `appliesFor: 3` cards. Range 1-5. Longer than 5 stops feeling special
and starts feeling like a rule change.

---

## 4. Timer tuning

| Card type | Duration | Notes |
|---|---|---|
| No timer | — | Majority of cards |
| Short | 30-60s | Quick actions |
| Medium | 60-180s | Most timed cards |
| Long | 180-600s | Extended moments |

Rules:

- Timers are **optional to start**.
- Reaching zero **never** forces an advance.
- Warning at the final 20%, with a visual and audible cue.
- The couple may reset or extend.

A timer is a suggestion, never a deadline.

---

## 5. XP and progression

XP exists to mark shared history, not to drive engagement.

| Action | XP |
|---|---|
| Complete a card | 10 |
| **Pass a card** | **10** |
| Finish a session | 50 |
| Play a new game | 25 |
| Save a memory | 15 |
| Add a relationship date | 10 |
| Daily first session | 20 |

> **A pass earns identical XP to a completion.** This is deliberate and
> non-negotiable. Choosing not to do something must never cost anything.

### Levels

Level `n` requires `100 * n^1.4` cumulative XP. Level 10 is ~2,500 XP, roughly
40 sessions. There is no level cap and no reward gating — levels are a keepsake.

### Streaks

| Rule | Value |
|---|---|
| Counts as active | Any session on a calendar day, in the user's timezone |
| Grace | One missed day per week does not break the streak |
| Display | Shown only when >= 3 days |
| On break | No notification, no guilt copy — it simply resets |

Streaks are never used to pressure. No "don't lose your streak!" messaging.

---

## 6. What we never score

| Never | Why |
|---|---|
| Compatibility percentage | Pseudo-scientific and potentially harmful |
| Relationship health score | Not measurable; irresponsible |
| Intimacy level | Invasive; implies a target |
| Performance rating on a card | It is not a performance |
| Pass count as a negative | Contradicts consent |
| Comparison to other couples | Off-tone and private-data leaking |
| Leaderboards | Competition between couples is wrong for this product |

If a game shows a "match" figure (Know-Me, Would You Rather), it is labelled
plainly as a **game score for this round** and is never aggregated into a
profile-level metric.

---

## 7. Brain Battle difficulty

| Tier | Operations | Range | Time | Target accuracy |
|---|---|---|---|---|
| Easy | `+ -` | 1-20 | 12s | ~90% |
| Medium | `+ - x /` | 1-50 | 10s | ~75% |
| Advanced | order of ops, %, fractions, algebra | 1-100 | 8s | ~60% |

### Progression within a round

Every 5 correct: operand range +15%, time -300ms, floor 5s.
Three wrong in a row: revert one step. The game should never become
demoralising.

### Scoring

```
score = 100
      + speedBonus(0..50)          // linear on remaining time
      + streakBonus(min(streak * 10, 100))
      * comboMultiplier(1.0 or 1.5)
```

Wrong answers reset the streak but **never subtract points**.

---

## 8. Content intensity tiers

Every content item carries `intensity: 1 | 2 | 3` matching the three Between Us
tiers. Games that draw from shared pools respect the couple's selected comfort
level.

| Tier | Meaning |
|---|---|
| 1 | Affectionate, safe for anyone comfortable holding hands |
| 2 | Sensual, adult, suggestive |
| 3 | Intense, adult, explicit in intent but never in depiction |

Tier is set by the mode the couple chose. The app never escalates on its own.

---

## 9. Randomness quality

- All randomness is seeded (`mulberry32`) from the session seed.
- Deck shuffles use Fisher-Yates — never `sort(() => Math.random() - .5)`,
  which is biased.
- Condition rolls draw from the same seeded stream, so a session is fully
  reproducible.
- Brain Battle question generation is seeded per round.

Reproducibility matters for realtime sync, for tests, and for bug reports.

---

## 10. Tuning process

1. Change a constant in one place (`conditionEngine.ts`).
2. Run the 10,000-session simulation.
3. Check the distribution against section 3.
4. Play ten real sessions.
5. Only then commit.

Never tune by feel alone; never tune without the simulation.

---

## Acceptance criteria

- [ ] Mean conditions per 20-card session is 1.5-2.5.
- [ ] No condition appears before card 4, consecutively, or twice in a session.
- [ ] Passing earns the same XP as completing.
- [ ] No compatibility, health, or intimacy score exists anywhere.
- [ ] Timers never force an advance.
- [ ] Streak loss produces no guilt messaging.
- [ ] Brain Battle never subtracts points.
- [ ] All randomness is seeded and reproducible.
