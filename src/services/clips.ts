/**
 * clips.ts — one-off audio files the user supplies.
 *
 * Distinct from services/sound.ts, which synthesises every game SFX in the
 * Web Audio API and ships zero files. These are real recordings dropped into
 * public/assets/sfx by hand, so the hard requirement is that a missing file
 * must never break a flow — it degrades to a synthesised sting, or silence.
 */

import { sound } from './sound';

const cache = new Map<string, HTMLAudioElement>();
/** Files we already know are absent, so we stop retrying them. */
const missing = new Set<string>();

function make(name: string): HTMLAudioElement {
  const el = new Audio(`/assets/sfx/${name}`);
  el.preload = 'auto';
  el.addEventListener('error', () => {
    missing.add(name);
    cache.delete(name);
  }, { once: true });
  return el;
}

/** Fire and forget. `fallback` is a synthesised sound id from sound.ts. */
export function playClip(name: string, fallback?: string): void {
  if (missing.has(name)) {
    if (fallback) sound.play(fallback);
    return;
  }
  try {
    let el = cache.get(name);
    if (!el) { el = make(name); cache.set(name, el); }
    el.loop = false;
    el.currentTime = 0;
    el.volume = 1;
    const p = el.play();
    if (p) p.catch(() => { if (fallback) sound.play(fallback); });
  } catch {
    if (fallback) sound.play(fallback);
  }
}

/**
 * Background song for a single screen. Quieter than an SFX, loops, and
 * returns a stop function so the caller can clean up on unmount.
 * Silent no-op when the file is absent.
 */
export function loopClip(name: string, volume = 0.35): () => void {
  if (missing.has(name)) return () => {};
  let el: HTMLAudioElement;
  try {
    el = make(name);
    el.loop = true;
    el.volume = volume;
    const p = el.play();
    if (p) p.catch(() => {/* autoplay blocked until a gesture; fine */});
  } catch {
    return () => {};
  }
  return () => {
    try { el.pause(); el.currentTime = 0; } catch { /* already gone */ }
  };
}
