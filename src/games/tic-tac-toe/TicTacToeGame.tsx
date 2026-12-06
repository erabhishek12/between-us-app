import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { useLang } from '@/services/i18n';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { LinkPill } from '@/games/_shared/LinkPill';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { WinnerBanner } from '@/games/_shared/WinnerBanner';
import { sound } from '@/services/sound';
import type { GameContext } from '@/games/_shared/GameModule';
import shared from '@/games/_shared/shared.module.css';
import styles from './TicTacToe.module.css';

type Cell = 'A' | 'B' | null;
type Board = Cell[];

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
] as const;

const SERIES = 5;

/**
 * One-glyph seat label. Uses Array.from so a multi-byte character (Devanagari,
 * an emoji in a nickname) is not sliced in half the way name[0] would.
 */
function initial(name: string): string {
  return Array.from(name.trim())[0] ?? '?';
}

function winnerOf(b: Board): { player: Cell; line: readonly number[] } | null {
  for (const line of LINES) {
    const [a, c, d] = line;
    const v = b[a];
    if (v && v === b[c] && v === b[d]) return { player: v, line };
  }
  return null;
}

type TicAction = { t: 'place'; i: number } | { t: 'restart' };

export function TicTacToeGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [board, setBoard] = useState<Board>(Array(9).fill(null));
  const [turn, setTurn] = useState<'A' | 'B'>('A');
  const [score, setScore] = useState({ A: 0, B: 0, draws: 0 });
  const [round, setRound] = useState(1);
  const [result, setResult] = useState<{ player: Cell; line: readonly number[] } | null>(null);
  const [isDraw, setIsDraw] = useState(false);
  const [seriesOver, setSeriesOver] = useState(false);
  const timers = useRef<number[]>([]);

  /**
   * Live mirrors of the board and whose turn it is.
   *
   * applyPlace is invoked from two places: a local tap, and a message from the
   * partner. The message path runs inside a handler registered once, so it
   * closed over the board and turn from FIRST render — it wrote the partner's
   * mark onto a stale board and then computed the wrong next turn.
   *
   * Refs are read at call time, so both paths see the same live values.
   */
  const boardRef = useRef<Board>(Array(9).fill(null));
  const turnRef = useRef<'A' | 'B'>('A');
  const lockRef = useRef(false);
  /** Live round number, so the end-of-round timer never reads a stale value. */
  const roundRef = useRef(1);
  /** Live score, because setScore is async and the end-of-series timer
   *  fires after it — reading state there gave a stale tally. */
  const scoreRef = useRef({ A: 0, B: 0, draws: 0 });
  const startedRef = useRef(Date.now());

  /**
   * Report the finished series.
   *
   * ctx.finish drives the shared summary card, the progress page and the
   * streak. Nothing was calling it, so a completed best-of-five vanished.
   */
  const reportSeries = () => {
    ctx.finish({
      gameId: 'tic-tac-toe',
      rounds: SERIES,
      durationMs: Date.now() - startedRef.current,
      scores: { ...scoreRef.current },
    });
  };

  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  /**
   * Long distance.
   *
   * The board is fully determined by the sequence of moves, so only the
   * square index travels. Both devices then run the identical win check —
   * no board state is ever transmitted and the two cannot disagree.
   *
   * Turn ownership comes from whose mark is next, not from a local flag: A is
   * the host, B is the guest. A dropped message can therefore never leave
   * both players able to move.
   */
  const sync = useSyncedGame<TicAction>(ctx, (action) => {
    if (action.t === 'place') applyPlace(action.i);
    else if (action.t === 'restart') applyRestart();
  }, 'tictactoe');

  // Real display names for the two seats. Seat A is always the host, so the
  // labels mean the same thing on both devices.
  const names = usePlayerNames(sync.isHost, sync.isRemote);

  const applyPlace = useCallback((i: number) => {
    // Read the LIVE board, not the one captured when this callback was made.
    const cur = boardRef.current;
    if (lockRef.current || cur[i]) return;

    const mark = turnRef.current;
    const next = [...cur];
    next[i] = mark;
    boardRef.current = next;
    setBoard(next);
    sound.play('ui-tap');
    ctx.haptics.tap();

    const win = winnerOf(next);
    if (win) {
      lockRef.current = true;               // no more moves until the reset
      setResult(win);
      sound.play('card-complete');
      scoreRef.current = {
        ...scoreRef.current,
        [win.player as 'A' | 'B']: scoreRef.current[win.player as 'A' | 'B'] + 1,
      };
      setScore({ ...scoreRef.current });
      // Schedule OUTSIDE any updater: updaters can run twice, which would
      // queue the round transition twice and skip a round.
      const decided = roundRef.current >= SERIES;
      later(() => {
        if (decided) { setSeriesOver(true); sound.play('session-complete'); reportSeries(); }
        else nextRound();
      }, 1400);
      return;
    }

    if (next.every(Boolean)) {
      lockRef.current = true;
      setIsDraw(true);
      scoreRef.current = { ...scoreRef.current, draws: scoreRef.current.draws + 1 };
      setScore({ ...scoreRef.current });
      sound.play('card-pass');
      const last = roundRef.current >= SERIES;
      later(() => {
        if (last) { setSeriesOver(true); reportSeries(); }
        else nextRound();
      }, 1200);
      return;
    }

    const nextTurn = mark === 'A' ? 'B' : 'A';
    turnRef.current = nextTurn;
    setTurn(nextTurn);
  }, [ctx]);   // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * A tap. In together mode both players share the screen so anyone may move;
   * in long distance only the owner of the current mark may.
   */
  const place = (i: number) => {
    if (lockRef.current || boardRef.current[i] || seriesOver) return;
    if (sync.isRemote) {
      // Host owns A, guest owns B. This only works because the lobby now
      // threads host= through the play URL — without it BOTH devices read
      // host=false, both claimed 'B', and since play always opens on A's
      // turn NEITHER side could ever move. That was the frozen board.
      const mine = sync.isHost ? 'A' : 'B';
      if (turnRef.current !== mine) return;
    }
    sync.dispatch({ t: 'place', i });
  };

  const nextRound = () => {
    boardRef.current = Array(9).fill(null);
    lockRef.current = false;
    setBoard(Array(9).fill(null));
    setResult(null);
    setIsDraw(false);
    roundRef.current += 1;
    setRound((r) => r + 1);
    // Loser starts the next round. Derive from the ref so both devices agree.
    const starter = turnRef.current === 'A' ? 'B' : 'A';
    turnRef.current = starter;
    setTurn(starter);
  };

  const applyRestart = () => {
    boardRef.current = Array(9).fill(null);
    turnRef.current = 'A';
    lockRef.current = false;
    roundRef.current = 1;
    setBoard(Array(9).fill(null));
    setScore({ A: 0, B: 0, draws: 0 });
    setRound(1);
    setResult(null);
    setIsDraw(false);
    setSeriesOver(false);
    setTurn('A');
  };

  const restart = () => sync.dispatch({ t: 'restart' });

  if (seriesOver) {
    // Seat A is always the host, so both devices compute the same winner
    // from the same synced score and show the same face.
    const champ = score.A === score.B ? null : score.A > score.B ? 'a' : 'b';
    return (
      <WinnerBanner
        winner={champ}
        meSeat={sync.isHost ? 'a' : 'b'}
        names={{ a: names.a, b: names.b }}
        score={{ a: score.A, b: score.B }}
        subtitle={lang === 'en' ? `Best of ${SERIES}` : `${SERIES} में से`}
        onRestart={restart}
        isRemote={sync.isRemote}
        haptics={ctx.haptics}
      />
    );
  }

  const myMark = sync.isHost ? 'A' : 'B';
  const myTurn = !sync.isRemote || turn === myMark;

  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
        <span className={shared.score}>
          <span className={shared.scoreA}>{names.a} {score.A}</span>
          <span>·</span>
          <span className={shared.scoreB}>{names.b} {score.B}</span>
        </span>
        <span className={shared.kicker}>
          {lang === 'en' ? `Round ${round} of ${SERIES}` : `राउंड ${round} / ${SERIES}`}
        </span>
      </div>

      <div className={styles.turnRow}>
        <span
          className={`${styles.turnTag} ${turn === 'A' ? styles.turnOnA : ''}`}
          title={names.a}
        >
          {initial(names.a)}
        </span>
        <span className={shared.kicker}>
          {isDraw
            ? lang === 'en' ? 'Draw' : 'बराबरी'
            : result
              ? lang === 'en'
                ? `${result.player === 'A' ? names.a : names.b} takes it`
                : `${result.player === 'A' ? names.a : names.b} जीता`
              : /* In long distance say WHOSE turn it is. The old copy read
                   "your turn" on both screens, so a player whose taps were
                   correctly being ignored had no idea why. */
                sync.isRemote
                  ? myTurn
                    ? lang === 'en' ? 'Your turn' : 'तुम्हारी बारी'
                    : lang === 'en' ? 'Their turn' : 'उनकी बारी'
                  : lang === 'en'
                    ? `${turn === 'A' ? names.a : names.b}'s turn`
                    : `${turn === 'A' ? names.a : names.b} की बारी`}
        </span>
        <span
          className={`${styles.turnTag} ${turn === 'B' ? styles.turnOnB : ''}`}
          title={names.b}
        >
          {initial(names.b)}
        </span>
      </div>

      <div className={shared.arena}>
        <div className={`${styles.board} ${myTurn ? '' : styles.boardWaiting}`} role="grid">
          {board.map((cell, i) => {
            const isWin = result?.line.includes(i);
            return (
              <button
                key={i}
                className={`${styles.cell} ${isWin ? styles.cellWin : ''}`}
                onClick={() => place(i)}
                disabled={Boolean(cell) || Boolean(result) || isDraw || !myTurn}
                aria-label={`Cell ${i + 1}${cell ? `, ${cell}` : ', empty'}`}
              >
                {cell === 'A' && <span className={`${styles.mark} ${styles.markA} animPop`}>✕</span>}
                {cell === 'B' && <span className={`${styles.mark} ${styles.markB} animPop`}>◯</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className={shared.actions}>
        <Button variant="ghost" onClick={restart}>
          {lang === 'en' ? 'Restart series' : 'सीरीज़ दोबारा'}
        </Button>
      </div>
    </div>
  );
}

export default {
  id: 'tic-tac-toe',
  name: { en: 'Tic-Tac-Toe', hi: 'टिक-टैक-टो' },
  icon: 'ic-xo',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const,
  maxPlayers: 2 as const,
  View: TicTacToeGame,
};
