/**
 * i18n.ts — two languages, both always present, plus a bilingual display mode.
 *
 * Content ships as { en, hi } pairs, so this is a picker rather than a
 * framework. Three display modes:
 *   'en'   English only
 *   'hi'   Hindi only
 *   'both' English and Hindi stacked, for couples who mix the two
 *
 * `lang` stays a strict 'en' | 'hi' for anything that needs a single string
 * (aria labels, document.lang, sort order). `mode` is the display preference.
 */

import { create } from 'zustand';
import type { Bilingual, Lang } from '@/games/_shared/GameModule';
import { storage } from './storage';

export type LangMode = 'en' | 'hi' | 'both';

interface LangState {
  /** Display preference, including the stacked bilingual view. */
  mode: LangMode;
  /** The single active language. In 'both' mode this is the primary one. */
  lang: Lang;
  setMode(m: LangMode): void;
  cycle(): void;
}

const ORDER: LangMode[] = ['en', 'hi', 'both'];

function primaryOf(mode: LangMode): Lang {
  return mode === 'hi' ? 'hi' : 'en';
}

const initial = storage.get<LangMode>('lang-mode', 'en');

export const useLang = create<LangState>((set, get) => ({
  mode: initial,
  lang: primaryOf(initial),
  setMode(m) {
    storage.set('lang-mode', m);
    document.documentElement.lang = primaryOf(m);
    set({ mode: m, lang: primaryOf(m) });
  },
  cycle() {
    const i = ORDER.indexOf(get().mode);
    get().setMode(ORDER[(i + 1) % ORDER.length] ?? 'en');
  },
}));

/** Short label for the toggle button. */
export const MODE_LABEL: Record<LangMode, string> = {
  en: 'EN',
  hi: 'हि',
  both: 'EN+हि',
};

/**
 * Pick the active language out of a bilingual pair.
 * In 'both' mode this still returns ONE string — use <T2> for the stacked view.
 */
export function t(pair: Bilingual | undefined, lang: Lang): string {
  if (!pair) return '';
  return pair[lang] || pair.en;
}

/** Simple {token} interpolation for the few strings that need it. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}
