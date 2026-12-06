# AGE-GATING.md

> Age declaration rules for the three Between Us levels, the launch disclaimer,
> and how gating is enforced and persisted.

**Related:** [BETWEEN-US.md](./BETWEEN-US.md) · [UX-FLOWS.md](./UX-FLOWS.md) · [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md) · [DATA-MODEL.md](./DATA-MODEL.md) · [ERROR-STATES.md](./ERROR-STATES.md)

---

## 1. The three tiers

Each level of Between Us has its **own minimum declared age**. A user must
declare once per level, and the declaration is cumulative — clearing Level 3
implies Levels 1 and 2 are also cleared.

| Level | Mode | Minimum declared age | Gate required |
|---|---|---|---|
| **01** | Soft Romance | **15+** | Yes — light confirmation |
| **02** | Sensual Passion | **18+** | Yes — explicit confirmation |
| **03** | Wild Intimacy | **21+** | Yes — explicit confirmation + content notice |

> **No date of birth is collected.** The user self-declares by choosing a
> confirmation button. We store a boolean per tier, nothing more.
> See [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md#8-age-gate).

---

## 2. When the gate appears

| Situation | Behaviour |
|---|---|
| First time opening a level | Gate shown before the Mode Select transition completes |
| Level already cleared | No gate; straight through |
| Higher level cleared previously | Lower levels auto-cleared, no gate |
| User declines | Return to Mode Select; that level stays locked |
| Reset from Settings | All three declarations cleared; gates return |

The gate is shown **after** the user taps the mode deck but **before** the deck
intro animation begins, so it never interrupts a session in progress.

---

## 3. Level 01 — Soft Romance (15+)

### Requirement

A light confirmation. This tier is affectionate, not explicit, so the gate
should not feel heavy or alarming.

### UX

A centred sheet over a dimmed Mode Select. Warm palette, champagne metal rule.
No red, no warning triangle.

### Copy

```
        [ soft emblem, metal ]

        Soft Romance

        Gentle, affectionate cards for two people
        who like each other quite a lot.

        This level is intended for ages 15 and above.

        [ I'm 15 or older ]        [ Not now ]
```

### Behaviour

- Primary button: `I'm 15 or older` → sets `ageTier1 = true`, proceeds.
- Secondary: `Not now` → returns to Mode Select, no penalty, no message.
- Dismissible by backdrop tap or Escape (treated as "Not now").

---

## 4. Level 02 — Sensual Passion (18+)

### Requirement

An explicit adult confirmation. Heavier weight than Level 01 — the sheet is
larger, the copy is direct, and the backdrop is darker.

### UX

Deep wine palette, bronze metal rule. Backdrop at 82%. Not dismissible by
backdrop tap — the user must choose a button.

### Copy

```
        [ sensual emblem, metal ]

        Sensual Passion

        This level contains suggestive adult themes
        intended for couples.

        By continuing you confirm you are 18 or older
        and that both players consent to this content.

        [ I'm 18 or older ]        [ Go back ]
```

### Behaviour

- Primary: sets `ageTier2 = true` **and** `ageTier1 = true`.
- Secondary: returns to Mode Select.
- Escape key returns; backdrop tap does not.
- Focus starts on the secondary button, not the primary — the user must
  deliberately move to confirm.

---

## 5. Level 03 — Wild Intimacy (21+)

### Requirement

The strongest gate. Explicit adult confirmation plus a content notice and a
consent reminder.

### UX

Near-black ground, antique gold rule, crimson accent. Backdrop at 88%.
Not dismissible except by an explicit button.

### Copy

```
        [ wild emblem, metal ]

        Wild Intimacy

        This level contains intense adult themes and
        is the most explicit content in the app.

        By continuing you confirm:

        -  You are 21 or older
        -  Both players are consenting adults
        -  You are somewhere private

        Every card can be passed at any time,
        with no penalty.

        [ I'm 21 or older ]        [ Go back ]
```

### Behaviour

- Primary: sets `ageTier3`, `ageTier2`, `ageTier1` all true.
- Secondary: returns to Mode Select.
- Focus starts on the secondary button.
- The consent bullets are plain text lines, not checkboxes — we are not
  harvesting attestations, only informing.

---

## 6. Launch disclaimer

Shown **once per device** on the very first app open, before onboarding.

### Requirement

Set the tone immediately: this is a two-person app, it is private, and it does
not take itself too seriously. Light-hearted, never insulting.

### Copy

```
        [ two-rings emblem, metal, draws itself ]

        A quick heads up


        This app is built for two.

        It is not designed for the gloriously,
        magnificently single. If that's you right
        now, keep a respectful distance — this
        one will only make you sigh.


        Everything here stays between the two
        of you. No feeds, no followers, no
        one else watching.


        [ We're two ]        [ I'll show myself out ]
```

### Behaviour

| Button | Action |
|---|---|
| `We're two` | Sets `disclaimerAcknowledged = true`, proceeds to onboarding |
| `I'll show myself out` | Playful exit screen, then returns to the same disclaimer on next open |

### The exit screen

```
        Fair enough.

        We'll be here when the situation
        improves.

        [ Actually, let me back in ]
```

Warm, brief, and one tap back. Never a dead end, never a locked state.

### Tone rules

| Do | Do not |
|---|---|
| Be warm and self-aware | Mock or shame single users |
| Keep it to a few short lines | Write a paragraph of jokes |
| Make the exit reversible | Trap the user |
| Use plain punctuation | Use emoji anywhere in this screen |

> **No emoji in the disclaimer, the gates, or any UI chrome.** See
> [DESIGN.md](./DESIGN.md#7-iconography). Emoji appear only in the reaction set.

---

## 7. Data model

```ts
interface AgeDeclarations {
  disclaimerAcknowledged: boolean;
  ageTier1: boolean;   // 15+  Soft Romance
  ageTier2: boolean;   // 18+  Sensual Passion
  ageTier3: boolean;   // 21+  Wild Intimacy
  declaredAt: Record<'tier1' | 'tier2' | 'tier3', string | null>;  // ISO timestamps
}
```

Stored in:

- `localStorage` under `bu:v1:age-declarations` — the authoritative copy for the
  device.
- `user_settings` on the server when the account is connected, so a new device
  inherits the declarations.

Server columns extend the table in
[DATA-MODEL.md](./DATA-MODEL.md#12-user_settings):

| Field | Type | Default |
|---|---|---|
| `age_tier1` | bool | false |
| `age_tier2` | bool | false |
| `age_tier3` | bool | false |
| `disclaimer_ack` | bool | false |

---

## 8. Enforcement

The gate is a **guard on the mode transition**, not a UI flag.

```ts
const REQUIRED_TIER: Record<Mode, 1 | 2 | 3> = {
  soft: 1, sensual: 2, wild: 3,
};

const MIN_AGE: Record<1 | 2 | 3, number> = { 1: 15, 2: 18, 3: 21 };

export function canEnterMode(mode: Mode, decl: AgeDeclarations): boolean {
  const tier = REQUIRED_TIER[mode];
  return tier === 1 ? decl.ageTier1
       : tier === 2 ? decl.ageTier2
       : decl.ageTier3;
}

export function selectMode(mode: Mode) {
  if (!canEnterMode(mode, declarations)) {
    return openAgeGate(mode);        // machine stays in MODE_SELECT
  }
  machine.send({ type: 'SELECT_MODE', mode });
}
```

The state machine **never leaves `MODE_SELECT`** until the declaration exists.
See [STATE-MACHINE.md](./STATE-MACHINE.md#4-transition-table).

### Cumulative clearing

```ts
function declare(tier: 1 | 2 | 3) {
  const next = { ...declarations };
  if (tier >= 1) next.ageTier1 = true;
  if (tier >= 2) next.ageTier2 = true;
  if (tier >= 3) next.ageTier3 = true;
  next.declaredAt[`tier${tier}`] = new Date().toISOString();
  persist(next);
}
```

Declaring 21+ clears all three. Declaring 15+ clears only tier 1.

---

## 9. Settings

Under **Settings → Privacy**:

```
Age declarations

  Soft Romance      Confirmed 15+     [ Reset ]
  Sensual Passion   Confirmed 18+     [ Reset ]
  Wild Intimacy     Not confirmed

  [ Reset all declarations ]
```

Resetting a tier re-locks that level and every level above it. Resetting tier 1
resets all three.

---

## 10. Locked mode presentation

A locked mode deck on Mode Select is **visible but clearly gated** — never
hidden, because hiding it makes the app feel incomplete.

| Aspect | Treatment |
|---|---|
| Deck | Rendered at 55% opacity, desaturated 40% |
| Overlay | A thin metal lock glyph, centred, 20% of deck width |
| Label | Mode name plus a small caption: `18+` or `21+` |
| Interaction | Fully tappable — tapping opens the gate |
| Idle motion | Suppressed while locked |

The lock is an invitation to confirm, not a wall.

---

## 11. Accessibility

- Each gate is a modal dialog: `role="dialog"`, `aria-modal="true"`,
  labelled by its heading.
- Focus is trapped; initial focus is on the **secondary** button for tiers 2
  and 3, and the primary for tier 1.
- Escape returns to Mode Select for every gate.
- The lock state on a deck is announced: "Wild Intimacy, locked, requires age
  confirmation."
- Age copy meets 4.5:1 contrast on its darker backdrops.
- No colour-only signalling: the lock glyph plus the `21+` caption carry the
  meaning, not the desaturation alone.

---

## 12. Legal posture

This is a **good-faith self-declaration**, not identity verification. The copy
must not imply otherwise.

| Do | Do not |
|---|---|
| "You confirm you are 18 or older" | "Verified adult" |
| Store a boolean | Store a date of birth |
| Allow reset | Make it permanent and unchangeable |
| Keep the language plain | Use legalese |

If a jurisdiction later requires stronger verification, that is a separate
feature with its own specification — do not bolt it onto this gate.

---

## Acceptance criteria

- [ ] Level 01 gate requires a 15+ declaration.
- [ ] Level 02 gate requires an 18+ declaration.
- [ ] Level 03 gate requires a 21+ declaration.
- [ ] Declaring a higher tier clears all lower tiers.
- [ ] Each gate appears exactly once until reset.
- [ ] The state machine never enters `DECK_INTRO` without a valid declaration.
- [ ] No date of birth is ever collected or stored.
- [ ] The launch disclaimer appears once per device and is reversible.
- [ ] The exit screen always offers a way back in.
- [ ] No emoji appears in any gate or disclaimer copy.
- [ ] Locked decks are visible, tappable and announced to screen readers.
- [ ] Declarations sync to a new device when the account is connected.
