/**
 * progress.ts — streaks and stats, derived rather than stored.
 *
 * The whole thing reads from the session log that GameHost already writes,
 * so there is no second source of truth to keep in sync and no migration if
 * the shape changes.
 *
 * One product decision is encoded here deliberately. A streak in a couple app
 * must never become a guilt machine, so:
 *
 *   - a missed day does not zero the streak, it just stops it growing
 *   - the copy never says "you broke it" or counts days lost
 *   - the longest streak is remembered, so a lapse cannot erase an achievement
 *
 * "Played today" is the only thing that ticks it up. Nothing nags.
 */

import { storage } from './storage';
import { gameById, GAMES } from '@/games/registry';
import type { SessionSummary } from '@/games/_shared/GameModule';

export interface Stats {
  totalSessions: number;
  totalRounds: number;
  totalMs: number;
  /** Consecutive days up to and including today (or yesterday). */
  streak: number;
  longestStreak: number;
  /** Distinct game ids ever finished. */
  gamesTried: number;
  /** Most played, with its count. */
  favourite: { gameId: string; name: string; count: number } | null;
  /** Last 14 days, oldest first. True where at least one session happened. */
  recentDays: boolean[];
  playedToday: boolean;
  perGame: { gameId: string; name: string; icon: string; count: number }[];
}

const DAY = 86_400_000;

/** Local-midnight day index, so a session at 11pm belongs to that day. */
function dayIndex(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return Math.floor(d.getTime() / DAY);
}

/** Session summaries do not carry a timestamp, so we stamp them on write. */
export interface LoggedSession extends SessionSummary {
  at?: number;
}

export function readLog(): LoggedSession[] {
  return storage.get<LoggedSession[]>('session-log', []);
}

export function computeStats(lang: 'en' | 'hi' = 'en'): Stats {
  const log = readLog();
  const today = dayIndex(Date.now());

  const days = new Set<number>();
  const counts = new Map<string, number>();
  let totalRounds = 0;
  let totalMs = 0;

  for (const s of log) {
    if (s.at) days.add(dayIndex(s.at));
    totalRounds += s.rounds ?? 0;
    totalMs += s.durationMs ?? 0;
    counts.set(s.gameId, (counts.get(s.gameId) ?? 0) + 1);
  }

  // Streak: walk back from today. Allow starting at yesterday so the streak
  // is still "alive" first thing in the morning before you have played.
  let streak = 0;
  let cursor = days.has(today) ? today : today - 1;
  if (days.has(cursor)) {
    while (days.has(cursor)) {
      streak++;
      cursor--;
    }
  }

  // Longest run anywhere in the history.
  const sorted = [...days].sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of sorted) {
    run = prev !== null && d === prev + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  longest = Math.max(longest, streak);

  const perGame = [...counts.entries()]
    .map(([gameId, count]) => {
      const meta = gameById(gameId);
      return {
        gameId,
        name: meta ? meta.name[lang] : gameId,
        icon: meta?.icon ?? 'ic-cards',
        count,
      };
    })
    .sort((a, b) => b.count - a.count);

  const top = perGame[0];

  return {
    totalSessions: log.length,
    totalRounds,
    totalMs,
    streak,
    longestStreak: longest,
    gamesTried: counts.size,
    favourite: top ? { gameId: top.gameId, name: top.name, count: top.count } : null,
    recentDays: Array.from({ length: 14 }, (_, i) => days.has(today - 13 + i)),
    playedToday: days.has(today),
    perGame,
  };
}

export function formatDuration(ms: number, lang: 'en' | 'hi'): string {
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return lang === 'en' ? `${mins}m` : `${mins} मिनट`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return lang === 'en' ? `${h}h ${m}m` : `${h} घं ${m} मि`;
}

/**
 * Pick something to play. Seventeen games is enough for choice paralysis, and
 * the answer to that is not another filter — it is one button.
 *
 * Weighted so it is actually useful: games you have never tried come first,
 * then ones you have not touched recently. Purely random would keep handing
 * you the same favourite.
 */
export function surprisePick(opts: {
  mode?: 'together' | 'long-distance';
  excludeId?: string;
} = {}): { gameId: string; band?: 'soft' | 'sensual' | 'wild' } | null {
  const log = readLog();
  const counts = new Map<string, number>();
  const lastAt = new Map<string, number>();
  for (const s of log) {
    counts.set(s.gameId, (counts.get(s.gameId) ?? 0) + 1);
    if (s.at) lastAt.set(s.gameId, Math.max(lastAt.get(s.gameId) ?? 0, s.at));
  }

  const pool = GAMES.filter((g) => {
    if (!g.ready) return false;
    if (g.id === opts.excludeId) return false;
    if (opts.mode && !g.supportedModes.includes(opts.mode)) return false;
    return true;
  });
  if (!pool.length) return null;

  const now = Date.now();
  const weighted = pool.map((g) => {
    const played = counts.get(g.id) ?? 0;
    // Never played is the strongest signal.
    let w = played === 0 ? 8 : 1;
    const last = lastAt.get(g.id);
    if (last) {
      const daysAgo = (now - last) / DAY;
      w += Math.min(4, daysAgo / 3);
    } else {
      w += 4;
    }
    return { g, w };
  });

  const total = weighted.reduce((t, x) => t + x.w, 0);
  let r = Math.random() * total;
  let chosen = weighted[0]!.g;
  for (const x of weighted) {
    r -= x.w;
    if (r <= 0) { chosen = x.g; break; }
  }

  // Only suggest a band the player has already unlocked by age declaration.
  if (chosen.bands?.length) {
    const declared = storage.get<Record<string, boolean>>('age-declarations', {});
    const allowed = chosen.bands.filter((b) =>
      b === 'soft' ? true : b === 'sensual' ? declared['18'] : declared['21']);
    const list = allowed.length ? allowed : (['soft'] as const);
    return { gameId: chosen.id, band: list[Math.floor(Math.random() * list.length)]! };
  }
  return { gameId: chosen.id };
}
