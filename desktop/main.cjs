/**
 * main.cjs — the Between Us desktop shell.
 *
 * What this file is FOR, in order of importance:
 *
 *  1. Load the real app. Not a web wrapper around a URL: the build is inside
 *     the package (`app/`), so the app opens with no network, at disk speed.
 *  2. Keep the sign-in round trip working. Google refuses OAuth inside an
 *     embedded browser, so an external browser is opened and the callback comes
 *     back on the `betweenus://` protocol — the same shape the APK uses.
 *  3. Make the desktop feel native: one window, remembered geometry, a real
 *     menu, a back button that walks the app's own history, links that open in
 *     the system browser instead of hijacking the shell.
 *
 * Security posture: contextIsolation on, nodeIntegration off, sandbox on, no
 * remote content in the app window, and every navigation or new-window attempt
 * is checked against a single allow-list before anything happens.
 */
const {
  app, BrowserWindow, Menu, ipcMain, shell, nativeImage, dialog, Notification,
} = require('electron');
const path = require('path');
const fs = require('fs');

const DEV_URL = process.env.BU_DEV_URL || '';        // optional live-reload during development
const APP_DIR = path.join(__dirname, 'app');
const SCHEME = 'betweenus';
const ORIGIN = 'bu://app';                            // the app's own origin

/* -------------------------------------------------------------- single instance */
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

/* ------------------------------------------------------------------ deep links */
// Registered before `ready`; in dev the executable is Electron itself, so the
// protocol is only claimed by a packaged build.
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient(SCHEME, process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient(SCHEME);
}

// A privileged scheme MUST be registered before `ready`. Serving the app from
// bu://app (rather than file://) gives the page a real origin, which is what
// localStorage, IndexedDB and Supabase's session storage all require.
require('electron').protocol.registerSchemesAsPrivileged([{
  scheme: 'bu',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
}]);

let win = null;
let splash = null;
let pendingUrl = null;
let typingFlag = false;      // the page reports focus in a field, so Backspace
                             // deletes a letter instead of leaving the screen

/* ------------------------------------------------------------------ window */
const DEFAULT_SIZE = { width: 1280, height: 900 };

function statePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadState() {
  try {
    const raw = JSON.parse(fs.readFileSync(statePath(), 'utf8'));
    if (raw && Number.isFinite(raw.width) && Number.isFinite(raw.height)) return raw;
  } catch {
    /* first run */
  }
  return null;
}

function saveState() {
  if (!win || win.isDestroyed() || win.isMinimized() || win.isFullScreen()) return;
  const b = win.getNormalBounds();
  try {
    fs.writeFileSync(statePath(), JSON.stringify({ ...b, maximized: win.isMaximized() }));
  } catch {
    /* a lost window size is not worth an error dialog */
  }
}

function createSplash() {
  splash = new BrowserWindow({
    width: 520,
    height: 320,
    frame: false,
    backgroundColor: '#170E13',
    resizable: false,
    show: true,
    center: true,
    skipTaskbar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  splash.loadFile(path.join(__dirname, 'splash.html'));
  splash.on('closed', () => { splash = null; });
}

function closeSplash() {
  if (splash && !splash.isDestroyed()) splash.destroy();
  splash = null;
}

function isTypingInPage() {
  return typingFlag;
}

function createWindow() {
  const saved = loadState();
  win = new BrowserWindow({
    width: (saved && saved.width) || DEFAULT_SIZE.width,
    height: (saved && saved.height) || DEFAULT_SIZE.height,
    x: saved ? saved.x : undefined,
    y: saved ? saved.y : undefined,
    minWidth: 900,
    minHeight: 680,
    show: false,
    backgroundColor: '#FFF5F8',
    title: 'Between Us',
    icon: nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png')),
    autoHideMenuBar: process.platform !== 'darwin',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
      additionalArguments: [`--bu-desktop-version=${app.getVersion()}`],
    },
  });
  if (saved && saved.maximized) win.maximize();

  /* The desktop layer: hover, width, focus. A separate stylesheet so it can be
     reviewed on its own, inserted as early as the document allows so the first
     paint is already the desktop layout. */
  const cssPath = path.join(__dirname, 'desktop.css');
  const desktopCss = (!DEV_URL && fs.existsSync(cssPath))
    ? fs.readFileSync(cssPath, 'utf8') : '';
  if (desktopCss) {
    win.webContents.on('dom-ready', () => {
      win.webContents.insertCSS(desktopCss).catch(() => {});
    });
  }

  if (DEV_URL) {
    win.loadURL(DEV_URL);
  } else {
    win.loadURL(`${ORIGIN}/index.html`);
  }

  win.once('ready-to-show', () => {
    win.show();
    setTimeout(closeSplash, 120);
    if (pendingUrl) {
      const url = pendingUrl;
      pendingUrl = null;
      setTimeout(() => win.webContents.send('bu:auth-callback', url), 800);
    }
  });

  win.on('close', saveState);
  win.on('closed', () => { win = null; });

  /* ── navigation fences ────────────────────────────────────────────────────
   * Anything that is not our own app origin opens in the system browser.
   * This is what makes an in-app link behave like a desktop app instead of
   * trapping the user inside the shell with no back button.
   */
  const isInternal = (url) => url.startsWith(`${ORIGIN}/`) || (DEV_URL && url.startsWith(DEV_URL));

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternal(url)) return { action: 'allow' };
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (isInternal(url)) return;
    event.preventDefault();
    if (/^https?:/i.test(url)) void shell.openExternal(url);
  });

  /* ── the back button ──────────────────────────────────────────────────────
   * Windows/Linux: Alt+Left or Backspace. macOS: ⌘[ and the mouse back button.
   * The page decides what "back" means; the shell only relays the intent.
   */
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const altLeft = input.alt && input.key === 'ArrowLeft';
    const cmdBracket = process.platform === 'darwin' && input.meta && input.key === '[';
    const backspace = !input.control && !input.meta && input.key === 'Backspace'
      && !input.shift && !isTypingInPage();
    if (altLeft || cmdBracket || backspace) {
      event.preventDefault();
      win.webContents.send('bu:command', 'back');
    }
    if (input.control && input.key.toLowerCase() === 'r') {
      event.preventDefault();
      win.webContents.reload();
    }
  });

  win.on('app-command', (_e, cmd) => {
    if (cmd === 'browser-backward') win.webContents.send('bu:command', 'back');
  });
}

/* ------------------------------------------------------------------ menu */
function sendCommand(cmd) {
  if (win && !win.isDestroyed()) win.webContents.send('bu:command', cmd);
}

function toggleFullScreen() {
  if (win && !win.isDestroyed()) win.setFullScreen(!win.isFullScreen());
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'Home', accelerator: 'CmdOrCtrl+H', click: () => sendCommand('home') },
        { label: 'My Room', accelerator: 'CmdOrCtrl+Shift+R', click: () => sendCommand('room') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit', label: 'Quit Between Us' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { label: 'Big screen mode', accelerator: 'F11', click: () => toggleFullScreen() },
        { type: 'separator' },
        { role: 'toggleDevTools', visible: Boolean(DEV_URL) },
      ],
    },
    {
      label: 'Help',
      submenu: [
        { label: 'Open the website', click: () => void shell.openExternal('https://beetween-us.netlify.app/') },
        { label: 'Message the maker', click: () => void shell.openExternal('https://wa.me/919546983729') },
        {
          label: 'Sign in (link your partner)',
          click: () => { if (win && !win.isDestroyed()) win.loadURL(`${ORIGIN}/index.html?signin=1`); },
        },
        { type: 'separator' },
        {
          label: 'About Between Us',
          click: () => {
            dialog.showMessageBox(win, {
              type: 'info',
              title: 'Between Us',
              message: `Between Us ${app.getVersion()}`,
              detail: 'Games, notes and moments for two.\n\n'
                + 'Made by Abhishek Kumar, Bihar.\n'
                + 'Free. No ads. No analytics.\n\n'
                + `Electron ${process.versions.electron} · Chromium ${process.versions.chrome}`,
              buttons: ['Nice'],
            });
          },
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ------------------------------------------------------------------ IPC */
ipcMain.handle('bu:back', () => {
  if (!win || win.isDestroyed()) return false;
  win.webContents.send('bu:command', 'back');
  return true;
});

ipcMain.on('bu:route', () => { /* the page's route, mirrored in the title below */ });

ipcMain.on('bu:title', (_e, t) => {
  if (win && !win.isDestroyed()) win.setTitle(t ? `${t} · Between Us` : 'Between Us');
});

ipcMain.handle('bu:open-external', async (_e, url) => {
  if (!/^https?:/i.test(url)) return false;      // never hand arbitrary schemes to the OS
  await shell.openExternal(url);
  return true;
});

ipcMain.handle('bu:notify', (_e, { title, body }) => {
  if (!win || win.isDestroyed()) return false;
  if (win.isFocused()) return false;             // don't buzz the window you're looking at
  const n = new Notification({
    title: title || 'Between Us',
    body: body || '',
    silent: false,
  });
  n.on('click', () => { win.show(); win.focus(); });
  n.show();
  return true;
});

ipcMain.on('bu:first-paint', () => closeSplash());
ipcMain.on('bu:typing', (_e, v) => { typingFlag = Boolean(v); });

/* ------------------------------------------------------------------ lifecycle */
function deliverAuth(url) {
  if (!url || !url.startsWith(`${SCHEME}://`)) return;
  if (win && !win.isDestroyed()) {
    win.webContents.send('bu:auth-callback', url);
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  } else {
    pendingUrl = url;
  }
}

app.on('second-instance', (_e, argv) => {
  const deep = argv.find((a) => a.startsWith(`${SCHEME}://`));
  if (deep) deliverAuth(deep);
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});

// macOS delivers protocol URLs through open-url; Windows/Linux through argv.
app.on('open-url', (event, url) => { event.preventDefault(); deliverAuth(url); });

app.whenReady().then(() => {
  const { protocol, net } = require('electron');
  protocol.handle('bu', (request) => {
    const url = new URL(request.url);
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const filePath = path.join(APP_DIR, rel);
    // never escape the app directory
    if (!path.resolve(filePath).startsWith(path.resolve(APP_DIR))) {
      return new Response('Not found', { status: 404 });
    }
    if (!fs.existsSync(filePath)) {
      // SPA fallback: unknown routes resolve to the shell, exactly like a host
      return net.fetch(`file://${path.join(APP_DIR, 'index.html')}`);
    }
    return net.fetch(`file://${filePath}`);
  });

  createSplash();
  createWindow();
  buildMenu();

  const deep = process.argv.find((a) => a.startsWith(`${SCHEME}://`));
  if (deep) pendingUrl = deep;

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

process.on('uncaughtException', (err) => {
  // A crash dialog beats a silent disappearance, which reads as a virus.
  dialog.showErrorBox('Between Us hit an error', String(err && err.stack ? err.stack : err));
});

module.exports = { deliverAuth };
