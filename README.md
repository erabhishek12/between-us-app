# Between Us 💛

A private little world for two people — 17 games, a shared note wall, chat, memories,
and a card deck for deeper conversations. It runs as an **Android app**, a **web app**,
and now as a **desktop app for Windows**.

Built for long-distance couples: everything works offline on one device, and the things
that are *about* the two of you (notes, chat, puzzle, memories) sync through Supabase
when you both sign in.

## See it

![Between Us](docs/media/showcase-hero.png)

| | |
|---|---|
| ![Home](docs/media/anim/boot.gif) | ![Library](docs/media/anim/library.gif) |
| **Cold start → Home** | **The 17-game library** |

![A round of Tic-Tac-Toe](docs/media/anim/tic-tac-toe.gif)

*A round of Tic-Tac-Toe being played. Every image here is captured from the running
app — see [`docs/media/`](docs/media) and [`docs/GRAPHICS.md`](docs/GRAPHICS.md).*

---

## The site

**https://erabhishek12.github.io/between-us-app/** — seven pages: the pitch, all
21 games, an install guide for Windows/Android/web, **every SmartScreen and Play
Protect warning drawn screen by screen with the button to press**, downloads with
checksums, FAQ and privacy. Source in [`site/`](site).

## Downloads

| what | where |
|---|---|
| **Windows installer** (`Setup`, 143 MB) | [Releases](../../releases/latest) |
| **Windows portable** (`Portable`, 143 MB) | [Releases](../../releases/latest) |
| **Android APK** (signed, 65 MB) | [Releases](../../releases/latest) |
| **Web app** | https://beetween-us.netlify.app |

The `.exe` and `.apk` files live in **Releases**, not in the source tree — GitHub caps
repository files at 100 MB.

---

## What's inside

**17 games**, all playable on one device or pass-and-play:
Tic-Tac-Toe · Connect Four · What Was There? · Catch the Feels · Dots and Boxes ·
Between Us (card deck) · plus the long-distance set built for two phones.

**Between the two of you** (needs sign-in, syncs through Supabase):
notes and sealed notes, chat with "miss you" nudges, memories, the couple puzzle,
progress export.

**Docs:** [`DESKTOP.md`](DESKTOP.md) build/design notes for the desktop shell ·
[`docs/GRAPHICS.md`](docs/GRAPHICS.md) the graphics and animation pipeline ·
[`docs/media/`](docs/media) screenshots, GIFs and the walkthrough video ·
[`docs/`](docs) the design system, content specs and audits ·
[`APK-GUIDE.md`](APK-GUIDE.md) how the Android build is produced.

---

## Run the web app

```bash
npm install
cp .env.example .env.local     # add your Supabase URL + anon key
npm run dev                    # http://localhost:5173
```

Without Supabase keys the single-device half of the app works fully; the
two-person features show their signed-out state instead of failing.

## Build the desktop app (Windows / Linux / macOS)

```bash
npm run desktop:build         # typecheck + vite build + copy into desktop/app
cd desktop && npm install
npm run pack:win              # Windows app folder  → desktop/release/win-unpacked
python3 make_win_installer.py # Setup.exe + Portable.exe (works on Linux, no wine)
npm run pack:linux            # AppImage + .deb
```

## Build the Android app

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease   # needs your own keystore
```

Signing details: [`APK-GUIDE.md`](APK-GUIDE.md). You must supply your own keystore —
none is in this repo.

---

## Project shape

```
src/            the app: screens, games, domain logic, Supabase services
public/assets/  180 card images, stickers, avatars, sounds, key art
desktop/        Electron shell: main.cjs, preload.cjs, desktop.css, installer script
android/        Capacitor Android project (Gradle)
supabase/       SQL migrations + the notify-partner Edge Function
docs/           design system, content specs, audits
promo/          reel scripts and rendered promo videos
tools/media/    capture_media.py, encode.py, board.py — regenerates all media
docs/media/     screenshots, animations, showcase boards
```

## Tech

React 18 + TypeScript + Vite · Capacitor (Android) · Electron 33 (desktop) ·
Supabase (auth, Postgres, storage, Realtime) · Web Push · no analytics, no ads,
no third-party trackers.

## Licence

Personal project, shared as-is. The artwork, card text and sounds are original to
this project — please don't resell them. Code is MIT.
