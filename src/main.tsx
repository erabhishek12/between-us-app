import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, useNavigate } from 'react-router-dom';
import { useAuth } from './services/auth';
import { App } from './app/App';
import { pruneStaleSessions } from './services/storage';
import { verifyCardAssets } from './domain/assets';
import { initNative, isNative, syncSystemBars } from './native';
import { initDesktop, syncDesktopRoute } from './desktop';

import './styles/tokens.css';
import './styles/base.css';

pruneStaleSessions();
void verifyCardAssets();

/**
 * The native shell boot.
 *
 * Lives in a component rather than at module scope for one reason: the back
 * button needs the router, and the router only exists under <BrowserRouter>.
 *
 * The `booted` latch is not tidiness — React 18 StrictMode deliberately
 * mounts twice in development, and registering the Capacitor listeners twice
 * means one back press pops two screens. That reads as a broken app and is
 * miserable to attribute, so it is guarded explicitly.
 */
let booted = false;

function NativeBoot() {
  const navigate = useNavigate();

  useEffect(() => {
    if (booted) return;
    booted = true;

    void initNative({
      router: {
        back: () => navigate(-1),
        push: (p, s) => navigate(p, { state: s }),
        replace: (p, s) => navigate(p, { replace: true, state: s }),
      },
      // Two frames: one for React's commit, one for the real paint. Hiding the
      // splash after a single frame is exactly what produces the white flash
      // that gives a "wrapper" app away.
      onFirstPaint: () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    });
  }, [navigate]);

  /**
   * The desktop shell's own wiring: Back key and menu, the sign-in round trip
   * coming back on betweenus://, and the window title. Guarded by the same
   * boot latch — a second registration means one Back press pops two screens.
   */
  useEffect(() => {
    const cleanup = initDesktop(navigate);
    return cleanup;
  }, [navigate]);

  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <NativeBoot />
      <App />
    </BrowserRouter>
  </StrictMode>
);

/**
 * The desktop window follows the route: its mirrored history (so Back matches
 * the app) and its title (so the taskbar says "Chat · Between Us", not "bu").
 * One listener outside React, because a navigate from anywhere must count.
 */
if (isDesktop) {
  /**
   * Marked synchronously at module scope: the desktop layer (hover, width,
   * focus) has to be in effect for the FIRST paint, not 300 ms later.
   */
  document.documentElement.dataset['desktop'] = 'true';
  /**
   * The desktop app is a full install, so it keeps the APK's first run and
   * drops the account wall: the relationship question happens once per machine
   * (`bu:desktop:seen`), and `App.tsx` lets a desktop user straight into the
   * app afterwards. Signing in is still there when someone wants it - Help >
   * Sign in, or the account row in Settings - and nothing is faked when they
   * don't: `user` stays null, and every account-backed screen keeps its
   * signed-out shape.
   */
  try {
    localStorage.setItem('bu:desktop:seen', '1');
  } catch {
    /* private mode: the flag is a convenience, not a requirement */
  }
  const sync = () => {
    const { pathname } = window.location;
    syncDesktopRoute(pathname);

  };
  sync();
  const { history } = window;
  for (const m of ['pushState', 'replaceState'] as const) {
    const orig = history[m].bind(history);
    history[m] = ((...args: Parameters<History['pushState']>) => {
      const out = orig(...args);
      sync();
      return out;
    }) as History['pushState'];
  }
  window.addEventListener('popstate', sync);
}

// Resolve the session once at boot; every screen reads it from the store.
void useAuth.getState().init();

/*
 * Keep the Android system bars in sync with the app's own theme token.
 *
 * The theme store already writes <html data-theme> but knows nothing about the
 * OS status bar. Watching the attribute is one place, instead of asking every
 * caller to remember.
 */
import { isDesktop } from './desktop';

if (isNative) {
  const attrObserver = new MutationObserver(() => void syncSystemBars());
  attrObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
}

/*
 * Re-save the push subscription on every launch.
 *
 * Browsers rotate push endpoints without telling the page. If the stored row
 * is never refreshed, notifications stop arriving weeks later with no error
 * anywhere — one of the worst bugs to diagnose after the fact. Re-saving is
 * a single cheap upsert, and it no-ops entirely when push was never enabled.
 */
void import('./services/push').then((m) => m.refreshPushSubscription());

/*
 * Drain the storage deletion queue.
 *
 * Postgres cannot call the Storage API, so expired and unsent files are
 * queued in storage_gc by SQL and removed here. Doing it on launch means the
 * queue is cleared by ordinary use — no server-side job required, which
 * keeps this inside the free tier.
 */
void import('./services/chat').then((m) => m.drainStorageGc());
