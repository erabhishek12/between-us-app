/**
 * realtime.ts — long-distance rooms over Supabase Realtime.
 *
 * Design stance (REALTIME.md): synchronise EVENTS, not UI. We never stream
 * DOM, cursors, or whole state snapshots. Both devices build the identical
 * deck from one shared seed, then exchange small intent events.
 *
 * Realtime exists ONLY for long-distance. Together Mode never constructs this.
 */

import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { getSupabase } from './supabase';

export type Status = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface RoomEvent<T = unknown> {
  /** uuid, used to dedupe. */
  id: string;
  type: string;
  senderId: string;
  /** Monotonic per sender, so a receiver can spot gaps. */
  seq: number;
  ts: number;
  payload: T;
}

export interface RoomInfo {
  code: string;
  seed: number;
  gameId: string;
  isHost: boolean;
}

type Handler = (e: RoomEvent) => void;
type StatusHandler = (s: Status) => void;
type PresenceHandler = (partnerOnline: boolean) => void;
/** Fired when we learn which game the host opened. */
type GameHandler = (gameId: string) => void;

interface PresenceMeta {
  joinedAt?: number;
  isHost?: boolean;
  gameId?: string;
}

/** Unambiguous alphabet: no O/0, no I/1. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

function uuid(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export class RealtimeRoom {
  private channel: RealtimeChannel | null = null;
  private client: SupabaseClient | null = null;
  private handlers = new Set<Handler>();
  private statusHandlers = new Set<StatusHandler>();
  private presenceHandlers = new Set<PresenceHandler>();
  /** Bounded LRU of seen event ids — duplicate events must be idempotent. */
  private seen: string[] = [];
  private seq = 0;
  private _status: Status = 'idle';

  private gameHandlers = new Set<GameHandler>();
  /** The game the HOST opened, learned from presence. Null until known. */
  hostGameId: string | null = null;

  /** Last known presence, replayed to late subscribers. */
  partnerPresent = false;

  readonly selfId = uuid();
  info: RoomInfo | null = null;
  /**
   * Set by dispose(). An in-flight async join() checks this after every
   * await so it cannot resurrect a room the UI has already torn down.
   */
  private disposed = false;

  get status(): Status {
    return this._status;
  }

  private setStatus(s: Status) {
    this._status = s;
    this.statusHandlers.forEach((h) => h(s));
  }

  async join(code: string, opts: { gameId: string; seed: number; isHost: boolean }): Promise<void> {
    this.setStatus('connecting');
    const client = await getSupabase();

    /*
     * dispose() may have run while we were awaiting the dynamic import.
     *
     * React StrictMode mounts every effect twice in development: mount,
     * cleanup, mount. join() is async and yields at the await above, so the
     * cleanup for the FIRST mount runs while this call is still suspended.
     * Without this guard the suspended call woke up afterwards, built a
     * channel, and assigned `this.channel` — resurrecting a room that had
     * already been disposed and leaving a zombie subscription behind.
     */
    if (this.disposed) return;

    if (!client) {
      this.setStatus('closed');
      throw new Error('Backend not configured — long distance is unavailable');
    }
    this.client = client;
    this.info = { code, seed: opts.seed, gameId: opts.gameId, isHost: opts.isHost };

    /*
     * Remove any channel already registered for this topic before creating
     * ours.
     *
     * THE BUG THIS FIXES: supabase-js caches channels by topic, so
     * `client.channel('room:X')` returns the SAME object every time. Under
     * StrictMode the second mount received the first mount's channel, which
     * was already subscribed, and the very next `.on(...)` call threw
     *
     *     cannot add `broadcast` callbacks for realtime:room:X
     *     after `subscribe()`
     *
     * That throw escaped from inside join(), so status stayed on
     * 'connecting' forever while the pill showed "Connecting" and nothing
     * ever recovered. Navigating from the lobby into the game hit the same
     * path, because the lobby's channel had not finished tearing down.
     */
    const topic = `room:${code}`;
    for (const existing of client.getChannels()) {
      if (existing.topic === `realtime:${topic}` || existing.topic === topic) {
        try {
          await existing.unsubscribe();
        } catch {
          // Already gone; removing it below is what actually matters.
        }
        await client.removeChannel(existing);
      }
    }

    // Re-check: the awaits above are another suspension point.
    if (this.disposed) return;

    const channel = client.channel(topic, {
      config: { broadcast: { self: false, ack: true }, presence: { key: this.selfId } },
    });

    channel.on('broadcast', { event: 'msg' }, ({ payload }) => {
      const e = payload as RoomEvent;
      if (!e?.id || e.senderId === this.selfId) return;
      if (this.seen.includes(e.id)) return;          // idempotent by id
      this.seen.push(e.id);
      if (this.seen.length > 200) this.seen.shift();
      this.handlers.forEach((h) => h(e));
    });

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState() as Record<string, PresenceMeta[]>;
      const others = Object.keys(state).filter((k) => k !== this.selfId);
      // Find the host's entry and read the game it opened.
      for (const key of others) {
        const meta = state[key]?.[0];
        if (meta?.isHost && typeof meta.gameId === 'string') {
          if (this.hostGameId !== meta.gameId) {
            this.hostGameId = meta.gameId;
            this.gameHandlers.forEach((h) => h(meta.gameId as string));
          }
        }
      }
      this.partnerPresent = others.length > 0;
      this.presenceHandlers.forEach((h) => h(this.partnerPresent));
    });

    /*
     * Wait for the channel to actually come up.
     *
     * THE BUG THIS FIXES: the CHANNEL_ERROR / TIMED_OUT branches used to
     * clear the join timeout and then neither resolve nor reject. The
     * promise stayed pending forever, so `await room.join(...)` never
     * returned, no catch ever ran, no error was ever shown and no retry was
     * ever attempted. Both devices sat on "connecting" / "waiting"
     * indefinitely with a perfectly healthy network. Killing the timeout
     * without settling was the worst possible combination — it removed the
     * one thing that would have surfaced the failure.
     *
     * Now every terminal state settles the promise exactly once.
     */
    await new Promise<void>((resolve, reject) => {
      let settled = false;

      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        if (err) reject(err);
        else resolve();
      };

      const timeout = window.setTimeout(
        () =>
          finish(
            new Error(
              'Could not reach the realtime server. Check the internet ' +
                'connection, then try the code again.',
            ),
          ),
        12_000,
      );

      channel.subscribe((s, err) => {
        if (s === 'SUBSCRIBED') {
          this.setStatus('open');
          // Publish which game the HOST opened. A joiner types only a code,
          // so this presence payload is how it learns what to launch —
          // otherwise the guest had to pick the same game from a dropdown
          // and any mismatch put the two of them in different games.
          void channel.track({
            joinedAt: Date.now(),
            isHost: opts.isHost,
            gameId: opts.gameId,
          });
          finish();
        } else if (s === 'CHANNEL_ERROR') {
          // Surface the underlying reason. Supabase puts the real cause
          // here and it is usually actionable: Realtime disabled for the
          // project, a bad anon key, or an expired token.
          this.setStatus('reconnecting');
          finish(
            new Error(
              err?.message
                ? `Realtime refused the connection: ${err.message}`
                : 'Realtime refused the connection. Confirm Realtime is ' +
                  'enabled for this Supabase project.',
            ),
          );
        } else if (s === 'TIMED_OUT') {
          this.setStatus('reconnecting');
          finish(new Error('The realtime server did not respond in time.'));
        } else if (s === 'CLOSED') {
          this.setStatus('closed');
          // A CLOSED before SUBSCRIBED is a failed join, not a clean
          // shutdown. If we already resolved, this is just dispose().
          finish(new Error('The realtime connection closed before joining.'));
        }
      });
    });

    // Final guard: dispose() can land while the subscribe promise settles.
    if (this.disposed) {
      void channel.unsubscribe();
      void client.removeChannel(channel);
      return;
    }

    this.channel = channel;
  }

  emit(type: string, payload: unknown = {}): void {
    if (!this.channel || this._status !== 'open') return;
    const event: RoomEvent = {
      id: uuid(),
      type,
      senderId: this.selfId,
      seq: ++this.seq,
      ts: Date.now(),
      payload,
    };
    void this.channel.send({ type: 'broadcast', event: 'msg', payload: event });
  }

  on(handler: Handler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  onStatus(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    handler(this._status);
    return () => this.statusHandlers.delete(handler);
  }

  /**
   * Subscribe to partner presence.
   *
   * Fires IMMEDIATELY with the last known value, exactly like onHostGame.
   *
   * Supabase emits presence 'sync' once when the channel joins. useGameRoom
   * subscribes from an effect that runs after connect, so if sync had
   * already fired the handler never heard about it — the partner was in the
   * room but the pill sat on "Waiting" forever. Replaying the cached value
   * closes that race.
   */
  onPresence(handler: PresenceHandler): () => void {
    this.presenceHandlers.add(handler);
    handler(this.partnerPresent);
    return () => this.presenceHandlers.delete(handler);
  }

  /**
   * Learn which game the host opened.
   *
   * Fires immediately if presence already told us, so a late subscriber
   * cannot miss the announcement.
   */
  onHostGame(handler: GameHandler): () => void {
    this.gameHandlers.add(handler);
    if (this.hostGameId) handler(this.hostGameId);
    return () => this.gameHandlers.delete(handler);
  }

  /** MUST be called on unmount. Leaves nothing behind. */
  dispose(): void {
    this.disposed = true;
    if (this.channel && this.client) {
      void this.channel.unsubscribe();
      void this.client.removeChannel(this.channel);
    }
    this.channel = null;
    this.handlers.clear();
    this.statusHandlers.clear();
    this.presenceHandlers.clear();
    this.gameHandlers.clear();
    this.hostGameId = null;
    this.seen = [];
    this.setStatus('closed');
  }
}
