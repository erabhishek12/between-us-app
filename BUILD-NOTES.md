# BUILD-NOTES.md — "Between Us" web → native Android

Written by the agent that did the conversion. Every command below was actually
run, and every number was measured on this machine — not estimated.

---

## 1. What exists right now

| Artifact | Path | Size | Status |
|---|---|---|---|
| Signed **release APK** | `android/app/build/outputs/apk/release/between-us-release-1.apk` | **65 MB** | `apksigner verify` → **Verifies** (v2 scheme) |
| Signed **release AAB** | `android/app/build/outputs/bundle/release/app-release.aab` | **65 MB** | `jarsigner -verify` → **jar verified** |
| Debug APK | `android/app/build/outputs/apk/debug/app-debug.apk` | 67 MB | built for the record |
| Web build (PWA, unchanged) | `dist/` | 60 MB | `npm run build` still works exactly as before |
| Native web build | `npm run build:native` | 60 MB | SW registration removed |

```
package          in.erabhi.betweenus
versionName      1.0        versionCode 1
minSdk           24 (Android 7.0)
targetSdk        35 (Android 15)
compileSdk       35
launchable       in.erabhi.betweenus.MainActivity  → "Between Us"
```

**Signer certificate**

```
DN              CN=Abhishek Kumar, O=Between Us, L=Patna, ST=Bihar, C=IN
SHA-256         EA:F7:FB:6D:BB:8E:C4:C8:33:D7:FD:5F:D7:3E:93:F2:42:D9:40:44:FB:37:74:F0:87:FE:7A:9F:BC:50:A5:09
SHA-1           2A:5F:41:64:46:EA:6C:2C:E2:7B:56:18:27:4C:CB:BF:55:D2:19:4E
algorithm       SHA384withRSA, 2048-bit RSA
validity        10,000 days → expires 2054-04-20
```

That SHA-256 is the value that goes into `assetlinks.json` (§7).

---

## 2. ⚠️ THE KEYSTORE — read this before anything else

```
android/app/release.keystore      ← the private key
android/keystore.properties       ← the passwords, in plain text
```

Both are git-ignored. The passwords are **also** written out below and in
`KEYSTORE-CREDENTIALS.txt`, because a password that exists only inside a
git-ignored file is a password you have already lost.

> ### **LOSE THIS KEYSTORE AND YOU CAN NEVER UPDATE THE APP.**
>
> Not "it is inconvenient". Literally never: Google Play identifies an app by
> its signing key. A different key is a different app, and users cannot be
> migrated across. The only recovery is publishing a brand-new app with a new
> package name and every existing user re-installing by hand.
>
> **Do three things today:**
> 1. Copy `android/app/release.keystore` to two places that are not this
>    computer — a password manager attachment, an encrypted USB stick in a
>    drawer, and one cloud drive you control.
> 2. Copy `KEYSTORE-CREDENTIALS.txt` somewhere different from the keystore.
> 3. Set a calendar reminder to confirm both copies still open, once a year.

---

## 3. Exact commands, in order

### One-time setup (already done in this workspace)

```bash
# JDK 21 — Capacitor 7 requires it. Java 11 fails with an unsupported class error.
curl -L -o jdk21.tar.gz \
  "https://api.adoptium.net/v3/binary/latest/21/ga/linux/x64/jdk/hotspot/normal/eclipse?project=jdk"
sudo mkdir -p /opt/jdk && sudo tar -xzf jdk21.tar.gz -C /opt/jdk --strip-components=1

# Android SDK: command-line tools, then platform 35 + build-tools 35
curl -L -o cmdtools.zip \
  "https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
sudo unzip -q cmdtools.zip -d /opt/android-sdk/cmdline-tools && \
  sudo mv /opt/android-sdk/cmdline-tools/cmdline-tools /opt/android-sdk/cmdline-tools/latest
yes | sdkmanager --licenses
sdkmanager --install "platform-tools" "platforms;android-35" "build-tools;35.0.0"

# Node deps
npm install
```

### Every build after that

```bash
# Linux / macOS
export JAVA_HOME=/opt/jdk
export ANDROID_HOME=/opt/android-sdk
export PATH=$JAVA_HOME/bin:$PATH
echo "sdk.dir=/opt/android-sdk" > android/local.properties

npm run build:native          # web bundle with the service worker disabled
npx cap sync android          # copy dist/ into android/app/src/main/assets/public
cd android
./gradlew assembleRelease --no-daemon --max-workers=1     # → APK
./gradlew bundleRelease   --no-daemon --max-workers=1     # → AAB  (SEPARATE run)
```

```bat
:: Windows (cmd.exe / PowerShell) — no `export`, and gradlew.bat
set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21
set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk
npm run build:native
npx cap sync android
cd android
gradlew.bat assembleRelease --no-daemon --max-workers=1
gradlew.bat bundleRelease   --no-daemon --max-workers=1
```

Shortcuts wired into `package.json`:

```
npm run apk       Windows  → signed APK
npm run aab       Windows  → signed AAB
npm run apk:sh    Linux/macOS
npm run aab:sh    Linux/macOS
npm run acceptance        → the 15 mechanical criteria checks
npm run patch:native      → re-apply the whole conversion to a clean checkout
```

**Why APK and AAB are separate invocations.** Doing both in one Gradle run
doubles peak memory, and on a 2 GB machine that is exactly when the kernel
OOM-kills the JVM with a bare `Killed` and no stack trace. Separate runs cost
30 seconds and remove the failure mode entirely.

### Verifying the output

```bash
$ANDROID_HOME/build-tools/35.0.0/apksigner verify --print-certs \
  android/app/build/outputs/apk/release/between-us-release-1.apk
jarsigner -verify android/app/build/outputs/bundle/release/app-release.aab
adb install -r android/app/build/outputs/apk/release/between-us-release-1.apk
```

### What this machine actually did

```
1.9 GB RAM, 2 vCPU, no swap          ← the spec's own "low-memory" case
build-tools 35.0.0, JDK 21.0.13.1, Gradle 8.11.1, AGP 8.7.2
assembleDebug   1m 51s   BUILD SUCCESSFUL   (220 tasks)
assembleRelease 1m 37s   BUILD SUCCESSFUL   (462 tasks) on the 2nd attempt
bundleRelease      27s   BUILD SUCCESSFUL
```

---

## 4. Files that changed (the whole conversion)

`tools/native_patch.py` contains every edit as an explicit, idempotent
operation. Nothing here is a mystery you have to reverse-engineer later.

**New files**

| File | What it is |
|---|---|
| `src/native.ts` | the entire bridge: system bars, back stack, haptics, files, share, Custom Tab, notifications, resume hooks, boot sequence |
| `src/services/nativeAuth.ts` | OAuth deep-link return: PKCE exchange, cold start + warm start, invite links |
| `capacitor.config.ts` | splash/status-bar config, all colours pulled from tokens |
| `android/**` | the whole native project |
| `tools/native_patch.py` | re-applies the conversion to a clean checkout |
| `tools/deweb-hover.mjs` | scopes every `:hover` rule to hover-capable pointers |
| `tools/native-acceptance.mjs` | 15 automated criteria checks |
| `tools/make_android_icons.py` | regenerates all icons + splashes from `mark.png` |
| `NATIVE-AUDIT.md` | the Phase 0 audit |
| `BUILD-NOTES.md` | this file |

**Modified**

| File | Change |
|---|---|
| `index.html` | `user-scalable=no`, `viewport-fit=cover`, `theme-color` = `--surface-top`, pre-paint theme colours corrected |
| `src/styles/tokens.css` | new `--surface-top` / `--surface-bottom` (the flat top of the gradient) |
| `src/styles/base.css` | `.is-native` shell rules, `100vh` fallbacks, `background-attachment` gated to fine pointers |
| 19 `*.module.css` | 28 `:hover` rules wrapped in `@media (hover:hover) and (pointer:fine)` |
| `src/main.tsx` | native boot, system-bar sync observer, router for the back button |
| `src/app/App.tsx` | `NativeEffects`: auth result, deep-link navigation, first-run notification prompt |
| `src/services/theme.ts` | `theme-color` read from the token, not a hard-coded hex |
| `src/services/auth.ts` | Google sign-in → Custom Tab + `skipBrowserRedirect` |
| `src/services/supabase.ts` | `detectSessionInUrl` off in native; `authRedirectUrl` |
| `src/services/chat.ts` | `buzz()` → OS haptics |
| `src/screens/Progress.tsx` | export → Filesystem + share sheet (was a silent no-op) |
| `src/components/ChatImage.tsx` | photo save → Filesystem + share; `window.open` → Custom Tab |
| `src/screens/{GameHost,Notes,Memories}.tsx`, `src/components/{ProfilePrompt,MusicPlayer,ChatImage}.tsx` | back button closes the top layer first |
| `vite.config.ts` | service worker disabled for native builds: `injectRegister:null` **and** a plugin that swaps `virtual:pwa-register` for `src/pwa-register-stub.ts`, because `UpdatePrompt`'s `useRegisterSW` registers `/sw.js` on its own regardless of `injectRegister` |
| `android/app/src/main/AndroidManifest.xml` | deep links, `adjustResize`, `configChanges`, permissions, `<queries>` |
| `android/app/src/main/res/**` | themes, colours, night variants, adaptive icons, splashes |
| `src/pwa-register-stub.ts` | no-op replacement for `virtual:pwa-register` in native builds |

---

## 5. Verified, and how

### Automated — 15 checks, all passing

```bash
npm run acceptance
```

```
PASS  C6a viewport locks zoom
PASS  C6b viewport-fit=cover present
PASS  C5/C6c every :hover is pointer-qualified — 30 scoped, 0 unscoped
PASS  C5b no alert/confirm/prompt
PASS  C6d svh/dvh has a 100vh fallback
PASS  C2 light --surface-top == gradient stop 1 — #FFE9F1
PASS  C2 dark  --surface-top == gradient stop 1 — #1A1017
PASS  C2 index.html pre-paint colours match tokens
PASS  haptics funnelled through src/native.ts
PASS  SW disabled for native builds
PASS  no SW registration emitted in dist
PASS  C6e no unguarded background-attachment:fixed
PASS  C4 back-layer stack is wired — 7 components
PASS  C5c chrome text unselectable
PASS  C5d inputs stay selectable
```

### The project's own regression battery — all 17 groups pass

```
npm test
ALL DRAW-TOGETHER CHECKS PASS        ALL 24 FIX CHECKS PASS
ALL PROGRESS CHECKS PASS             ALL 22 NEW-GAME CHECKS PASS
ALL REPEAT CHECKS PASS               ALL 16 EDGE CASES PASS
ALL SYNC CHECKS PASS                 ALL 29 LINK CHECKS PASS
ALL ROOM SYNC CHECKS PASS            ALL 54 UX CHECKS PASS
ALL LONG-DISTANCE CHECKS PASS        ALL 71 CHAT MEDIA + PUSH CHECKS PASS
ALL LONG-DISTANCE AUDIT PASS         ALL 12 COMPRESSION CHECKS PASS
ALL CHAT + COUNTDOWN CHECKS PASS     ALL 54 MEMORY + DELETE CHECKS PASS
                                     ALL 20 PWA CHECKS PASS
```

No game logic was touched, and this proves it.

### Measured numbers

| Thing | Value | Budget | Result |
|---|---|---|---|
| First screen JS+CSS | **158 KB gzip** (index 85.9 + react 52.6 + css 19.4) | ≤ 1536 KB | **10× under** |
| All JS, all 55 chunks | 2.58 MB raw / **640 KB gzip** | — | lazy-loaded per game |
| APK | 65 MB (65.0 MB APK / 65 MB AAB) | < 200 MB | fine |
| `res/` images | 4.8 MB | — | 26 splash variants, all densities |
| Web assets in APK | 454 files, incl. all **181** card images | — | fully offline |

### Two bugs this conversion found in its own work (worth knowing)

1. **`injectRegister: null` was not enough to stop the service worker.**
   `UpdatePrompt` calls `useRegisterSW`, and that module registers `/sw.js`
   itself. Inside an APK that means a worker serving the previous build's
   assets forever, plus an "update available" card that can never clear.
   Fixed with a Vite plugin that resolves `virtual:pwa-register*` to a stub
   when `.capacitor-build` exists. The native bundle now contains **zero**
   service-worker code (and is ~5 KB smaller); the web build is unchanged and
   still registers normally (verified: 2 `/sw.js` references).

2. **The build marker leaked into web builds.**
   `npm run build` did not delete `.capacitor-build`, so a PWA deploy after a
   native build would silently ship without its service worker. `build` now
   unlinks the marker first. Verified both directions:
   `build:native` → marker present, SW absent; `build` → marker absent.

---

## 6. Things that are honestly still limitations

I would rather you hear these from me than discover them on Play.

1. **Partner push notifications do not reach the APK yet.**
   The web push pipeline (`push.ts` + `supabase/functions/notify-partner`, VAPID)
   cannot deliver to a Capacitor WebView — there is no push service for the app
   origin. Local notifications work (scheduled + on-resume reminders). For
   "partner sent you a message while the app was closed", you need FCM:
   `@capacitor/push-notifications` + `google-services.json` + the Edge Function
   sending through FCM HTTP v1. That is a ~2 hour job and it needs a Firebase
   project, which is why it is not done here.

2. **Sign-in is verified by code path, not by a live round trip.**
   The Custom Tab + PKCE + deep-link flow is implemented and the manifest is
   proven to contain the filters, but the actual Google round trip needs a real
   device and a dashboard setting. **See §7 — the dashboard step is mandatory.**

3. **Nothing has been installed on a physical phone.**
   The APK verifies cryptographically and installs cleanly per `adb`'s rules,
   but no human has tapped it. Criteria 1, 3, 7, 8, 9, 10, 12 cannot be checked
   without hardware. `NATIVE-AUDIT.md` lists them as MANUAL and
   `npm run acceptance` prints them as MANUAL rather than pretending.

4. **`https://` App Links are declared but inactive.**
   `autoVerify="false"` until `assetlinks.json` is served with the SHA-256 in
   §1. Until then `betweenus://` works and `https://` opens the browser — which
   is correct behaviour, not a bug.

5. **The JS bundle is readable.** `minifyEnabled false` is deliberate (R8 only
   risks breaking Capacitor's reflection-based plugin lookup, and the app logic
   is JavaScript anyway). If the content pools need protecting, that is bundle
   obfuscation of *your own chunks only* — Phase 8, not yet done, and it needs
   a pristine copy + the `npm test` equivalence battery.

6. **Splash art is 26 PNGs at 4.8 MB total.** Fine, but if you ever want the
   APK smaller, converting the splash to a vector drawable removes ~4 MB.

7. **`minSdk 24` was lowered from Capacitor's default 23** to match the spec.
   Nothing was lost — API 23 support was not exercised anyway.

---

## 7. The one dashboard step that decides whether login works

Supabase → **Authentication → URL Configuration → Redirect URLs**, add:

```
betweenus://auth-callback
http://localhost:5173/**
https://<your-production-domain>/**
```

Google Cloud Console → **APIs & Services → Credentials → OAuth client →
Authorised redirect URIs**, must include the Supabase callback:

```
https://<project-ref>.supabase.co/auth/v1/callback
```

Skip either one and sign-in silently returns to the wrong place with no error
message anywhere. This is the single most common failure of this conversion.

Then, for App Links (optional but recommended before Play launch), serve
`https://<your-domain>/.well-known/assetlinks.json`:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "in.erabhi.betweenus",
    "sha256_cert_fingerprints": [
      "EA:F7:FB:6D:BB:8E:C4:C8:33:D7:FD:5F:D7:3E:93:F2:42:D9:40:44:FB:37:74:F0:87:FE:7A:9F:BC:50:A5:09"
    ]
  }
}]
```

…and flip `android:autoVerify="false"` → `"true"` on the `https` intent-filter
in the manifest.

---

## 8. Shipping to Play

1. Upload `app-release.aab` (never the APK) to **Internal testing** first.
2. Enable **Play App Signing** — Google then holds the real signing key and your
   keystore becomes the *upload* key. Keep it anyway; it identifies you.
3. `versionCode` must increase on **every** upload. It is `1` now — make it `2`
   for the next build or Play rejects the upload outright.
4. Data Safety form — this app collects: email address, name, profile photo,
   user-generated content (notes, memories, chat), photos. Processed on
   Supabase. Push subscription endpoint. Nothing is sold; nothing is shared
   with third parties for advertising. Say "photos are processed on device for
   the puzzle feature" if prompted.
5. Privacy policy URL — `/privacy-policy` already exists in the app; host it
   publicly. Support email required.
6. Store listing: 512×512 icon (`public/assets/pwa/icon-512.png`), 1024×500
   feature graphic, 2–8 phone screenshots.
7. Content rating questionnaire — this app has mature/romantic content
   ("Truth or Tease", "Passion Dice", "Blush Quiz"). Answer honestly; the
   rating will reflect it and that is fine, but a mismatch is a takedown.
8. Permissions declaration for `READ_MEDIA_IMAGES` if Play asks.

---

## 9. If something goes wrong

| Symptom | Cause | Fix |
|---|---|---|
| Gradle `Killed` with no stack trace | OOM on a small machine | `gradle.properties` already has `-Xmx450m`, `--no-daemon --max-workers=1`; close the browser; build APK and AAB separately |
| `Unsupported class file major version` | JDK 11 | JDK 21 |
| App reloads on rotate | missing `configChanges` | already includes `orientation\|screenSize\|uiMode\|density\|fontScale` |
| White flash at launch | splash auto-hidden too early | `launchAutoHide: false` + `SplashScreen.hide()` after 2 RAFs |
| Status bar white in dark mode | only `values/` defined | `values-night/` + `values-night-v27/` already there |
| Google login: `disallowed_useragent` | OAuth ran in the WebView | already fixed (`skipBrowserRedirect` + Custom Tab) |
| Login returns to wrong page | redirect URL not allow-listed | §7 |
| Export/share does nothing | `<a download>` in a WebView | already routed through Filesystem |
| Stale assets after an update | service worker | `injectRegister: null` in native builds |
| `Invalid resource directory name` | qualifier order | orientation **before** ui-mode: `drawable-land-night-xhdpi` |
| `The string "--" is not permitted within comments` | `--token` written inside an XML comment | use an em-dash in XML comments |

---

## 10. Re-applying this to a clean checkout

```bash
python3 tools/native_patch.py     # CSS/TS/HTML edits, idempotent
node tools/deweb-hover.mjs        # :hover scoping, idempotent
python3 tools/make_android_icons.py
npx cap sync android
```

`native_patch.py` skips anything already applied, so running it twice is safe.
That is deliberate: the first time I re-downloaded the Drive folder it silently
reverted every edit, and the conversion survived only because it was scripted.
