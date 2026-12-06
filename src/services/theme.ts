/**
 * theme.ts — light / dark / follow-the-system.
 *
 * Three states, not two. "Dark mode on or off" is the wrong model: most
 * people want the app to match their phone, and the ones who do not want an
 * explicit override that sticks. So the stored value is 'light' | 'dark' |
 * 'system', and 'system' is the default.
 *
 * The applied theme is written to <html data-theme>, which is what
 * tokens.css keys off. index.html sets it inline before first paint, so a
 * dark-mode user never sees a white flash — this module only keeps it in
 * sync afterwards.
 */

import { create } from 'zustand';
import { storage } from './storage';

export type ThemePref = 'light' | 'dark' | 'system';
export type Resolved = 'light' | 'dark';

const KEY = 'theme-pref';

const mql = () =>
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

export function resolve(pref: ThemePref): Resolved {
  if (pref === 'system') return mql()?.matches ? 'dark' : 'light';
  return pref;
}

function apply(r: Resolved) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset['theme'] = r;
  // The browser chrome (address bar, task switcher) should match, or the
  // app looks like it is sitting in a differently coloured frame.
  const meta = document.querySelector('meta[name="theme-color"]');
  // --surface-top is the flat colour of the top of the app gradient, which is
  // what the Android status bar is painted with. Reading the token (instead of
  // hard-coding a pink) keeps bar and app seamless in BOTH themes.
  const surfaceTop =
    getComputedStyle(document.documentElement)
      .getPropertyValue('--surface-top')
      .trim() || (r === 'dark' ? '#1A1017' : '#FFE9F1');
  if (meta) meta.setAttribute('content', surfaceTop);
}

interface ThemeState {
  pref: ThemePref;
  resolved: Resolved;
  setPref(p: ThemePref): void;
  /** Cycles light -> dark -> system, for a single toggle button. */
  cycle(): void;
}

export const useTheme = create<ThemeState>((set, get) => {
  const pref = storage.get<ThemePref>(KEY, 'system');
  const resolved = resolve(pref);
  apply(resolved);

  // When following the system, a change in OS appearance must land live —
  // the user should not have to reopen the app at sunset.
  //
  // Deliberately never removed. This store is created once for the lifetime
  // of the page, so there is nothing to clean up to: removing the listener
  // would mean the theme stops following the system for the rest of the
  // session. The audit flags addEventListener-without-cleanup because inside
  // a component that leaks on every mount; a module singleton is the one
  // case where it is correct.
  mql()?.addEventListener('change', () => {
    if (get().pref !== 'system') return;
    const r = resolve('system');
    apply(r);
    set({ resolved: r });
  });

  return {
    pref,
    resolved,
    setPref(p) {
      storage.set(KEY, p);
      const r = resolve(p);
      apply(r);
      set({ pref: p, resolved: r });
    },
    cycle() {
      const order: ThemePref[] = ['light', 'dark', 'system'];
      const i = order.indexOf(get().pref);
      get().setPref(order[(i + 1) % order.length]!);
    },
  };
});
