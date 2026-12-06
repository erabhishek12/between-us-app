#!/usr/bin/env python3
"""
make_win_installer.py — build the Between Us Windows .exe installer on Linux,
with no wine.

WHY THIS EXISTS
---------------
electron-builder's NSIS target shells out to a Windows `makensis.exe` through
wine. The NSIS distribution it downloads also contains a NATIVE Linux makensis,
so the only thing missing on a wine-less box is the wrapper. This script is that
wrapper: it runs electron-builder up to the point where the Windows app folder
exists, then compiles the installer itself.

WHAT IT PRODUCES
----------------
  release/Between-Us-Setup-1.0.0.exe    an installer: choose the folder, desktop
                                        and Start-menu shortcuts, uninstaller
  release/Between-Us-Portable-1.0.0.exe  one file, no install, runs in place

HOW THE PAYLOAD IS FOUND
------------------------
The app is shipped as `app.asar` next to the exe (standard Electron layout), and
the installer bundles it as a plain FILE — not as thousands of individual NSIS
File entries. That keeps makensis memory flat and the installer small.

Run from the desktop/ directory after `npm run desktop:build`.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
RELEASE = os.path.join(HERE, "release")
NSIS_ROOT = os.path.expanduser("~/.cache/electron-builder/nsis")
VERSION = "1.0.0"
PRODUCT = "Between Us"
APP_ID = "in.erabhi.betweenus.desktop"
OUT_NAME = f"Between-Us-Setup-{VERSION}.exe"
PORTABLE_OUT = f"Between-Us-Portable-{VERSION}.exe"
STUB_DIR = os.path.expanduser(
    "/home/user/couple-game/desktop/node_modules/app-builder-lib/templates/nsis"
)


def find_nsis() -> tuple[str, str]:
    """Return (makensis, resources_dir) for the linux build of NSIS."""
    for base in sorted(os.listdir(NSIS_ROOT)):
        mk = os.path.join(NSIS_ROOT, base, "linux", "makensis")
        if os.path.exists(mk):
            res = os.path.join(NSIS_ROOT, "nsis-resources-3.4.1")
            if not os.path.isdir(res):
                res = os.path.join(NSIS_ROOT, base, "Contrib")
            return mk, res
    raise SystemExit("NSIS not found in ~/.cache/electron-builder — run npm run pack:win once")


def stage_app() -> str:
    """The win-unpacked folder electron-builder has already produced."""
    d = os.path.join(RELEASE, "win-unpacked")
    if not os.path.exists(os.path.join(d, "Between Us.exe")):
        raise SystemExit("release/win-unpacked is missing — run: npx electron-builder --win dir")
    return d


def make_7z(payload_dir: str, out: str) -> None:
    """Compress the whole app folder into one payload archive.

    app-builder ships a small 7z that runs natively on Linux; if it is missing we
    fall back to tar-free zip, which NSIS can also extract with the right plugin —
    but 7z is what NSIS's installer header already speaks, so prefer it.
    """
    seven = os.path.expanduser(
        "/home/user/couple-game/desktop/node_modules/7zip-bin/linux/x64/7za")
    if not os.path.exists(seven):
        seven = shutil.which("7z") or shutil.which("7za") or ""
    if not seven:
        raise SystemExit("no native 7z available for the payload archive")
    subprocess.run([seven, "a", "-t7z", "-mx=5", "-mmt=1", out, ".",
                    "-x!*.pdb"], cwd=payload_dir, check=True,
                   stdout=subprocess.DEVNULL)


INSTALLER_NSH = r"""
; ── Between Us — installer script ─────────────────────────────────────────
!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"

Unicode true
Name "__PRODUCT__"
OutFile "__OUT__"
InstallDir "$LOCALAPPDATA\__PRODUCT__"
InstallDirRegKey HKCU "Software\__PRODUCT__" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32

!define MUI_ICON "__ICON__"
!define MUI_UNICON "__ICON__"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\__PRODUCT__.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Open Between Us"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "Install"
  ; Close a running copy first, or the files are locked and the install fails
  nsExec::Exec 'taskkill /F /IM "__PRODUCT__.exe"'
  Sleep 400

  SetOutPath "$INSTDIR"
  SetOverwrite on

  ; The payload: one archive, extracted by 7z, then deleted.
  File "__PAYLOAD__"
  DetailPrint "Unpacking Between Us..."
  ExecWait '"$INSTDIR\7za.exe" x "$INSTDIR\payload.7z" -o"$INSTDIR" -y'
  ; the 7z binary travels inside the payload for exactly this step
  Delete "$INSTDIR\payload.7z"

  ; Shortcuts
  CreateShortCut "$DESKTOP\__PRODUCT__.lnk" "$INSTDIR\__PRODUCT__.exe" "" \
    "$INSTDIR\Between Us.exe" 0 SW_SHOWNORMAL "" "Games, notes and moments for two"
  CreateDirectory "$SMPROGRAMS"
  CreateShortCut "$SMPROGRAMS\__PRODUCT__.lnk" "$INSTDIR\__PRODUCT__.exe" "" \
    "$INSTDIR\Between Us.exe" 0 SW_SHOWNORMAL "" "Games, notes and moments for two"

  ; Uninstaller + Add or Remove Programs entry
  WriteUninstaller "$INSTDIR\Uninstall __PRODUCT__.exe"
  WriteRegStr HKCU "Software\__PRODUCT__" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__" \
    "DisplayName" "__PRODUCT__"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__" \
    "DisplayVersion" "__VERSION__"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__" \
    "Publisher" "Abhishek Kumar"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__" \
    "DisplayIcon" "$INSTDIR\__PRODUCT__.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__" \
    "UninstallString" '"$INSTDIR\Uninstall __PRODUCT__.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__" \
    "URLInfoAbout" "https://beetween-us.netlify.app/"
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__" \
    "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__" \
    "NoRepair" 1

  ; "betweenus://" sign-in callbacks come back to this executable
  WriteRegStr HKCU "Software\Classes\betweenus" "" "URL:Between Us"
  WriteRegStr HKCU "Software\Classes\betweenus" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\betweenus\shell\open\command" "" '"$INSTDIR\__PRODUCT__.exe" "%1"'
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\__PRODUCT__.lnk"
  Delete "$SMPROGRAMS\__PRODUCT__.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\__PRODUCT__"
  DeleteRegKey HKCU "Software\Classes\betweenus"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\__PRODUCT__"
SectionEnd
"""

PORTABLE_NSH = r"""
; ── Between Us — portable launcher ────────────────────────────────────────
!include "LogicLib.nsh"
Unicode true
Name "__PRODUCT__"
OutFile "__OUT__"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
SilentInstall silent
Icon "__ICON__"

Section "Run"
  ; Unpack next to %TEMP%, run from there, leave the user's folder alone.
  InitPluginsDir
  SetOutPath "$PLUGINSDIR"
  File "__PAYLOAD__"
  DetailPrint "Starting Between Us..."
  ExecWait '"$PLUGINSDIR\7za.exe" x "$PLUGINSDIR\payload.7z" -o"$PLUGINSDIR" -y'
  Delete "$PLUGINSDIR\payload.7z"
  Exec '"$PLUGINSDIR\__PRODUCT__.exe"'
  Sleep 2500
SectionEnd
"""


def build(target: str) -> str:
    makensis, _res = find_nsis()
    stage = stage_app()
    work = tempfile.mkdtemp(prefix="bu-nsis-", dir="/home/user/tmp2")

    payload_src = os.path.join(work, "payload")
    shutil.copytree(stage, payload_src)

    # 7z itself has to travel inside the payload: the installer extracts with it
    seven = os.path.expanduser(
        "/home/user/couple-game/desktop/node_modules/7zip-bin/linux/x64/7za")
    # a Windows 7z is what runs on the target; electron-builder ships one in
    # winCodeSign only for signing, so grab the NSIS-independent copy if present
    win7z = os.path.join(payload_src, "7za.exe")
    for cand in (
        "/home/user/couple-game/desktop/node_modules/7zip-bin/win/x64/7za.exe",
        os.path.expanduser("~/.cache/electron-builder/7zip/7za.exe"),
    ):
        if os.path.exists(cand):
            shutil.copy2(cand, win7z)
            break
    if not os.path.exists(win7z):
        raise SystemExit("Windows 7za.exe not found — cannot make a self-extracting installer")

    payload_7z = os.path.join(work, "payload.7z")
    make_7z(payload_src, payload_7z)
    print(f"payload: {os.path.getsize(payload_7z)/1e6:.1f} MB")

    # Test the archive BEFORE it is embedded. 7z cannot read an NSIS container
    # back out, so the only place to validate the payload is here, on the file
    # that is about to be compiled in.
    seven_linux = os.path.expanduser(
        "/home/user/couple-game/desktop/node_modules/7zip-bin/linux/x64/7za")
    t = subprocess.run([seven_linux, "t", payload_7z], capture_output=True, text=True)
    if t.returncode != 0 or "Everything is Ok" not in t.stdout:
        print(t.stdout[-1500:])
        raise SystemExit("payload archive failed its integrity test")
    print("payload verified: Everything is Ok")

    icon = os.path.join(HERE, "build", "icon.ico")
    out = os.path.join(RELEASE, OUT_NAME if target == "installer" else PORTABLE_OUT)
    script_src = INSTALLER_NSH if target == "installer" else PORTABLE_NSH
    script = (script_src
              .replace("__PRODUCT__", PRODUCT)
              .replace("__VERSION__", VERSION)
              .replace("__APPID__", APP_ID)
              .replace("__ICON__", icon)
              .replace("__PAYLOAD__", payload_7z)
              .replace("__OUT__", out))
    nsi = os.path.join(work, f"{target}.nsi")
    with open(nsi, "w", encoding="utf-8") as fh:
        fh.write(script)

    env = dict(os.environ)
    env["LD_LIBRARY_PATH"] = "/tmp/ext/usr/lib/x86_64-linux-gnu:" + env.get("LD_LIBRARY_PATH", "")
    # the linux makensis looks for its stubs under PREFIX (/usr/local); point it
    # at the distribution that was downloaded beside it
    nsis_home = os.path.dirname(os.path.dirname(makensis))
    env["NSISDIR"] = nsis_home
    r = subprocess.run([makensis, "-V3", "-NOCD", nsi], capture_output=True,
                       text=True, env=env, cwd=nsis_home)
    if r.returncode != 0:
        print(r.stdout[-3000:])
        print(r.stderr[-3000:])
        raise SystemExit("makensis failed")
    print("built:", out, f"{os.path.getsize(out)/1e6:.1f} MB")
    shutil.rmtree(work, ignore_errors=True)
    return out


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "both"
    if which in ("installer", "both"):
        build("installer")
    if which in ("portable", "both"):
        build("portable")
