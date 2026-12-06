# Media

Every image and animation here was **captured from the running app** — not drawn,
not mocked up. `tools/media/` regenerates all of it.

| folder / file | what it is |
|---|---|
| `screens/01-home.png` … `12-tic-tac-toe-playing.png` | 1280×900 stills of each screen |
| `anim/boot.gif` | first paint → Home (12 fps) |
| `anim/library.gif` | the games grid with the pointer sweeping it |
| `anim/tic-tac-toe.gif` | a real round: five moves placed on the board |
| `walkthrough.mp4` | the three clips stitched: boot → library → a game (9 s) |
| `showcase-hero.png` | 1440×810 hero frame for the README |
| `showcase-all-games.png` | eight screens tiled on one board |

## How they were made

```bash
# 1. serve the built app and drive it in Chromium with the desktop bridge stub
python3 tools/media/capture_media.py        # → screens/ + _frames/

# 2. encode the frame sequences
python3 tools/media/encode.py               # → anim/*.gif, walkthrough.mp4

# 3. lay the boards out
python3 tools/media/board.py                # → showcase-*.png
```

`capture_media.py` needs the built app at `desktop/app` (`npm run desktop:build`),
Playwright's Chromium, and the bridge stub in `/tmp/stub.js`. It drives the real
UI — clicks *Later*, clicks the nav links, plays five moves of Tic-Tac-Toe — so a
screenshot can never drift from what the app actually looks like. Two screens are
deliberately absent (Notes, Memories, Chat) because in a fresh install they are
empty states; see `screens/` for the signed-out versions.
