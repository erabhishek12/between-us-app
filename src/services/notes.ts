/**
 * notes.ts — Love Notes store.
 *
 * Local first, always. A note is written to localStorage synchronously so it
 * survives a refresh even with no network and no account, then pushed to
 * Supabase in the background when a session exists. The DB is a mirror, not
 * the source of truth — the app must be fully usable logged out.
 *
 * Scheduled notes are the one genuinely interesting bit: a note can be sealed
 * until a date. Sealed notes are held back from the reader's list, and the
 * body is not decrypted-by-obscurity or anything silly — it is simply not
 * rendered until the date passes. This is a delight feature, not a security
 * boundary, and it is documented as such.
 */

import { create } from 'zustand';
import { storage } from './storage';
import { isBackendConfigured } from './backendStatus';

export type NoteMood = 'love' | 'thanks' | 'sorry' | 'miss' | 'proud' | 'silly';

export interface Note {
  id: string;
  /** Plain text. No markup — the app renders text, never HTML. */
  body: string;
  mood: NoteMood;
  /** Millis. */
  createdAt: number;
  /** Author label. 'me' until accounts exist, then a user id. */
  author: string;
  /** Pinned notes sort to the top and are never auto-pruned. */
  pinned: boolean;
  /** If set, the note stays sealed until this timestamp. */
  openAt?: number;
  /** Set once the recipient has opened it. */
  readAt?: number;
  /** Server sync state. 'local' means it exists only on this device. */
  sync: 'local' | 'synced' | 'pending';
}

export const MOODS: { id: NoteMood; en: string; hi: string; icon: string }[] = [
  { id: 'love',   en: 'Love',   hi: 'प्यार',    icon: 'rx-heart' },
  { id: 'thanks', en: 'Thanks', hi: 'शुक्रिया', icon: 'rx-sparkle' },
  { id: 'miss',   en: 'Miss you', hi: 'याद',    icon: 'rx-drop' },
  { id: 'sorry',  en: 'Sorry',  hi: 'माफ़ी',    icon: 'rx-flower' },
  { id: 'proud',  en: 'Proud',  hi: 'गर्व',     icon: 'rx-bolt' },
  { id: 'silly',  en: 'Silly',  hi: 'मज़ाक',    icon: 'rx-note' },
];

const KEY = 'love-notes';
const MAX_BODY = 2000;
/** Keep the local mirror bounded; pinned notes are exempt. */
const MAX_LOCAL = 500;

interface NotesState {
  notes: Note[];
  ready: boolean;
  add(input: { body: string; mood: NoteMood; openAt?: number }): Note | null;
  update(id: string, patch: Partial<Pick<Note, 'body' | 'mood' | 'pinned'>>): void;
  remove(id: string): void;
  togglePin(id: string): void;
  markRead(id: string): void;
  /** Notes the reader may see right now — sealed ones excluded. */
  visible(): Note[];
  /** Sealed notes, for the "waiting" strip. Body is never included. */
  sealed(): { id: string; openAt: number; mood: NoteMood }[];
  load(): void;
  syncPending(): Promise<void>;
}

function uid(): string {
  return `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sortNotes(a: Note, b: Note): number {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
  return b.createdAt - a.createdAt;
}

export const useNotes = create<NotesState>((set, get) => ({
  notes: [],
  ready: false,

  load() {
    const raw = storage.get<Note[]>(KEY, []);
    set({ notes: [...raw].sort(sortNotes), ready: true });
  },

  add({ body, mood, openAt }) {
    const text = body.trim();
    if (!text) return null;

    const note: Note = {
      id: uid(),
      body: text.slice(0, MAX_BODY),
      mood,
      createdAt: Date.now(),
      author: 'me',
      pinned: false,
      sync: isBackendConfigured ? 'pending' : 'local',
      ...(openAt && openAt > Date.now() ? { openAt } : {}),
    };

    const next = [note, ...get().notes].sort(sortNotes);
    persist(next);
    set({ notes: next });
    void get().syncPending();
    return note;
  },

  update(id, patch) {
    const next = get().notes
      .map((n) => (n.id === id
        ? { ...n, ...patch, body: (patch.body ?? n.body).slice(0, MAX_BODY),
            sync: isBackendConfigured ? 'pending' as const : 'local' as const }
        : n))
      .sort(sortNotes);
    persist(next);
    set({ notes: next });
  },

  remove(id) {
    const next = get().notes.filter((n) => n.id !== id);
    persist(next);
    set({ notes: next });
  },

  togglePin(id) {
    const next = get().notes
      .map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n))
      .sort(sortNotes);
    persist(next);
    set({ notes: next });
  },

  markRead(id) {
    const next = get().notes.map((n) =>
      n.id === id && !n.readAt ? { ...n, readAt: Date.now() } : n);
    persist(next);
    set({ notes: next });
  },

  visible() {
    const now = Date.now();
    return get().notes.filter((n) => !n.openAt || n.openAt <= now);
  },

  sealed() {
    const now = Date.now();
    return get().notes
      .filter((n): n is Note & { openAt: number } => !!n.openAt && n.openAt > now)
      .map((n) => ({ id: n.id, openAt: n.openAt, mood: n.mood }))
      .sort((a, b) => a.openAt - b.openAt);
  },

  /**
   * Push anything not yet on the server. Failure is not an error state the
   * user needs to see — the note is already safe locally, so we just leave it
   * pending and try again next time.
   */
  async syncPending() {
    if (!isBackendConfigured) return;
    const pending = get().notes.filter((n) => n.sync === 'pending');
    if (!pending.length) return;

    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) return;
      const { data: auth } = await sb.auth.getUser();
      if (!auth?.user) return;

      const rows = pending.map((n) => ({
        id: n.id,
        user_id: auth.user!.id,
        body: n.body,
        mood: n.mood,
        pinned: n.pinned,
        created_at: new Date(n.createdAt).toISOString(),
        open_at: n.openAt ? new Date(n.openAt).toISOString() : null,
      }));
      const { error } = await sb.from('love_notes').upsert(rows);
      if (error) return;

      const ids = new Set(pending.map((n) => n.id));
      const next = get().notes.map((n) =>
        ids.has(n.id) ? { ...n, sync: 'synced' as const } : n);
      persist(next);
      set({ notes: next });
    } catch {
      // Offline or table not migrated yet. Local copy stands.
    }
  },
}));

function persist(notes: Note[]): void {
  // Trim unpinned overflow, oldest first.
  let keep = notes;
  if (notes.length > MAX_LOCAL) {
    const pinned = notes.filter((n) => n.pinned);
    const rest = notes.filter((n) => !n.pinned).slice(0, MAX_LOCAL - pinned.length);
    keep = [...pinned, ...rest].sort(sortNotes);
  }
  storage.set(KEY, keep);
}

/** Human date for the sealed strip. */
export function untilLabel(ts: number, lang: 'en' | 'hi'): string {
  const days = Math.ceil((ts - Date.now()) / 86_400_000);
  if (days <= 0) return lang === 'en' ? 'now' : 'अभी';
  if (days === 1) return lang === 'en' ? 'tomorrow' : 'कल';
  if (days < 30) return lang === 'en' ? `in ${days} days` : `${days} दिन में`;
  const months = Math.round(days / 30);
  return lang === 'en' ? `in ${months} months` : `${months} महीने में`;
}
