/**
 * UpdatePrompt.tsx — "a new version is ready".
 *
 * WHY A PROMPT AND NOT AN AUTO-RELOAD
 * -----------------------------------
 * The app used registerType:'autoUpdate', which reloads the page whenever a
 * new build is detected. In a game that means a round can vanish mid-play
 * with no warning. Worse, nothing in the app ever called registerSW, so the
 * generated helper ran with default options and the app had no say at all.
 *
 * Now the new service worker installs and WAITS. This card appears, and the
 * swap happens only when the user taps Update.
 *
 * HOW THE HANDOVER WORKS
 * ----------------------
 *   1. a new sw.js is found, installs, and parks in "waiting"
 *   2. onNeedRefresh fires and this card slides in
 *   3. the user taps Update
 *   4. updateSW(true) posts SKIP_WAITING to the waiting worker
 *   5. it activates, claims the page, and vite-plugin-pwa reloads
 */

import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import styles from './UpdatePrompt.module.css';

/** How often to ask the server whether a new build exists. */
const CHECK_EVERY_MS = 60 * 60 * 1000;

export function UpdatePrompt() {
  const lang = useLang((s) => s.lang);
  const [busy, setBusy] = useState(false);
  /** Teardown for the poll timer and the visibility listener. */
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => { cleanupRef.current?.(); }, []);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;

      /*
       * Poll for updates.
       *
       * A service worker is only re-checked by the browser on navigation,
       * and an installed PWA can stay open for days without one. Without
       * this poll a user could sit on a stale build indefinitely.
       *
       * The check is skipped while offline, because a failed update() on a
       * dead connection logs a console error every hour for no reason.
       */
      const check = async () => {
        if (!navigator.onLine) return;
        try {
          await registration.update();
        } catch {
          /* transient network failure — the next tick tries again */
        }
      };

      /*
       * Handles are stashed in a ref and torn down by the effect below.
       *
       * Registering them here and never clearing them leaked a timer and a
       * listener on every remount — in dev with StrictMode that is two
       * intervals immediately, and each one hits the network.
       */
      const id = window.setInterval(check, CHECK_EVERY_MS);
      const onVisible = () => {
        if (document.visibilityState === 'visible') void check();
      };
      document.addEventListener('visibilitychange', onVisible);

      cleanupRef.current = () => {
        window.clearInterval(id);
        document.removeEventListener('visibilitychange', onVisible);
      };
    },
    onRegisterError(error) {
      // A failed registration must never break the app — it just means no
      // offline support for this session.
      console.warn('[pwa] service worker registration failed', error);
    },
  });

  // A short delay before showing, so the card never competes with the
  // splash screen on a cold start.
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!needRefresh) { setVisible(false); return; }
    const id = window.setTimeout(() => setVisible(true), 600);
    return () => window.clearTimeout(id);
  }, [needRefresh]);

  if (!needRefresh || !visible) return null;

  const copy = lang === 'hi'
    ? {
        title: 'नया वर्ज़न आ गया',
        body: 'Between Us का नया वर्ज़न तैयार है।',
        go: 'अभी अपडेट करो',
        later: 'बाद में',
        working: 'अपडेट हो रहा है',
      }
    : {
        title: 'New version available',
        body: 'A new version of Between Us is ready.',
        go: 'Update now',
        later: 'Later',
        working: 'Updating',
      };

  const doUpdate = async () => {
    setBusy(true);
    sound.play('ui-tap');
    try {
      // `true` means: post SKIP_WAITING, then reload once the new worker is
      // in control. Passing false would update silently and leave the old
      // page running, which is the confusing half-state we are avoiding.
      await updateServiceWorker(true);
    } catch {
      /*
       * The swap failed — usually the worker died or the network dropped
       * mid-activation. Without this catch the button stayed on "Updating"
       * forever with no way back.
       *
       * A hard reload is the honest fallback: the browser fetches a fresh
       * index.html, which is exactly what the update was trying to achieve.
       */
      setBusy(false);
      window.location.reload();
    }
  };

  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      <div className={styles.card}>
        <div className={styles.icon} aria-hidden="true">
          <img src="/assets/ui/mark.png" alt="" width={34} height={34} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
        </div>

        <div className={styles.text}>
          <b className={styles.title}>{copy.title}</b>
          <span className={styles.body}>{copy.body}</span>
        </div>

        <div className={styles.actions}>
          <button
            className={styles.later}
            onClick={() => setNeedRefresh(false)}
            disabled={busy}
          >
            {copy.later}
          </button>
          <button className={styles.go} onClick={doUpdate} disabled={busy}>
            {busy ? copy.working : copy.go}
          </button>
        </div>
      </div>
    </div>
  );
}
