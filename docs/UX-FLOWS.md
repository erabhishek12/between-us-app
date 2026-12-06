# UX-FLOWS.md

> End-to-end user journeys with decision points, edge cases, and copy guidance.

**Related:** [AGE-GATING.md](./AGE-GATING.md) · [BETWEEN-US.md](./BETWEEN-US.md) · [PROFILE-RELATIONSHIP.md](./PROFILE-RELATIONSHIP.md) · [REALTIME.md](./REALTIME.md) · [ERROR-STATES.md](./ERROR-STATES.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md)

---

## 1. First run and onboarding

```
Launch
  -> Launch disclaimer (once per device)
  -> Welcome (3 panels, skippable)
  -> Sign up / Sign in
  -> Create profile (name, avatar, birthday optional)
  -> Connect partner?  --no-->  Home (solo state)
        | yes
        v
     Invite (share code / link)  ->  waiting  ->  connected
        v
     Set relationship basics (anniversary, nickname)
        v
     Home
```

Principles:

- **Never block on partner connection.** Solo users get a complete Home with a
  gentle invite prompt, not a locked screen.
- Onboarding is 4 screens maximum before something useful appears.
- Every field except display name is optional and editable later.

### Launch disclaimer

Shown once per device, before anything else. Light-hearted, warm, and
reversible: it sets the tone that this app is built for two people.

The full copy, both buttons, and the playful exit screen are specified in
[AGE-GATING.md](./AGE-GATING.md#6-launch-disclaimer). Summary:

- Primary action `We're two` proceeds to onboarding.
- Secondary action shows a brief exit screen with a one-tap way back in.
- No emoji, no shaming, never a dead end.

### Invite flow

1. User taps "Connect partner".
2. App generates a code (8 chars) plus a share link, valid 7 days.
3. Share sheet: message, copy link, QR.
4. Partner opens the link, signs up or in, and confirms.
5. Both see a connection celebration (a single tasteful moment, not confetti).
6. Both are prompted to set their **own** nickname for the other.

Edge cases: expired code offers regeneration; already-connected user is told
they must disconnect first; self-invite is blocked.

---

## 2. Home

The daily landing surface. Answers "what's happening between us right now?"

| Block | Content | Empty state |
|---|---|---|
| Greeting | Time-aware, uses nickname | — |
| Next date | Countdown to nearest upcoming date | "Add your first date" |
| Quick play | Continue session, or 3 suggested games | — |
| Recent memory | Most recent memory card | "Add your first memory" |
| Partner status | Online / last seen, if connected | Invite prompt |

Tapping the countdown goes to Us. Tapping a memory opens it. No block is
required — Home degrades gracefully to just greeting + play.

---

## 3. Starting Between Us

```
Play library
  -> tap "Between Us"
  -> [first time in this level?] -> Age declaration (15+ / 18+ / 21+)
  -> Play mode: Together | Long-Distance
        |                        |
        v                        v
    Mode Select            Room: create or join
        |                        |
        |                        v
        |                   Waiting for partner
        |                        |
        +-----------+------------+
                    v
              Mode Select
                    v
              Deck Intro (choose length: 10/20/30/Endless)
                    v
                 SHUFFLING -> READY
```

### Age declaration

Each level carries its own minimum declared age, shown once per level:

| Level | Mode | Declared age |
|---|---|---|
| 01 | Soft Romance | 15+ |
| 02 | Sensual Passion | 18+ |
| 03 | Wild Intimacy | 21+ |

- Declaring a higher tier clears the lower ones.
- No date of birth is collected — only a boolean per tier.
- Declining returns to Mode Select with no penalty; the level stays visible
  but locked.
- Resettable from Settings.

Full copy and enforcement: [AGE-GATING.md](./AGE-GATING.md).

---

## 4. The play loop

```
READY
  -> tap DRAW
  -> [draw animation ~900ms]
  -> [flip animation ~850ms]
  -> [reveal, staggered]
  -> CHALLENGE_ACTIVE
       |          |            |
   Complete     Pass      Start timer
       |          |            |
       +----+-----+            v
            |            timer runs, then Complete/Pass
            v
      condition roll
        |        |
       no       yes -> Condition Reveal -> acknowledge
        |        |
        +---+----+
            v
      ROUND_TRANSITION -> READY   (or SESSION_COMPLETE)
```

Every step is described in [BETWEEN-US.md](./BETWEEN-US.md#8-session-flow) and
[STATE-MACHINE.md](./STATE-MACHINE.md).

### Copy guidance

| Element | Do | Do not |
|---|---|---|
| Pass button | "Pass" | "Skip", "Chicken out", "Give up" |
| Complete | "Done" | "Success!", "Victory!" |
| Empty deck | "You've been through the whole deck." | "Game over" |
| Condition | "Special condition" | "PENALTY!", "Challenge accepted!" |

Tone: warm, adult, understated. Never gamified shouting.

---

## 5. Together Mode device passing

For cards with a private element (mainly in Know-Me, occasionally Between Us):

```
Card revealed
  -> "For [Partner A] only" shield covering content
  -> A holds to reveal
  -> A acts, taps Done
  -> "Pass the device to [Partner B]"
  -> B taps ready
  -> continue
```

The shield is **hold-to-reveal**, not tap-to-toggle, so a glance cannot expose
it. Content is not in the DOM until the hold begins.

---

## 6. Long-distance session

### Creating

1. Choose Long-Distance.
2. Room created, code shown large with copy and share actions.
3. "Waiting for [nickname]" with a connection indicator.
4. Partner joins; both see "Connected", then Mode Select.
5. Host picks the mode; guest sees the choice mirrored.

### During play

- Both see the same card at the same moment.
- Turn ownership shown clearly in HUD when a card is directed at one person.
- Either can trigger Complete/Pass unless the card is turn-specific.
- Reactions available at all times from a compact tray.

### Disconnection

Covered in [REALTIME.md](./REALTIME.md#10-partner-disconnected). The remaining
player is never left staring at a frozen screen.

---

## 7. Leaving a session

```
tap Pause
  -> Pause sheet: Resume | Restart | Sound | Exit
        |
      Exit
        v
  "Save this session?"  Save & exit | Discard | Cancel
```

Saved sessions appear as "Continue" on the Play library and on Home.
Discard requires one confirmation, never two.

If the user hits browser Back, treat it as Pause, not Exit — then confirm.

---

## 8. Session summary

Shown at `SESSION_COMPLETE`:

| Element | Content |
|---|---|
| Heading | "Session complete" |
| Stats | Cards played, time together, mode |
| Fan | The played cards fan out behind the panel |
| Actions | Play again (same mode), Change mode, Done |
| Optional | "Save to memories" — writes a memory entry |

**No score. No rating. No grade.** Between Us is not competitive.
Passes are not counted separately or shown as a shortfall.

---

## 9. Memories

```
Memories tab
  -> Timeline (grouped by month)
       -> tap memory -> detail (gallery, description, date, place)
       -> tap + -> create
             -> pick photos (max 10)
             -> title, date, optional place, description
             -> save
```

Creation is **one screen**, not a wizard. Photos upload in the background with
optimistic display and a retry affordance on failure.

Detail: [MEMORIES.md](./MEMORIES.md).

---

## 10. Surprises

```
Surprises tab
  -> Locked cards show title + unlock countdown only
  -> On unlock date: card animates open, content revealed
  -> One-time surprises: after viewing, shows "Opened on [date]"
```

The author sees their own created surprises with full content and an edit
option until the unlock time.

---

## 11. Settings

Grouped, one screen, scrollable:

| Group | Items |
|---|---|
| Sound & haptics | SFX toggle, volume, haptics toggle |
| Motion | Reduced motion: System / On / Off |
| Privacy | Store card history (default off), location on memories |
| Relationship | Partner nickname, disconnect |
| Account | Email, password, sign out, delete account |
| About | Version, terms, privacy policy |

Destructive actions are last, in danger styling, with a typed confirmation for
account deletion.

---

## 12. Journey edge cases

| Situation | Handling |
|---|---|
| App opened offline | Full local functionality; cloud features show an offline chip |
| Session interrupted by a call | Auto-pause on `visibilitychange`; resume prompt |
| Partner deletes account mid-session | Session ends gracefully with an explanation |
| Two devices, same account | Latest session wins; other device shows a takeover notice |
| Very slow network | Skeletons, never spinners over blank screens; 10s timeout with retry |
| Age declaration declined | Return to Mode Select; lower levels remain available |

---

## Acceptance criteria

- [ ] A solo user can complete onboarding and play Together Mode without a partner.
- [ ] Age declaration appears once per level with the correct minimum age.
- [ ] Launch disclaimer appears once per device and is reversible.
- [ ] Browser Back during play pauses rather than exiting silently.
- [ ] Session summary shows no score, grade, or pass count as a negative.
- [ ] Device-passing shields keep content out of the DOM until revealed.
- [ ] Every empty state offers exactly one clear next action.
- [ ] Offline launch works for all local features.
