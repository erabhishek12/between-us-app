# COMPONENTS.md

> Component inventory: responsibility, props, state, and ownership.

**Related:** [DESIGN.md](./DESIGN.md) · [3D.md](./3D.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md)

---

## 1. Rules

1. A component has **one** responsibility.
2. Presentational components take props and emit callbacks; they never read
   global state directly.
3. Container components own state and pass it down.
4. Nothing below the container layer imports a service.
5. Every interactive component is keyboard operable and labelled.
6. No component contains a raw colour, radius, duration, or z-index.

---

## 2. Primitives

| Component | Responsibility | Key props |
|---|---|---|
| `Button` | All button variants | `variant`, `size`, `loading`, `disabled`, `iconStart/End` |
| `IconButton` | Icon-only action | `icon`, `label` (required), `size` |
| `Icon` | Renders from the sprite | `name`, `size` |
| `Text` | Typographic scale | `as`, `variant`, `color`, `align` |
| `Stack` / `Row` | Layout | `gap`, `align`, `justify`, `wrap` |
| `Surface` | Material wrapper | `material`, `elevation`, `radius` |
| `Divider` | Separator | `orientation`, `ornament` |
| `Badge` | Small status/count | `tone`, `children` |
| `Chip` | Filter, condition indicator | `selected`, `onRemove`, `icon` |
| `Avatar` | User image or monogram | `src`, `name`, `size`, `ring`, `accentGlyph` |
| `Skeleton` | Loading placeholder | `width`, `height`, `radius` |
| `Sheet` | Bottom sheet / dialog | `open`, `onClose`, `title` |
| `Toast` | Transient message | `tone`, `message`, `duration` |
| `ProgressRail` | Linear progress | `value`, `max`, `label` |
| `EmptyState` | Empty content | `emblem`, `title`, `body`, `action` |

`IconButton` **requires** `label` at the type level — accessibility enforced by
the compiler.

---

## 3. Card 3D components

The highest-value subsystem. Specified in [3D.md](./3D.md).

| Component | Responsibility |
|---|---|
| `PlayingCard` | Root; container query, tilt handlers, ARIA group |
| `CardFace` | Shared shell for front and back |
| `CardArt` | The image; same `src` for both faces |
| `CardMask` | Back-face occlusion stack (mask, pattern, emblem) |
| `CardFrame` | Metal border |
| `CardSheen` | Specular sweep |
| `CardEdge` | Thickness slabs (4 desktop, 2 mobile) |
| `CardShadow` | Contact + ambient shadow element |
| `CardContent` | Mode marker, number, title, prompt — **mounted only when flipped** |
| `DeckStack` | Layered deck with depletion |
| `DeckLayer` | A single offset layer |
| `ModeEmblem` | Metal SVG glyph per mode |

```ts
interface PlayingCardProps {
  card: Card;
  flipped: boolean;
  interactive?: boolean;
  onFlipEnd?: () => void;
}
```

`CardContent` is gated:

```tsx
{flipped && <CardContent card={card} />}
```

---

## 4. Between Us screens

| Component | Responsibility |
|---|---|
| `BetweenUsGame` | Module entry, implements `GameModule` |
| `ModeSelect` | Three mode decks, parallax, selection |
| `ModeDeck` | One selectable deck object |
| `DeckIntro` | Materialisation, session length choice |
| `GameTable` | HUD + stage + controls layout |
| `GameHud` | Mode marker, progress, turn, pause |
| `GameControls` | Pass, Draw, Complete |
| `ActiveCard` | The drawn card in play |
| `CardTimer` | Ring + digits, start/pause |
| `ConditionReveal` | Full-screen condition event |
| `ConditionChip` | HUD indicator while active |
| `SessionSummary` | End-of-session panel |
| `PauseSheet` | Resume, restart, sound, exit |

---

## 5. Shared game components

| Component | Responsibility |
|---|---|
| `GameShell` | Chrome around any game: pause, exit, error boundary |
| `TurnIndicator` | Whose turn, avatar + label |
| `DevicePassScreen` | "Pass to [name]" interstitial |
| `HoldToReveal` | Shield for private content |
| `ReactionTray` | The 8 reactions — the only place emoji appear in UI |
| `ReactionFloat` | Animated floating reaction |
| `ConnectionStatus` | Dot + label |
| `ScoreBoard` | Generic two-player score |
| `GameSkeleton` | Loading state while a module lazy-loads |

`HoldToReveal` keeps content out of the DOM until the hold begins:

```tsx
{holding ? children : <Shield label={`For ${name} only`} />}
```

---

## 6. App shell

| Component | Responsibility |
|---|---|
| `AppShell` | Layout frame, nav placement |
| `BottomNav` | Mobile tabs |
| `SideRail` | Desktop navigation |
| `ScreenHeader` | Title, back, actions |
| `SkipLink` | First focusable element |
| `LiveRegion` | Screen reader announcements |
| `ErrorBoundary` | Three levels: app, screen, game |
| `OfflineBanner` | Connectivity indicator |

---

## 7. Relationship components

| Component | Responsibility |
|---|---|
| `CountdownDisplay` | Days/hours/minutes/seconds, tabular, visibility-aware |
| `DateCard` | One relationship date with mini countdown |
| `DateForm` | Create/edit a date |
| `PartnerCard` | Avatar, nickname, status |
| `ConnectPartner` | Invite code, share, QR |
| `RelationshipDuration` | "2 years, 4 months, 18 days" |
| `NicknameField` | Edits *this user's* nickname for the partner |

`CountdownDisplay` pauses its interval when hidden or off-screen — see
[PROFILE-RELATIONSHIP.md](./PROFILE-RELATIONSHIP.md#6-countdowns).

---

## 8. Memory components

| Component | Responsibility |
|---|---|
| `MemoryTimeline` | Grouped, virtualised list |
| `MemoryMonthHeader` | Sticky month label |
| `MemoryCard` | Grid tile with cover and scrim |
| `MemoryDetail` | Full-screen sheet |
| `MemoryGallery` | Swipeable, zoomable viewer |
| `MemoryForm` | Single-screen create/edit |
| `PhotoPicker` | Select, reorder, remove |
| `BlurhashImage` | Placeholder then fade to image |
| `FavoriteToggle` | Animated glyph |

---

## 9. Composition example

```
GameTable
├── GameHud
│   ├── ModeEmblem
│   ├── ProgressRail
│   ├── ConditionChip?
│   ├── TurnIndicator
│   └── IconButton (pause)
├── Stage
│   ├── DeckStack
│   │   └── DeckLayer x5
│   └── ActiveCard
│       └── PlayingCard
│           ├── CardShadow
│           ├── CardFace (back)
│           │   ├── CardArt
│           │   ├── CardMask
│           │   ├── ModeEmblem
│           │   ├── CardFrame
│           │   └── CardSheen
│           ├── CardFace (front)
│           │   ├── CardArt
│           │   ├── CardFrame
│           │   ├── CardSheen
│           │   └── CardContent?
│           └── CardEdge
└── GameControls
    ├── Button (Pass)
    ├── Button (Draw)
    └── Button (Complete)
```

---

## 10. State ownership

| Component | Owns | Receives |
|---|---|---|
| `BetweenUsGame` | Machine, deck, condition engine | `GameContext` |
| `GameTable` | Layout only | State + dispatch |
| `PlayingCard` | Tilt, local animation refs | `card`, `flipped` |
| `CardTimer` | Interval, remaining ms | `durationSec`, callbacks |
| `MemoryTimeline` | Scroll position, filters | Memory list |
| `CountdownDisplay` | Its own tick interval | Target date, timezone |

No component below `GameTable` reads the machine directly.

---

## 11. Required props for accessibility

| Component | Required |
|---|---|
| `IconButton` | `label` |
| `Avatar` | `name` (for alt/monogram) |
| `ProgressRail` | `label` |
| `Sheet` | `title` |
| `EmptyState` | `title` |
| `HoldToReveal` | `label` |

These are enforced as non-optional in the type definitions.

---

## Acceptance criteria

- [ ] Every component has one responsibility.
- [ ] No component contains a raw visual literal.
- [ ] `CardContent` is absent from the DOM until flipped.
- [ ] `IconButton` cannot compile without a label.
- [ ] No presentational component imports a service.
- [ ] Every component with local timers or listeners cleans up on unmount.
