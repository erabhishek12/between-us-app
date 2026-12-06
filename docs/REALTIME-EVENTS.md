# REALTIME-EVENTS.md

> The complete event catalogue: names, payloads, direction, authority, and
> idempotency rules.

**Related:** [REALTIME.md](./REALTIME.md) · [API-CONTRACTS.md](./API-CONTRACTS.md) · [GAME-ENGINE.md](./GAME-ENGINE.md)

---

## 1. Envelope

Every event shares one envelope:

```ts
interface RealtimeEvent<T = unknown> {
  id: string;        // uuid v4, dedupe key
  type: EventType;
  roomId: string;
  sessionId: string;
  senderId: string;  // set server-side
  seq: number;       // monotonic per sender
  ts: number;        // sender clock, informational
  payload: T;
}
```

Direction key: **C→S** client to server, **S→C** server to clients,
**C→C** relayed peer to peer through the server.

---

## 2. Room lifecycle

| Event | Dir | Payload | Notes |
|---|---|---|---|
| `roomCreate` | C→S | `{ gameId, config, seed }` | Returns `{ roomId, code, hostId }` |
| `roomJoin` | C→S | `{ code }` | Rejects `ROOM_FULL`, `ROOM_EXPIRED`, `NOT_PARTNER` |
| `playerJoined` | S→C | `{ userId, displayName, avatarUrl, role }` | Broadcast to existing member |
| `playerLeft` | S→C | `{ userId, reason }` | `reason`: `left` \| `dropped` \| `kicked` |
| `roomClosed` | S→C | `{ reason }` | Terminal |
| `hostMigrated` | S→C | `{ newHostId }` | Guest promoted |

---

## 3. Session lifecycle

| Event | Dir | Payload | Authority |
|---|---|---|---|
| `playerReady` | C→C | `{ ready: boolean }` | Either |
| `deckReady` | C→S | `{ checksum: string }` | Both must match |
| `gameStarted` | S→C | `{ sessionId, seed, config, startedAt }` | Host |
| `sessionPaused` | C→C | `{ by: userId }` | Either |
| `sessionResumed` | C→C | `{ by: userId }` | Either |
| `gameFinished` | S→C | `{ summary }` | Host |
| `stateRequest` | C→S | `{ lastSeq, checksum }` | On reconnect |
| `stateSync` | S→C | `StateSync` | Host authoritative snapshot |

---

## 4. Between Us gameplay

| Event | Dir | Payload | Authority | Idempotent |
|---|---|---|---|---|
| `drawRequest` | C→S | `{}` | Guest asks | Yes — repeats ignored while `DRAWING` |
| `cardDrawn` | S→C | `{ index: number, cardId: string }` | **Host** | Yes, keyed on `index` |
| `cardOutcome` | C→C | `{ cardId, outcome: 'complete' \| 'pass', by }` | Either, host confirms | Yes, keyed on `cardId` |
| `timerStarted` | C→C | `{ cardId, durationMs, startedAtServer }` | Either | Yes |
| `timerPaused` | C→C | `{ cardId, remainingMs }` | Either | Yes |
| `conditionTriggered` | S→C | `{ conditionId, appliesFor: number }` | **Host only** | Yes, keyed on `conditionId` |
| `conditionAcknowledged` | C→C | `{ conditionId, by }` | Either | Yes |
| `conditionExpired` | S→C | `{ conditionId }` | Host | Yes |
| `roundAdvanced` | S→C | `{ index }` | Host | Yes |

> `cardDrawn` carries the **index and id only**. Never the prompt, title, or
> image URL — both clients already hold the content.

---

## 5. Generic game events

Used by the simpler games so they do not each invent a protocol.

| Event | Dir | Payload |
|---|---|---|
| `playerMove` | C→C | `{ gameId, move: unknown, seq }` |
| `answerSubmitted` | C→C | `{ questionId, answerId, by }` |
| `answersRevealed` | S→C | `{ questionId, answers: Record<userId, answerId> }` |
| `scoreUpdated` | S→C | `{ scores: Record<userId, number> }` |
| `roundCompleted` | S→C | `{ round, results }` |
| `turnChanged` | S→C | `{ activePlayerId }` |

**Answer hiding:** `answerSubmitted` is relayed to the server but **not**
forwarded to the partner until both have submitted. The server holds and
releases them together via `answersRevealed`. This is enforced server-side —
never client-side.

---

## 6. Reactions

| Event | Dir | Payload |
|---|---|---|
| `reactionSent` | C→C | `{ emojiId: ReactionId, by: userId }` |

```ts
type ReactionId = 'heart' | 'laugh' | 'wow' | 'fire' | 'clap' | 'cry' | 'eyeroll' | 'smirk';
```

Fixed set of 8. No free text. Rate limited to 5 per 10s per sender.
These are the **only** emoji in the product — see
[IMAGE-PROMPTS.md](./IMAGE-PROMPTS.md#14-emoji-policy).
Not persisted, not idempotent (duplicates are simply extra floats and harmless).

---

## 7. Presence and health

| Event | Dir | Payload | Cadence |
|---|---|---|---|
| `heartbeat` | C→S | `{}` | Every 10s |
| `presenceUpdate` | S→C | `{ userId, status }` | On change |
| `latencyPing` | C→S | `{ t0 }` | 3x at session start, then every 60s |
| `latencyPong` | S→C | `{ t0, tServer }` | Reply |

`status`: `online` \| `away` \| `offline`.
Three missed heartbeats (30s) marks a member dropped.

---

## 8. Errors

| Code | Meaning | Client response |
|---|---|---|
| `ROOM_FULL` | Two members already | "This room is full" |
| `ROOM_EXPIRED` | Code no longer valid | Offer to create a new room |
| `ROOM_NOT_FOUND` | Bad code | "Check the code and try again" |
| `NOT_PARTNER` | Joiner is not the connected partner | Explain, offer invite |
| `NOT_AUTHORIZED` | Not a member | Return to library |
| `RATE_LIMITED` | Too many events | Silent client throttle |
| `INVALID_PAYLOAD` | Schema failure | Log; ignore event |
| `DECK_MISMATCH` | Checksums differ | Rebuild from resent seed |
| `SEQ_GAP` | Missing sequence | Send `stateRequest` |

Errors arrive as `{ type: 'error', payload: { code, message, retryable } }`.
Never surface `message` verbatim — map to friendly copy in
[ERROR-STATES.md](./ERROR-STATES.md).

---

## 9. Validation

Every event is validated **server-side** against a schema before relay.

```ts
const cardDrawnSchema = z.object({
  index: z.number().int().min(0).max(59),
  cardId: z.string().regex(/^(soft|sensual|wild)-\d{2}$/),
});
```

Rules:
- Unknown event types are rejected, not forwarded.
- Payloads exceeding 4KB are rejected.
- `senderId` is always overwritten by the server from the auth context.
- Client-side validation exists only for developer ergonomics — it is never trusted.

---

## 10. Sequence example

A normal draw in long-distance:

```
Guest                    Server                    Host
  |                        |                        |
  |-- drawRequest -------->|                        |
  |   (starts local anim)  |-- drawRequest -------->|
  |                        |                        | validate, pick index
  |                        |<-- cardDrawn ----------|
  |<-- cardDrawn ----------|-- cardDrawn ---------->|
  |   reconcile if needed  |                        | (starts anim)
  |                        |                        |
  |-- cardOutcome -------->|-- cardOutcome -------->|
  |                        |                        | roll condition
  |                        |<-- conditionTriggered -|
  |<-- conditionTriggered -|-- conditionTriggered ->|
```

---

## Acceptance criteria

- [ ] Every event validated server-side against a schema.
- [ ] `senderId` cannot be spoofed by a client.
- [ ] `cardDrawn` never contains prompt or image data.
- [ ] Answers are withheld until both players submit, enforced on the server.
- [ ] Duplicate `cardDrawn` for the same index is a no-op.
- [ ] Only the host emits `conditionTriggered`.
- [ ] Reactions are limited to the fixed set of 8 and rate-limited.
- [ ] A sequence gap triggers `stateRequest`, never a guess.
