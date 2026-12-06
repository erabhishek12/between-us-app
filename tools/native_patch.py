#!/usr/bin/env python3
"""
native_patch.py — apply the whole web→native conversion to a pristine checkout.

WHY THIS EXISTS
---------------
The conversion touches ~20 files across CSS, TS, HTML and JSON. Doing that by
hand once is fragile: re-download the project, restore an older branch, or hand
the task to someone else, and the knowledge is gone. So every change lives in
this file as an explicit (file, find, replace) operation.

Properties:
  * IDEMPOTENT — running it twice is a no-op. Each operation checks for its own
    marker first and skips if the change is already present.
  * LINE-ENDING SAFE — CRLF files stay CRLF, LF files stay LF.
  * FAILS LOUDLY — if an anchor is missing it reports the file and the anchor
    instead of silently half-patching.

Usage:
    python3 tools/native_patch.py           # apply
    python3 tools/native_patch.py --check   # report what would change
"""
import io
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECK = '--check' in sys.argv

applied, skipped, failed = [], [], []


def read(path):
    full = os.path.join(ROOT, path)
    with io.open(full, 'r', encoding='utf-8', newline='') as f:
        return f.read()


def write(path, text, crlf):
    full = os.path.join(ROOT, path)
    if crlf:
        text = text.replace('\r\n', '\n').replace('\n', '\r\n')
    with io.open(full, 'w', encoding='utf-8', newline='') as f:
        f.write(text)


def patch(path, find, replace, marker=None, label=''):
    """Apply one textual replacement, exactly once, idempotently."""
    try:
        raw = read(path)
    except IOError:
        failed.append((path, 'file missing', label))
        return
    crlf = '\r\n' in raw
    text = raw.replace('\r\n', '\n')

    marker = marker if marker is not None else replace.strip()[:60]
    if marker and marker in text:
        skipped.append((path, label or marker[:40]))
        return
    if find not in text:
        failed.append((path, 'anchor not found: ' + find.strip().split('\n')[0][:70], label))
        return
    text = text.replace(find, replace, 1)
    if not CHECK:
        write(path, text, crlf)
    applied.append((path, label or marker[:40]))


def write_new(path, content, label=''):
    """Create a file only if it does not exist (never clobber local edits)."""
    full = os.path.join(ROOT, path)
    if os.path.exists(full):
        skipped.append((path, (label or 'new file') + ' (already exists)'))
        return
    if not CHECK:
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with io.open(full, 'w', encoding='utf-8', newline='') as f:
            f.write(content)
    applied.append((path, label or 'new file'))


# =============================================================== 1. index.html
patch(
    'index.html',
    '    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1" />\n'
    '    <meta name="theme-color" content="#FF2D78" />',
    '    <!--\n'
    '      maximum-scale=1 + user-scalable=no: without these a double-tap on a\n'
    '      game tile pinch-zooms the whole app, and a zoomed WebView never quite\n'
    '      recovers its layout. In an APK this is a constraint, not a preference.\n'
    '      viewport-fit=cover is what makes env(safe-area-inset-*) report real\n'
    '      values on notched phones instead of 0.\n'
    '    -->\n'
    '    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no" />\n'
    '    <!-- Must equal --surface-top: splash, status bar and first pixel agree. -->\n'
    '    <meta name="theme-color" content="#FFE9F1" />\n'
    '    <meta name="color-scheme" content="light dark" />\n'
    '    <meta name="mobile-web-app-capable" content="yes" />\n'
    '    <meta name="apple-mobile-web-app-capable" content="yes" />\n'
    '    <meta name="apple-mobile-web-app-status-bar-style" content="default" />',
    marker='user-scalable=no" />',
    label='viewport zoom lock + theme-color #FFE9F1',
)

patch(
    'index.html',
    "          if (m) m.setAttribute('content', dark ? '#1A1017' : '#FF2D78');",
    "          // Kept identical to --surface-top in tokens.css. A mismatch here\n"
    "          // is the classic one-pixel colour seam under the status bar.\n"
    "          if (m) m.setAttribute('content', dark ? '#1A1017' : '#FFE9F1');",
    marker="dark ? '#1A1017' : '#FFE9F1'",
    label='pre-paint theme colour matches token',
)

# ============================================================== 2. tokens.css
patch(
    'src/styles/tokens.css',
    '  --safe-top: env(safe-area-inset-top, 0px);\n'
    '  --safe-bottom: env(safe-area-inset-bottom, 0px);\n',
    '  --safe-top: env(safe-area-inset-top, 0px);\n'
    '  --safe-bottom: env(safe-area-inset-bottom, 0px);\n'
    '\n'
    '  /*\n'
    '   * --surface-top is the FLAT colour of the top of --screen-bg.\n'
    '   *\n'
    '   * --screen-bg is a gradient and the Android status bar cannot render one.\n'
    '   * The status bar, the window background and the splash screen must all be\n'
    '   * one solid colour, so each uses the gradient\'s own first stop. If these\n'
    '   * ever drift apart you get a seam under the status bar — criterion #2.\n'
    '   */\n'
    '  --surface-top: #FFE9F1;\n'
    '  --surface-bottom: #FFF9FB;\n',
    marker='--surface-top: #FFE9F1;',
    label='--surface-top light',
)

patch(
    'src/styles/tokens.css',
    '  --screen-bg: linear-gradient(180deg, #1A1017 0%, #211621 45%, #1D131C 100%);',
    '  --screen-bg: linear-gradient(180deg, #1A1017 0%, #211621 45%, #1D131C 100%);\n'
    '  --surface-top: #1A1017;\n'
    '  --surface-bottom: #1D131C;',
    marker='--surface-top: #1A1017;',
    label='--surface-top dark',
)

# ================================================================ 3. base.css
patch(
    'src/styles/base.css',
    '  background: var(--screen-bg);\n  background-attachment: fixed;\n',
    '  background: var(--screen-bg);\n'
    '  /*\n'
    '   * background-attachment: fixed forces a full-viewport repaint on every\n'
    '   * scroll frame in the Android WebView — a constant tax on a mid-range\n'
    '   * phone. The gradient already sits on a fixed z-index:-1 layer, so on\n'
    '   * touch we simply drop it.\n'
    '   */\n',
    marker='forces a full-viewport repaint',
    label='drop background-attachment on touch',
)

patch(
    'src/styles/base.css',
    '  overscroll-behavior-y: none;\n}\n',
    '  overscroll-behavior-y: none;\n}\n\n'
    '@media (hover: hover) and (pointer: fine) {\n'
    '  body { background-attachment: fixed; }\n'
    '}\n',
    marker='body { background-attachment: fixed; }',
    label='guarded desktop background-attachment',
)

patch(
    'src/styles/base.css',
    '  min-height: 100svh;\n  font-family: var(--font-body);',
    '  min-height: 100vh; /* fallback for WebViews without svh */\n'
    '  min-height: 100svh;\n  font-family: var(--font-body);',
    marker='fallback for WebViews without svh',
    label='body svh fallback',
)

patch(
    'src/styles/base.css',
    '#root { min-height: 100svh; isolation: isolate; }',
    '#root { min-height: 100vh; min-height: 100svh; isolation: isolate; }',
    marker='#root { min-height: 100vh; min-height: 100svh;',
    label='#root svh fallback',
)

patch(
    'src/styles/base.css',
    '  height: 100svh;\n  height: 100dvh;\n',
    '  height: 100vh;   /* oldest WebViews */\n  height: 100svh;\n  height: 100dvh;\n',
    marker='height: 100vh;   /* oldest WebViews */',
    label='no-scroll-root vh fallback',
)

NATIVE_CSS = '''
/* --------------------------------------------------------- native shell */

/*
 * Capacitor only (the class is set by src/native.ts before React mounts).
 *
 * 1. touch-action: manipulation removes the double-tap-zoom gesture that
 *    survives maximum-scale on a few OEM WebView builds.
 * 2. Text inflation stays off, or Android reflows type and every layout
 *    measured at design time goes wrong.
 * 3. Nothing is draggable; a long-press must never start a link/image drag.
 */
.is-native {
  touch-action: manipulation;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}
.is-native * { -webkit-user-drag: none; }
.is-native img { -webkit-touch-callout: none; }

/* System-bar colour and the WebView's own background must be one colour. */
.is-native,
.is-native body { background-color: var(--surface-top); }

/* No native scrollbar ring on the app shell. */
.is-native ::-webkit-scrollbar { width: 0; height: 0; }
'''
patch(
    'src/styles/base.css',
    '/* ------------------------------------------------------- selection policy */',
    NATIVE_CSS.strip() + '\n\n/* ------------------------------------------------------- selection policy */',
    marker='.is-native',
    label='append .is-native shell rules',
)

# --------------------------------------- 4. remaining svh/dvh fallback sites
for path, find, marker in [
    ('src/screens/Room.module.css', '  min-height: 100svh;', 'min-height: 100vh;'),
    ('src/screens/Welcome.module.css', '  min-height: 100svh;', 'min-height: 100vh;'),
    ('src/screens/SignIn.module.css', '  min-height: 100svh;', 'min-height: 100vh;'),
    ('src/app/Shell.module.css', '  min-height: 100svh;', 'min-height: 100vh;'),
    ('src/app/App.module.css', '  min-height: 100svh;', 'min-height: 100vh;'),
    ('src/screens/Tour.module.css', '  min-height: 100dvh;', 'min-height: 100vh;'),
]:
    patch(
        path,
        find,
        marker + '\n' + find,
        marker=marker,
        label='vh fallback',
    )

patch(
    'src/screens/Chat.module.css',
    '  height: calc(100dvh - var(--hud-height) - var(--tabbar-height) - var(--safe-bottom));',
    '  height: calc(100vh - var(--hud-height) - var(--tabbar-height) - var(--safe-bottom));\n'
    '  height: calc(100dvh - var(--hud-height) - var(--tabbar-height) - var(--safe-bottom));',
    marker='height: calc(100vh - var(--hud-height)',
    label='chat dvh fallback',
)

# ================================================================ 5. theme.ts
patch(
    'src/services/theme.ts',
    "  const meta = document.querySelector('meta[name=\"theme-color\"]');\n"
    "  if (meta) meta.setAttribute('content', r === 'dark' ? '#1A1017' : '#FF2D78');",
    "  const meta = document.querySelector('meta[name=\"theme-color\"]');\n"
    "  // --surface-top is the flat colour of the top of the app gradient, which is\n"
    "  // what the Android status bar is painted with. Reading the token (instead of\n"
    "  // hard-coding a pink) keeps bar and app seamless in BOTH themes.\n"
    "  const surfaceTop =\n"
    "    getComputedStyle(document.documentElement)\n"
    "      .getPropertyValue('--surface-top')\n"
    "      .trim() || (r === 'dark' ? '#1A1017' : '#FFE9F1');\n"
    "  if (meta) meta.setAttribute('content', surfaceTop);",
    marker='surfaceTop',
    label='read --surface-top for theme-color',
)

# ============================================================== 6. chat.ts buzz
patch(
    'src/services/chat.ts',
    'export function buzz(pattern: number | number[]) {\n'
    '  try {\n'
    "    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {\n"
    '      navigator.vibrate(pattern);\n'
    '    }\n'
    "  } catch { /* unsupported; the visual nudge still lands */ }\n"
    '}',
    'export function buzz(pattern: number | number[]) {\n'
    '  // One funnel for every buzz in the app. On Android this goes through the OS\n'
    '  // haptics engine (which respects the system haptic setting and the in-app\n'
    '  // toggle); on the web it is exactly what it always was.\n'
    '  vibrateNative(pattern);\n'
    '}',
    marker='vibrateNative(pattern);',
    label='buzz -> native haptics',
)

patch(
    'src/services/chat.ts',
    "import { create } from 'zustand';",
    "import { create } from 'zustand';\nimport { vibrate as vibrateNative } from '@/native';",
    marker="from '@/native'",
    label='import native vibrate',
)

# ============================================== 7. direct vibration call sites
for path, find, replace, label in [
    ('src/components/ReactionTray.tsx', 'navigator.vibrate?.(10);', 'vibrate(10);', 'reaction haptic'),
    ('src/games/_shared/useGameChannel.ts', 'navigator.vibrate?.(12);', 'vibrate(12);', 'channel haptic'),
    ('src/games/_shared/GameSocial.tsx', 'navigator.vibrate?.(10);', 'vibrate(10);', 'social haptic'),
    ('src/games/catch-the-feels/CatchTheFeelsGame.tsx',
     'navigator.vibrate?.([70, 50, 120]);', 'vibrate([70, 50, 120]);', 'catch haptic'),
    ('src/screens/GameHost.tsx',
     '        tap: () => navigator.vibrate?.(10),\n        impact: () => navigator.vibrate?.(24),',
     '        tap: () => tap(),\n        impact: () => impact(),',
     'gamehost haptics'),
]:
    patch(path, find, replace, marker='vibrate(', label=label)

# ==================================== 8. back-button layer wiring (criterion 4)
BACK_EDITORS = [
    ('src/screens/GameHost.tsx',
     '  const [showGuide, setShowGuide] = useState(() => !storage.get(guideKey, false));',
     '  const [showGuide, setShowGuide] = useState(() => !storage.get(guideKey, false));\n'
     '  // Back closes the how-to-play sheet first; only then does it leave the game.\n'
     '  useBackLayer(showGuide, () => setShowGuide(false));',
     'GameHost guide sheet'),
    ('src/components/ChatImage.tsx',
     '  const [full, setFull] = useState(false);',
     '  const [full, setFull] = useState(false);\n'
     '  // Android back closes the lightbox instead of leaving the chat.\n'
     '  useBackLayer(full, () => setFull(false));',
     'ChatImage lightbox'),
    ('src/components/ProfilePrompt.tsx',
     '  const [open, setOpen] = useState(false);',
     '  const [open, setOpen] = useState(false);\n'
     '  useBackLayer(open, () => setOpen(false));',
     'ProfilePrompt sheet'),
    ('src/components/MusicPlayer.tsx',
     '  const [open, setOpen] = useState(false);',
     '  const [open, setOpen] = useState(false);\n'
     '  useBackLayer(open, () => setOpen(false));',
     'MusicPlayer panel'),
    ('src/screens/Memories.tsx',
     '  const [open, setOpen] = useState(false);',
     '  const [open, setOpen] = useState(false);\n'
     '  useBackLayer(open, () => setOpen(false));',
     'Memories composer'),
    ('src/screens/Notes.tsx',
     '  const [open, setOpen] = useState<Note | null>(null);',
     '  const [open, setOpen] = useState<Note | null>(null);\n'
     '  useBackLayer(open !== null, () => setOpen(null));',
     'Notes reader'),
]

for path, find, replace, label in BACK_EDITORS:
    patch(path, find, replace, marker='useBackLayer(', label=label)

# one import line per file, added after the last existing import
for path in {p for p, *_ in BACK_EDITORS} | {'src/screens/GameHost.tsx'}:
    raw = read(path).replace('\r\n', '\n')
    if "from '@/native'" in raw:
        skipped.append((path, 'native import (already present)'))
        continue
    lines = raw.split('\n')
    last = max(i for i, l in enumerate(lines) if l.startswith('import '))
    if 'GameHost' in path:
        lines.insert(last + 1, "import { tap, impact, useBackLayer } from '@/native';")
    else:
        lines.insert(last + 1, "import { useBackLayer } from '@/native';")
    if not CHECK:
        write(path, '\n'.join(lines), '\r\n' in read(path))
    applied.append((path, 'add native import'))

# =========================================================== 9. vite.config.ts
patch(
    'vite.config.ts',
    "import path from 'node:path';",
    "import fs from 'node:fs';\nimport path from 'node:path';",
    marker="import fs from 'node:fs';",
    label='import fs',
)

patch(
    'vite.config.ts',
    'const _dir = path.dirname(fileURLToPath(import.meta.url));',
    'const _dir = path.dirname(fileURLToPath(import.meta.url));\n'
    '\n'
    '/**\n'
    ' * Are we building the APK/AAB rather than the website?\n'
    ' *\n'
    ' * Signalled by a FILE, not an environment variable: `CAP_BUILD=1 vite build`\n'
    ' * does not work in cmd.exe or PowerShell, which is where much of this project\n'
    ' * is built. `npm run build:native` creates .capacitor-build, plain\n'
    ' * `npm run build` removes it, and either way the truth is on disk.\n'
    ' */\n'
    "const isNativeBuild = fs.existsSync(path.join(_dir, '.capacitor-build'));",
    marker='isNativeBuild',
    label='isNativeBuild flag',
)

patch(
    'vite.config.ts',
    "      registerType: 'prompt',",
    "      registerType: 'prompt',\n"
    '      /**\n'
    '       * NO SERVICE WORKER IN THE APK.\n'
    '       *\n'
    '       * A packaged APK is immutable: the assets inside it ARE the current\n'
    '       * build. A service worker on top can only do harm — it keeps serving the\n'
    '       * previous generation after an app update, and because the update check\n'
    '       * runs against that same stale cache it shows a permanent "new version"\n'
    '       * card that no reload can clear.\n'
    '       *\n'
    '       * injectRegister:null stops the registration snippet being emitted. The\n'
    '       * plugin still generates sw.js, so the website/PWA build is unchanged.\n'
    '       */\n'
    '      injectRegister: isNativeBuild ? null : \'auto\',',
    marker='injectRegister:',
    label='disable SW in native build',
)

print('native_patch.py: %d applied, %d skipped, %d FAILED' % (len(applied), len(skipped), len(failed)))
for p, l in applied:
    print('  + %-46s %s' % (p, l))
for p, l in skipped:
    print('  = %-46s %s' % (p, l))
for p, l, lab in failed:
    print('  ! %-46s %s :: %s' % (p, lab, l))
sys.exit(1 if failed else 0)
