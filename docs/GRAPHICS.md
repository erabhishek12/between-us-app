# Graphics and animation

![Between Us](../docs/media/showcase-hero.png)

## The showcase boards

**`docs/media/showcase-hero.png`** — 1440×810, the README hero. Wordmark,
three-claim list, and the Games screen tilted on the right.

**`docs/media/showcase-all-games.png`** — 1608×908. Eight real screens in a grid:
Home, the library, a Tic-Tac-Toe board mid-round, Dots and Boxes, the card deck's
level chooser, Settings, Join-with-a-code, Catch the Feels.

## Animations

| file | size | shows |
|---|---|---|
| `anim/boot.gif` | 225 KB | cold start → Home, at 12 fps |
| `anim/library.gif` | 298 KB | the 17-game grid, pointer hover lift |
| `anim/tic-tac-toe.gif` | 72 KB | five real moves placed on the board |
| `walkthrough.mp4` | 137 KB | all three, stitched, 8.8 s, H.264 |

GIFs are encoded with one global palette (`palettegen`/`paletteuse`) so they don't
flicker between frames; the MP4 is H.264 with `+faststart` so it streams inline.

## Design decisions

**Captured, not illustrated.** The temptation was to commission pretty mockups.
Instead the harness boots the packaged build in Chromium and takes the pictures.
That means every screenshot is proof of behaviour, and it doubles as a regression
check: if a screen breaks, `capture_media.py` shows it.

**The app's own palette.** Backdrops are generated from the shipped colours
(`PINK #FF2D78`, `PINK_DEEP #E2246A`, `INK #3A1F2B`, blush ground `#FFF5F8`) with a
soft radial glow, so boards sit on the same paper the app does.

**Type is the app's font.** `Baloo2` is read from `promo2/assets/` so the boards and
the UI share a voice. Text is wrapped by *measured* width, not guessed, and the
title shrinks until it fits its column — the first two drafts had captions colliding
with the row below, which is exactly why the layout code measures.

**Only content-bearing screens.** Notes, Memories and Chat are empty in a fresh
install. Showing three empty cards would read as a broken app, so they're excluded
in favour of games that already have something to look at.

## Regenerating

See [`media/README.md`](media/README.md). Three commands, all deterministic apart
from the pointer's easing.
