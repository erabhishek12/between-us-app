/**
 * desktop.ts — the web side of the desktop bridge.
 *
 * The Android shell talks to the app through Capacitor. The desktop shell talks
 * through one small object injected by preload.cjs (`window.betweenUsDesktop`).
 * This module is the single place that turns that object into behaviour the app
 * already understands:
 *
 *   • the Back key / menu  ->  the router's own history
 *   • bu://auth-callback   ->  the same `native:auth` event the APK fires
 *   • the window title     ->  the screen the user is on
 *   • leaving a text field ->  so Backspace deletes a letter, not a screen
 *
 * Nothing here runs unless the shell is actually present, so the website and the
 * APK are untouched by the desktop work.
 */
import type { NavigateFunction } from 'react-router-dom';

type DesktopBridge = {
  isDesktop: boolean;
  platform: string;
  version: string;
  scheme: string;
  goBack: () => Promise<boolean>;
  setRoute: (path: string) => void;
  openExternal: (url: string) => Promise<boolean>;
  notify: (title: string, body: string) => Promise<boolean>;
  onAuthCallback: (handler: (url: string) => void) => () => void;
  onCommand: (handler: (cmd: string) => void) => () => void;
  firstPaint: () => void;
};

export const desktop: DesktopBridge | undefined =
  typeof window !== 'undefined'
    ? (window as unknown as { betweenUsDesktop?: DesktopBridge }).betweenUsDesktop
    : undefined;

export const isDesktop: boolean = Boolean(desktop?.isDesktop);

/** Screen titles, so the window says where you are. Longest prefix wins. */
const TITLES: Array<[string, string]> = [
  ['/game/', 'Playing'],
  ['/games', 'Games'],
  ['/join', 'Join a room'],
  ['/room', 'Your room'],
  ['/chat', 'Chat'],
  ['/notes', 'Notes'],
  ['/memories', 'Memories'],
  ['/progress', 'Progress'],
  ['/settings', 'Settings'],
  ['/profile', 'Profile'],
  ['/tour', 'Welcome'],
  ['/welcome', 'Welcome'],
];

function titleFor(pathname: string): string {
  const hit = TITLES.find(([p]) => pathname === p || pathname.startsWith(p));
  return hit ? hit[1] : 'Home';
}

/**
 * Wire the shell's intent into the router.
 *
 * Called once from NativeBoot; returns a cleanup so a React double-mount in
 * development cannot install the handlers twice (which would make one Back
 * press pop two screens — the exact bug that reads as a broken app).
 */
export function initDesktop(navigate: NavigateFunction): () => void {
  if (!desktop) return () => {};

  const offCommand = desktop.onCommand((cmd) => {
    switch (cmd) {
      case 'back':
        navigate(-1);
        break;
      case 'home':
        navigate('/');
        break;
      case 'room':
        navigate('/room');
        break;
      default:
        break;
    }
  });

  /* Sign-in comes back on betweenus://auth-callback?code=... — the shell hands
     us the URL and we fire the SAME event the APK's deep-link dispatch fires,
     so services/nativeAuth.ts completes the exchange with no special case. */
  const offAuth = desktop.onAuthCallback((url) => {
    window.dispatchEvent(new CustomEvent('native:url', { detail: url }));
    // and the join / invite shape, which the app already routes
    window.dispatchEvent(new CustomEvent('native:navigate', { detail: '/' }));
  });

  /* The shell reports no focus, so the page tells it whether a text field is
     active — that is what stops Backspace from leaving a screen mid-message. */
  const reportFocus = () => {
    const el = document.activeElement as HTMLElement | null;
    const typing =
      !!el &&
      (el.tagName === 'INPUT' ||
        el.tagName === 'TEXTAREA' ||
        el.isContentEditable);
    (desktop as unknown as { setTyping?: (v: boolean) => void }).setTyping?.(typing);
  };
  document.addEventListener('focusin', reportFocus);
  document.addEventListener('focusout', reportFocus);

  /* First paint: the splash can go. Two frames, so what is revealed is a
     painted screen rather than a white flash. */
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      desktop.firstPaint();
      window.dispatchEvent(new CustomEvent('bu:desktop-ready'));
    }),
  );

  return () => {
    offCommand();
    offAuth();
    document.removeEventListener('focusin', reportFocus);
    document.removeEventListener('focusout', reportFocus);
  };
}

/** Keep the shell's mirrored history and window title in step with the router. */
export function syncDesktopRoute(pathname: string): void {
  if (!desktop) return;
  desktop.setRoute(pathname);
  document.title = `${titleFor(pathname)} · Between Us`;
}
