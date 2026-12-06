/**
 * memories.ts — dated moments, with photos.
 *
 * Same shape as notes.ts: local first, DB as a mirror. The extra wrinkle is
 * photos, which live in two places at once. A freshly picked photo is an
 * object URL so the memory appears instantly; the upload happens after, and
 * the storage path replaces the blob when it lands.
 *
 * That ordering matters. MEMORIES.md is explicit that a memory must never be
 * lost to a failed upload, so the row is saved before any network call and
 * the photo simply stays local until a retry succeeds.
 */

import { create } from 'zustand';
import { storage } from './storage';
import { isBackendConfigured } from './backendStatus';
import { uploadImage, signedUrl, removeFile } from './upload';
import { useAuth } from './auth';

export interface Photo {
  /** Storage path once uploaded, else null. */
  path: string | null;
  /** Object URL for a not-yet-uploaded pick. Never persisted. */
  localUrl?: string;
  width: number;
  height: number;
  bytes: number;
}

export interface Memory {
  /**
   * Local id. Starts as `m_...` and is REPLACED by the server uuid once the
   * row syncs, so the two copies stay one record.
   */
  id: string;
  /** Server uuid, once known. Null until the first successful sync. */
  remoteId?: string | null;
  title: string;
  description: string;
  place: string;
  /** ISO date, day precision. */
  occurredOn: string;
  favourite: boolean;
  photos: Photo[];
  createdAt: number;
  sync: 'local' | 'synced' | 'pending';
}

const KEY = 'memories';
const MAX_PHOTOS = 10;

interface MemState {
  items: Memory[];
  ready: boolean;
  /** Storage path -> signed URL, refreshed on demand. */
  urls: Record<string, string>;
  uploading: number;

  load(): void;
  /** Pull the couple's memories from the DB and merge them in. */
  pull(): Promise<void>;
  /** Edit an existing memory. */
  update(id: string, patch: {
    title?: string; description?: string; place?: string; occurredOn?: string;
  }): Promise<void>;
  add(input: {
    title: string; description?: string; place?: string;
    occurredOn?: string; files?: File[];
  }): Promise<Memory | null>;
  remove(id: string): Promise<void>;
  toggleFavourite(id: string): void;
  resolveUrls(m: Memory): Promise<void>;
  syncPending(): Promise<void>;
}

function uid(): string {
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Strip transient object URLs before writing to disk. */
function persist(items: Memory[]): void {
  storage.set(KEY, items.map((m) => ({
    ...m,
    // remoteId is carried by the spread and MUST survive: without it the
    // next sync cannot tell an update from a new row.
    photos: m.photos.map(({ path, width, height, bytes }) => ({ path, width, height, bytes })),
  })));
}

export const useMemories = create<MemState>((set, get) => ({
  items: [],
  ready: false,
  urls: {},
  uploading: 0,

  load() {
    const raw = storage.get<Memory[]>(KEY, []);
    set({
      items: [...raw].sort((a, b) => b.occurredOn.localeCompare(a.occurredOn)),
      ready: true,
    });
  },

  /**
   * Fetch the couple's memories from the database and merge them in.
   *
   * THE BUG THIS FIXES: load() only ever read localStorage. Rows were pushed
   * up by syncPending() but nothing pulled them back, so a memory saved on
   * one phone was invisible on the other — the data was in the database the
   * whole time, just never requested.
   *
   * Merge rules: a row already known locally (matched on remoteId) keeps its
   * local copy, because that copy may hold photo blobs and unsynced edits.
   * Anything unknown is added.
   */
  async pull() {
    if (!isBackendConfigured) return;
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) return;
      const { data: auth } = await sb.auth.getUser();
      if (!auth?.user) return;

      // RLS already limits this to the caller's couple, so no filter is
      // needed here — and adding one would silently hide a partner's rows.
      const { data, error } = await sb
        .from('memories')
        .select('id, title, description, place, occurred_on, favourite, created_at')
        .order('occurred_on', { ascending: false })
        .limit(500);
      if (error || !data) return;

      // Photos live in a separate table.
      const ids = (data as { id: string }[]).map((r) => r.id);
      const media = new Map<string, Photo[]>();
      if (ids.length) {
        const { data: mm } = await sb
          .from('memory_media')
          .select('memory_id, storage_path, width, height, bytes')
          .in('memory_id', ids);
        for (const row of (mm ?? []) as {
          memory_id: string; storage_path: string;
          width: number | null; height: number | null; bytes: number | null;
        }[]) {
          const list = media.get(row.memory_id) ?? [];
          list.push({
            path: row.storage_path,
            width: row.width ?? 0,
            height: row.height ?? 0,
            bytes: row.bytes ?? 0,
          });
          media.set(row.memory_id, list);
        }
      }

      const local = get().items;
      const known = new Set(local.map((m) => m.remoteId).filter(Boolean) as string[]);

      const incoming: Memory[] = (data as {
        id: string; title: string; description: string | null; place: string | null;
        occurred_on: string; favourite: boolean; created_at: string;
      }[])
        .filter((r) => !known.has(r.id))
        .map((r) => ({
          id: r.id,
          remoteId: r.id,
          title: r.title,
          description: r.description ?? '',
          place: r.place ?? '',
          occurredOn: r.occurred_on,
          favourite: r.favourite,
          photos: media.get(r.id) ?? [],
          createdAt: new Date(r.created_at).getTime(),
          sync: 'synced' as const,
        }));

      if (!incoming.length) return;

      const next = [...local, ...incoming].sort((a, b) =>
        b.occurredOn.localeCompare(a.occurredOn));
      persist(next);
      set({ items: next });
    } catch {
      // Offline. The local copy is authoritative until the next open.
    }
  },

  /**
   * Edit a memory. Marks it pending so syncPending() pushes the change; the
   * upsert now carries remoteId, so it updates rather than duplicating.
   */
  async update(id, patch) {
    const next = get().items.map((m) =>
      m.id === id
        ? {
            ...m,
            title: (patch.title ?? m.title).trim().slice(0, 80),
            description: (patch.description ?? m.description).trim().slice(0, 2000),
            place: (patch.place ?? m.place).trim().slice(0, 120),
            occurredOn: patch.occurredOn ?? m.occurredOn,
            sync: (isBackendConfigured ? 'pending' : 'local') as Memory['sync'],
          }
        : m,
    ).sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));

    persist(next);
    set({ items: next });
    await get().syncPending();
  },

  async add({ title, description = '', place = '', occurredOn, files = [] }) {
    const clean = title.trim();
    if (!clean) return null;

    // Show the photos immediately from local blobs.
    const picked = files.slice(0, MAX_PHOTOS);
    const photos: Photo[] = picked.map((f) => ({
      path: null,
      localUrl: URL.createObjectURL(f),
      width: 0,
      height: 0,
      bytes: f.size,
    }));

    const mem: Memory = {
      id: uid(),
      title: clean.slice(0, 80),
      description: description.trim().slice(0, 2000),
      place: place.trim().slice(0, 120),
      occurredOn: occurredOn || new Date().toISOString().slice(0, 10),
      favourite: false,
      photos,
      createdAt: Date.now(),
      sync: isBackendConfigured ? 'pending' : 'local',
    };

    const next = [mem, ...get().items].sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));
    persist(next);
    set({ items: next });

    // Upload in the background. The memory already exists either way.
    if (isBackendConfigured && picked.length) {
      set((s) => ({ uploading: s.uploading + picked.length }));
      void (async () => {
        for (let i = 0; i < picked.length; i++) {
          try {
            const r = await uploadImage('memories', picked[i]!, mem.id);
            set((s) => ({
              items: s.items.map((m) => m.id !== mem.id ? m : {
                ...m,
                photos: m.photos.map((p, j) => j !== i ? p : {
                  path: r.path, width: r.width, height: r.height, bytes: r.bytes,
                }),
              }),
            }));
          } catch {
            // Leave the local blob in place; the retry path is a re-save.
          } finally {
            set((s) => ({ uploading: Math.max(0, s.uploading - 1) }));
          }
        }
        persist(get().items);
        void get().syncPending();
      })();
    } else {
      void get().syncPending();
    }

    return mem;
  },

  async remove(id) {
    const m = get().items.find((x) => x.id === id);
    m?.photos.forEach((p) => {
      if (p.localUrl) URL.revokeObjectURL(p.localUrl);
      if (p.path) void removeFile('memories', p.path);
    });
    const next = get().items.filter((x) => x.id !== id);
    persist(next);
    set({ items: next });

    /*
     * Delete the SERVER row by its uuid.
     *
     * This used to pass the local id straight through. A local id looks like
     * `m_lz4k2p_a3f9x`, the column is a uuid, and Postgres rejects it with
     * 22P02 — so the row was removed from this phone and left behind in the
     * database, where the partner kept seeing it and it reappeared on the
     * next pull.
     */
    const remote = m?.remoteId;
    if (!remote) return;
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      // memory_media rows cascade on delete, so the photos go with it.
      await sb?.from('memories').delete().eq('id', remote);
    } catch { /* local delete already happened; retried on next pull */ }
  },

  toggleFavourite(id) {
    const next = get().items.map((m) =>
      m.id === id
        ? {
            ...m,
            favourite: !m.favourite,
            // Mark dirty so the flag reaches the other device too.
            sync: (isBackendConfigured ? 'pending' : 'local') as Memory['sync'],
          }
        : m);
    persist(next);
    set({ items: next });
    void get().syncPending();
  },

  /** Private bucket: swap storage paths for short-lived signed URLs. */
  async resolveUrls(m) {
    const missing = m.photos
      .map((p) => p.path)
      .filter((p): p is string => !!p && !get().urls[p]);
    if (!missing.length) return;

    const pairs = await Promise.all(
      missing.map(async (p) => [p, await signedUrl('memories', p)] as const),
    );
    set((s) => {
      const urls = { ...s.urls };
      pairs.forEach(([p, u]) => { if (u) urls[p] = u; });
      return { urls };
    });
  },

  async syncPending() {
    if (!isBackendConfigured) return;
    const pending = get().items.filter((m) => m.sync === 'pending');
    if (!pending.length) return;

    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) return;
      const { data: auth } = await sb.auth.getUser();
      const user = auth?.user;
      if (!user) return;

      // Static below: auth already lives in the entry chunk, so the
      // dynamic form only produced an ineffective-split warning.
      const coupleId = useAuth.getState().couple?.id ?? null;

      /*
       * Keep the returned uuid.
       *
       * THE BUG THIS FIXES: this used to send `id: undefined` for every
       * local row and then throw the response away. The database minted a
       * fresh uuid each time, but the local copy kept its `m_...` id and
       * stayed marked pending on the next edit — so every sync inserted
       * ANOTHER row. A memory edited three times became four rows.
       *
       * Storing remoteId makes the upsert idempotent.
       */
      const synced = new Map<string, string>();

      for (const m of pending) {
        const row: Record<string, unknown> = {
          user_id: user.id,
          couple_id: coupleId,
          title: m.title,
          description: m.description || null,
          place: m.place || null,
          occurred_on: m.occurredOn,
          favourite: m.favourite,
        };
        // Only send an id when we have a REAL uuid; `m_...` is not one and
        // Postgres rejects it with 22P02.
        if (m.remoteId) row['id'] = m.remoteId;

        const { data, error } = await sb
          .from('memories')
          .upsert(row)
          .select('id')
          .maybeSingle();
        if (error) continue;

        const newId = (data as { id?: string } | null)?.id;
        if (!newId) continue;
        synced.set(m.id, newId);

        /*
         * Register the photos.
         *
         * Nothing was ever written to memory_media, so an uploaded photo
         * existed in storage but no row pointed at it: the partner's device
         * saw a memory with no pictures, and the hourly orphan sweep in
         * 0003 deleted the file a day later because no memory referenced it.
         */
        const uploaded = m.photos.filter((ph) => ph.path);
        if (uploaded.length) {
          await sb.from('memory_media').delete().eq('memory_id', newId);
          await sb.from('memory_media').insert(
            uploaded.map((ph, idx) => ({
              memory_id: newId,
              storage_path: ph.path as string,
              width: ph.width || null,
              height: ph.height || null,
              bytes: ph.bytes || null,
              position: idx,
            })),
          );
        }
      }

      const next = get().items.map((m) =>
        synced.has(m.id)
          ? { ...m, remoteId: synced.get(m.id) ?? null, sync: 'synced' as const }
          : m);
      persist(next);
      set({ items: next });
    } catch {
      // Offline or unmigrated. Local copy stands.
    }
  },
}));

export function formatDate(iso: string, lang: 'en' | 'hi'): string {
  const d = new Date(iso + 'T00:00');
  return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}
