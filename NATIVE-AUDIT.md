# NATIVE-AUDIT.md — Phase 0 audit (web → native Android)

**Project:** "Between Us" (Drive folder: `couple game`)
**Audited:** 2026-12-04 · **Source:** full mirror of the Drive folder — 66 folders / 959 files / 107 MB, 0 download failures
**Gate:** no conversion code is written until this file exists. It exists now.

---

## 1. What the project actually is

| Item | Finding |
|---|---|
| Name | `couple-app` (`package.json`), product name **"Between Us"** |
| Stack | React 18.3 + TypeScript 5.5 + Vite 5.4, `react-router-dom` 6.26 (`BrowserRouter`) |
| State | zustand 4.5 · validation zod 3.23 |
| Backend | **Supabase** (`@supabase/supabase-js` 2.45, lazily imported) — URL + anon key present in `.env.local` |
| PWA | `vite-plugin-pwa` 1.3, `registerType: 'prompt'`, `generateSW`, manifest name "Between Us" |
| Heavy libs | `lottie-web` (79 KB gz, **lazy**) · 17 games each code-split |
| Build | `npm run build` → `tsc -b && vite build` → `dist/` |
| Size on disk | `public/` **58 MB** (of which card art `public/assets/between-us/cards` = **37 MB**, stickers 6.7 MB, UI 7.5 MB) |
| Screens | 20+ (`Home`, `Library`, `Notes`, `Memories`, `Progress`, `Us`, `Settings`, `Chat`, `Room`, `GameHost`, `SignIn`, `Welcome`, `Tour`, `Profile`, `Privacy`, `Developer`, `Player`, `Gallery`) |
| Games | 17 (BetweenUs, TruthOrTease, DareMe, WouldYouRather, KnowMe, Dice, PassionDice, Connect4, TicTacToe, DotsBoxes, HeartMatch, BrainBattle, DrawTogether, CouplePuzzle, CatchTheFeels, SpinTheHeart, SceneSetter, WhatWasThere, BlushQuiz, ConfessionCherry) |
| Tests available | `npm test` → ~20 simulation scripts (`sim.ts`, `draw-sim`, `progress-sim`, `room-sim`, `chat-sim`, `render-check`, `pwa-audit`, …). **This is our regression battery — use it for the equivalence checks.** |

### Environment verified in this workspace (real, not assumed)

```
node    v20.20.2          ✔ (spec wants 20+)
npm     10.8.2            ✔
JDK     Temurin 21.0.13   ✔ installed at /opt/jdk  (spec wants 21 — was JDK 11 before)
Android platform-tools 37 ✔
platforms;android-35      ✔ installed
build-tools;35.0.0        ✔ installed
ANDROID_HOME=/opt/android-sdk
RAM     1982 MB / 2 vCPU  ⚠ → Phase 9 low-memory gradle flags are MANDATORY
`npm run build`           ✔ PASS — 6.26 s, `dist/` produced, precache 169 entries (11.1 MB)
```

---

## 2. Browser-only API inventory (every hit, with file:line)

| API | Hits | Verdict | Action |
|---|---|---|---|
| `localStorage` | 30 | ✅ keep — Capacitor WebView persists it | Migrate nothing now; note eviction risk (see §6.3) |
| `sessionStorage` | 0 | — | — |
| `indexedDB` | 0 | — | — |
| `URL.createObjectURL` | **8** | ✅ blob URLs work fine in WebView (in-app previews) | Only the 3 **save/share** paths need native bridging — see §3 |
| `a.download` | 2 (`Progress.tsx:261`, `ChatImage.tsx:93`) | ❌ **silently does nothing in WebView** | `Filesystem` + `Share` |
| `window.open(url,'_blank')` | 1 (`ChatImage.tsx:101`) | ❌ opens a bare WebView / dead end | `@capacitor/browser` (Custom Tab) |
| `navigator.vibrate` | 8 (`GameHost`, `ReactionTray`, `useGameChannel`, `GameSocial`, `CatchTheFeels`, `chat.ts`) | ⚠ works but needs `VIBRATE` permission and is inconsistent | route through one `tap()` helper → `@capacitor/haptics` |
| `navigator.clipboard` | 9 (`services/clipboard.ts` + callers) | ✅ works on `https://localhost` origin | keep existing fallback; optionally `@capacitor/clipboard` |
| `alert` / `confirm` / `prompt` | **0** | ✅ excellent — already custom dialogs | none |
| `serviceWorker` / `virtual:pwa-register` | 4 + `UpdatePrompt.tsx` | ❌ **hazard in native** — a bundled APK already ships fresh assets; a SW keeps serving the *old* ones and will show a bogus "new version" card forever | disable SW when `Capacitor.isNativePlatform()` |
| `Notification` API | 6 (`services/push.ts`) | ❌ **web push cannot work** in a Capacitor WebView (no push service for the app origin) | `@capacitor/local-notifications` (+ FCM if server-driven push is required — declared limitation, §6.1) |
| `matchMedia` | 3 | ✅ | — |
| `window.location` | 4 | ✅ but 1 auth use must change | see §4 |
| `background-attachment: fixed` | `base.css:34` | ⚠ forces full repaint on every scroll frame on Android WebView | drop in native |
| `100svh` / `100dvh` | 11 sites | ⚠ unsupported on Android < 8 / old WebView → collapses to `auto` | add `100vh` fallback |

**Remote dependencies: ZERO.** Fonts are self-hosted (`public/fonts/*.woff2`, 6 files, 350 KB total, `@font-face` in `public/fonts/fonts.css`), all art is local, no CDN scripts, no remote models, no remote hero images. Offline is structurally possible — this is the single biggest reason this conversion will go well.

Outbound links exist only on the Developer screen (`Developer.tsx:23–107` → `erabhi.in`, GitHub, Instagram) — these must route through the Custom Tab, not the app WebView.

---

## 3. Native bridge required (the real work list)

| # | Where | Symptom on device | Native replacement |
|---|---|---|---|
| 1 | `services/auth.ts:191` `signInWithOAuth(google)` | **Google blocks OAuth inside embedded WebViews** (`disallowed_useragent`). This is the #1 launch blocker. | `@capacitor/browser` Custom Tab + `flowType:'pkce'` + deep-link return |
| 2 | `services/supabase.ts:33` `detectSessionInUrl: true` | Callback parsed from the *app page URL*, which doesn't happen in a Custom Tab | `detectSessionInUrl:false` + explicit `exchangeCodeForSession(code)` from the deep link |
| 3 | `Progress.tsx:258-261` export | Tap "export" → nothing happens, no error | `Filesystem.writeFile(Documents)` → `Share.share({files})` |
| 4 | `ChatImage.tsx:90-101` save / open | "Save" no-ops; "Open" dead-ends | `Filesystem` + `Share`; external → `Browser.open` |
| 5 | `navigator.vibrate` ×8 | inconsistent / silent on some devices | one `tap()` / `impact()` helper → `Haptics` + `VIBRATE` permission |
| 6 | `UpdatePrompt.tsx` + SW | stale asset loop after an app update | `if (isNative) skip registration` |
| 7 | `push.ts` (VAPID web push) | permission never granted, no notifications ever | `LocalNotifications` for local; FCM for server push (see §6.1) |
| 8 | `MusicPlayer.tsx` (audio) | autoplay policy + background playback | needs `MediaSession` + foreground-service decision (§6.5) |
| 9 | 8 modal/overlay screens (`GameHost`, `Notes`, `Chat`, `Memories`, `ChatImage`, `ProfilePrompt`, `MusicPlayer`, `BetweenUsGame`) | Android back button exits the app instead of closing the sheet | central `window.__closeTopLayer` stack, wired into every layer |

---

## 4. Auth & deep-link plan (precise)

Current: `flowType:'pkce'` ✅ already correct. `redirectTo: window.location.origin + '/'` ❌ — in a WebView that origin is `https://localhost`, which Google will refuse and Supabase cannot redirect to.

Target:
- scheme `betweenus://auth-callback`
- manifest `intent-filter` (VIEW / DEFAULT / BROWSABLE)
- `App.getLaunchUrl()` for **cold start** + `appUrlOpen` listener for **warm start**
- parse `?code=` → `sb.auth.exchangeCodeForSession(code)`
- Supabase dashboard allow-list must add `betweenus://auth-callback` (plus keep `http://localhost:5173/**` for dev)
- email/password flows are unaffected and work as-is.

---

## 5. What already passes (do not touch)

Credit where due — this app is closer to native than most web apps:

- `body { user-select:none; -webkit-touch-callout:none }` with inputs re-enabled and an explicit `.select-text` opt-in → **acceptance criterion #5 already met**
- `-webkit-tap-highlight-color: transparent` → no blue tap flash
- `overscroll-behavior-y: none` on `body`, `contain` on inner scrollers → no pull-to-refresh, no bounce
- safe-area insets already used in `.no-scroll-root` (`base.css`)
- `prefers-reduced-motion` respected
- zero `alert/confirm/prompt`
- theme set inline in `index.html` **before first paint** (no white flash on dark mode) — exactly the right instinct
- `registerType:'prompt'` (deliberate, documented) instead of `autoUpdate`
- hover usage is already low: **30 rules across 19 files** (not 300) — cheap to gate
- sticky headers already use `env(safe-area-inset-top)` where they matter

---

## 6. Honest limitations to declare up front (will go in BUILD-NOTES.md)

1. **Web push → APK.** The existing VAPID/push pipeline (`push.ts` + `supabase/functions/notify-partner`) cannot deliver to a Capacitor WebView. Two options: (a) `LocalNotifications` only — works with app closed *if scheduled*, but partner-triggered messages won't wake the app; (b) wire **FCM** (`@capacitor/push-notifications` + the existing Edge Function sending via FCM HTTP v1). I recommend (b) for parity, (a) as the ship-now fallback.
2. **APK/AAB size ≈ 60 MB (measured, not guessed).** `dist/` = **60 MB**, essentially all of it art:
   `public/assets/between-us/cards` = 181 WebP files, 35.8 MB, avg **202 KB each**; all WebP = 44 MB / 230 files; all PNG = 8.6 MB / 105 files.
   Because cards **only** cache on first view in the web build but would be *bundled* in the APK, the native app gets bigger and faster: fully offline card art, no network, no cache misses.
   **Decision: ship them bundled.** 60 MB is well inside Play's 200 MB base-module limit, and it is what wins acceptance criterion #8 (works in airplane mode). Optional later: AVIF re-encode (~40–50% saving) — deliberately *not* doing it now, since it would need `<picture>` fallbacks across 181 call sites for no user-visible gain.
3. **`localStorage` eviction.** Android can clear WebView storage under pressure. Prefs are small (fine); any large cached media should move to `Filesystem`.
4. **Router deep links.** `BrowserRouter` + Capacitor's local server: a cold start on `/join/ABC` may 404 depending on the WebView asset loader. Verify in Phase 4; fallback is a native route rewrite or `HashRouter` behind `isNative`.
5. **iOS is out of scope.** This spec is Android APK/AAB only. `push.ts` already handles iOS quirks for the PWA; the native build does not.
6. **A BIOS/signing reality:** a signed AAB for Play requires *your* keystore. I will generate it, back it up inside the workspace, and hand over the passwords — lose it and the app can never be updated. 

---

## 7. Proposed identity (veto now or it costs a re-publish later)

| Field | Proposed | Why |
|---|---|---|
| App name | `Between Us` | matches the PWA manifest + `index.html` title |
| appId / package | `in.erabhi.betweenus` | your domain is `erabhi.in` (from `Developer.tsx`); reverse-domain is Play-friendly and you own it |
| versionName / versionCode | `1.0` / `1` | Phase 9 increments `versionCode` every release |
| minSdk | **24** (Android 7.0) | spec default; covers ~98% of devices |
| targetSdk / compileSdk | **35** | Play requirement at time of writing |
| Splash bg | `#FFF3F7` (light) / `#1A1017` (dark) | exact match to `--pink-50` / dark `--screen-bg` start → **zero colour flash** |
| Status/nav bar | `#FFF3F7` / `#1A1017`, `windowLightStatusBar=true` in day, `false` in night | criterion #3 |
| Accent | `#FF2D78` | `--pink-500`, current `theme-color` |

⚠️ `package id` is **permanent** — it is the app's identity on Play forever. Say the word if you want something other than `in.erabhi.betweenus`.

---

## 8. Phase plan, adjusted for what this audit found

| Phase | Work | Risk |
|---|---|---|
| 1 Toolchain | ✅ **already done + verified** in this workspace | none |
| 2 De-web | viewport `user-scalable=no`, `100vh` fallbacks, drop `background-attachment:fixed`, gate 30 hover rules, `@media (any-pointer:coarse)` press states, `src/native.ts` bridge, wire `__closeTopLayer` into 8 overlays | low |
| 3 Capacitor config | `launchAutoHide:false` + manual hide, splash `#FFF3F7`/`#1A1017`, overScroll `never` | low |
| 4 Android layer | manifest `configChanges`+`adjustResize`+deep-link filter, `values/`+`values-night/`, adaptive+monochrome icons from `public/assets/pwa/icon-512.png`, land/night splash | medium |
| 5 Native bridge | §3 items 3–7, 9 | medium |
| 6 Auth | §4 — **blocker until Custom Tab is wired** | **high** |
| 7 Perf | verify budget: entry gz ≈ 190 KB (index 55 + 81, react 54) ✅; address the 58 MB asset question | medium |
| 8 Protection | optional; only own chunks, pristine copy + `npm test` equivalence | low |
| 9 Build | low-memory gradle flags (**mandatory here**: 1.9 GB RAM), keystore, APK then AAB as separate invocations, `apksigner verify` | **high** (OOM) |
| 10 QA | `npm test` battery + install + matrix | needs a device |
| 11 Play | AAB, Data Safety, listing, assetlinks | — |

---

## 9. Gate decision

**PASS** — the audit exists, the toolchain is real and verified, the baseline build is green, and every browser-only API has a named native replacement. Conversion may begin at Phase 2.
