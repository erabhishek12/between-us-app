/**
 * DotsBoxesGame.tsx — draw lines, close boxes, claim them.
 *
 * BOARD MODEL
 * -----------
 * A 5x5 dot grid gives a 4x4 board of boxes. Edges are stored in two flat
 * arrays rather than one, because a horizontal and a vertical edge at the
 * same (row, col) are different edges and folding them into one index is the
 * classic source of off-by-one bugs here.
 *
 *   h[r][c]  horizontal edge below-left of dot (r, c)   rows 0..DOTS-1, cols 0..DOTS-2
 *   v[r][c]  vertical edge                              rows 0..DOTS-2, cols 0..DOTS-1
 *
 * Long distance: only (kind, row, col) travels. Box ownership and the extra
 * turn are derived identically on both sides.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { LangToggle } from '@/components/LangToggle';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { WinnerBanner } from '@/games/_shared/WinnerBanner';
import { LinkPill } from '@/games/_shared/LinkPill';
import { useProfile, avatarSrc } from '@/services/profile';
import type { GameContext } from '@/games/_shared/GameModule';
import shared from '@/games/_shared/shared.module.css';
import styles from './dotsBoxes.module.css';

const DOTS = 5;                 // 5 dots per side
const CELLS = DOTS - 1;         // 4x4 boxes
const TOTAL_BOXES = CELLS * CELLS;

type Seat = 'A' | 'B';
type DBAction = { t: 'line'; kind: 'h' | 'v'; r: number; c: number } | { t: 'restart' };

const emptyH = () => Array.from({ length: DOTS }, () => Array<boolean>(CELLS).fill(false));
const emptyV = () => Array.from({ length: CELLS }, () => Array<boolean>(DOTS).fill(false));

export function DotsBoxesGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const me = useProfile((s) => s.me);
  const partner = useProfile((s) => s.partner);

  const [h, setH] = useState<boolean[][]>(emptyH);
  const [v, setV] = useState<boolean[][]>(emptyV);
  const [boxes, setBoxes] = useState<(Seat | null)[]>(() => Array(TOTAL_BOXES).fill(null));
  const [turn, setTurn] = useState<Seat>('A');
  const [done, setDone] = useState(false);
  const [lastBox, setLastBox] = useState<number | null>(null);

  const hRef = useRef<boolean[][]>(emptyH());
  const vRef = useRef<boolean[][]>(emptyV());
  const boxRef = useRef<(Seat | null)[]>(Array(TOTAL_BOXES).fill(null));
  const turnRef = useRef<Seat>('A');
  const startRef = useRef(Date.now());

  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);

  /** Are all four sides of box (r, c) drawn? */
  const boxClosed = (hh: boolean[][], vv: boolean[][], r: number, c: number) =>
    !!hh[r]?.[c] && !!hh[r + 1]?.[c] && !!vv[r]?.[c] && !!vv[r]?.[c + 1];

  const applyLine = useCallback((kind: 'h' | 'v', r: number, c: number) => {
    if (done) return;

    const hh = hRef.current.map((row) => [...row]);
    const vv = vRef.current.map((row) => [...row]);

    if (kind === 'h') {
      if (hh[r]?.[c]) return;                 // already drawn
      hh[r]![c] = true;
    } else {
      if (vv[r]?.[c]) return;
      vv[r]![c] = true;
    }

    const who = turnRef.current;
    const nextBoxes = [...boxRef.current];
    let claimed = 0;

    // Only the boxes touching this edge can have been closed by it.
    const candidates: [number, number][] = kind === 'h'
      ? [[r - 1, c], [r, c]]
      : [[r, c - 1], [r, c]];

    for (const [br, bc] of candidates) {
      if (br < 0 || bc < 0 || br >= CELLS || bc >= CELLS) continue;
      const i = br * CELLS + bc;
      if (nextBoxes[i]) continue;
      if (boxClosed(hh, vv, br, bc)) {
        nextBoxes[i] = who;
        claimed++;
        setLastBox(i);
      }
    }

    hRef.current = hh; vRef.current = vv; boxRef.current = nextBoxes;
    setH(hh); setV(vv); setBoxes(nextBoxes);

    if (claimed > 0) {
      sound.play('match');
      ctx.haptics.impact();
    } else {
      sound.play('ui-tap');
      ctx.haptics.tap();
      // Closing a box earns another turn; otherwise it passes.
      turnRef.current = who === 'A' ? 'B' : 'A';
      setTurn(turnRef.current);
    }

    if (nextBoxes.every(Boolean)) {
      setDone(true);
      sound.play('session-complete');
      const a = nextBoxes.filter((x) => x === 'A').length;
      const b = nextBoxes.filter((x) => x === 'B').length;
      ctx.finish({
        gameId: 'dots-boxes',
        rounds: TOTAL_BOXES,
        durationMs: Date.now() - startRef.current,
        scores: { A: a, B: b },
      });
    }
  }, [ctx, done]);

  const applyRestart = useCallback(() => {
    hRef.current = emptyH(); vRef.current = emptyV();
    boxRef.current = Array(TOTAL_BOXES).fill(null);
    turnRef.current = 'A';
    startRef.current = Date.now();
    setH(emptyH()); setV(emptyV());
    setBoxes(Array(TOTAL_BOXES).fill(null));
    setTurn('A'); setDone(false); setLastBox(null);
    sound.play('ui-tap');
  }, []);

  const sync = useSyncedGame<DBAction>(ctx, (action) => {
    if (action.t === 'line') applyLine(action.kind, action.r, action.c);
    else if (action.t === 'restart') applyRestart();
  }, 'dotsboxes');

  const seats = usePlayerNames(sync.isHost, sync.isRemote);
  const mySeat: Seat = sync.isHost ? 'A' : 'B';
  const myTurn = !sync.isRemote || turn === mySeat;

  const draw = (kind: 'h' | 'v', r: number, c: number) => {
    if (!myTurn || done) return;
    if (kind === 'h' ? h[r]?.[c] : v[r]?.[c]) return;
    sync.dispatch({ t: 'line', kind, r, c });
  };

  /** Delay the banner so the last captured box registers. */
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    if (!done) { setShowResult(false); return; }
    const id = window.setTimeout(() => setShowResult(true), 1200);
    return () => window.clearTimeout(id);
  }, [done]);

  const scoreA = boxes.filter((x) => x === 'A').length;
  const scoreB = boxes.filter((x) => x === 'B').length;
  const winner = scoreA === scoreB ? null : scoreA > scoreB ? 'A' : 'B';

  /*
   * Result screen, held back briefly so the final captured box is visible.
   * Ending on a bare "Play again" button gave no sense of who actually won
   * the grid.
   */
  if (done && showResult) {
    return (
      <WinnerBanner
        winner={winner === null ? null : winner === 'A' ? 'a' : 'b'}
        meSeat={sync.isHost ? 'a' : 'b'}
        names={{ a: seats.a, b: seats.b }}
        score={{ a: scoreA, b: scoreB }}
        subtitle={lang === 'en' ? 'Boxes captured' : 'बॉक्स जीते'}
        onRestart={() => sync.dispatch({ t: 'restart' })}
        isRemote={sync.isRemote}
        haptics={ctx.haptics}
      />
    );
  }

  // Each seat's avatar, so a captured box shows whose it is.
  const faceFor = (s: Seat) => {
    const isMine = s === mySeat;
    return avatarSrc(isMine ? me : (partner ?? me));
  };

  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        <span className={shared.kicker}>
          {seats.a} {scoreA} — {scoreB} {seats.b}
        </span>
        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
      </div>

      <div className={styles.turnRow}>
        <span className={styles.seat} data-on={turn === 'A' && !done} data-who="A">{seats.a}</span>
        <span className={shared.kicker}>
          {myTurn
            ? lang === 'en' ? 'your turn' : 'तुम्हारी बारी'
            : lang === 'en' ? 'their turn' : 'उनकी बारी'}
        </span>
        <span className={styles.seat} data-on={turn === 'B' && !done} data-who="B">{seats.b}</span>
      </div>

      <div className={shared.arena}>
        <div
          className={styles.board}
          style={{
            gridTemplateColumns: `repeat(${CELLS}, 1fr 4fr) 1fr`,
            gridTemplateRows: `repeat(${CELLS}, 1fr 4fr) 1fr`,
          }}
        >
          {Array.from({ length: DOTS }, (_, r) => (
            <FragmentRow
              key={r}
              r={r}
              h={h} v={v} boxes={boxes}
              lastBox={lastBox}
              faceFor={faceFor}
              onDraw={draw}
              disabled={!myTurn || done}
            />
          ))}
        </div>
      </div>

      <div className={shared.actions}>
        {done ? (
          <Button full onClick={() => sync.dispatch({ t: 'restart' })}>
            {lang === 'en' ? 'Play again' : 'फिर खेलो'}
          </Button>
        ) : (
          <p className={shared.muted}>
            {lang === 'en'
              ? 'Close a box to claim it and go again.'
              : 'डिब्बा पूरा करो, वो तुम्हारा — और एक बारी और मिलेगी।'}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * One dot row plus the row of cells beneath it.
 *
 * Rendered as a helper so the grid stays readable: each row emits dots,
 * horizontal edges, then vertical edges and box faces.
 */
function FragmentRow({
  r, h, v, boxes, lastBox, faceFor, onDraw, disabled,
}: {
  r: number;
  h: boolean[][]; v: boolean[][]; boxes: (Seat | null)[];
  lastBox: number | null;
  faceFor: (s: Seat) => string;
  onDraw: (kind: 'h' | 'v', r: number, c: number) => void;
  disabled: boolean;
}) {
  const cells: React.ReactNode[] = [];

  // Dots and the horizontal edges between them.
  for (let c = 0; c < DOTS; c++) {
    cells.push(<span key={`d${r}-${c}`} className={styles.dot} />);
    if (c < CELLS) {
      cells.push(
        <button
          key={`h${r}-${c}`}
          className={styles.hEdge}
          data-on={h[r]?.[c] ? 'true' : undefined}
          onClick={() => onDraw('h', r, c)}
          disabled={disabled || !!h[r]?.[c]}
          aria-label={`Horizontal ${r},${c}`}
        />,
      );
    }
  }

  // The band of vertical edges and box faces below this dot row.
  if (r < CELLS) {
    for (let c = 0; c < DOTS; c++) {
      cells.push(
        <button
          key={`v${r}-${c}`}
          className={styles.vEdge}
          data-on={v[r]?.[c] ? 'true' : undefined}
          onClick={() => onDraw('v', r, c)}
          disabled={disabled || !!v[r]?.[c]}
          aria-label={`Vertical ${r},${c}`}
        />,
      );
      if (c < CELLS) {
        const i = r * CELLS + c;
        const owner = boxes[i];
        cells.push(
          <span
            key={`b${r}-${c}`}
            className={styles.box}
            data-owner={owner ?? undefined}
            data-pop={lastBox === i ? 'true' : undefined}
          >
            {owner && <img src={faceFor(owner)} alt="" className={styles.face} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />}
          </span>,
        );
      }
    }
  }

  return <>{cells}</>;
}

export default {
  id: 'dots-boxes',
  name: { en: 'Dots and Boxes', hi: 'डॉट्स एंड बॉक्सेस' },
  icon: 'ic-dots',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const,
  maxPlayers: 2 as const,
  View: DotsBoxesGame,
};
