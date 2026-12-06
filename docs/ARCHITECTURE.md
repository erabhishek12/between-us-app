# ARCHITECTURE.md

> Application shape, module boundaries, shared services, and the rules that keep
> offline play offline.

**Related:** [COMPONENTS.md](./COMPONENTS.md) · [GAME-ENGINE.md](./GAME-ENGINE.md) · [GAMES.md](./GAMES.md) · [REALTIME.md](./REALTIME.md) · [DATA-MODEL.md](./DATA-MODEL.md) · [IMPLEMENTATION.md](./IMPLEMENTATION.md)

---

## 1. Technology posture

The specification is implementation-agnostic, but assumes a modern browser SPA.

| Layer | Recommended | Acceptable alternatives |
|---|---|---|
| Build | Vite | Next.js, Astro, existing project tooling |
| UI | React + TypeScript | Vue, Svelte, Solid |
| Styling | CSS custom properties + CSS Modules | Tailwind with a token preset, vanilla-extract |
| Motion | GSAP | Web Animations API, Motion One |
| 3D | CSS 3D transforms | Three.js as optional enhancement only |
| State | Zustand or Context + reducer | Redux Toolkit, XState |
| Realtime | Supabase Realtime / Socket.IO | Ably, PartyKit, Firebase |
| Storage | localStorage + IndexedDB | Supabase / Postgres when connected |

> **Do not force a framework migration.** If the project already has a working
> architecture, map these concepts onto it rather than rewriting.

---

## 2. Layered architecture

```
+-----------------------------------------------------+
| Presentation      screens, components, styles       |
+-----------------------------------------------------+
| Feature modules   games/, memories/, profile/, ...  |
+-----------------------------------------------------+
| Shared services   Sound, Haptics, Animation,        |
|                   Storage, Realtime, Session        |
+-----------------------------------------------------+
| Domain            engines, registries, schemas      |
+-----------------------------------------------------+
| Platform          storage adapters, transport, env  |
+-----------------------------------------------------+
```

Dependency rule: **downward only**. Domain never imports presentation. A feature
module never imports another feature module directly — they communicate through
shared services or the router.

---

## 3. Directory structure

```
src/
  app/
    App.tsx
    router.tsx
    providers.tsx
  screens/
    Home/  Play/  Us/  Memories/  Surprises/  Progress/  Profile/  Settings/
  games/
    _shared/
      GameModule.ts          the interface every game implements
      GameShell.tsx          common chrome: pause, exit, HUD slot
      useGameSession.ts
    between-us/              flagship, see BETWEEN-US.md
    tic-tac-toe/
    heart-match/
    know-me/
    would-you-rather/
    truth-or-challenge/
    love-dice/
    brain-battle/
    couple-puzzle/
    draw-together/
  services/
    sound/SoundManager.ts
    haptics/HapticManager.ts
    animation/AnimationManager.ts
    storage/LocalStorageManager.ts
    realtime/RealtimeManager.ts
    session/GameSession.ts
    players/PlayerManager.ts
    assets/assetRegistry.ts
  domain/
    cards/registry.ts
    cards/deck.ts
    cards/conditionEngine.ts
    progress/xp.ts
    schemas/*.ts
  styles/
    tokens/ base/ materials/ patterns/
  content/
    between-us.cards.json
    would-you-rather.json
    know-me.json
  assets/
    between-us/cards/card-01.webp ... card-180.webp
    between-us/patterns/  emblems/
    icons/  sounds/  avatars/  backgrounds/
```

---

## 4. App areas

Eight top-level areas, each a route and a screen module.

| Area | Route | Purpose |
|---|---|---|
| **Home** | `/` | Greeting, countdown to next date, quick actions, recent activity |
| **Play** | `/play` | Game library, mode filters, continue-session card |
| **Us** | `/us` | Relationship info, dates, countdowns, connection status |
| **Memories** | `/memories` | Timeline, photos, notes |
| **Surprises** | `/surprises` | Locked gifts, scheduled notes |
| **Progress** | `/progress` | XP, streaks, achievements, history |
| **Profile** | `/profile` | Account, avatar, partner nickname |
| **Settings** | `/settings` | Sound, haptics, motion, privacy, data |

Detail: [UX-FLOWS.md](./UX-FLOWS.md), [PROFILE-RELATIONSHIP.md](./PROFILE-RELATIONSHIP.md), [MEMORIES.md](./MEMORIES.md).

---

## 5. Shared services

Each is a singleton with an explicit lifecycle. All are injected through a
provider, never imported ad hoc into deep components.

| Service | Responsibility | Key methods |
|---|---|---|
| `GameRouter` | Resolves game id to module, mounts, unmounts | `open(id, opts)`, `close()` |
| `GameSession` | Owns the active session record and persistence | `start()`, `save()`, `resume()`, `end()` |
| `RealtimeManager` | Rooms, transport, event fan-out | `createRoom()`, `join(code)`, `emit(e)`, `on(t, h)` |
| `LocalStorageManager` | Namespaced, versioned, quota-safe storage | `get`, `set`, `remove`, `migrate` |
| `SoundManager` | SFX only; pooling, unlock, volume | `play(id)`, `setEnabled()`, `preload()` |
| `HapticManager` | Vibration patterns where supported | `tap()`, `impact()`, `pattern(p)` |
| `AnimationManager` | Registers timelines, kills on unmount, honours reduced motion | `run(name, fn)`, `killAll()` |
| `PlayerManager` | Local + partner identity, turn ownership | `me()`, `partner()`, `whoseTurn()` |
| `AssetRegistry` | Resolves asset ids to URLs, validates | `url(name)`, `validate()` |

### Service rules

- A service never renders.
- A service never imports a screen or component.
- Every service exposes `dispose()` and is torn down on logout.

---

## 6. Offline guarantee

> **Together Mode must not touch the network.**

This is enforced structurally, not by discipline.

```ts
// games/_shared/GameModule.ts
export interface GameContext {
  mode: 'together' | 'long-distance';
  sound: SoundManager;
  haptics: HapticManager;
  storage: LocalStorageManager;
  players: PlayerManager;
  realtime?: RealtimeManager;   // present ONLY in long-distance
}
```

In `together` mode `realtime` is `undefined`. There is no socket to call. A
game that tries to sync will fail loudly in development:

```ts
if (ctx.mode === 'together' && ctx.realtime) {
  throw new Error('Realtime service leaked into offline Together Mode');
}
```

CI additionally greps game modules for direct transport imports.

---

## 7. Game module contract

Every game is independent and implements one interface. Full definition in
[GAMES.md](./GAMES.md#2-gamemodule-interface).

```ts
export interface GameModule {
  id: string;
  name: string;
  supportedModes: PlayMode[];
  minPlayers: 2; maxPlayers: 2;
  start(ctx: GameContext): Promise<void>;
  pause(): void;
  resume(): void;
  reset(): void;
  destroy(): void;
  getState(): unknown;
  handleAction(action: GameAction): void;
}
```

Games are **lazy-loaded**. Between Us alone carries 180 images and a large
content file; it must never be in the initial bundle.

```ts
const games = {
  'between-us': () => import('../games/between-us/BetweenUsGame'),
  'tic-tac-toe': () => import('../games/tic-tac-toe/TicTacToeGame'),
};
```

---

## 8. State ownership

| State | Owner | Persistence |
|---|---|---|
| Auth / account | `AuthProvider` | Token in memory + refresh cookie |
| Couple connection | `CoupleProvider` | Server, cached locally |
| Settings | `SettingsProvider` | localStorage, synced when connected |
| Active game session | Game module + `GameSession` | localStorage during play |
| Ephemeral UI | Component local | None |
| Realtime room | `RealtimeManager` | Server authoritative |

Rule: **the game module owns its own game state.** The app shell must not reach
into a game's internals; it communicates via `handleAction`.

---

## 9. Routing

```
/                       Home
/play                   Library
/play/:gameId           Game shell (lazy)
/play/:gameId/:sessionId  Resume
/us                     Relationship
/memories               Timeline
/memories/:id           Detail
/surprises
/progress
/profile
/settings
/join/:roomCode         Deep link into long-distance room
```

Guards: unauthenticated goes to onboarding; unconnected partner blocks
long-distance routes with an invite prompt.

---

## 10. Error boundaries

Three levels:

1. **App boundary** — catastrophic failure, offers reload, reports.
2. **Screen boundary** — one area fails, rest of app still works.
3. **Game boundary** — a game crashes; session is saved, user returns to library
   with a recoverable message.

No boundary shows a stack trace to the user.
See [ERROR-STATES.md](./ERROR-STATES.md).

---

## 11. Build and bundle targets

| Bundle | Budget (gzip) |
|---|---|
| Initial app shell | <= 180KB |
| Between Us module | <= 120KB (excluding images) |
| Any other game | <= 60KB |
| Token + base CSS | <= 24KB |

Images are never bundled — they are static assets fetched on demand. See
[PERFORMANCE.md](./PERFORMANCE.md).

---

## Acceptance criteria

- [ ] No feature module imports another feature module.
- [ ] Domain layer has zero imports from presentation.
- [ ] `realtime` is `undefined` in every Together Mode session.
- [ ] Every game lazy-loads; initial bundle contains no game code.
- [ ] All services expose and honour `dispose()`.
- [ ] A crashing game cannot take down the app shell.
- [ ] Bundle budgets are enforced in CI.
