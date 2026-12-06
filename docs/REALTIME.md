# REALTIME.md

> Long-distance multiplayer: rooms, transport, authority, reconciliation, and
> reconnection.

**Related:** [REALTIME-EVENTS.md](./REALTIME-EVENTS.md) · [GAMES.md](./GAMES.md) · [GAME-ENGINE.md](./GAME-ENGINE.md) · [DATA-MODEL.md](./DATA-MODEL.md) · [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md)

---

## 1. Scope

Realtime exists **only** for Long-Distance Mode. Together Mode never opens a
connection — see [ARCHITECTURE.md](./ARCHITECTURE.md#6-offline-guarantee).

Design stance: **synchronise events, not UI.** Never stream DOM, cursor
positions, or full state snapshots on every frame.

---

## 2. Transport

| Option | When |
|---|---|
| Supabase Realtime | Default if the project already uses Supabase |
| Socket.IO | Self-hosted control |
| PartyKit / Ably | Managed edge alternative |
| WebRTC data channel | Optional V2 for Draw Together low latency |

Requirements: bidirectional, sub-200ms typical, automatic reconnect, room
semantics, and server-side authorisation.

The transport is behind an interface so it can be swapped:

```ts
interface Transport {
  connect(roomId: string, token: string): Promise<void>;
  disconnect(): void;
  send(event: RealtimeEvent): void;
  on(handler: (e: RealtimeEvent) => void): () => void;
  readonly status: 'connecting' | 'open' | 'closed' | 'reconnecting';
}
```

---

## 3. Rooms

### Creation

```ts
const room = await realtime.createRoom({
  gameId: 'between-us',
  config: { mode: 'sensual', length: 20 },
  seed: generateSeed(),
});
// -> { code: 'K7M2QX', roomId: uuid, hostId: userId }
```

### Room code

- 6 characters, uppercase, from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`
- Excludes `I`, `L`, `O`, `0`, `1` to avoid misreading
- Case-insensitive on entry
- Expires after 15 minutes unjoined, or 2 hours idle

### Joining

Three paths: enter the code, tap a deep link `/join/K7M2QX`, or one-tap join
when already partner-connected.

### Membership

Exactly **two** members. A third join attempt is rejected with `ROOM_FULL`.
If the couple is connected, the server verifies the joiner is the partner.

---

## 4. Roles

| Role | Responsibility |
|---|---|
| **Host** | Authoritative. Rolls conditions, confirms draws, owns canonical state. |
| **Guest** | Sends intents, renders authoritative results. |

Host is the room creator. On host disconnect beyond the grace period, the guest
is promoted and told so explicitly.

---

## 5. Deterministic deck

The single most important optimisation: **do not send cards over the wire.**

Both devices receive the same `seed` at room creation and build the identical
deck locally using the seeded shuffle from
[CARD-SYSTEM.md](./CARD-SYSTEM.md#7-deck-construction).

Consequences:

- `cardDrawn` carries only an **index**, not card data.
- No image or prompt is ever transmitted.
- Desync is detectable by comparing a deck checksum at start.

```ts
// on join
const checksum = hashDeck(deck.drawPile);
send({ type: 'deckReady', checksum });
// host compares; mismatch -> resend seed and rebuild
```

---

## 6. Authoritative events

| Action | Who decides | Flow |
|---|---|---|
| Draw | Host confirms | Guest sends `drawRequest`; host validates and broadcasts `cardDrawn` |
| Complete / Pass | Either sends, host confirms | `cardOutcome` broadcast |
| Condition roll | **Host only** | `conditionTriggered` broadcast |
| Timer start | Either | `timerStarted` with server-relative start |
| Reaction | Either | `reactionSent`, fire-and-forget |
| Pause | Either | `sessionPaused` broadcast |

### Optimistic local start

To hide latency, the initiating device starts its animation **immediately** on
intent, then reconciles:

```ts
async function onDrawPressed() {
  if (!machine.can('DRAW')) return;
  machine.send('DRAW');                    // start locally
  const ack = await realtime.request('drawRequest', {}, { timeout: 3000 });
  if (!ack.ok || ack.cardIndex !== localIndex) {
    machine.reconcile(ack);                // rare; snap to authority
  }
}
```

Reconciliation is a snap, not a rewind animation. It should be rare enough that
users never notice.

---

## 7. Event envelope

```ts
interface RealtimeEvent<T = unknown> {
  id: string;          // uuid, for dedupe
  type: string;
  roomId: string;
  sessionId: string;
  senderId: string;
  seq: number;         // monotonic per sender
  ts: number;          // sender clock, informational only
  payload: T;
}
```

Full catalogue: [REALTIME-EVENTS.md](./REALTIME-EVENTS.md).

### Deduplication

```ts
const seen = new LRUSet<string>(200);
function accept(e: RealtimeEvent) {
  if (seen.has(e.id)) return false;
  seen.add(e.id);
  return true;
}
```

### Ordering

`seq` is monotonic per sender. An out-of-order event with `seq <= lastSeq` for
that sender is discarded. A gap triggers a state request rather than guessing.

---

## 8. Reactions

Lightweight, ephemeral, **not a chat system**.

| Aspect | Rule |
|---|---|
| Set | A fixed palette of 8 |
| Payload | Emoji id + sender id only. No free text. |
| Display | Floats up from the sender's side, fades over 1.8s |
| Sound | `reaction-receive`, respects the SFX toggle |
| Persistence | None. Never stored. |
| Rate limit | 5 per 10 seconds per sender, client and server enforced |
| Moderation | Not needed — closed set, private room |

> Do **not** allow free-text messages. That is a chat feature and out of scope.

---

## 9. Connection lifecycle

```
 connecting -> open -> [play]
      ^          |
      |          v
  reconnecting <-+-- dropped
      |
      v
   closed (after grace)
```

| Phase | Duration | UI |
|---|---|---|
| Dropped detected | ~3s heartbeat miss | Status dot to warning |
| Reconnecting | up to 60s, exponential backoff | "Reconnecting" chip; game auto-pauses |
| Recovered | — | "Connected", resume prompt |
| Grace expired | 60s | Offer: keep waiting, continue solo, or end |

Backoff: 500ms, 1s, 2s, 4s, 8s, then every 8s.

### On reconnect

1. Re-auth and rejoin the room.
2. Send `stateRequest` with local `seq` and deck checksum.
3. Host replies with `stateSync` — a compact snapshot.
4. Guest reconciles and resumes.

```ts
interface StateSync {
  currentIndex: number;
  currentCardId: string | null;
  machineState: string;
  condition: { activeId: string | null; remaining: number };
  results: GameResult[];
  seq: number;
}
```

This is the **only** place a full snapshot is sent.

---

## 10. Partner disconnected

The remaining player sees a calm, non-alarming state:

- Dimmed stage, "Waiting for [nickname]" with the reconnecting indicator
- A countdown of the grace period
- Options: keep waiting, continue solo (converts to a local session), end session

Never freeze the UI with no explanation. Never dump a socket error.
See [ERROR-STATES.md](./ERROR-STATES.md#6-partner-disconnected).

---

## 11. Latency handling

| Technique | Applied to |
|---|---|
| Optimistic local start | Draw, flip, complete, pass |
| Server-relative timers | Timer start carries an offset, not a wall-clock |
| Debounced high-frequency data | Draw Together strokes batched at 50ms |
| No per-frame sync | Never stream animation progress |

Timer sync:

```ts
// host
send({ type: 'timerStarted', payload: { durationMs, startedAtServer: serverNow() }});
// guest
const elapsed = serverNow() - payload.startedAtServer;
startTimer(payload.durationMs - elapsed);
```

Clock offset is estimated once per session with a three-sample ping.

---

## 12. Security

| Concern | Control |
|---|---|
| Room authorisation | Server verifies membership on every event |
| Impersonation | `senderId` set server-side, never trusted from the client |
| Room enumeration | Codes are high-entropy and rate-limited; 10 failed joins per minute per IP |
| Payload validation | Every event validated against a schema server-side |
| Flooding | Per-sender rate limit: 20 events/second hard cap |
| Content | Only ids and indices cross the wire — never card artwork or private profile data |

Detail: [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md#6-realtime-authorisation).

---

## 13. Cleanup

On session end or navigation away:

```ts
function teardown() {
  realtime.send({ type: 'playerLeft' });
  unsubscribeAll();
  transport.disconnect();
  seen.clear();
  clearInterval(heartbeat);
}
```

Server destroys the room 30s after both members leave. No orphan rooms.

---

## Acceptance criteria

- [ ] Together Mode opens zero connections (verified in Network tab).
- [ ] Both devices build identical decks from one seed; checksums match.
- [ ] No card artwork or prompt text is ever transmitted.
- [ ] Duplicate events are ignored.
- [ ] Out-of-order events are discarded, not applied.
- [ ] Killing the network for 20s and restoring resumes cleanly at the same card.
- [ ] Host disconnect promotes the guest with a clear message.
- [ ] A third join attempt is rejected.
- [ ] Reactions are rate-limited and never persisted.
- [ ] Timers stay within 500ms across devices over a 60s card.
