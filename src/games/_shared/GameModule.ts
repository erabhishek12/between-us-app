/**
 * GameModule.ts — the contract every one of the 17 games implements.
 *
 * Two rules that are enforced structurally, not by discipline:
 *  1. In `together` mode `realtime` is undefined. There is no socket to call.
 *  2. `rng` is the only source of randomness. Math.random is banned in games/.
 */

import type { ComponentType } from 'react';
import type { RNG } from '@/domain/rng';

export type PlayMode = 'together' | 'long-distance';
export type Band = 'soft' | 'sensual' | 'wild';
export type Lang = 'en' | 'hi';

export interface Bilingual {
  en: string;
  hi: string;
}

export interface RealtimeLike {
  emit(type: string, payload: unknown): void;
  on(type: string, handler: (payload: unknown) => void): () => void;
  readonly status: 'connecting' | 'open' | 'closed' | 'reconnecting';
  /** True once the partner's device is in the room. */
  readonly partnerOnline: boolean;
  /**
   * Subscribe to link changes.
   *
   * `status` and `partnerOnline` are getters on a deliberately stable
   * object, so reading them during render can never trigger one. Without
   * this subscription a game painted "connecting" once and kept showing it
   * forever, even after the socket opened. Fires immediately with the
   * current values so a late subscriber cannot miss the transition.
   */
  onLink(
    handler: (state: {
      status: 'connecting' | 'open' | 'closed' | 'reconnecting';
      partnerOnline: boolean;
    }) => void,
  ): () => void;
}

export interface GameContext {
  mode: PlayMode;
  band?: Band;
  lang: Lang;
  /** Seeded. Never Math.random. */
  rng: RNG;
  seed: number;
  sound: { play(id: string): void };
  haptics: { tap(): void; impact(): void };
  storage: {
    get<T>(key: string, fallback: T): T;
    set(key: string, value: unknown): void;
    remove(key: string): void;
  };
  players: {
    me(): { id: string; name: string };
    partner(): { id: string; name: string } | null;
    whoseTurn(): 'me' | 'partner';
    swapTurn(): void;
  };
  /** Present ONLY in long-distance. Undefined in together mode. */
  realtime?: RealtimeLike;
  /** Ask the shell to end the session and show the summary. */
  finish(result: SessionSummary): void;
}

export interface SessionSummary {
  gameId: string;
  rounds: number;
  passed?: number;
  durationMs: number;
  scores?: Record<string, number>;
}

export interface GameAction {
  type: string;
  payload?: unknown;
}

export interface GameModule {
  id: string;
  name: Bilingual;
  icon: string;
  supportedModes: readonly PlayMode[];
  bands?: readonly Band[];
  minPlayers: 2;
  maxPlayers: 2;
  /** The screen. Receives the live context. */
  View: ComponentType<{ ctx: GameContext }>;
  start?(ctx: GameContext): void | Promise<void>;
  pause?(): void;
  resume?(): void;
  reset?(): void;
  /** MUST clean up: timers, listeners, timelines, audio nodes. */
  destroy?(): void;
  getState?(): unknown;
  handleAction?(action: GameAction): void;
}

/** Development guard — a realtime leak into offline play is a hard error. */
export function assertOfflinePurity(ctx: GameContext): void {
  if (ctx.mode === 'together' && ctx.realtime) {
    throw new Error('Realtime service leaked into offline Together Mode');
  }
}
