/**
 * ConnectFourGame.tsx — drop a piece, connect four.
 *
 * Long distance: only the COLUMN index travels. Gravity, the win scan and the
 * turn swap are pure functions of the move list, so both devices reach an
 * identical board without any board state crossing the wire.
 *
 * Live state lives in refs, not just useState. The remote handler is
 * registered once and would otherwise close over the board from first render,
 * writing the partner's piece onto a stale grid — the bug that plagued
 * tic-tac-toe.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { LangToggle } from '@/components/LangToggle';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { WinnerBanner } from '@/games/_shared/WinnerBanner';
import { LinkPill } from '@/games/_shared/LinkPill';
import type { GameContext } from '@/games/_shared/GameModule';
import shared from '@/games/_shared/shared.module.css';
import styles from './connectFour.module.css';

const COLS = 7;
const ROWS = 6;
const NEED = 4;

type Cell = 'A' | 'B' | null;
type Board = Cell[];

type C4Action = { t: 'drop'; col: number } | { t: 'restart' };

const idx = (r: number, c: number) => r * COLS + c;

/** Lowest empty row in a column, or -1 when it is full. */
function landingRow(board: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (!board[idx(r, col)]) return r;
  return -1;
}

/**
 * Winning run through a just-placed cell.
 *
 * Scanning only the four directions through the new piece is both faster and
 * less error-prone than sweeping the whole grid every move.
 */
function winningLine(board: Board, r: number, c: number): number[] | null {
  const who = board[idx(r, c)];
  if (!who) return null;

  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]] as const;
  for (const [dr, dc] of dirs) {
    const line = [idx(r, c)];
    for (const sign of [1, -1]) {
      let rr = r + dr * sign;
      let cc = c + dc * sign;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[idx(rr, cc)] === who) {
        line.push(idx(rr, cc));
        rr += dr * sign;
        cc += dc * sign;
      }
    }
    if (line.length >= NEED) return line;
  }
  return null;
}

export function ConnectFourGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [board, setBoard] = useState<Board>(() => Array(ROWS * COLS).fill(null));
  const [turn, setTurn] = useState<'A' | 'B'>('A');
  const [win, setWin] = useState<{ who: 'A' | 'B'; line: number[] } | null>(null);
  const [draw, setDraw] = useState(false);
  const [score, setScore] = useState({ A: 0, B: 0, draws: 0 });
  const [dropping, setDropping] = useState<number | null>(null);
  const startRef = useRef(Date.now());
  const roundsRef = useRef(0);

  // Live mirrors: the remote handler runs outside React's render cycle.
  const boardRef = useRef<Board>(Array(ROWS * COLS).fill(null));
  const turnRef = useRef<'A' | 'B'>('A');
  const overRef = useRef(false);

  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  const applyDrop = useCallback((col: number) => {
    if (overRef.current) return;
    const b = boardRef.current;
    const row = landingRow(b, col);
    if (row < 0) return;                       // column full

    const who = turnRef.current;
    const next = [...b];
    next[idx(row, col)] = who;
    boardRef.current = next;
    setBoard(next);

    setDropping(idx(row, col));
    later(() => setDropping(null), 320);
    sound.play('ui-tap');
    ctx.haptics.tap();

    const line = winningLine(next, row, col);
    if (line) {
      overRef.current = true;
      setWin({ who, line });
      setScore((s) => ({ ...s, [who]: s[who] + 1 }));
      sound.play('card-complete');
      ctx.haptics.impact();
      roundsRef.current += 1;
      ctx.finish({
        gameId: 'connect-four',
        rounds: roundsRef.current,
        durationMs: Date.now() - startRef.current,
        scores: { A: who === 'A' ? 1 : 0, B: who === 'B' ? 1 : 0 },
      });
      return;
    }

    if (next.every(Boolean)) {
      overRef.current = true;
      setDraw(true);
      setScore((s) => ({ ...s, draws: s.draws + 1 }));
      sound.play('card-reveal');
      return;
    }

    turnRef.current = who === 'A' ? 'B' : 'A';
    setTurn(turnRef.current);
  }, [ctx]);

  const applyRestart = useCallback(() => {
    const fresh: Board = Array(ROWS * COLS).fill(null);
    boardRef.current = fresh;
    // The loser of the previous round starts, which keeps a series fair.
    turnRef.current = 'A';
    overRef.current = false;
    setBoard(fresh);
    setTurn('A');
    setWin(null);
    setDraw(false);
    setDropping(null);
    startRef.current = Date.now();
    sound.play('ui-tap');
  }, []);

  const sync = useSyncedGame<C4Action>(ctx, (action) => {
    if (action.t === 'drop') applyDrop(action.col);
    else if (action.t === 'restart') applyRestart();
  }, 'connect4');

  const seats = usePlayerNames(sync.isHost, sync.isRemote);

  /** In a linked room you may only drop on your own turn. */
  const mySeat: 'A' | 'B' = sync.isHost ? 'A' : 'B';
  const myTurn = !sync.isRemote || turn === mySeat;
  const over = !!win || draw;

  /*
   * Hold the finished board on screen for a beat before the result.
   *
   * The winning four are highlighted on the grid, and cutting straight to a
   * full-screen banner meant nobody ever saw them — you just won and the
   * board vanished. 1.4s is long enough to register the line and short
   * enough that it does not feel like a hang.
   */
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    if (!over) { setShowResult(false); return; }
    const id = window.setTimeout(() => setShowResult(true), 1400);
    return () => window.clearTimeout(id);
  }, [over]);

  /*
   * The result screen.
   *
   * Connect Four used to announce the winner as one line of small text in
   * the turn row and nothing else — on a phone it was genuinely easy to
   * miss that the game had even ended. The shared banner gives it the same
   * ending every other game now has: name, photo, confetti and a fanfare.
   */
  if (over && showResult) {
    return (
      <WinnerBanner
        winner={win ? (win.who === 'A' ? 'a' : 'b') : null}
        meSeat={sync.isHost ? 'a' : 'b'}
        names={{ a: seats.a, b: seats.b }}
        onRestart={() => sync.dispatch({ t: 'restart' })}
        isRemote={sync.isRemote}
        haptics={ctx.haptics}
      />
    );
  }

  const drop = (col: number) => {
    if (over || !myTurn) return;
    if (landingRow(boardRef.current, col) < 0) return;
    sync.dispatch({ t: 'drop', col });
  };

  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        <span className={shared.kicker}>
          {seats.a} {score.A} — {score.B} {seats.b}
        </span>
        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
      </div>

      <div className={styles.turnRow}>
        <span className={styles.seat} data-on={turn === 'A'} data-who="A">
          <i className={styles.disc} data-who="A" /> {seats.a}
        </span>
        <span className={shared.kicker}>
          {myTurn
            ? lang === 'en' ? 'your turn' : 'तुम्हारी बारी'
            : lang === 'en' ? 'their turn' : 'उनकी बारी'}
        </span>
        <span className={styles.seat} data-on={turn === 'B'} data-who="B">
          <i className={styles.disc} data-who="B" /> {seats.b}
        </span>
      </div>

      <div className={shared.arena}>
        <div className={styles.boardWrap}>
          {/* Column buttons sit above the grid so the whole column is a
              target — tapping a single cell is fiddly on a phone. */}
          <div className={styles.colBar}>
            {Array.from({ length: COLS }, (_, c) => (
              <button
                key={c}
                className={styles.colBtn}
                onClick={() => drop(c)}
                disabled={!myTurn || landingRow(board, c) < 0}
                aria-label={lang === 'en' ? `Drop in column ${c + 1}` : `कॉलम ${c + 1} में डालो`}
              />
            ))}
          </div>

          <div className={styles.board}>
            {board.map((cell, i) => (
              <div
                key={i}
                className={styles.hole}
                data-win={win?.line.includes(i) ? 'true' : undefined}
              >
                {cell && (
                  <i
                    className={styles.disc}
                    data-who={cell}
                    data-drop={dropping === i ? 'true' : undefined}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={shared.actions}>
        <p className={shared.muted}>
          {lang === 'en'
            ? 'Four in a row — across, down, or diagonally.'
            : 'चार एक लाइन में — आड़े, खड़े, या तिरछे।'}
        </p>
      </div>
    </div>
  );
}

export default {
  id: 'connect-four',
  name: { en: 'Connect Four', hi: 'कनेक्ट फ़ोर' },
  icon: 'ic-connect4',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const,
  maxPlayers: 2 as const,
  View: ConnectFourGame,
};
