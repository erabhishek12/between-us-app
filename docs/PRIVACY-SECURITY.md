# PRIVACY-SECURITY.md

> Authentication, authorisation, row-level security, media protection, realtime
> authorisation, and data rights.

**Related:** [AGE-GATING.md](./AGE-GATING.md) · [DATA-MODEL.md](./DATA-MODEL.md) · [REALTIME.md](./REALTIME.md) · [API-CONTRACTS.md](./API-CONTRACTS.md) · [MEMORIES.md](./MEMORIES.md)

---

## 1. Threat model

This app holds **intimate relationship data**. The realistic threats are not
nation-state actors; they are:

| Threat | Mitigation |
|---|---|
| A third party reading a shared/lost device | Optional app lock, no content in notifications |
| A stranger guessing a room code | High-entropy codes, rate limits, partner verification |
| Cross-couple data leakage via API | Row-level security on every table |
| Locked surprise leaking in a payload | Server-side gating, not client hiding |
| Media URL shared or scraped | Private buckets, short-lived signed URLs |
| An ex-partner retaining access | Immediate revocation on disconnect |
| Search engines indexing content | `noindex`, no public routes for user data |

---

## 2. Authentication

| Aspect | Rule |
|---|---|
| Methods | Email + password, Google, Apple |
| Password | Minimum 10 chars, checked against a breached-password list, no composition rules |
| Hashing | Argon2id or bcrypt cost >= 12 — never in application code, always the auth provider |
| Sessions | Short-lived access token (15 min) + rotating refresh token |
| Refresh storage | `httpOnly`, `Secure`, `SameSite=Lax` cookie |
| Access token storage | Memory only. **Never** localStorage |
| MFA | Optional TOTP, V2 |
| Rate limit | 5 failed logins per account per 15 min, exponential lockout |

### Optional app lock

A device-level PIN or biometric gate before the app opens. Local only, never
transmitted, and it does not encrypt data — it is a shoulder-surfing deterrent
and must be described as such.

---

## 3. Authorisation model

Two questions on every request:

1. Is the caller authenticated?
2. Is the caller a **member of the couple** that owns this row?

There are no roles beyond membership. Both partners have equal rights.

```
request -> auth middleware -> RLS policy -> row
```

Never authorise in the client. The client's job is to avoid showing buttons the
server would reject.

---

## 4. Row-level security

Enabled on **every** user-data table. The canonical policy:

```sql
alter table memories enable row level security;

create policy memories_member_select on memories
for select using (
  couple_id in (
    select couple_id from couple_connections where user_id = auth.uid()
  )
);

create policy memories_member_write on memories
for all using (
  couple_id in (
    select couple_id from couple_connections where user_id = auth.uid()
  )
) with check (
  couple_id in (
    select couple_id from couple_connections where user_id = auth.uid()
  )
);
```

Applied to: `memories`, `memory_media`, `love_notes`, `surprises`,
`relationship_dates`, `game_sessions`, `game_results`, `rooms`, `room_members`,
`achievements`, `couple_connections`.

`users` and `profiles` are restricted to `id = auth.uid()`, with a narrow
partner-visible view exposing only display name, avatar and emoji.

### Testing RLS

A required test suite creates two couples and asserts that every table returns
**zero rows** when queried as a non-member. This runs in CI.

---

## 5. Media security

| Rule | Detail |
|---|---|
| Bucket | Private. No public read policy, ever. |
| Upload | Signed upload URL, 5-minute expiry, size and MIME enforced server-side |
| Download | Signed URL, 15-minute expiry, generated per request |
| Path | `couples/{coupleId}/memories/{memoryId}/{uuid}.webp` — unguessable |
| Validation | MIME sniffed from content, not the filename or client header |
| Stripping | All EXIF removed except orientation, which is applied then discarded |
| Deletion | Storage object removed when the row is purged |

Never embed a permanent URL in the database. Store the **path**; sign on read.

---

## 6. Realtime authorisation

| Control | Implementation |
|---|---|
| Join | Server verifies the joiner is a member of the room's couple, or that the room is open and unclaimed |
| Membership | Every inbound event checked against `room_members` |
| Sender identity | `senderId` overwritten server-side from the auth context |
| Schema | Every payload validated; unknown types rejected |
| Rate limit | 20 events/sec hard cap; reactions 5 per 10s |
| Room codes | 32-char alphabet, 6 positions, ~1 billion combinations; 10 failed joins per minute per IP |
| Answer hiding | Server withholds `answerSubmitted` until both submit |

A client that sends an event for a room it does not belong to is disconnected.

---

## 7. Surprise gating

> A locked surprise's content must never leave the server before its unlock time.

```sql
create policy surprises_read on surprises
for select using (
  couple_id in (select couple_id from couple_connections where user_id = auth.uid())
);
```

Plus a **view** that nulls the payload while locked:

```sql
create view surprises_safe as
select
  id, couple_id, author_id, title, unlock_at, unlocked_at, one_time,
  case when now() >= unlock_at or author_id = auth.uid()
       then body else null end as body,
  case when now() >= unlock_at or author_id = auth.uid()
       then media_path else null end as media_path
from surprises;
```

The client reads `surprises_safe`, never `surprises`. Hiding content with CSS or
conditional rendering is **not acceptable** — it would be visible in DevTools.

---

## 8. Age gating

Three tiers, one per Between Us level.

| Level | Mode | Minimum declared age | Stored flag |
|---|---|---|---|
| 01 | Soft Romance | 15+ | `age_tier1` |
| 02 | Sensual Passion | 18+ | `age_tier2` |
| 03 | Wild Intimacy | 21+ | `age_tier3` |

| Aspect | Rule |
|---|---|
| Trigger | First open of each level |
| Mechanism | Explicit self-declaration by button choice |
| Storage | Three booleans in `user_settings`, mirrored in `localStorage` |
| Data collected | **None.** No date of birth, no ID, no document |
| Cumulative | Declaring a higher tier clears the lower tiers |
| Reversibility | Resettable per tier from Settings |
| Enforcement | Guard on the mode transition; the state machine cannot advance without it |

The gate is a **good-faith self-declaration**, not identity verification, and
the copy must not imply otherwise. Full specification:
[AGE-GATING.md](./AGE-GATING.md).

---

## 9. Input validation

| Layer | Responsibility |
|---|---|
| Client | UX only — instant feedback |
| API | Authoritative schema validation on every field |
| Database | Constraints, checks, foreign keys as the final backstop |

Rules: allowlist over denylist; length caps on every string; reject rather than
sanitise structured input; parameterised queries only.

**Rich text:** descriptions and notes are stored as plain text. If any markup is
ever rendered, sanitise with a strict allowlist. Do not accept HTML input.

---

## 10. Transport and headers

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: default-src 'self';
  img-src 'self' data: blob: https://<media-host>;
  media-src 'self' https://<media-host>;
  connect-src 'self' https://<api-host> wss://<realtime-host>;
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  frame-ancestors 'none';
  base-uri 'self';
  form-action 'self'
Referrer-Policy: strict-origin-when-cross-origin
X-Content-Type-Options: nosniff
Permissions-Policy: geolocation=(), camera=(), microphone=()
X-Robots-Tag: noindex, nofollow
```

Geolocation is disabled at the policy level. If the "important places" feature
ever needs it, enable it narrowly and only on user gesture.

---

## 11. Rate limits

| Endpoint | Limit |
|---|---|
| Login | 5 / 15 min per account, 20 / hour per IP |
| Signup | 3 / hour per IP |
| Partner invite | 10 / day per user |
| Room join attempt | 10 / min per IP |
| Realtime events | 20 / sec per connection |
| Reactions | 5 / 10 s per sender |
| Media upload | 50 / hour per user |
| API general | 120 / min per user |

Exceeding a limit returns `429` with `Retry-After`. The client backs off
silently rather than showing an error, where possible.

---

## 12. Data rights

| Right | Implementation |
|---|---|
| Access | Export as JSON + a media zip, generated async, emailed as a signed link |
| Rectification | All fields editable in-app |
| Erasure | Account deletion cascades within 30 days |
| Portability | The export is machine-readable JSON |
| Withdraw consent | Disconnect partner; toggle history storage off |

### Account deletion

1. Typed confirmation (the word `DELETE`).
2. Immediate: sign out everywhere, disable login, mark `deleted_at`.
3. 30-day grace with a recovery link emailed.
4. After 30 days: hard delete rows and storage objects.
5. Shared content follows the couple-dissolution rules in
   [DATA-MODEL.md](./DATA-MODEL.md#15-retention-and-deletion).

---

## 13. Logging and telemetry

| Never log | Always log |
|---|---|
| Card content or ids | Auth events, failures |
| Memory titles, descriptions | Rate-limit hits |
| Love note or surprise bodies | Server errors with request ids |
| Media paths | Realtime disconnect reasons |
| Nicknames | Asset validation failures |
| Email in plaintext | Aggregate feature usage counts |

Crash reports scrub user content before sending. Analytics are event-count only
and carry no relationship content. Telemetry is opt-in on first run.

---

## 14. Third parties

Minimise. Each dependency must be justified.

| Category | Rule |
|---|---|
| Analytics | Privacy-respecting, no content, opt-in |
| Crash reporting | Scrubbed payloads |
| Fonts | Self-hosted. No Google Fonts CDN request |
| CDN | Media only, private and signed |
| Ads | **None.** Never |
| Data sale | **Never** |

---

## Acceptance criteria

- [ ] RLS test suite proves zero cross-couple reads on every table.
- [ ] A locked surprise's body is `null` in the API response before unlock.
- [ ] Media is unreachable without a valid signed URL; expiry enforced.
- [ ] EXIF GPS is absent from stored files.
- [ ] Access tokens never appear in localStorage.
- [ ] `senderId` cannot be spoofed in realtime events.
- [ ] Partner email and phone never appear in any API response.
- [ ] Account deletion removes all rows and storage objects within 30 days.
- [ ] No user content appears in logs or crash reports.
- [ ] CSP blocks inline scripts and third-party connections.
