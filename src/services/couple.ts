/**
 * couple.ts — the shared together-date and partner link.
 *
 * WHY THIS EXISTS
 * ---------------
 * The together-since date used to live in localStorage only. Setting it on
 * one phone and signing in on another showed an empty state and asked for
 * the date again, because the two devices had no shared copy. It also could
 * not be set by one partner and seen by the other.
 *
 * Now the database is the source of truth and localStorage is a cache, so:
 *   - any device that signs in reads the same date
 *   - either partner can set it and the other sees it
 *   - the app still works offline, from the cached copy
 */

import { getSupabase } from './supabase';
import { storage } from './storage';

const CACHE_KEY = 'together-since';
const CACHE_META = 'together-since-meta';

export interface TogetherDate {
  /** ISO calendar day, YYYY-MM-DD. Never a timestamp — see below. */
  date: string;
  setBy: string | null;
  setAt: string | null;
}

export interface Partner {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  avatarPreset: string | null;
  gender: string | null;
  joinedAt: string;
}

type Listener = () => void;
const listeners = new Set<Listener>();

/** Same-tab notification. localStorage events only fire in OTHER tabs, so a
 *  screen that sets the date would not refresh the one behind it. */
export function onCoupleChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit() {
  listeners.forEach((f) => {
    try { f(); } catch { /* a broken listener must not stop the others */ }
  });
}

// ---------------------------------------------------------------------------
// DATE
// ---------------------------------------------------------------------------

/** The cached date. Synchronous, so first paint never flashes an empty state. */
export function cachedDate(): string {
  return storage.get<string>(CACHE_KEY, '');
}

/**
 * Read the date from the database and refresh the cache.
 *
 * Returns the cached value if the network is unavailable, so going offline
 * degrades to the last known date rather than to "not set".
 */
function cachedFallback(): TogetherDate | null {
  const c = cachedDate();
  return c ? { date: c, setBy: null, setAt: null } : null;
}

export async function fetchTogetherDate(): Promise<TogetherDate | null> {
  try {
    const sb = await getSupabase();
    if (!sb) return cachedFallback();
    const { data, error } = await sb.rpc('get_together_date');
    if (error) throw error;

    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.together_since) {
      // The couple genuinely has no date. Clear a stale cache from a
      // previous partner, otherwise the old date haunts the new couple.
      storage.set(CACHE_KEY, '');
      storage.set(CACHE_META, null);
      emit();
      return null;
    }

    const out: TogetherDate = {
      date: String(row.together_since).slice(0, 10),
      setBy: row.set_by ?? null,
      setAt: row.set_at ?? null,
    };
    storage.set(CACHE_KEY, out.date);
    storage.set(CACHE_META, out);
    emit();
    return out;
  } catch {
    const cached = cachedDate();
    return cached ? { date: cached, setBy: null, setAt: null } : null;
  }
}

/**
 * Set the date. Writes the cache first so the UI updates instantly, then
 * persists to the database.
 *
 * `date` must be YYYY-MM-DD. Passing a Date and calling toISOString() is the
 * classic bug here: toISOString converts to UTC, so 1 Jan 2024 chosen in IST
 * becomes 2023-12-31 on the server and the counter reads a day out.
 */
export async function setTogetherDate(date: string): Promise<{ ok: boolean; error?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: 'invalid-format' };
  }
  if (date > todayLocal()) {
    return { ok: false, error: 'future' };
  }

  storage.set(CACHE_KEY, date);
  emit();

  try {
    const sb = await getSupabase();
    if (!sb) throw new Error('offline');
    const { error } = await sb.rpc('set_together_date', { d: date });
    if (error) throw error;
    await fetchTogetherDate();
    return { ok: true };
  } catch (e) {
    // The cache keeps the value so the user is not blocked; the next
    // successful fetch reconciles with whatever the server holds.
    return { ok: false, error: (e as Error)?.message ?? 'offline' };
  }
}

/**
 * Today as a local YYYY-MM-DD.
 *
 * Deliberately not toISOString().slice(0,10) — that is UTC, and in IST
 * (UTC+5:30) it returns yesterday's date for the first 5.5 hours of every
 * day, which made "set today" store the wrong day.
 */
export function todayLocal(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Parse YYYY-MM-DD into a LOCAL midnight Date.
 *
 * new Date('2024-01-01') parses as UTC midnight, which is 5:30am IST — so a
 * day counter built on it was off by one for half a day. Splitting the parts
 * and using the Date(y, m, d) constructor gives local midnight.
 */
export function parseLocalDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

// ---------------------------------------------------------------------------
// PARTNER
// ---------------------------------------------------------------------------

export async function fetchPartner(): Promise<Partner | null> {
  try {
    const sb = await getSupabase();
    if (!sb) return null;
    const { data, error } = await sb.rpc('get_partner');
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.user_id) return null;
    return {
      userId: row.user_id,
      displayName: row.display_name || 'Partner',
      avatarUrl: row.avatar_url ?? null,
      avatarPreset: row.avatar_preset ?? null,
      gender: row.gender ?? null,
      joinedAt: row.joined_at,
    };
  } catch {
    return null;
  }
}

/**
 * Leave the current couple so a different partner can be linked.
 *
 * Every couple-scoped local cache is cleared, otherwise the next partner
 * inherits the previous one's date, chat log and progress.
 */
export async function leaveCouple(): Promise<{ ok: boolean; error?: string }> {
  try {
    const sb = await getSupabase();
    if (!sb) throw new Error('offline');
    const { error } = await sb.rpc('leave_couple');
    if (error) throw error;

    storage.set(CACHE_KEY, '');
    storage.set(CACHE_META, null);
    storage.set('chat:log', []);
    storage.set('couple-code', '');
    emit();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error)?.message ?? 'failed' };
  }
}
