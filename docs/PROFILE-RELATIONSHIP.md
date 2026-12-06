# PROFILE-RELATIONSHIP.md

> Profiles, partner connection, asymmetric nicknames, relationship dates, and
> countdowns.

**Related:** [DATA-MODEL.md](./DATA-MODEL.md) · [UX-FLOWS.md](./UX-FLOWS.md) · [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md) · [MEMORIES.md](./MEMORIES.md)

---

## 1. Account vs profile

| Layer | Contains | Visible to partner |
|---|---|---|
| **Account** (`users`) | Email, phone, auth provider | **No** |
| **Profile** (`profiles`) | Display name, avatar, accent glyph, birthday | Yes |
| **Connection** (`couple_connections`) | This user's nickname *for the other* | Only to its owner |

Never show a partner's email or phone in the UI, even to a connected partner.

---

## 2. Profile fields

| Field | Required | Notes |
|---|---|---|
| Display name | Yes | 2-32 chars, shown to partner |
| Avatar | No | Upload or preset; default is a generated monogram |
| Accent glyph | No | Chosen from the drawn icon set; used as a signature accent. **Not an emoji** |
| Birthday | No | Feeds countdowns if set |
| Timezone | Auto | IANA, detected, editable |
| Theme preference | No | System, or force a mode palette |

### Avatar handling

- Accept JPEG, PNG, WebP, HEIC. Max 8MB input.
- Client-side downscale to 512x512 before upload.
- Store as WebP; generate a 96px thumbnail.
- Private bucket, signed URLs.
- Default: monogram on a mode-tinted gradient, deterministic from the user id.

---

## 3. Partner connection

### States

| State | Meaning | UI |
|---|---|---|
| `none` | No partner | Invite prompt on Home and Us |
| `pending_sent` | Invite issued | "Waiting for them to join", code visible, cancel |
| `pending_received` | Invite received | Accept / decline |
| `active` | Connected | Full shared features |
| `paused` | Temporarily hidden | Data retained, sharing suspended |
| `ended` | Disconnected | Read-only personal copies |

### Connect

1. Generate an 8-character code and a deep link, valid 7 days.
2. Partner opens the link, authenticates, sees who is inviting.
3. Partner accepts; couple becomes `active`; both are prompted for nicknames.

Only **one active couple per user**. Attempting a second connection explains the
existing one must be ended first.

### Disconnect

Requires confirmation and offers a data choice:

- Keep my copy of shared memories
- Delete everything shared

Hard deletion of shared content requires **both** parties to agree. Otherwise
each retains a personal copy and the link is severed.

---

## 4. Partner nicknames

> **Nicknames are asymmetric and private to their owner.**

| Row | `user_id` | `partner_nickname` | Meaning |
|---|---|---|---|
| 1 | A | `Kummu` | A calls B "Kummu" |
| 2 | B | `Abhi` | B calls A "Abhi" |

User A sees "Kummu" everywhere the partner is referenced. User B sees "Abhi".
**Neither can see what the other has chosen** unless they choose to share it
verbally.

Rules:
- 1-24 characters, emoji permitted.
- Defaults to the partner's display name until set.
- Changeable at any time, no notification to the partner.
- Used in greetings, countdowns, turn indicators, notifications.

### Implementation

```ts
function partnerLabel(ctx: CoupleContext): string {
  return ctx.myConnection.partnerNickname
      ?? ctx.partnerProfile.displayName;
}
```

Never render `partnerProfile.displayName` directly in the UI when a nickname
exists — always resolve through this helper.

---

## 5. Relationship dates

### Kinds

| Kind | Recurrence | Countdown |
|---|---|---|
| Anniversary | Yearly | Yes |
| First meeting | Yearly | Optional |
| First chat | Yearly | Optional |
| First date | Yearly | Optional |
| Birthday (each) | Yearly | Yes |
| Custom | None / Yearly / Monthly | Configurable |

Each date has a label, a date, a recurrence, and a notify flag. Custom dates
require a label.

### Relationship duration

Computed from the anniversary (or first meeting if no anniversary):

```
2 years, 4 months, 18 days
```

Displayed on Us. Uses calendar arithmetic, not `days / 365`.

---

## 6. Countdowns

### Requirement

Show precise time remaining to the next occurrence: **days, hours, minutes,
seconds**.

### Recurrence resolution

```ts
function nextOccurrence(d: RelationshipDate, now: Date, tz: string): Date {
  const base = zonedDate(d.date, tz);
  if (d.recurrence === 'none') return base;
  if (d.recurrence === 'yearly') {
    let next = setYear(base, getYear(now));
    if (isBefore(next, now)) next = addYears(next, 1);
    return next;
  }
  // monthly
  let next = setMonth(setYear(base, getYear(now)), getMonth(now));
  if (isBefore(next, now)) next = addMonths(next, 1);
  return next;
}
```

### Timezone rules

| Concern | Rule |
|---|---|
| Storage | Plain `date`, no time, plus an originating timezone |
| Display | Resolved in the **viewer's** timezone |
| Long-distance | Each partner sees a locally correct countdown; they may differ by hours — this is correct, not a bug |
| DST | Use a date library with tz support; never add 86400000ms |
| Leap day | Feb 29 anniversaries fall back to Feb 28 in non-leap years |

### Rendering

- `tabular-nums` so digits do not shift.
- Update on a 1s interval, but **only while visible** — pause on
  `visibilitychange` and on scroll out of view.
- Under 24 hours, emphasise hours/minutes/seconds.
- Past midnight on the day: "Today" with a celebratory accent.

```ts
useEffect(() => {
  if (document.hidden || !inView) return;
  const t = setInterval(tick, 1000);
  return () => clearInterval(t);
}, [inView, hidden]);
```

---

## 7. Important places

Optional, opt-in.

| Field | Notes |
|---|---|
| Label | "Where we met" |
| Name | Free text |
| Coordinates | Only if the user explicitly grants location |
| Linked memories | Optional association |

Location is **never** collected silently. No background tracking, ever.

---

## 8. The Us screen

| Section | Content |
|---|---|
| Header | Both avatars, nickname, relationship duration |
| Next date | Large countdown |
| All dates | List with mini countdowns, add button |
| Places | Optional map or list |
| Stats | Sessions played, memories saved, streak |
| Connection | Status, manage, disconnect |

Stats are **participation counts only**. Never compute a compatibility
percentage, a relationship score, or any pseudo-scientific metric.
If a fun match score is ever shown in a game, it is labelled clearly as a game
score. See [GAME-BALANCING.md](./GAME-BALANCING.md#6-what-we-never-score).

---

## Acceptance criteria

- [ ] Partner email or phone is never rendered anywhere.
- [ ] Nicknames are asymmetric; neither partner can read the other's choice.
- [ ] All partner references resolve through `partnerLabel()`.
- [ ] Countdowns are correct across timezones and DST boundaries.
- [ ] Countdown intervals pause when hidden or off-screen.
- [ ] Feb 29 anniversaries resolve sensibly in non-leap years.
- [ ] Location is only stored with explicit consent.
- [ ] No compatibility or relationship score exists anywhere.
- [ ] Only one active couple per user is enforced.
