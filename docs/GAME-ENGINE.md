# GAME-ENGINE.md

> The generic game lifecycle, session ownership, animation gating, and how a game
> module plugs into the shell.

**Related:** [STATE-MACHINE.md](./STATE-MACHINE.md) · [GAMES.md](./GAMES.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [ANIMATION.md](./ANIMATION.md) · [DATA-MODEL.md](./DATA-MODEL.md)

---

## 1. Responsibilities

The engine is the layer between the app shell and an individual game.

| Engine does | Engine does not |
|---|---|
| Mount/unmount game modules | Know a game's rules |
| Own the session record | Render game UI |
| Persist and resume | Decide card content |
| Gate on animations | Run animations itself |
| Route realtime events to the active game | Interpret those events |
| Enforce pause/resume/exit | Score a game |

---

## 2. Session lifecycle

```
create -> configure -> start -> [play loop] -> finish -> persist -> dispose
                          ^                        |
                          +------ resume ----------+
```

```ts
interface GameSession {
  id: string;              // uuid
  gameId: string;          // 'between-us'
  playMode: PlayMode;      // 'together' | 'long-distance'
  coupleId?: string;
  config: Record<string, unknown>;   // mode, length, difficulty
  seed: number;
  startedAt: number;
  endedAt?: number;
  state: 'active' | 'paused' | 'completed' | 'abandoned';
  progress: { current: number; total: number | 'endless' };
  results: GameResult[];
}
```

### Creation

```ts
const session = await gameSession.start({
  gameId: 'between-us',
  playMode: 'together',
  config: { mode: 'sensual', length: 20 },
  seed: crypto.getRandomValues(new Uint32Array(1))[0],
});
```

The **seed is generated once** and stored. It drives every random decision so a
session is reproducible — essential for realtime sync and for bug reports.

---

## 3. Randomness policy

> **No game may call `Math.random()` directly.**

All randomness flows from the session seed via an injected RNG:

```ts
interface GameContext {
  rng: () => number;        // seeded, deterministic
  // ...
}
```

Benefits: identical decks across devices, reproducible tests, and replayable bug
reports. Enforced by an ESLint rule banning `Math.random` inside `games/`.

---

## 4. Animation gating

The engine must never advance state while an animation is mid-flight.

```ts
class AnimationGate {
  private running = new Set<string>();

  async run(name: string, fn: () => Promise<void>, budgetMs: number) {
    if (this.running.has(name)) return;         // re-entry guard
    this.running.add(name);
    try {
      await Promise.race([
        fn(),
        new Promise<void>(r => setTimeout(r, budgetMs + 150)),
      ]);
    } finally {
      this.running.delete(name);
    }
  }

  get busy() { return this.running.size > 0; }
}
```

Rules:

- Controls are **disabled**, not hidden, while `busy`.
- The timeout guarantees liveness if a `transitionend` never fires.
- On unmount, `killAll()` resolves every pending promise immediately.

---

## 5. Pause semantics

| Aspect | Behaviour |
|---|---|
| Timers | Frozen; remaining ms stored |
| Animations | Allowed to finish; pause applies at next stable state |
| Sound | Any looping SFX stopped; one-shots allowed to finish |
| Realtime | `playerPaused` broadcast; partner sees a paused overlay |
| Persistence | Session written to storage on pause |
| Resume | Exact prior state restored, including timer remainder |

A pause during a non-interruptible state sets `pauseRequested = true`; the
machine consumes it on arriving at `READY` or `CHALLENGE_ACTIVE`.

---

## 6. Persistence and resume

### When we save

- On pause
- On every `ROUND_TRANSITION`
- On visibility change to hidden
- On `beforeunload` (best effort)

### What we save

The **session record plus deck state**, never the DOM or animation state.

```ts
interface PersistedSession {
  version: 1;
  session: GameSession;
  deck: { drawPile: string[]; discardPile: string[]; currentCard: string | null };
  condition: { pool: string[]; used: string[]; active: ActiveCondition | null; sinceLast: number };
  timer?: { remainingMs: number };
}
```

### Resume

On entering a game with an existing active session for the same game:

1. Offer "Continue session" or "Start fresh".
2. On continue, rebuild state and enter `READY` — never mid-animation.
3. If the persisted version is older than current, run migrations; if migration
   fails, discard cleanly with an explanatory message.

Stale sessions older than 7 days are pruned on boot.

---

## 7. Results and scoring

```ts
interface GameResult {
  cardId?: string;
  outcome: 'complete' | 'pass' | 'timeout' | 'win' | 'lose' | 'draw';
  byPlayer?: 'me' | 'partner';
  durationMs: number;
  at: number;
}
```

Rules:

- A **pass is never negative**. It is recorded neutrally and never reduces XP.
- Between Us has no win/lose. Its summary reports participation, not performance.
- Competitive games (XO, Brain Battle) report win/lose/draw.
- XP rules live in [GAME-BALANCING.md](./GAME-BALANCING.md#5-xp-and-progression).

---

## 8. Mounting a game

```tsx
function GameHost({ gameId }: { gameId: string }) {
  const ctx = useGameContext();
  const [mod, setMod] = useState<GameModule | null>(null);

  useEffect(() => {
    let alive = true;
    let instance: GameModule | null = null;
    loadGame(gameId).then(m => {
      if (!alive) return;
      instance = m;
      setMod(m);
      m.start(ctx);
    });
    return () => {
      alive = false;
      instance?.destroy();          // MUST clean up fully
    };
  }, [gameId]);

  return (
    <GameShell onPause={() => mod?.pause()} onExit={() => mod?.destroy()}>
      {mod ? <mod.View /> : <GameSkeleton />}
    </GameShell>
  );
}
```

`destroy()` must: kill timelines, clear intervals, remove listeners, release
audio nodes, cancel in-flight fetches, and null out large references. A leak
here is felt immediately on low-end devices.

---

## 9. Realtime bridging

The engine subscribes once and forwards to the active game.

```ts
realtime.on('*', (event) => {
  if (event.sessionId !== session.id) return;   // ignore foreign
  if (seen.has(event.id)) return;               // dedupe
  seen.add(event.id);
  activeGame?.handleAction({ type: 'REMOTE', event });
});
```

Deduplication uses a bounded LRU of event ids (last 200). Protocol in
[REALTIME-EVENTS.md](./REALTIME-EVENTS.md).

---

## 10. Error handling

| Failure | Response |
|---|---|
| Content file fails to load | Screen-level error, retry action, no crash |
| A card asset 404s | Dev: hard error. Prod: card frame with a graceful notice; card is skipped and logged |
| Animation throws | Caught by gate, promise resolves, state advances |
| Storage quota exceeded | Drop oldest history, warn once, continue |
| Realtime drops | Enter reconnecting; 60s grace; then offer solo continue |

Never surface a raw error string. Catalogue in
[ERROR-STATES.md](./ERROR-STATES.md).

---

## Acceptance criteria

- [ ] No game calls `Math.random()`; all randomness is seeded.
- [ ] Two devices with the same seed produce identical sequences.
- [ ] Controls disable, never disappear, during animations.
- [ ] A never-firing `transitionend` cannot hang the game.
- [ ] Pause during animation applies at the next stable state.
- [ ] Resume restores exact state including timer remainder.
- [ ] `destroy()` leaves no timers, listeners, or timelines behind.
- [ ] Duplicate realtime events are ignored.
