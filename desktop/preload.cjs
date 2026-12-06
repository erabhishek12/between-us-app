/**
 * preload.cjs — the only bridge between the Between Us web app and the desktop
 * shell.
 *
 * Deliberately tiny and deliberately inert: the page gets a handful of
 * functions and two event channels, no Node, no `require`, no filesystem.
 * Everything the shell can do is enumerated here, so the attack surface of a
 * bundled web page is exactly this list.
 */
const { contextBridge, ipcRenderer } = require('electron');

function listen(channel, handler) {
  const wrapped = (_event, payload) => handler(payload);
  ipcRenderer.on(channel, wrapped);
  return () => ipcRenderer.removeListener(channel, wrapped);
}

contextBridge.exposeInMainWorld('betweenUsDesktop', {
  isDesktop: true,
  platform: process.platform,          // 'win32' | 'linux' | 'darwin'
  version: process.env.BU_DESKTOP_VERSION || '1.0.0',
  scheme: 'betweenus',

  /** Back from the app's own history stack. */
  goBack: () => ipcRenderer.invoke('bu:back'),

  /** Ask the shell to remember a route, so Back can walk the same history. */
  setRoute: (path) => ipcRenderer.send('bu:route', String(path || '/')),

  /** Whether a text field has focus — so Backspace edits text, not history. */
  setTyping: (v) => ipcRenderer.send('bu:typing', Boolean(v)),

  /** Open a URL outside the app (Google sign-in, the website, external links). */
  openExternal: (url) => ipcRenderer.invoke('bu:open-external', String(url)),

  /** Native notifications, routed through the shell when the page asks. */
  notify: (title, body) =>
    ipcRenderer.invoke('bu:notify', { title: String(title || ''), body: String(body || '') }),

  /**
   * Sign-in callbacks arrive as a protocol URL, exactly as they do on Android:
   *   betweenus://auth-callback?code=...
   * The shell forwards them here instead of navigating the window.
   */
  onAuthCallback: (handler) => listen('bu:auth-callback', handler),

  /** Menu actions ("Back", "Home", "Room") the shell wants the page to handle. */
  onCommand: (handler) => listen('bu:command', handler),

  /** Fired once the app has painted, so the splash can be torn down. */
  firstPaint: () => ipcRenderer.send('bu:first-paint'),

  /** The window title follows the screen the user is on. */
  setTitle: (t) => ipcRenderer.send('bu:title', String(t || '')),
});
