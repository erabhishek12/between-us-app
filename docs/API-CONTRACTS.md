# API-CONTRACTS.md

> Service boundaries: REST endpoints, storage contracts, and the internal
> service interfaces the client depends on.

**Related:** [DATA-MODEL.md](./DATA-MODEL.md) · [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md) · [REALTIME-EVENTS.md](./REALTIME-EVENTS.md) · [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 1. Conventions

| Aspect | Rule |
|---|---|
| Base | `/api/v1` |
| Format | JSON, `application/json` |
| Auth | `Authorization: Bearer <access token>` |
| IDs | UUID v4 strings |
| Timestamps | ISO 8601 UTC (`2026-08-18T09:14:00Z`) |
| Dates | `YYYY-MM-DD`, no time |
| Casing | `camelCase` in payloads |
| Errors | RFC 7807 problem+json |
| Pagination | Cursor-based |
| Idempotency | `Idempotency-Key` header on POST |

### Error shape

```json
{
  "type": "https://api.example.com/errors/room-full",
  "title": "Room is full",
  "status": 409,
  "code": "ROOM_FULL",
  "detail": "This room already has two members.",
  "instance": "req_01H9X2K"
}
```

The client maps `code` to friendly copy from
[ERROR-STATES.md](./ERROR-STATES.md). Never display `detail` verbatim.

### Pagination

```
GET /memories?limit=24&cursor=eyJpZCI6...
```

```json
{ "data": [...], "nextCursor": "eyJpZCI6...", "hasMore": true }
```

---

## 2. Auth

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/signup` | Create account |
| POST | `/auth/login` | Email + password |
| POST | `/auth/oauth/:provider` | Google, Apple |
| POST | `/auth/refresh` | Rotate tokens (cookie) |
| POST | `/auth/logout` | Revoke session |
| POST | `/auth/password/reset` | Request reset email |
| DELETE | `/auth/account` | Begin deletion |

Access token: 15 min, returned in the body, held in memory.
Refresh token: `httpOnly` `Secure` `SameSite=Lax` cookie, rotated on use.

---

## 3. Profile

| Method | Path | Notes |
|---|---|---|
| GET | `/me` | Own profile + settings + couple summary |
| PATCH | `/me/profile` | Display name, accent glyph, birthday, timezone |
| PUT | `/me/avatar` | Returns a signed upload URL |
| GET | `/me/settings` | |
| PATCH | `/me/settings` | Sound, motion, privacy flags |

`GET /me` response:

```json
{
  "user": { "id": "...", "email": "..." },
  "profile": { "displayName": "Abhi", "avatarUrl": "https://...", "accentGlyph": "heart-outline", "timezone": "Asia/Kolkata" },
  "settings": { "sfxEnabled": true, "sfxVolume": 0.7, "hapticsEnabled": true, "reducedMotion": "system", "storeCardHistory": false, "ageConfirmed": true },
  "couple": { "id": "...", "status": "active", "partnerNickname": "Kummu",
              "partner": { "displayName": "Kummu", "avatarUrl": "https://...", "accentGlyph": "moon" } }
}
```

> `couple.partner` contains **only** display name, avatar and accent glyph. Never the
> partner's email, phone, or their nickname for you.

---

## 4. Couple

| Method | Path | Notes |
|---|---|---|
| POST | `/couple/invite` | Returns `{ code, link, expiresAt }` |
| POST | `/couple/join` | Body `{ code }` |
| DELETE | `/couple/invite` | Cancel pending |
| PATCH | `/couple/nickname` | Body `{ nickname }` — this user's label only |
| DELETE | `/couple` | Disconnect; body `{ sharedData: 'keep' \| 'delete' }` |

Constraint: a user with an active couple receives `409 ALREADY_CONNECTED` on
join.

---

## 5. Relationship dates

| Method | Path |
|---|---|
| GET | `/dates` |
| POST | `/dates` |
| PATCH | `/dates/:id` |
| DELETE | `/dates/:id` |

```json
{
  "kind": "anniversary",
  "label": null,
  "date": "2022-04-18",
  "recurrence": "yearly",
  "timezone": "Asia/Kolkata",
  "notify": true
}
```

Countdowns are **computed client-side** in the viewer's timezone. The server
never returns a "days remaining" value, because it would be wrong for one of the
two partners.

---

## 6. Memories

| Method | Path | Notes |
|---|---|---|
| GET | `/memories` | Paginated, `?favorite=true`, `?year=2026` |
| GET | `/memories/:id` | With media and signed URLs |
| POST | `/memories` | Create without media |
| PATCH | `/memories/:id` | |
| DELETE | `/memories/:id` | Soft delete |
| POST | `/memories/:id/media/upload-url` | Signed upload URL |
| POST | `/memories/:id/media` | Confirm upload, store metadata |
| DELETE | `/memories/:id/media/:mediaId` | |

Upload flow:

```
POST /memories/:id/media/upload-url
  { "mimeType": "image/webp", "bytes": 184320 }
-> { "uploadUrl": "https://...", "path": "couples/.../uuid.webp", "expiresIn": 300 }

PUT <uploadUrl>  (direct to storage)

POST /memories/:id/media
  { "path": "...", "width": 2048, "height": 1365, "blurhash": "L6Pj0^..." }
```

Media in responses always carries a **fresh signed URL** with 15-minute expiry.

---

## 7. Sessions and results

| Method | Path | Notes |
|---|---|---|
| POST | `/sessions` | Create; returns id + seed |
| PATCH | `/sessions/:id` | Progress, state |
| POST | `/sessions/:id/results` | Batch append |
| GET | `/sessions` | History, paginated |
| GET | `/sessions/:id` | Detail |

> `cardId` is included in results **only if** `settings.storeCardHistory` is
> true. The server strips it otherwise — this is enforced server-side, not by
> the client omitting it.

---

## 8. Surprises and notes

| Method | Path | Notes |
|---|---|---|
| GET | `/surprises` | Reads `surprises_safe` view |
| POST | `/surprises` | |
| PATCH | `/surprises/:id` | Author only, before unlock |
| DELETE | `/surprises/:id` | Author only |
| POST | `/surprises/:id/open` | Marks opened; returns content if unlocked |
| GET | `/notes` | |
| POST | `/notes` | |
| PATCH | `/notes/:id/read` | |

**Locked surprise response:**

```json
{
  "id": "...",
  "title": "For your birthday",
  "unlockAt": "2026-09-02T00:00:00Z",
  "body": null,
  "mediaUrl": null,
  "locked": true
}
```

`body` and `mediaUrl` are `null` — not omitted, not hidden client-side.

---

## 9. Rooms

| Method | Path |
|---|---|
| POST | `/rooms` |
| POST | `/rooms/join` |
| GET | `/rooms/:id` |
| DELETE | `/rooms/:id` |

```json
POST /rooms
{ "gameId": "between-us", "config": { "mode": "sensual", "length": 20 } }
-> { "roomId": "...", "code": "K7M2QX", "seed": 8472913, "hostId": "...", "expiresAt": "..." }
```

The `seed` is delivered here and used by **both** clients to build identical
decks. See [CARD-SYSTEM.md](./CARD-SYSTEM.md#7-deck-construction).

---

## 10. Internal service interfaces

These are client-side contracts, not HTTP.

```ts
interface LocalStorageManager {
  get<T>(key: StorageKey, schema: ZodSchema<T>): T | null;
  set<T>(key: StorageKey, value: T): void;
  remove(key: StorageKey): void;
  migrate(from: number, to: number): void;
}
```

Reads are **schema-validated**. Corrupt or outdated local data is discarded
rather than crashing the app.

```ts
interface SoundManager {
  preload(ids: SoundId[]): Promise<void>;
  play(id: SoundId, opts?: PlayOptions): void;
  setEnabled(on: boolean): void;
  setVolume(v: number): void;
  dispose(): void;
}

interface AssetRegistry {
  card(n: number): string;
  cardById(id: string): string;
  emblem(mode: Mode): string;
  icon(name: string): string;
  sound(name: string): string;
  validate(): Promise<ValidationReport>;
}
```

---

## 11. Rate limits

Documented in [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md#11-rate-limits).
Responses carry:

```
X-RateLimit-Limit: 120
X-RateLimit-Remaining: 118
X-RateLimit-Reset: 1755501234
Retry-After: 12
```

Clients back off silently where the action can be retried transparently.

---

## 12. Versioning

- Path-versioned: `/api/v1`.
- Additive changes do not bump the version.
- Breaking changes ship as `/api/v2` with 6 months of overlap.
- Clients send `X-Client-Version`; the server may return a soft upgrade notice.

---

## Acceptance criteria

- [ ] Every endpoint validates its payload server-side.
- [ ] Partner email and phone never appear in any response.
- [ ] Locked surprises return `null` content before unlock.
- [ ] `cardId` is stripped when history storage is disabled.
- [ ] Media URLs are signed and expire within 15 minutes.
- [ ] Errors follow problem+json with a stable `code`.
- [ ] Local storage reads are schema-validated.
- [ ] The room seed is delivered once and produces identical decks.
