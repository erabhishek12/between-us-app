# Between Us — Desktop (.exe installers)

The same app, the same 17 games, as a real Windows desktop application.

## Download

Both files are in this folder. Pick whichever you prefer.

| file | what it does |
|---|---|
| **`Between-Us-Setup-1.0.0.exe`** (143 MB) | **Installer.** Choose the folder, gets a Desktop shortcut and a Start-menu entry, appears in *Add or remove programs* with an uninstaller. Installs per-user, so **no admin password**. |
| **`Between-Us-Portable-1.0.0.exe`** (143 MB) | **No install.** Double-click and the app runs; it unpacks to a temp folder and leaves nothing behind in your folders. Good for a borrowed PC. |
| `SHA256SUMS.txt` | check what you downloaded (`certutil -hashfile <file> SHA256` in cmd) |

Windows 10 or 11, 64-bit. First launch: SmartScreen will say "Windows protected your PC" because the file is not code-signed — click **More info → Run anyway**. Signing needs a paid certificate tied to your identity; tell me you have one and I'll sign the build.

## What's inside

Everything is baked into the file — all 17 games, the 180-card deck, 7 MB of artwork, the sounds. It opens instantly and the single-device side works with the network off. Nothing is downloaded at first run.

Desktop behaviour: 1280×900 window that remembers its size and position, splash, `Alt+←` / `Backspace` / mouse-back for the app's own history, `F11` full screen, Ctrl +/-/0 zoom, File/Edit/View/Help menu, external links opening in your real browser, native notifications, and a window title that names the screen ("Games · Between Us"). Bottom sheets became centred dialogs; cards lift on hover.

## How the .exe was built without Windows

electron-builder's NSIS target shells out to a Windows `makensis.exe` through **wine**, which this Linux box does not have — that is why the first answer gave you a portable folder instead of an installer. The NSIS distribution electron-builder downloads also contains a **native Linux `makensis`**, so I wrote `desktop/make_win_installer.py`, which:

1. lets electron-builder produce `release/win-unpacked` (it already did this correctly),
2. packs that folder into one `payload.7z`,
3. **tests the archive** (`7za t` → "Everything is Ok") before embedding it,
4. compiles the installer with the native `makensis` (`NSISDIR` pinned, since it expects `/usr/local`),
5. writes a proper modern NSIS installer — MUI2 pages, per-user install, shortcuts, uninstaller, `betweenus://` protocol registration — and a portable single-file variant.

To rebuild:

```bash
cd desktop
npm install
npm run pack:win          # the app folder (needs no wine)
python3 make_win_installer.py      # both .exe files
```

## What was verified, and what wasn't

**Verified here:** both files are valid PE32 GUI executables with the Nullsoft installer stub (`file` reports "Nullsoft Installer self-extracting archive"); the payload inside was integrity-tested before compilation; the app itself was driven end-to-end in a real browser with the shell's exact bridge — welcome → Home → Games → a live Tic-Tac-Toe board, zero page errors — and the packaged `app.asar` contains `main.cjs`, `preload.cjs`, `desktop.css` and all 488 app files.

**Not verified here:** I cannot *run* a Windows executable in this Linux sandbox (no wine, no Windows), so the install-and-click-through path is tested by construction, not by execution. If anything misbehaves on your machine, tell me what the dialog says and I'll fix it in the next build.

## Source

`couple-game/desktop/` — `main.cjs` (window, menus, protocol, IPC), `preload.cjs` (the whole bridge, sandboxed), `desktop.css` (the desktop layer), `splash.html`, `build-desktop.sh`, `make_win_installer.py`.
Full write-up incl. the three app-code changes: `couple-game/DESKTOP.md`.
