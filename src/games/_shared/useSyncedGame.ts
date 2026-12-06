/**
 * useSyncedGame.ts — the one piece of long-distance plumbing every game shares.
 *
 * The problem it solves
 * --------------------
 * Fourteen games each need "when I do X, my partner's screen does X too".
 * Writing that per game means fourteen chances to forget an echo guard, and
 * the resulting bugs are horrible: a tap that ping-pongs forever, or two
 * devices that quietly drift apart mid-session.
 *
 * The shape
 * ---------
 * Games do not send state. They send ACTIONS, and both sides run the same
 * reducer on the same seeded RNG, so the two screens stay identical while the
 * wire carries almost nothing. This is the same principle as lockstep in
 * multiplayer games, and it is why a Draw Together stroke costs 22 messages
 * instead of a video feed.
 *
 * Echo prevention is structural: `dispatch` applies locally and emits, while
 * the receive path applies WITHOUT emitting. A remote action can therefore
 * never bounce back, no matter what a game author writes.
 *
 * In `together` mode `ctx.realtime` is undefined, every emit is a no-op, and
 * the hook collapses to a plain reducer. Offline purity costs nothing.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameContext } from './GameModule';

export interface SyncedGame<A> {
  /** Run an action locally AND tell the partner. Use for user gestures. */
  dispatch: (action: A) => void;
  /** True in long distance with an open channel. */
  connected: boolean;
  /** True once the partner is present in the room. */
  partnerOnline: boolean;
  /**
   * Whether this device is the host. Games use it to decide who owns
   * non-deterministic choices, so both sides do not roll separately.
   */
  isHost: boolean;
  /** Long distance at all. False in together mode. */
  isRemote: boolean;
}

/**
 * @param ctx    the live game context
 * @param apply  runs an action. MUST be pure with respect to the network —
 *               never emit from inside it, or remote actions will echo.
 * @param type   channel event name; keep it unique per game.
 */
export function useSyncedGame<A>(
  ctx: GameContext,
  apply: (action: A, origin: 'local' | 'remote') => void,
  type = 'game:action',
): SyncedGame<A> {
  const rt = ctx.realtime;
  const isRemote = !!rt;
  /*
   * Link state, driven by EVENTS rather than sampled during render.
   *
   * THE BUG THIS FIXES: `connected` was computed as `rt.status === 'open'`
   * straight in the return value, and `rt` is a referentially stable object
   * whose `status` is a getter. Nothing re-rendered when the socket moved
   * from connecting to open, so the game read 'connecting' at first paint
   * and displayed it forever — the link pill sat on "connecting" while the
   * connection underneath was completely healthy. Presence had the same
   * fault; a 1s poll was hiding it.
   *
   * Subscribing puts both values in real state, so a change actually
   * repaints.
   */
  const [link, setLink] = useState<{
    status: 'connecting' | 'open' | 'closed' | 'reconnecting';
    partnerOnline: boolean;
  }>(() => ({
    status: rt?.status ?? 'connecting',
    partnerOnline: rt?.partnerOnline ?? false,
  }));

  useEffect(() => {
    if (!rt) return;
    return rt.onLink(setLink);
  }, [rt]);

  // Keep the latest reducer without re-subscribing on every render.
  const applyRef = useRef(apply);
  applyRef.current = apply;

  useEffect(() => {
    if (!rt) return;
    const off = rt.on(type, (payload) => {
      // Remote path never emits. That is the whole echo guard.
      applyRef.current(payload as A, 'remote');
    });
    return off;
  }, [rt, type]);

  const dispatch = useCallback((action: A) => {
    applyRef.current(action, 'local');
    rt?.emit(type, action);
  }, [rt, type]);

  return {
    dispatch,
    connected: link.status === 'open',
    partnerOnline: link.partnerOnline,
    isHost: ctx.players.me().id === 'a',
    isRemote,
  };
}

/**
 * Turn ownership for alternating games.
 *
 * With two devices, "whose turn is it" has to mean the same thing on both.
 * Deriving it from a shared counter rather than a local boolean means a
 * dropped message cannot leave both players thinking it is their turn.
 *
 * Host takes even turns, guest takes odd. In together mode both players share
 * one screen, so it is always "your" turn and the hint is cosmetic.
 */
export function isMyTurn(turnIndex: number, isHost: boolean, isRemote: boolean): boolean {
  if (!isRemote) return true;
  return isHost ? turnIndex % 2 === 0 : turnIndex % 2 === 1;
}
