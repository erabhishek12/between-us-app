/**
 * chat.ts — realtime couple chat, plus the "miss you" nudge.
 *
 * STORAGE SPLIT (as specified)
 * ----------------------------
 *   DB     temporary — rows are swept after 7 days by cleanup_chat().
 *                      The database is the DELIVERY channel, not the archive.
 *   LOCAL  permanent — every message is mirrored into localStorage and never
 *                      pruned, so scrollback outlives the server sweep.
 *
 * The merge is by message id, so a message that arrives twice (once over
 * broadcast, once from the reload fetch) appears once.
 *
 * DELIVERY
 * --------
 * Two paths, deliberately:
 *   1. Supabase Realtime broadcast on `couple:<id>` — instant, no row reads,
 *      and this is what makes the partner's phone buzz while they are looking
 *      at it.
 *   2. A row insert — so the message survives a reload and still lands if the
 *      partner was offline when it was sent.
 *
 * Broadcast alone would lose messages; the insert alone would be slow and
 * would need polling. Both together is the cheap correct answer.
 */

import { create } from 'zustand';
import { vibrate as vibrateNative } from '@/native';
import { storage } from './storage';

/**
 * 'image' stores a path inside the private `chat` bucket; the file itself is
 * swept after 7 days, so the recipient saves anything worth keeping.
 * 'sticker' stores a sticker id — those files ship with the app, so a
 * sticker costs zero storage and zero upload time.
 */
export type ChatKind = 'text' | 'nudge' | 'image' | 'sticker';

export interface ChatMessage {
  id: string;
  /** True when this device sent it. */
  mine: boolean;
  kind: ChatKind;
  body: string | null;
  createdAt: string;
  /** Optional caption on an image. */
  caption?: string | null;
  /**
   * Local object URL for an image that has not finished uploading, so the
   * sender sees their photo instantly instead of a grey box.
   */
  localUrl?: string | undefined;
  /** Upload progress marker for an image being sent. */
  uploading?: boolean;
  /** Only meaningful for received messages. */
  read: boolean;
  /** Set while an optimistic message has not been confirmed by the server. */
  pending?: boolean;
  /** True once unsent. The row stays as a tombstone on both devices. */
  deleted?: boolean;
}

const KEY = 'chat:log';
/** Local cap. Generous, but not unbounded — localStorage is ~5 MB. */
const MAX_LOCAL = 2000;

function loadLocal(): ChatMessage[] {
  return storage.get<ChatMessage[]>(KEY, []);
}

function saveLocal(msgs: ChatMessage[]) {
  storage.set(KEY, msgs.slice(-MAX_LOCAL));
}

/** Merge by id, newest last, without duplicating. */
function merge(a: ChatMessage[], b: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const m of [...a, ...b]) {
    const prev = byId.get(m.id);
    // A confirmed row always beats an optimistic one.
    if (!prev || (prev.pending && !m.pending)) byId.set(m.id, m);
  }
  return [...byId.values()].sort((x, y) => x.createdAt.localeCompare(y.createdAt));
}

type Row = {
  id: string;
  user_id: string;
  kind: ChatKind;
  body: string | null;
  caption: string | null;
  read_at: string | null;
  deleted_at: string | null;
  created_at: string;
};

interface ChatState {
  messages: ChatMessage[];
  unread: number;
  connected: boolean;
  error: string | null;

  /** Opens the realtime channel and pulls recent history. Idempotent. */
  connect(): Promise<void>;
  disconnect(): void;
  send(body: string): Promise<void>;
  sendSticker(stickerId: string): Promise<void>;
  /** Compress, upload, then send. Shows the photo immediately. */
  sendImage(file: File | Blob, caption?: string): Promise<void>;
  nudge(): Promise<void>;
  /** Unsend for both people. Only your own messages. */
  deleteForEveryone(id: string): Promise<void>;
  markRead(): Promise<void>;
  refreshUnread(): Promise<void>;
}

// Module-level, not in the store: a channel is a connection, not state, and
// putting it in zustand would make every message re-create it.
let channel: { unsubscribe(): void; send(a: unknown): unknown } | null = null;
let myUid: string | null = null;
let connecting = false;

/**
 * Vibrate. Wrapped because iOS Safari has no navigator.vibrate at all and a
 * bare call throws there.
 */
export function buzz(pattern: number | number[]) {
  // One funnel for every buzz in the app. On Android this goes through the OS
  // haptics engine (which respects the system haptic setting and the in-app
  // toggle); on the web it is exactly what it always was.
  vibrateNative(pattern);
}

export const useChat = create<ChatState>((set, get) => ({
  messages: loadLocal(),
  unread: 0,
  connected: false,
  error: null,

  async connect() {
    if (connecting || channel) return;
    connecting = true;
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) { connecting = false; return; }

      const { data: auth } = await sb.auth.getUser();
      myUid = auth.user?.id ?? null;
      if (!myUid) { connecting = false; return; }

      const { data: conn } = await sb
        .from('couple_connections')
        .select('couple_id')
        .eq('user_id', myUid)
        .maybeSingle();
      const coupleId = (conn as { couple_id?: string } | null)?.couple_id;
      if (!coupleId) { connecting = false; return; }

      // ---- history (last 7 days is all the server keeps) ----------------
      const { data: rows } = await sb
        .from('chat_messages')
        .select('id, user_id, kind, body, caption, read_at, created_at, deleted_at')
        .eq('couple_id', coupleId)
        .order('created_at', { ascending: true })
        .limit(300);

      const fromDb: ChatMessage[] = ((rows ?? []) as Row[]).map((r) => ({
        id: r.id,
        mine: r.user_id === myUid,
        kind: r.kind,
        body: r.body,
        caption: r.caption,
        createdAt: r.created_at,
        deleted: r.deleted_at !== null,
        read: r.read_at !== null,
      }));

      const merged = merge(get().messages, fromDb);
      saveLocal(merged);
      set({ messages: merged });

      // ---- live ----------------------------------------------------------
      const ch = sb.channel(`couple:${coupleId}`, {
        config: { broadcast: { self: false } },
      });

      ch.on('broadcast', { event: 'chat' }, ({ payload }) => {
        const m = payload as ChatMessage;
        if (!m?.id) return;
        const incoming: ChatMessage = { ...m, mine: false, read: false };
        const next = merge(get().messages, [incoming]);
        saveLocal(next);
        set({ messages: next, unread: get().unread + 1 });

        // A nudge is meant to be felt, so it gets a longer pattern than a
        // plain message. Both are short enough not to be obnoxious.
        buzz(incoming.kind === 'nudge' ? [90, 60, 90, 60, 140] : 40);
      });

      // A deletion made on the other device must land here too, or the
      // message stays visible until a reload.
      ch.on('broadcast', { event: 'chat-deleted' }, ({ payload }) => {
        const id = (payload as { id?: string })?.id;
        if (!id) return;
        const next = get().messages.map((m) =>
          m.id === id ? { ...m, deleted: true, body: null, caption: null } : m);
        saveLocal(next);
        set({ messages: next });
      });

      ch.subscribe((s: string) => set({ connected: s === 'SUBSCRIBED' }));
      channel = ch as unknown as typeof channel;

      await get().refreshUnread();
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Chat unavailable' });
    } finally {
      connecting = false;
    }
  },

  disconnect() {
    channel?.unsubscribe();
    channel = null;
    set({ connected: false });
  },

  async send(body) {
    const text = body.trim();
    if (!text) return;
    await push(set, get, 'text', text);
  },

  async sendSticker(stickerId) {
    const id = stickerId.trim();
    if (!id) return;
    await push(set, get, 'sticker', id);
  },

  async sendImage(file, caption) {
    /*
     * Show the photo straight away.
     *
     * Compressing and uploading a phone photo takes a second or two. Without
     * an optimistic row the chat looks frozen and people tap send again,
     * which is how you end up with the same picture three times.
     */
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const localUrl = URL.createObjectURL(file);

    const optimistic: ChatMessage = {
      id: tempId,
      mine: true,
      kind: 'image',
      body: null,
      caption: caption ?? null,
      localUrl,
      uploading: true,
      createdAt: new Date().toISOString(),
      read: false,
      pending: true,
    };

    let next = merge(get().messages, [optimistic]);
    // Deliberately NOT saved to localStorage yet: a blob: URL is dead after
    // a reload, so persisting it would leave a permanently broken image.
    set({ messages: next });

    try {
      const { uploadImage } = await import('./upload');
      const res = await uploadImage('chat', file, 'img');

      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) throw new Error('Not signed in');

      const { data, error } = await sb.rpc('send_chat', {
        p_body: res.path,
        p_kind: 'image',
        p_caption: caption ?? null,
      });
      if (error) throw new Error(explainDbError(error));

      const row = (Array.isArray(data) ? data[0] : data) as
        | { id: string; created_at: string }
        | undefined;

      const confirmed: ChatMessage = {
        ...optimistic,
        id: row?.id ?? tempId,
        body: res.path,
        createdAt: row?.created_at ?? optimistic.createdAt,
        uploading: false,
        pending: false,
      };

      next = merge(get().messages.filter((m) => m.id !== tempId), [confirmed]);
      // Persist WITHOUT the blob URL — it will not survive a reload.
      saveLocal(next.map((m) => (m.localUrl ? { ...m, localUrl: undefined } : m)));
      set({ messages: next, error: null });

      channel?.send({
        type: 'broadcast',
        event: 'chat',
        payload: { ...confirmed, mine: false, localUrl: undefined },
      });

      void notifyForMessage('image', null);
    } catch (e) {
      URL.revokeObjectURL(localUrl);
      set({
        messages: get().messages.filter((m) => m.id !== tempId),
        error: e instanceof Error ? e.message : 'Could not send the image',
      });
    }
  },

  async nudge() {
    // Buzz our own phone too, so the button feels like it did something even
    // before the round trip completes.
    buzz([50, 40, 50]);
    await push(set, get, 'nudge', null);
  },

  async deleteForEveryone(id) {
    /*
     * Optimistic tombstone.
     *
     * The row is kept and blanked rather than removed. A message that simply
     * vanishes looks like a sync bug; "this message was deleted" is
     * unambiguous, and both devices end up showing the same thing.
     */
    const mark = (list: ChatMessage[]) =>
      list.map((m) => (m.id === id ? { ...m, deleted: true, body: null, caption: null } : m));

    const next = mark(get().messages);
    saveLocal(next);
    set({ messages: next });

    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) return;
      const { error } = await sb.rpc('delete_chat_message', { p_id: id });
      if (error) throw new Error(explainDbError(error));

      /*
       * Remove the file through the Storage API.
       *
       * SQL cannot touch storage.objects — Supabase rejects it with
       * "Direct deletion from storage tables is not allowed". So the RPC
       * queues the path in storage_gc and the actual delete happens here,
       * where a Storage handle exists.
       */
      void drainStorageGc();

      // Tell the partner immediately; the row change alone would not reach
      // them until their next reload.
      channel?.send({ type: 'broadcast', event: 'chat-deleted', payload: { id } });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Could not delete' });
    }
  },

  async markRead() {
    set({
      unread: 0,
      messages: get().messages.map((m) => (m.mine ? m : { ...m, read: true })),
    });
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      await sb?.rpc('mark_chat_read');
    } catch { /* the local badge is already cleared */ }
  },

  async refreshUnread() {
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) return;
      const { data, error } = await sb.rpc('unread_chat_count');
      if (!error && typeof data === 'number') set({ unread: data });
    } catch { /* offline: keep the current count */ }
  },
}));

/**
 * Optimistic send.
 *
 * The message is shown immediately with a temporary id, broadcast so the
 * partner sees it now, then inserted. When the insert returns, the temporary
 * row is replaced by the real one — merge() prefers the confirmed copy.
 */
async function push(
  set: (p: Partial<ChatState>) => void,
  get: () => ChatState,
  kind: ChatKind,
  body: string | null,
) {
  const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const optimistic: ChatMessage = {
    id: tempId,
    mine: true,
    kind,
    body,
    createdAt: new Date().toISOString(),
    read: false,
    pending: true,
  };

  let next = merge(get().messages, [optimistic]);
  saveLocal(next);
  set({ messages: next });

  try {
    const { getSupabase } = await import('./supabase');
    const sb = await getSupabase();
    if (!sb) return;

    const { data, error } = await sb.rpc('send_chat', {
      p_body: body,
      p_kind: kind,
    });
    if (error) throw new Error(explainDbError(error));

    const row = (Array.isArray(data) ? data[0] : data) as
      | { id: string; created_at: string }
      | undefined;

    const confirmed: ChatMessage = {
      ...optimistic,
      id: row?.id ?? tempId,
      createdAt: row?.created_at ?? optimistic.createdAt,
      pending: false,
    };

    // Drop the optimistic row explicitly: its id changed, so merge() would
    // otherwise keep both.
    next = merge(get().messages.filter((m) => m.id !== tempId), [confirmed]);
    saveLocal(next);
    set({ messages: next, error: null });

    channel?.send({
      type: 'broadcast',
      event: 'chat',
      payload: { ...confirmed, mine: false },
    });

    // Wake the partner's phone even if the app is closed. Fire-and-forget:
    // the message is already delivered, this is a bonus on top.
    void notifyForMessage(kind, body);
  } catch (e) {
    // Keep the message on screen and say it did not send, rather than
    // silently deleting something the user typed.
    set({ error: e instanceof Error ? e.message : 'Could not send' });
  }
}


/**
 * Push a notification to the partner describing what was sent.
 *
 * The body deliberately does NOT include the message text. A notification
 * shows on a lock screen, and this app's messages are not lock-screen
 * material — "sent you a message" is enough to make someone open it.
 */
async function notifyForMessage(kind: ChatKind, _body: string | null): Promise<void> {
  const line: Record<ChatKind, string> = {
    text: 'sent you a message',
    image: 'sent you a photo',
    sticker: 'sent you a sticker',
    nudge: 'is missing you',
  };
  try {
    const { notifyPartner } = await import('./push');
    await notifyPartner({
      title: 'Between Us',
      body: line[kind] ?? 'sent you something',
      kind,
      url: '/chat',
    });
  } catch {
    /* Notifications are optional; the message already went through. */
  }
}


/**
 * Turn a Supabase error into something a human can act on.
 *
 * The raw messages here are genuinely cryptic — a PGRST203 reads as a
 * constraint violation to anyone who has not seen one before, and that is
 * exactly the wrong conclusion: it means the DATABASE has two versions of a
 * function, not that the message was invalid.
 */
function explainDbError(error: { code?: string; message?: string; hint?: string }): string {
  const code = error.code ?? '';
  const msg = error.message ?? 'Could not send';

  // Two overloads of send_chat exist. Caused by running 0009 before the
  // drop statement was added to it.
  if (code === 'PGRST203' || /choose the best candidate/i.test(msg)) {
    return 'The database has two versions of send_chat. Re-run migration 0009 — it now drops the old one first.';
  }
  // The function does not exist at all.
  if (code === 'PGRST202' || /could not find the function/i.test(msg)) {
    return 'send_chat is missing. Run the SQL migrations in supabase/migrations.';
  }
  // The kind/body CHECK constraint rejected the row.
  if (code === '23514' || /violates check constraint/i.test(msg)) {
    return 'This message type is not allowed yet. Run migration 0009, which adds image and sticker support.';
  }
  // Supabase blocks writes to the storage schema from SQL.
  if (/direct deletion from storage/i.test(msg)) {
    return 'Run migration 0010 — it stops the database deleting files directly.';
  }
  // An optimistic tmp- id reached a uuid parameter.
  if (code === '22P02' || /invalid input syntax for type uuid/i.test(msg)) {
    return 'That message is still sending. Wait a second and try again.';
  }
  if (/only delete your own/i.test(msg)) {
    return 'You can only delete your own messages.';
  }
  if (/not in a couple/i.test(msg)) {
    return 'You are not linked with a partner yet.';
  }
  if (/not authenticated|jwt/i.test(msg)) {
    return 'Signed out. Sign in again to send.';
  }
  return msg;
}


/**
 * Delete the files SQL asked us to remove.
 *
 * Postgres has no way to call the Storage API, so `storage_gc` is a list of
 * paths that should be gone. Any signed-in client can drain it; whoever gets
 * there first marks the row done and the rest no-op.
 *
 * Deliberately best-effort and never awaited by the UI: a chat action must
 * not stall on housekeeping.
 */
export async function drainStorageGc(limit = 25): Promise<number> {
  try {
    const { getSupabase } = await import('./supabase');
    const sb = await getSupabase();
    if (!sb) return 0;

    const { data, error } = await sb
      .from('storage_gc')
      .select('id, bucket, path')
      .is('deleted_at', null)
      .order('queued_at', { ascending: true })
      .limit(limit);
    if (error || !data?.length) return 0;

    const rows = data as { id: number; bucket: string; path: string }[];

    // Group by bucket: the Storage API removes many paths in one call.
    const byBucket = new Map<string, { ids: number[]; paths: string[] }>();
    for (const r of rows) {
      const g = byBucket.get(r.bucket) ?? { ids: [], paths: [] };
      g.ids.push(r.id);
      g.paths.push(r.path);
      byBucket.set(r.bucket, g);
    }

    let done = 0;
    for (const [bucket, g] of byBucket) {
      const { error: rmErr } = await sb.storage.from(bucket).remove(g.paths);
      /*
       * Mark the rows done even when remove() reports an error.
       *
       * The usual cause is that the file is ALREADY gone, and retrying a
       * missing file forever would keep the queue permanently full. A file
       * that genuinely could not be deleted is caught by the storage
       * policies, not by retrying here.
       */
      await sb
        .from('storage_gc')
        .update({ deleted_at: new Date().toISOString() })
        .in('id', g.ids);
      if (!rmErr) done += g.paths.length;
    }
    return done;
  } catch {
    return 0;
  }
}
