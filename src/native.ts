/**
 * native.ts — the single bridge between the web app and the Android shell.
 *
 * Rules this file follows, deliberately:
 *
 *  1. NOTHING here is imported at module scope. Capacitor's plugin packages
 *     are ~40 KB of JS that a browser visitor must never download. Every
 *     plugin is a dynamic import inside a function, and every exported helper
 *     is a no-op object when `isNative` is false.
 *
 *  2. Every call is wrapped. A missing plugin (an old APK, a stripped build,
 *     a permission the user refused) must degrade to "the web way" or to
 *     nothing at all — never to an unhandled rejection in the middle of a
 *     game round.
 *
 *  3. The system bars are driven from the SAME token the app paints with
 *     (--surface-top). One source of colour = no seam under the status bar.
 */

import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

/**
 * DESKTOP IS A FIRST-CLASS SHELL TOO.
 *
 * The Electron shell answers the same three questions the Android shell does
 * (back button, sign-in round trip, notifications) but over a small bridge of
 * its own: `window.betweenUsDesktop`, injected by preload.cjs. Everything
 * below that is written in terms of `isNative` therefore keeps working — the
 * back button, the OAuth round trip, the system bars — instead of the app
 * silently treating a desktop install like a web page.
 */
export const isDesktop: boolean =
  typeof window !== 'undefined' &&
  Boolean((window as unknown as { betweenUsDesktop?: { isDesktop?: boolean } })
    .betweenUsDesktop?.isDesktop);

export const isNative: boolean = isDesktop ||
  (typeof window !== 'undefined' && Capacitor.isNativePlatform());

/** 'android' | 'ios' | 'web' */
export const platform: string = isDesktop
  ? 'desktop'
  : (typeof window !== 'undefined' ? Capacitor.getPlatform() : 'web');

/* ------------------------------------------------------------------ types */

type Router = {
  back(): void;
  push(path: string, state?: unknown): void;
  replace(path: string, state?: unknown): void;
  canGoBack?: () => boolean;
};
type RouterLike = {
  back(): void;
  push?: (path: string, state?: unknown) => void;
  replace?: (path: string, state?: unknown) => void;
};

/* ------------------------------------------------------------- state --- */

/** Set once, before first paint, so CSS can key off `.is-native`. */
function markDocument() {
  const el = document.documentElement;
  el.classList.add('is-native');
  el.dataset['platform'] = platform;
  document
    .querySelector('meta[name="viewport"]')
    ?.setAttribute(
      'content',
      'width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no'
    );
}

/**
 * The custom scheme declared in AndroidManifest.xml.
 *
 * Kept in one place because it appears in four others that cannot import
 * from here — the manifest, the Supabase dashboard allow-list, the README,
 * and BUILD-NOTES.md — and a scheme that disagrees with itself is a login
 * that silently fails with no error anywhere.
 */
export const APP_SCHEME = 'betweenus';
export const AUTH_CALLBACK_URL = `${APP_SCHEME}://auth-callback`;

/**
 * Open an OAuth sign-in page in a Custom Tab.
 *
 * Google blocks OAuth inside embedded WebViews (disallowed_useragent), so the
 * hosted authorize URL must be opened in a real browser surface. The flow
 * completes at AUTH_CALLBACK_URL and comes back through the deep-link
 * listener that initNative() already installed.
 */
export async function openAuthUrl(url: string): Promise<boolean> {
  if (!isNative) {
    window.location.href = url;
    return true;
  }
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url, presentationStyle: 'popover' });
    return true;
  } catch {
    return false;
  }
}

/** Close the Custom Tab once the callback has been handled. */
export async function closeAuthTab(): Promise<void> {
  if (!isNative) return;
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.close();
  } catch {
    /* nothing open */
  }
}

/* -------------------------------------------------------- back handling */

/**
 * A stack of "close this top layer" callbacks.
 *
 * Android's back gesture fires while the WebView is still the foreground
 * surface, so a sheet that only listens for a backdrop tap will exit the app
 * instead of closing. Anything that covers the screen registers here on mount
 * and unregisters on unmount; the back handler asks the top-most one first.
 */
const layers: Array<{ id: number; close: () => void }> = [];
let nextLayerId = 1;

export function pushLayer(close: () => void): () => void {
  const id = nextLayerId++;
  layers.push({ id, close });
  return () => {
    const i = layers.findIndex((l) => l.id === id);
    if (i >= 0) layers.splice(i, 1);
  };
}

/**
 * React hook wrapper — `useBackLayer(open, onClose)`.
 *
 * Call it from any component that can cover the screen (sheet, modal, lightbox,
 * full-screen player). While `open` is true, the hardware/gesture back closes
 * that layer instead of navigating away from the page — or out of the app.
 */
export function useBackLayer(open: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!isNative || !open) return undefined;
    return pushLayer(onClose);
  }, [open, onClose]);
}

/** Close the top-most open layer. Returns false when there was nothing to close. */
export function closeTopLayer(): boolean {
  const top = layers[layers.length - 1];
  if (!top) return false;
  top.close();
  return true;
}

/* ------------------------------------------------------- system bars --- */

/** The exact colour the app paints at the top of the screen, resolved live. */
function readSurfaceTop(): { color: string; dark: boolean } {
  const cs = getComputedStyle(document.documentElement);
  const raw = cs.getPropertyValue('--surface-top').trim();
  const color = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)
    ? raw
    : cs.getPropertyValue('--pink-50').trim() || '#FFF3F7';
  const dark =
    document.documentElement.dataset['theme'] === 'dark' ||
    (!document.documentElement.dataset['theme'] &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches === true);
  return { color, dark };
}

/**
 * Match the status bar and navigation bar to the live app surface.
 *
 * Called on boot, on every theme change, and on every resume (a user can flip
 * dark mode in system settings while the app is backgrounded). Nothing here
 * throws if the plugin is absent.
 */
export async function syncSystemBars(): Promise<void> {
  if (!isNative) return;
  const { color, dark } = readSurfaceTop();
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    // overlay:false is what makes the WebView start BELOW the status bar, so
    // env(safe-area-inset-top) is 0 and the layout is predictable. In
    // edge-to-edge mode Android 15 still draws the bar's colour from here.
    await StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
    await StatusBar.setBackgroundColor({ color }).catch(() => undefined);
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(
      () => undefined
    );
  } catch {
    /* plugin missing — the native theme in styles.xml still applies */
  }
  // The navigation bar has no Capacitor API on Android in v7; styles.xml +
  // values-night handle it. Mirror the theme choice to the WebView itself so
  // the system draws form controls in the right scheme.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', color);
}

/* ----------------------------------------------------------- haptics --- */

let hapticsEnabled = true;
/** User setting hook — Settings screen calls this. */
export function setHapticsEnabled(on: boolean): void {
  hapticsEnabled = on;
}
export function hapticsAllowed(): boolean {
  return hapticsEnabled && isNative;
}

/** Light tick for a tap on a tab, toggle or primary button (≤ 10 ms). */
export function tap(): void {
  if (!hapticsAllowed()) return;
  void (async () => {
    try {
      const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      /* no haptics motor, or permission — silence is correct */
    }
  })();
}

/** Heavier confirmation: win, send, match. */
export function impact(): void {
  if (!hapticsAllowed()) return;
  void (async () => {
    try {
      const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
      await Haptics.impact({ style: ImpactStyle.Medium });
    } catch {
      /* ignore */
    }
  })();
}

/** Patterned buzz used by games that already call navigator.vibrate([70,50,120]). */
export function vibrate(pattern: number | number[] = 10): void {
  if (hapticsAllowed()) {
    void (async () => {
      try {
        const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
        if (Array.isArray(pattern)) {
          // Capacitor exposes impact/notification, not raw patterns. A short
          // double impact is the closest honest equivalent.
          await Haptics.impact({ style: ImpactStyle.Medium });
          await new Promise((r) => setTimeout(r, 60));
          await Haptics.impact({ style: ImpactStyle.Heavy });
        } else {
          await Haptics.impact({
            style: pattern >= 20 ? ImpactStyle.Medium : ImpactStyle.Light,
          });
        }
        return;
      } catch {
        /* fall through to the web API */
      }
    })();
  }
  // Web/native fallback: the existing behaviour, unchanged.
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* ignore */
  }
}

/* ---------------------------------------------------------- clipboard --- */

/**
 * Copy text. Native uses the OS clipboard (reliable in a WebView, and it is
 * the only path that works when the app is backgrounded mid-copy); web keeps
 * the existing battle-tested fallback in services/clipboard.ts.
 */
export async function copyText(text: string): Promise<boolean> {
  if (!isNative) return false;
  try {
    const { Clipboard } = await import('@capacitor/clipboard');
    await Clipboard.write({ string: text });
    return true;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------- files --- */

/**
 * Save a text file and offer it to the user.
 *
 * `<a download>` is a no-op in a WebView — the export button on the Progress
 * screen silently did nothing. On Android 11+ writing our own file to
 * Documents needs no permission (scoped storage); only API ≤ 29 does, and the
 * manifest declares that with maxSdkVersion="29".
 */
export async function saveTextFile(
  filename: string,
  contents: string,
  /** Informational: Android derives the MIME type from the file extension. */
  _mime = 'text/plain'
): Promise<{ ok: boolean; uri?: string; reason?: string }> {
  if (!isNative) return { ok: false, reason: 'web' };
  try {
    const { Filesystem, Directory, Encoding } = await import(
      '@capacitor/filesystem'
    );
    const res = await Filesystem.writeFile({
      path: filename,
      data: contents,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { ok: true, uri: res.uri };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'write failed' };
  }
}

/**
 * Save binary data (base64) — used by the chat photo "save" button, where a
 * photo is the only copy the user will ever have (server deletes after 7 days).
 */
export async function saveBinaryFile(
  filename: string,
  base64Data: string,
  /** Kept for call-site readability; the extension on `filename` is what
   *  Android actually uses to pick a viewer. */
  _mime = 'application/octet-stream'
): Promise<{ ok: boolean; uri?: string; reason?: string }> {
  if (!isNative) return { ok: false, reason: 'web' };
  try {
    const { Filesystem, Directory } = await import('@capacitor/filesystem');
    // Strip a data: URL prefix if the caller passed one.
    const clean = base64Data.replace(/^data:[^;]+;base64,/, '');
    const res = await Filesystem.writeFile({
      path: filename,
      data: clean,
      directory: Directory.Documents,
      recursive: true,
    });
    return { ok: true, uri: res.uri };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'write failed' };
  }
}

/**
 * Share a file that we already wrote to disk.
 *
 * Real bug from the source build: some receivers drop EXTRA_TEXT when a file
 * stream is attached, so the caption arrives and the photo does not — or the
 * other way round. We always pass text AND url, and the caller keeps the
 * clipboard fallback.
 */
export async function shareFile(
  fileUri: string,
  opts: { title?: string; text?: string; url?: string; dialogTitle?: string } = {}
): Promise<boolean> {
  if (!isNative) return false;
  try {
    const { Share } = await import('@capacitor/share');
    await Share.share({
      title: opts.title ?? 'Between Us',
      text: opts.text ?? '',
      url: fileUri,
      dialogTitle: opts.dialogTitle ?? 'Share',
    });
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------ browser --- */

/**
 * Open an external link in a Custom Tab.
 *
 * `window.open(url,'_blank')` in a Capacitor WebView either does nothing or
 * traps the user in a chrome-less dead end with no back button. A Custom Tab
 * is a real browser surface with a real close affordance.
 */
export async function openExternal(url: string): Promise<void> {
  if (!url) return;
  if (!isNative) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url, presentationStyle: 'popover' });
  } catch {
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      /* ignore */
    }
  }
}

/* ------------------------------------------------------- notifications --- */

/** Ask for notification permission once, lazily, the first time it matters. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isNative) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const cur = await LocalNotifications.checkPermissions();
    if (cur.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

export type LocalNotice = {
  id: number;
  title: string;
  body: string;
  /** Fire at this epoch ms. Omit to fire now. */
  at?: number;
};

/** Schedule (or immediately show) a local notification. */
export async function notify(notice: LocalNotice): Promise<boolean> {
  if (!isNative) return false;
  try {
    if (!(await ensureNotificationPermission())) return false;
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.schedule({
      notifications: [
        {
          id: notice.id,
          title: notice.title,
          body: notice.body,
          ...(notice.at ? { schedule: { at: new Date(notice.at) } } : {}),
          smallIcon: 'ic_stat_icon',
          iconColor: '#FF2D78',
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------- resume --- */

type ResumeHook = () => void;
const resumeHooks = new Set<ResumeHook>();

/** Register work to redo when the app comes back to the foreground. */
export function onResume(fn: ResumeHook): () => void {
  resumeHooks.add(fn);
  return () => resumeHooks.delete(fn);
}

/* --------------------------------------------------------------- boot --- */

export type InitNativeOptions = {
  router: RouterLike;
  /** Called before Capacitor hides the splash. Return a promise that resolves
   *  once the first real frame is painted. */
  onFirstPaint?: () => Promise<void> | void;
};

/**
 * Boot the native shell.
 *
 * Order matters and is the whole trick:
 *   1. mark <html> so CSS switches to the app shell
 *   2. sync system bars to the token colour  → splash, bars and app agree
 *   3. paint the first real frame
 *   4. only THEN hide the splash  → no white flash, no half-built screen
 */
export async function initNative(opts: InitNativeOptions): Promise<void> {
  if (!isNative) return;

  markDocument();

  // Warm the CSS custom properties before reading them.
  await new Promise<void>((r) => requestAnimationFrame(() => r()));
  await syncSystemBars();

  // Keep the bars honest when the OS theme flips while we are backgrounded.
  try {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      if ((window as unknown as { __themePref?: string }).__themePref === 'system') {
        void syncSystemBars();
      }
    });
  } catch {
    /* old WebView: no addEventListener on mql */
  }

  try {
    await opts.onFirstPaint?.();
  } catch {
    /* never block the splash on app code */
  }

  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide({ fadeOutDuration: 180 });
  } catch {
    /* ignore */
  }

  /*
   * KEYBOARD, CRITERION #9.
   *
   * adjustResize in the manifest shrinks the WebView when the keyboard opens,
   * but it does not scroll a field that is now underneath the keyboard. Doing
   * it on focusin — after a short delay that lets the resize settle — is the
   * only reliable cross-OEM fix. 'center' rather than 'nearest' because an
   * input sitting exactly at the keyboard edge looks like it is cut off.
   */
  document.addEventListener('focusin', (e) => {
    const el = e.target as HTMLElement | null;
    if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
      if (el?.isContentEditable !== true) return;
    }
    window.setTimeout(() => {
      try {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch {
        el.scrollIntoView();
      }
    }, 320);
  });

  // ---- back button ------------------------------------------------------
  try {
    const { App: CapApp } = await import('@capacitor/app');

    CapApp.addListener('backButton', () => {
      // 1. an open sheet/modal always wins
      if (closeTopLayer()) return;
      // 2. otherwise walk the router history
      const histLen = (window.history.state as { idx?: number } | null)?.idx ?? 0;
      if (histLen > 0) {
        opts.router.back();
        return;
      }
      // 3. at the root: leave the screen, do not kill the process
      void CapApp.minimizeApp().catch(() => CapApp.exitApp());
    });

    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) return;
      void syncSystemBars();
      resumeHooks.forEach((fn) => {
        try {
          fn();
        } catch {
          /* a hook must never take down the shell */
        }
      });
    });

    // Deep links: cold start and warm start are DIFFERENT code paths and
    // missing the cold one is the classic bug. Both funnel into one handler.
    const onUrl = (url: string) => {
      try {
        window.dispatchEvent(new CustomEvent('native:url', { detail: url }));
      } catch {
        /* ignore */
      }
    };
    const launch = await CapApp.getLaunchUrl().catch(() => null);
    if (launch?.url) onUrl(launch.url);
    CapApp.addListener('appUrlOpen', ({ url }) => onUrl(url));
  } catch {
    /* @capacitor/app missing — the app still runs, back just exits */
  }
}

/** Back-compat alias for the spec's naming. */
export const initNativeShell = initNative;
export type { Router };
export const _internal = { readSurfaceTop };
