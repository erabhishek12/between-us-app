# ROADMAP.md

> Scope by release: MVP, V1.1, V2, and explicitly deferred ideas.

**Related:** [IMPLEMENTATION.md](./IMPLEMENTATION.md) · [GAMES.md](./GAMES.md) · [RELEASE-CHECKLIST.md](./RELEASE-CHECKLIST.md)

---

## 1. Principles

1. **The flagship ships first.** Between Us must be excellent before a second
   game exists. A polished single game beats ten mediocre ones.
2. **Offline before online.** Together Mode is the foundation; realtime is an
   enhancement.
3. **Depth over breadth.** No feature ships in a shallow state to pad a list.
4. **Nothing half-animated.** A feature without its motion specification is not
   done.

---

## 2. MVP — "Two people, one deck"

**Goal:** a couple can sit together and play Between Us end to end, and it feels
premium.

### In scope

| Area | Scope |
|---|---|
| Between Us | All 3 modes, 180 cards, conditions, timer, summary |
| 3D card | Full geometry, deck stack, shuffle, draw, flip, reveal |
| Play mode | Together (offline) only |
| Sound | Full SFX set, toggle, volume |
| Accounts | Email + social sign-in, profile |
| Partner | Connect, nicknames, disconnect |
| Relationship | Anniversary + custom dates, countdowns |
| Home | Greeting, next date, quick play |
| Settings | Sound, motion, privacy, account |
| Persistence | Local session save/resume |
| A11y | Keyboard, screen reader, reduced motion, contrast |
| Responsive | 360px to 1920px, no-scroll gameplay |

### Out of scope

Long-distance, other games, memories, surprises, achievements, notifications.

### Exit criteria

- [ ] All 180 cards render; validation clean.
- [ ] A full 20-card session completes on mobile and desktop with no scroll.
- [ ] Shuffle, draw and flip hold 60fps on the reference device.
- [ ] Keyboard-only and screen-reader sessions both complete.
- [ ] No challenge content is in the DOM before flip.
- [ ] Conditions obey every pacing rule.

---

## 3. V1.1 — "Memories"

**Goal:** the app is worth opening on days when the couple is not playing.

| Feature | Detail |
|---|---|
| Memories | Create, timeline, detail gallery, favourites |
| Media pipeline | Upload, downscale, blurhash, private storage |
| Home enrichment | Recent memory block |
| Us screen | Full dates list, relationship duration, places |
| Love notes | Private notes, optional scheduling |
| Offline drafts | Queue and sync |

Exit criteria: 200-memory timeline scrolls at 60fps; EXIF GPS stripped; offline
creation syncs reliably.

---

## 4. V1.2 — "Together, apart"

**Goal:** long-distance couples get the same experience.

| Feature | Detail |
|---|---|
| Rooms | Create, join by code or link, presence |
| Between Us LD | Synced deck via shared seed, host authority |
| Reactions | Fixed set of 8, rate limited |
| Reconnection | 60s grace, state sync, solo fallback |
| Partner status | Online, away, offline indicators |

Exit criteria: 20-second network kill recovers to the same card; no card
content crosses the wire; duplicate events are idempotent.

---

## 5. V1.3 — "The library"

**Goal:** Between Us has company.

| Order | Game | Why this order |
|---|---|---|
| 1 | Tic-Tac-Toe | Simplest; proves the GameModule interface and sync |
| 2 | Would You Rather | Content-driven; reuses the card primitive |
| 3 | Love Dice | Introduces the 3D dice object |
| 4 | How Well Do You Know Me? | Tests private answer handling |
| 5 | Heart Match | Reuses the flip primitive |
| 6 | Truth or Challenge | Content variant of Between Us |

Exit criteria: every game declares accurate `supportedModes`; each passes the
shared lifecycle tests; no game imports another.

---

## 6. V2 — "Depth"

| Feature | Detail |
|---|---|
| Progress system | XP, streaks, achievements, history |
| Surprises | Locked gifts, unlock dates, one-time reveals |
| Brain Battle | Procedural generator, 1000+ questions, difficulty ramp |
| Couple Puzzle | Uses a memory photo |
| Draw Together | Shared canvas, LD only |
| Notifications | Date reminders, partner invites, surprise unlocks |
| Themes | Per-user palette preference |
| Export | Full data export |

---

## 7. V2.1 and beyond — candidates

Not committed. Each needs its own specification before entry.

| Idea | Note |
|---|---|
| WebGL card enhancement | Optional desktop path; must mirror the CSS state machine |
| Service worker / installable PWA | Offline shell, cached card images |
| Voice notes | Adds media complexity and moderation questions |
| Custom card creation | Couples write their own challenges |
| Seasonal card packs | Additive assets, same registry rules |
| Widgets | Countdown on the home screen |
| Multiple languages | Requires content translation strategy |

---

## 8. Explicitly not doing

| Idea | Why not |
|---|---|
| Free-text chat | Out of scope; messaging apps exist |
| Public profiles or social feed | Contradicts the private-for-two premise |
| Compatibility scores | Pseudo-science; potentially harmful |
| Brain-training health claims | Unsubstantiated; presented as a fun game only |
| Ads | Would destroy the premium, intimate tone |
| Selling or sharing data | Never |
| Background music | Product rule |
| More than two players | The entire model is built for a couple |
| Leaderboards | Competition between couples is off-tone |

---

## 9. Release cadence

| Release | Target | Gate |
|---|---|---|
| MVP | Week 0 | Full checklist in [RELEASE-CHECKLIST.md](./RELEASE-CHECKLIST.md) |
| V1.1 | +6 weeks | Same, plus media privacy tests |
| V1.2 | +6 weeks | Same, plus realtime resilience tests |
| V1.3 | +8 weeks | Same, plus per-game lifecycle tests |
| V2 | +12 weeks | Same |

Patch releases ship anytime for defects and copy.

---

## Acceptance criteria

- [ ] MVP contains no partially implemented feature.
- [ ] Every roadmap item maps to a specification document before work starts.
- [ ] The "not doing" list is respected; additions require an explicit decision.
- [ ] Each release passes the full checklist, not a subset.
