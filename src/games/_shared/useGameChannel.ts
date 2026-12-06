/**
 * useGameChannel.ts — live reactions and messages during play.
 *
 * The ReactionTray already existed but nothing was wired to it: all six
 * usages rendered `<ReactionTray />` with no onSend, so a reaction animated
 * on your own screen and the partner never saw it. There was also no way to
 * say anything during a game without leaving it for the chat screen.
 *
 * This rides the SAME realtime room the game actions use, on separate event
 * names so a reaction can never be mistaken for a move. Both are fire and
 * forget: nothing here is persisted or replayed, because a reaction that
 * arrives ten minutes late is noise.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameContext } from './GameModule';
import { vibrate } from '@/native';

export const RX_EVENT = 'rx';
export const MSG_EVENT = 'msg:live';

export interface LiveReaction {
  key: number;
  id: string;
  /** 'me' renders on the near side, 'them' floats in from the partner. */
  from: 'me' | 'them';
}

export interface LiveMessage {
  key: number;
  text: string;
  from: 'me' | 'them';
  at: number;
}

/** How long a bubble stays before fading. Long enough to read a short line. */
const MSG_TTL = 7000;
const RX_TTL = 1800;

/** Rate limits, so a held finger cannot flood the partner's screen. */
const RX_PER_10S = 8;
const MSG_PER_10S = 6;

/**
 * Monotonic key source for list items.
 *
 * Not Math.random(): game modules are audit-banned from it because anything
 * random must come from ctx.rng or the two devices diverge. A counter is
 * deterministic and cannot collide, which is all a React key needs.
 */
let keySeq = 0;
const nextKey = () => ++keySeq;

export function useGameChannel(ctx: GameContext) {
  const rt = ctx.realtime;
  const isRemote = !!rt;

  const [reactions, setReactions] = useState<LiveReaction[]>([]);
  const [messages, setMessages] = useState<LiveMessage[]>([]);

  const rxTimes = useRef<number[]>([]);
  const msgTimes = useRef<number[]>([]);
  const timers = useRef<number[]>([]);

  // Every scheduled cleanup must be cancelled on unmount, or a timer fires
  // against an unmounted component when the player leaves mid-animation.
  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);

  const expire = useCallback((key: number, ttl: number, which: 'rx' | 'msg') => {
    timers.current.push(window.setTimeout(() => {
      if (which === 'rx') setReactions((r) => r.filter((x) => x.key !== key));
      else setMessages((m) => m.filter((x) => x.key !== key));
    }, ttl));
  }, []);

  const pushReaction = useCallback((id: string, from: 'me' | 'them') => {
    const key = nextKey();
    setReactions((r) => [...r, { key, id, from }]);
    expire(key, RX_TTL, 'rx');
  }, [expire]);

  const pushMessage = useCallback((text: string, from: 'me' | 'them') => {
    const key = nextKey();
    setMessages((m) => [...m.slice(-4), { key, text, from, at: Date.now() }]);
    expire(key, MSG_TTL, 'msg');
  }, [expire]);

  // Inbound. Separate event names keep these off the game-action reducer.
  useEffect(() => {
    if (!rt) return;
    const offRx = rt.on(RX_EVENT, (p) => {
      const id = (p as { id?: string })?.id;
      if (typeof id === 'string') pushReaction(id, 'them');
    });
    const offMsg = rt.on(MSG_EVENT, (p) => {
      const text = (p as { text?: string })?.text;
      if (typeof text === 'string' && text.trim()) {
        pushMessage(text.slice(0, 140), 'them');
        vibrate(12);
      }
    });
    return () => { offRx(); offMsg(); };
  }, [rt, pushReaction, pushMessage]);

  const withinLimit = (bucket: React.MutableRefObject<number[]>, max: number) => {
    const now = Date.now();
    const recent = bucket.current.filter((t) => now - t < 10_000);
    if (recent.length >= max) { bucket.current = recent; return false; }
    bucket.current = [...recent, now];
    return true;
  };

  const sendReaction = useCallback((id: string) => {
    if (!withinLimit(rxTimes, RX_PER_10S)) return;
    pushReaction(id, 'me');
    rt?.emit(RX_EVENT, { id });
  }, [rt, pushReaction]);

  const sendMessage = useCallback((text: string) => {
    const clean = text.trim().slice(0, 140);
    if (!clean) return;
    if (!withinLimit(msgTimes, MSG_PER_10S)) return;
    pushMessage(clean, 'me');
    rt?.emit(MSG_EVENT, { text: clean });
  }, [rt, pushMessage]);

  return { reactions, messages, sendReaction, sendMessage, isRemote };
}
