# TESTING.md

> QA strategy, the full test matrix, and acceptance criteria that gate a release.

**Related:** [BETWEEN-US.md](./BETWEEN-US.md) · [CARD-SYSTEM.md](./CARD-SYSTEM.md) · [ASSETS.md](./ASSETS.md) · [STATE-MACHINE.md](./STATE-MACHINE.md) · [PERFORMANCE.md](./PERFORMANCE.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md) · [RELEASE-CHECKLIST.md](./RELEASE-CHECKLIST.md)

---

## 1. Test pyramid

| Layer | Share | Tooling | Runs |
|---|---|---|---|
| Unit | 60% | Vitest | Every commit |
| Integration | 25% | Vitest + Testing Library | Every commit |
| E2E | 10% | Playwright | Every PR |
| Manual | 5% | Checklist | Every release |

Anything expressible as a unit test must not be an E2E test.

---

## 2. Asset tests (critical)

These protect the 180-image contract.

```ts
describe('Between Us assets', () => {
  it('registry has exactly 180 cards', () => {
    expect(registry.all()).toHaveLength(180);
  });

  it('every card number 1-180 appears exactly once', () => {
    const nums = registry.all().map(c => c.cardNumber).sort((a, b) => a - b);
    expect(nums).toEqual(Array.from({ length: 180 }, (_, i) => i + 1));
  });

  it.each(['soft', 'sensual', 'wild'] as const)('%s has 50 challenges + 10 conditions', (mode) => {
    const cards = registry.byMode(mode);
    expect(cards).toHaveLength(60);
    expect(cards.filter(c => c.type === 'challenge')).toHaveLength(50);
    expect(cards.filter(c => c.type === 'condition')).toHaveLength(10);
  });

  it('maps mode blocks to the correct asset ranges', () => {
    expect(registry.get('soft-01')!.asset).toBe('card-01');
    expect(registry.get('soft-60')!.asset).toBe('card-60');
    expect(registry.get('sensual-01')!.asset).toBe('card-61');
    expect(registry.get('sensual-60')!.asset).toBe('card-120');
    expect(registry.get('wild-01')!.asset).toBe('card-121');
    expect(registry.get('wild-60')!.asset).toBe('card-180');
  });

  it('pads card numbers correctly at the 99/100 boundary', () => {
    expect(cardBaseName(1)).toBe('card-01');
    expect(cardBaseName(99)).toBe('card-99');
    expect(cardBaseName(100)).toBe('card-100');
    expect(cardBaseName(180)).toBe('card-180');
  });

  it('all 180 files exist on disk', async () => {
    const missing: string[] = [];
    for (const c of registry.all()) {
      if (!existsSync(publicPath(assets.card(c.cardNumber)))) {
        missing.push(`${assets.card(c.cardNumber)} <- ${c.id}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('has no duplicate ids or assets', () => {
    const cards = registry.all();
    expect(new Set(cards.map(c => c.id)).size).toBe(180);
    expect(new Set(cards.map(c => c.asset)).size).toBe(180);
  });
});
```

**A deliberately deleted or renamed file must fail CI with a named error.**

---

## 3. Card rendering tests

```ts
it('front and back use the same image src', () => {
  render(<PlayingCard card={registry.get('sensual-07')!} />);
  const imgs = screen.getAllByRole('presentation', { hidden: true });
  const srcs = new Set(imgs.map(i => i.getAttribute('src')));
  expect(srcs.size).toBe(1);
  expect([...srcs][0]).toContain('card-67');
});

it('does not render challenge text before flip', () => {
  const card = registry.get('wild-03')!;
  const { container } = render(<PlayingCard card={card} flipped={false} />);
  expect(container.textContent).not.toContain(card.prompt);
  expect(container.textContent).not.toContain(card.title);
});

it('marks the back face aria-hidden', () => {
  const { container } = render(<PlayingCard card={registry.get('soft-01')!} />);
  expect(container.querySelector('.card-back')).toHaveAttribute('aria-hidden', 'true');
});
```

The "no leak before flip" test is the single most important rendering test.

---

## 4. Condition engine tests

```ts
describe('ConditionEngine', () => {
  it('never triggers before the minimum gap', () => {
    const s = init();
    for (let i = 0; i < 3; i++) {
      expect(shouldTrigger({ ...s, cardsSinceCondition: i }, () => 0)).toBe(false);
    }
  });

  it('never triggers twice in a row', () => {
    const results = simulate(200, 20);
    for (const session of results) {
      for (let i = 1; i < session.length; i++) {
        expect(session[i].condition && session[i - 1].condition).toBeFalsy();
      }
    }
  });

  it('never repeats a condition within a session', () => {
    for (const session of simulate(200, 20)) {
      const ids = session.filter(r => r.condition).map(r => r.condition!.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('averages 1.5-2.5 conditions per 20-card session', () => {
    const counts = simulate(500, 20).map(s => s.filter(r => r.condition).length);
    const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
    expect(mean).toBeGreaterThanOrEqual(1.5);
    expect(mean).toBeLessThanOrEqual(2.5);
  });

  it('never exceeds the session cap', () => {
    for (const s of simulate(500, 60)) {
      expect(s.filter(r => r.condition).length).toBeLessThanOrEqual(3);
    }
  });
});
```

---

## 5. State machine tests

```ts
it('ignores DRAW outside READY', () => {
  let s: State = { name: 'FLIPPING' };
  expect(reduce(s, { type: 'DRAW' })).toBe(s);
});

it('draws exactly one card on rapid repeat clicks', () => {
  let s: State = { name: 'READY' };
  const before = deck.drawPile.length;
  for (let i = 0; i < 10; i++) s = reduce(s, { type: 'DRAW' });
  expect(deck.drawPile.length).toBe(before - 1);
});

it('restores the exact prior state after pause/resume', () => {
  const active: State = { name: 'CHALLENGE_ACTIVE', card, timer: { remainingMs: 12000 } };
  const paused = reduce(active, { type: 'PAUSE' });
  expect(reduce(paused, { type: 'RESUME' })).toEqual(active);
});

it('completes a full session by dispatching events only', () => {
  let s = start({ mode: 'soft', length: 10 });
  for (let i = 0; i < 10; i++) s = playOneCard(s);
  expect(s.name).toBe('SESSION_COMPLETE');
});
```

---

## 6. Deck tests

```ts
it('produces identical order for the same seed', () => {
  expect(buildDeck('wild', 12345).drawPile)
    .toEqual(buildDeck('wild', 12345).drawPile);
});

it('produces different order for different seeds', () => {
  expect(buildDeck('wild', 1).drawPile)
    .not.toEqual(buildDeck('wild', 2).drawPile);
});

it('never places conditions in the draw pile', () => {
  const { drawPile } = buildDeck('sensual', 999);
  expect(drawPile.every(id => registry.get(id)!.type === 'challenge')).toBe(true);
  expect(drawPile).toHaveLength(50);
});

it('never repeats a card in a session', () => {
  const seen = new Set<string>();
  let deck = buildDeck('soft', 42);
  while (deck.drawPile.length) {
    const { card, state } = draw(deck);
    expect(seen.has(card.id)).toBe(false);
    seen.add(card.id);
    deck = state;
  }
});
```

---

## 7. E2E scenarios

| # | Scenario | Assertions |
|---|---|---|
| 1 | Full Soft session, 10 cards | No scroll, all cards render, summary shows 10 |
| 2 | Age gate per level | 15+ on Soft, 18+ on Sensual, 21+ on Wild; each appears once |
| 3 | Draw, flip, complete | Content hidden before flip, visible after |
| 4 | Pass a card | Neutral copy, no penalty, advances |
| 5 | Timer card | Counts down, warns, does not auto-advance |
| 6 | Condition appears | Distinct reveal, requires acknowledge, chip appears |
| 7 | Pause and resume | State and timer preserved |
| 8 | Reload mid-session | Resume prompt, continues at same card |
| 9 | Restart | New shuffle, progress resets |
| 10 | Complete a deck | Session ends gracefully at 50 |
| 11 | Long-distance sync | Two contexts see the same card |
| 12 | Reconnect | Kill network 20s, restore, same state |
| 13 | Duplicate events | Same event twice advances once |
| 14 | Sound toggle | No audio when off |
| 15 | Reduced motion | Instant transitions, sequence preserved |
| 16 | Keyboard only | Full session with no pointer |
| 17 | Mobile viewport | No scroll at 360x640 |
| 18 | Landscape phone | Playable at 844x390 |

### Playwright example

```ts
test('challenge content is not in the DOM before flip', async ({ page }) => {
  await page.goto('/play/between-us');
  await page.getByRole('button', { name: /soft romance/i }).click();
  await page.getByRole('button', { name: /start/i }).click();
  await page.waitForSelector('[data-state="READY"]');

  const back = page.locator('.card-back');
  await expect(back).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.card-front .card-prompt')).toHaveCount(0);

  await page.getByRole('button', { name: 'Draw' }).click();
  await expect(page.locator('.card-front .card-prompt')).toBeVisible({ timeout: 3000 });
});
```

---

## 8. Responsive matrix

| Viewport | Device | Must pass |
|---|---|---|
| 360x640 | Small Android | No scroll, card >= 240px |
| 375x667 | iPhone SE | No scroll |
| 393x852 | iPhone 14 Pro | Safe areas |
| 412x915 | Pixel 7 | Gesture bar clearance |
| 768x1024 | iPad portrait | Deck + card visible |
| 1024x768 | iPad landscape | Desktop layout |
| 844x390 | iPhone landscape | Compressed layout playable |
| 1440x900 | Laptop | Full layout |
| 1920x1080 | Desktop | Card capped, no gaps |

Each also tested with the mobile URL bar shown and hidden.

---

## 9. Accessibility tests

Automated: axe-core on every route, zero critical/serious.

Manual per release: keyboard-only session, VoiceOver, TalkBack, NVDA, greyscale,
200% zoom, reduced motion, sound off. Detail in
[ACCESSIBILITY.md](./ACCESSIBILITY.md#12-testing).

---

## 10. Performance tests

| Test | Threshold |
|---|---|
| Shuffle frame rate | >= 50fps on reference device |
| Bundle size | Within budget, CI enforced |
| Heap growth over two sessions | < 20MB |
| LCP on Home | < 2.5s on throttled 4G |
| CLS | < 0.05 |
| Timeline scroll, 200 memories | 60fps |

---

## 10b. Age gating and emoji tests

```ts
describe('age gating', () => {
  const empty = { ageTier1: false, ageTier2: false, ageTier3: false };

  it('requires the correct tier per mode', () => {
    expect(canEnterMode('soft',    { ...empty })).toBe(false);
    expect(canEnterMode('soft',    { ...empty, ageTier1: true })).toBe(true);
    expect(canEnterMode('sensual', { ...empty, ageTier1: true })).toBe(false);
    expect(canEnterMode('wild',    { ...empty, ageTier2: true })).toBe(false);
  });

  it('clears lower tiers when a higher tier is declared', () => {
    const d = declare(3, { ...empty });
    expect(d.ageTier1 && d.ageTier2 && d.ageTier3).toBe(true);
  });

  it('never leaves MODE_SELECT without a declaration', () => {
    const s = reduce({ name: 'MODE_SELECT' }, { type: 'SELECT_MODE', mode: 'wild' });
    expect(s.name).toBe('MODE_SELECT');
  });

  it('stores no date of birth', () => {
    expect(JSON.stringify(loadDeclarations())).not.toMatch(/birth|dob|\d{4}-\d{2}-\d{2}/);
  });
});

describe('emoji policy', () => {
  const ALLOWED = new Set(['heart','laugh','wow','fire','clap','cry','eyeroll','smirk']);
  const EMOJI = /\p{Extended_Pictographic}/u;

  it('no emoji in UI strings', () => {
    for (const [key, value] of Object.entries(uiStrings)) {
      expect(EMOJI.test(value), `${key} contains emoji`).toBe(false);
    }
  });

  it('no emoji in card titles or prompts', () => {
    for (const c of registry.all()) {
      expect(EMOJI.test(c.title)).toBe(false);
      expect(EMOJI.test(c.prompt)).toBe(false);
    }
  });

  it('reaction set is exactly the allowed eight', () => {
    expect(new Set(REACTIONS.map(r => r.id))).toEqual(ALLOWED);
  });
});
```

---

## 11. Content tests

```ts
it('every card has a title and prompt', () => {
  for (const c of registry.all()) {
    expect(c.title.trim()).not.toBe('');
    expect(c.prompt.trim()).not.toBe('');
  }
});

it('prompts fit the length budget', () => {
  for (const c of registry.all()) expect(c.prompt.length).toBeLessThanOrEqual(180);
});

it('brain battle generates 1000+ unique valid questions', () => {
  const ids = new Set<string>();
  const rng = mulberry32(7);
  for (let i = 0; i < 5000; i++) {
    const q = generateQuestion(rng, ((i % 3) + 1) as Difficulty);
    expect(Number.isFinite(q.answer)).toBe(true);
    expect(Math.abs(q.answer)).toBeLessThanOrEqual(10000);
    ids.add(q.id);
  }
  expect(ids.size).toBeGreaterThan(1000);
});
```

---

## 12. Regression suite

Every fixed bug gets a permanent test. Known high-risk areas:

- Card content leaking before flip
- Double-draw on rapid clicks
- Conditions appearing consecutively
- Timer surviving navigation
- Padding bug at the card-99/100 boundary
- Layout shift on card image load
- `will-change` left on idle elements

---

## Acceptance criteria

- [ ] Every test in sections 2-6 passes.
- [ ] All 18 E2E scenarios pass.
- [ ] Age tiers enforce 15/18/21 and clear cumulatively.
- [ ] No emoji exists outside the reaction set.
- [ ] Deleting any card asset fails CI with a named error.
- [ ] No route reports critical or serious axe violations.
- [ ] All nine viewports pass with no scroll during gameplay.
- [ ] A full session completes with keyboard only and with a screen reader.
- [ ] Performance thresholds met on the reference device.
- [ ] Coverage: >= 80% on `domain/`, >= 70% overall.

---

## Content-depth tests

See [ENDLESS-CONTENT.md](./ENDLESS-CONTENT.md).

| Test | Assertion |
|---|---|
| Pool floor | Each game's JSON meets the minimum in the pool-size table |
| Bilingual completeness | Every item has non-empty `en` and `hi`; missing `hi` fails the build |
| Id stability | No duplicate ids; no id reused across content versions |
| Soak, 200 draws | Zero repeats before the pool is exhausted |
| Minimum gap | No item reappears inside 25 draws in a session |
| Category clustering | No category appears more than twice consecutively |
| Exhaustion reset | Clearing the seen-set retains the last 60 as `recentTail` |
| Persistence | Seen-sets survive an app restart |
| Determinism | Same seed yields the same draw order |
| No `Math.random` | Lint fails on any use inside a game module |
| Brain Battle generator | 5,000 generated questions, all valid, no duplicate inside a 40-question window |
| Dice matrix | Every action x target x modifier combination is reachable and legal for its band |
