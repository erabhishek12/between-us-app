# DATA-MODEL.md

> Entities, fields, relationships, indexes, and privacy posture for every piece
> of stored data.

**Related:** [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md) · [PROFILE-RELATIONSHIP.md](./PROFILE-RELATIONSHIP.md) · [MEMORIES.md](./MEMORIES.md) · [REALTIME.md](./REALTIME.md) · [API-CONTRACTS.md](./API-CONTRACTS.md)

---

## 1. Storage tiers

| Tier | Holds | When |
|---|---|---|
| **Memory** | Ephemeral UI, animation state | Always |
| **localStorage** | Settings, active session, age-gate ack | Always |
| **IndexedDB** | Cached media, offline memory drafts | When media is used |
| **Server (Postgres)** | Accounts, couples, memories, history | Only when the couple connects |

The app is **local-first**. A user who never connects a partner has a fully
functional experience with zero server data.

---

## 2. Entity map

```
users
  1---1 profiles
  1---* couple_connections ---1 couples
                                  |
      +---------------------------+-------------------------+
      |            |              |            |            |
 relationship_  memories     love_notes    surprises   game_sessions
    dates          |                                        |
                memory_media                          game_results

users 1---1 user_settings
users 1---* achievements
couples 1---* rooms ---* room_members
rooms 1---* realtime_events (ephemeral, TTL)
reactions (ephemeral, not persisted)
```

---

## 3. users

Authentication identity only. No relationship data.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `email` | citext unique | Nullable if social-only |
| `phone` | text unique | Optional |
| `auth_provider` | enum | `email` \| `google` \| `apple` |
| `email_verified` | bool | |
| `created_at` | timestamptz | |
| `last_seen_at` | timestamptz | |
| `deleted_at` | timestamptz | Soft delete, 30-day purge |

Indexes: `email`, `phone`, `last_seen_at`.

**Privacy:** never exposed to the partner. The partner sees `profiles` only.

---

## 4. profiles

| Field | Type | Notes |
|---|---|---|
| `user_id` | uuid PK FK | |
| `display_name` | text | Shown to partner |
| `avatar_url` | text | Signed URL or preset id |
| `accent_glyph` | text | Icon id from the drawn set, e.g. `heart-outline` |
| `birthday` | date | Optional |
| `timezone` | text | IANA, e.g. `Asia/Kolkata` |
| `locale` | text | |
| `theme_preference` | enum | `system` \| `soft` \| `sensual` \| `wild` |
| `updated_at` | timestamptz | |

---

## 5. couples and couple_connections

A **couple** is the shared container. A **connection** is a user's membership.

### couples

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `status` | enum | `pending` \| `active` \| `paused` \| `ended` |
| `created_at` | timestamptz | |
| `ended_at` | timestamptz | |

### couple_connections

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `couple_id` | uuid FK | |
| `user_id` | uuid FK | |
| `partner_nickname` | text | **What this user calls their partner** |
| `role` | enum | `member` (no hierarchy) |
| `joined_at` | timestamptz | |

> **Nickname asymmetry is a product requirement.** Each user stores their own
> nickname *for the other person*. User A's row holds "Kummu"; User B's row holds
> "Abhi". A never sees B's nickname for them unless shared explicitly.
> See [PROFILE-RELATIONSHIP.md](./PROFILE-RELATIONSHIP.md#4-partner-nicknames).

Constraints: unique `(couple_id, user_id)`; a couple has **exactly two** rows;
a user may belong to at most one `active` couple.

Indexes: `couple_id`, `user_id`, partial unique on active membership.

---

## 6. relationship_dates

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `couple_id` | uuid FK | |
| `kind` | enum | `anniversary` \| `first_meeting` \| `first_chat` \| `first_date` \| `birthday` \| `custom` |
| `label` | text | Required for `custom` |
| `date` | date | Date only, no time |
| `recurrence` | enum | `none` \| `yearly` \| `monthly` |
| `timezone` | text | For countdown correctness |
| `notify` | bool | |
| `created_by` | uuid FK | |
| `created_at` | timestamptz | |

Index: `(couple_id, date)`.

**Timezone:** dates are stored as plain dates; countdowns resolve against the
viewing user's timezone. A long-distance couple in different zones each see a
locally correct countdown.

---

## 7. game_sessions

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `couple_id` | uuid FK | Nullable for solo/unconnected |
| `game_id` | text | `between-us` |
| `play_mode` | enum | `together` \| `long-distance` |
| `config` | jsonb | `{ mode, length, difficulty }` |
| `seed` | bigint | Reproducibility |
| `state` | enum | `active` \| `paused` \| `completed` \| `abandoned` |
| `progress_current` | int | |
| `progress_total` | int | Null for endless |
| `started_at` | timestamptz | |
| `ended_at` | timestamptz | |
| `duration_ms` | int | |

Indexes: `(couple_id, started_at desc)`, partial on `state='active'`.

**Privacy:** Between Us sessions store the **mode and counts only** by default.
Individual card ids are stored **only if** the couple enables history detail in
settings. Default is off.

---

## 8. game_results

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `session_id` | uuid FK | |
| `card_id` | text | Nullable, gated by the setting above |
| `outcome` | enum | `complete` \| `pass` \| `timeout` \| `win` \| `lose` \| `draw` |
| `by_user_id` | uuid FK | Nullable |
| `duration_ms` | int | |
| `created_at` | timestamptz | |

Index: `session_id`.

> A `pass` is neutral. Never aggregate passes into a negative metric or a
> "compatibility" score.

---

## 9. memories and memory_media

### memories

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `couple_id` | uuid FK | |
| `title` | text | |
| `description` | text | |
| `occurred_on` | date | The date it happened |
| `location_name` | text | Optional, free text |
| `location_geo` | geography(point) | Optional, opt-in only |
| `is_favorite` | bool | |
| `created_by` | uuid FK | |
| `created_at` | timestamptz | |
| `deleted_at` | timestamptz | Soft delete |

Indexes: `(couple_id, occurred_on desc)`, partial on `is_favorite`.

### memory_media

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `memory_id` | uuid FK | |
| `storage_path` | text | Private bucket path, never a public URL |
| `mime_type` | text | |
| `width` / `height` | int | For layout without reflow |
| `bytes` | int | |
| `blurhash` | text | Placeholder while loading |
| `sort_order` | int | |
| `created_at` | timestamptz | |

**Media is private.** Served via short-lived signed URLs (15 min). Never a
public bucket. See [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md#5-media-security).

---

## 10. love_notes and surprises

### love_notes

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `couple_id` | uuid FK | |
| `author_id` | uuid FK | |
| `body` | text | Encrypted at rest |
| `deliver_at` | timestamptz | Null = immediate |
| `read_at` | timestamptz | |
| `created_at` | timestamptz | |

### surprises

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `couple_id` | uuid FK | |
| `author_id` | uuid FK | |
| `title` | text | Visible while locked |
| `body` | text | **Hidden until unlock** |
| `media_path` | text | Hidden until unlock |
| `unlock_at` | timestamptz | |
| `unlocked_at` | timestamptz | |
| `one_time` | bool | Reveal once then lock the content view |
| `created_at` | timestamptz | |

> **Server-side gating is mandatory.** A locked surprise's `body` and
> `media_path` must **not** be included in any API response before `unlock_at`.
> Hiding it in the client is not acceptable — the payload would be visible in
> DevTools.

---

## 11. achievements

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid FK | |
| `couple_id` | uuid FK | Nullable for personal ones |
| `code` | text | Stable identifier, e.g. `first_session` |
| `unlocked_at` | timestamptz | |
| `progress` | int | For multi-step |
| `target` | int | |

Unique `(user_id, code)`. Definitions live in content, not the database.

---

## 12. user_settings

| Field | Type | Default |
|---|---|---|
| `user_id` | uuid PK FK | |
| `sfx_enabled` | bool | true |
| `sfx_volume` | numeric(3,2) | 0.70 |
| `haptics_enabled` | bool | true |
| `reduced_motion` | enum | `system` \| `on` \| `off` |
| `store_card_history` | bool | **false** |
| `age_tier1` | bool | false |
| `age_tier2` | bool | false |
| `age_tier3` | bool | false |
| `disclaimer_ack` | bool | false |
| `notifications` | jsonb | Per-channel flags |
| `updated_at` | timestamptz | |

---

## 13. rooms, room_members, realtime_events

Ephemeral. Aggressive TTL.

### rooms

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `code` | char(6) unique | Uppercase, unambiguous alphabet |
| `couple_id` | uuid FK | |
| `game_id` | text | |
| `config` | jsonb | |
| `seed` | bigint | |
| `host_id` | uuid FK | |
| `status` | enum | `waiting` \| `active` \| `closed` |
| `created_at` | timestamptz | |
| `expires_at` | timestamptz | +15 min unjoined, +2 h idle |

### room_members

`(room_id, user_id, role, joined_at, last_seen_at)` — max two rows per room,
enforced by a constraint.

### realtime_events

Persisted **only** for reconnect replay, TTL 5 minutes.

| Field | Type |
|---|---|
| `id` | uuid PK |
| `room_id` | uuid FK |
| `seq` | bigint |
| `type` | text |
| `sender_id` | uuid |
| `payload` | jsonb |
| `created_at` | timestamptz |

Index `(room_id, seq)`. A background job deletes rows older than 5 minutes.

**Reactions are never written here.**

---

## 14. Local storage schema

```ts
const KEYS = {
  settings:      'bu:v1:settings',
  activeSession: 'bu:v1:session:active',
  ageDecl:       'bu:v1:age-declarations',
  disclaimer:    'bu:v1:disclaimer-ack',
  modePref:      'bu:v1:mode-preference',
  soundUnlocked: 'bu:v1:sound-unlocked',
} as const;
```

Rules: namespaced `bu:`, versioned `v1:`, migrated on version bump, and
quota-guarded — on `QuotaExceededError`, drop history oldest-first and retry once.

---

## 15. Retention and deletion

| Data | Retention |
|---|---|
| Active session (local) | Until complete, or 7 days |
| Realtime events | 5 minutes |
| Rooms | 2 hours idle |
| Game history | Until user deletes |
| Memories | Until user deletes |
| Soft-deleted rows | Purged after 30 days |
| Account deletion | Full cascade within 30 days, confirmation email |

### Couple dissolution

When a couple ends, the user chooses per-category: keep a personal copy, or
delete. Shared memories require **both** to consent to hard deletion; otherwise
each keeps their own copy and the link is severed.

---

## 16. Access control

Row-level security on every table.

```sql
-- memories: only members of the owning couple
create policy memories_select on memories for select
using (
  couple_id in (
    select couple_id from couple_connections
    where user_id = auth.uid()
  )
);
```

Same pattern for `memory_media`, `love_notes`, `surprises` (plus unlock gating),
`relationship_dates`, `game_sessions`, `game_results`, `rooms`.

Never rely on the client filtering by `couple_id`.
See [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md#4-row-level-security).

---

## Acceptance criteria

- [ ] A user with no partner can use the app fully with zero server writes.
- [ ] Partner nicknames are stored per-connection and are asymmetric.
- [ ] Locked surprises never appear in an API response before `unlock_at`.
- [ ] Card ids are stored only when `store_card_history` is true.
- [ ] All media is private, served via short-lived signed URLs.
- [ ] RLS blocks cross-couple reads (verified by test).
- [ ] Realtime events expire within 5 minutes.
- [ ] Account deletion cascades completely.
- [ ] Local storage keys are namespaced and versioned.
