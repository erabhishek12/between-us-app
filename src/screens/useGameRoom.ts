/**
 * useGameRoom.ts — connects a game screen to its long-distance room.
 *
 * Returns a `RealtimeLike` shaped exactly as GameModule declares it, or null in
 * together mode. The null is load-bearing: it is what makes offline purity
 * structural rather than a flag a game could forget to check.
 *
 * The adapter demultiplexes one broadcast channel into per-type subscriptions,
 * so a game writes `realtime.on('stroke', fn)` and never sees the envelope.
 */

import { useEffect, useRef, useState } from 'react';
import { RealtimeRoom, type Status } from '@/services/realtime';
import type { RealtimeLike } from '@/games/_shared/GameModule';

export interface RoomConnection {
  realtime: RealtimeLike;
  status: Status;
  /** True once the other device is in the channel. */
  partnerOnline: boolean;
  error: string | null;
}

/**
 * The status games are allowed to see.
 *
 * The transport also has an 'idle' state before a join is attempted, which
 * is meaningless to a game already on screen — it is reported as
 * 'connecting'.
 */
type LinkStatus = 'connecting' | 'open' | 'closed' | 'reconnecting';

const toLinkStatus = (s: Status): LinkStatus => (s === 'idle' ? 'connecting' : s);

export function useGameRoom(
  roomCode: string | null,
  gameId: string,
  seed: number,
  isHost: boolean,
): RoomConnection | null {
  const [status, setStatus] = useState<Status>('connecting');
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const roomRef = useRef<RealtimeRoom | null>(null);
  /** type -> handlers. Cleared with the room. */
  const routes = useRef(new Map<string, Set<(payload: unknown) => void>>());
  const statusRef = useRef<Status>('connecting');
  /** onLink subscribers. Notified whenever status or presence moves. */
  const linkSubs = useRef(
    new Set<(s: { status: LinkStatus; partnerOnline: boolean }) => void>(),
  );
  /** Read through a getter so games see the live value, not a stale render. */
  const presenceRef = useRef(false);

  useEffect(() => {
    if (!roomCode) return;

    let cancelled = false;
    const room = new RealtimeRoom();
    roomRef.current = room;

    /** Push the current link state to every subscribed game. */
    const notifyLink = () => {
      const snap = {
        status: toLinkStatus(statusRef.current),
        partnerOnline: presenceRef.current,
      };
      [...linkSubs.current].forEach((h) => h(snap));
    };

    const offStatus = room.onStatus((s) => {
      statusRef.current = s;
      if (!cancelled) setStatus(s);
      notifyLink();
    });
    const offPresence = room.onPresence((online) => {
      presenceRef.current = online;
      if (!cancelled) setPartnerOnline(online);
      notifyLink();
    });
    const offMsg = room.on((event) => {
      const set = routes.current.get(event.type);
      if (!set) return;
      // Copy before iterating: a handler may unsubscribe itself.
      [...set].forEach((h) => h(event.payload));
    });

    room
      .join(roomCode, { gameId, seed, isHost })
      .then(() => { if (!cancelled) setReady(true); })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not join the room');
      });

    return () => {
      cancelled = true;
      offStatus();
      offPresence();
      offMsg();
      routes.current.clear();
      linkSubs.current.clear();
      room.dispose();
      roomRef.current = null;
    };
  }, [roomCode, gameId, seed, isHost]);

  /**
   * The adapter must be REFERENTIALLY STABLE.
   *
   * GameHost builds `ctx` in a useMemo that depends on `room.realtime`. When
   * this object was rebuilt on every render, that memo was invalidated on
   * every render too — and `ctx.rng` is `mulberry32(seed)`, so a fresh
   * generator was handed to the game each time.
   *
   * A restarted generator always returns its first value, so Love Dice, Spin
   * the Heart and Scene Setter would roll the SAME outcome forever, and any
   * device that happened to re-render at a different moment fell out of step
   * with its partner.
   *
   * Everything mutable is read through a ref inside a getter, so a stable
   * object still reports live values.
   */
  const realtimeRef = useRef<RealtimeLike | null>(null);
  if (!realtimeRef.current) {
    realtimeRef.current = {
      emit(type, payload) {
        roomRef.current?.emit(type, payload);
      },
      on(type, handler) {
        let set = routes.current.get(type);
        if (!set) {
          set = new Set();
          routes.current.set(type, set);
        }
        set.add(handler);
        return () => {
          set.delete(handler);
          if (!set.size) routes.current.delete(type);
        };
      },
      get status() {
        // GameModule's narrower union excludes 'idle'; map it to connecting.
        return toLinkStatus(statusRef.current);
      },
      get partnerOnline() {
        return presenceRef.current;
      },
      onLink(handler) {
        linkSubs.current.add(handler);
        // Replay immediately: the socket may already be open by the time a
        // game mounts, and that transition would otherwise be missed.
        handler({
          status: toLinkStatus(statusRef.current),
          partnerOnline: presenceRef.current,
        });
        return () => linkSubs.current.delete(handler);
      },
    };
  }

  if (!roomCode) return null;


  return {
    realtime: realtimeRef.current,
    status,
    partnerOnline,
    error: error ?? (ready ? null : error),
  };
}
