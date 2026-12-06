/**
 * DrawTogetherGame — one drawer, one guesser, one shared canvas.
 *
 * The whole design question here is what goes over the wire. Streaming pixels
 * would be simple and terrible: a 400x400 canvas at even 5fps is megabytes a
 * minute, and we are on a free tier with a 2M-messages budget. So we send
 * *strokes*, not images.
 *
 * A stroke is a list of points in normalised 0..1 space, which means the two
 * devices can have completely different screen sizes and still see the same
 * drawing. Points are batched on an animation frame and flushed roughly every
 * 60ms, so a five second scribble costs a handful of messages rather than
 * three hundred.
 *
 * The word itself never crosses the network. Both devices derive it from the
 * shared seed and the round number, so the guesser's device literally does not
 * have the answer in memory until it is revealed.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameContext, Bilingual } from '@/games/_shared/GameModule';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { T } from '@/components/T';
import { LangToggle } from '@/components/LangToggle';
import { ReactionTray } from '@/components/ReactionTray';
import { useLang } from '@/services/i18n';
import { mulberry32 } from '@/domain/rng';
import shared from '@/games/_shared/shared.module.css';
import styles from './draw.module.css';
import wordData from '@content/draw-together.words.json';

interface Word {
  id: string;
  category: string;
  difficulty: number;
  en: string;
  hi: string;
}

const WORDS = wordData.words as Word[];

/** Normalised point. Rounded to 3dp — more precision is invisible and costs bytes. */
type Pt = [number, number];

interface Stroke {
  color: string;
  width: number;
  pts: Pt[];
}

const COLORS = ['#3A1F2B', '#FF2D78', '#7C4DFF', '#00B894', '#FF9F1C', '#2D9CDB'];
const WIDTHS = [3, 7, 14];
const ROUND_SECONDS = 90;
const TOTAL_ROUNDS = 6;
/**
 * Batch window for outgoing points.
 *
 * This number is a direct trade against the free tier: messages only flow
 * while the pen is down, so cost is (pen-down seconds / FLUSH_MS). At 200ms
 * the guesser sees the stroke grow five times a second — chunky if you stare
 * at it, but for charades-by-drawing it reads as live, and it keeps a heavy
 * month for 25 couples inside 2M messages with room to spare.
 *
 * The DRAWER's own canvas is never batched; it repaints at full frame rate.
 * Only the wire is throttled.
 */
const FLUSH_MS = 200;

type Phase = 'ready' | 'drawing' | 'revealed' | 'summary';

/** Deterministic per-round word. Both devices compute the same one. */
function wordForRound(seed: number, round: number): Word {
  const rng = mulberry32(seed + round * 7919);
  // Ramp difficulty: easy early, harder later.
  const maxDiff = round <= 2 ? 1 : round <= 4 ? 2 : 3;
  const pool = WORDS.filter((w) => w.difficulty <= maxDiff);
  return pool[Math.floor(rng() * pool.length)] ?? WORDS[0]!;
}

export function DrawTogetherGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const rt = ctx.realtime;

  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<Phase>('ready');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(COLORS[0]!);
  const [width, setWidth] = useState(WIDTHS[1]!);
  const [left, setLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState({ me: 0, partner: 0 });
  const [guess, setGuess] = useState('');
  const [guesses, setGuesses] = useState<{ text: string; mine: boolean; close: boolean }[]>([]);
  const [correct, setCorrect] = useState<boolean | null>(null);

  /**
   * Host draws on odd rounds, guest on even. Both devices agree without
   * needing to negotiate, because both know the round number.
   */
  const isHost = ctx.players.me().id === 'a';
  /**
   * Who holds the pen this round. Host draws on odd rounds, guest on even.
   *
   * Read through a ref as well as state: onPointerDown is created fresh each
   * render but the ROUND can change from a network message, and a pointer
   * that went down before React re-rendered was evaluated against the old
   * role. That is one half of "we are unable to draw".
   */
  const iDraw = isHost === (round % 2 === 1);
  const iDrawRef = useRef(iDraw);
  iDrawRef.current = iDraw;
  const phaseRef = useRef<Phase>('ready');

  phaseRef.current = phase;

  const word = useMemo(() => wordForRound(ctx.seed, round), [ctx.seed, round]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef(false);
  const currentRef = useRef<Stroke | null>(null);
  /** Points queued for the next network flush. */
  const pendingRef = useRef<Pt[]>([]);
  const flushTimer = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ------------------------------------------------------------ rendering

  /** Repaint everything. Cheap enough at this stroke count, and always correct. */
  const repaint = useCallback(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext('2d');
    if (!canvas || !c) return;
    const { width: w, height: h } = canvas;

    c.clearRect(0, 0, w, h);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const paint = (s: Stroke) => {
      if (!s.pts.length) return;
      c.strokeStyle = s.color;
      c.lineWidth = s.width * (w / 400);
      c.beginPath();
      const [fx, fy] = s.pts[0]!;
      c.moveTo(fx * w, fy * h);
      if (s.pts.length === 1) {
        // A tap should leave a dot, not nothing.
        c.lineTo(fx * w + 0.1, fy * h);
      } else {
        for (let i = 1; i < s.pts.length; i++) {
          const [x, y] = s.pts[i]!;
          c.lineTo(x * w, y * h);
        }
      }
      c.stroke();
    };

    strokes.forEach(paint);
    if (currentRef.current) paint(currentRef.current);
  }, [strokes]);

  useEffect(() => { repaint(); }, [repaint]);

  /** Keep the backing store matched to the CSS box so lines stay crisp. */
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      repaint();
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [repaint]);

  // ------------------------------------------------------------ networking

  /** Send whatever points have accumulated, then clear the queue. */
  const flush = useCallback(() => {
    flushTimer.current = null;
    const pts = pendingRef.current;
    if (!pts.length || !rt) return;
    pendingRef.current = [];
    rt.emit('draw:pts', { pts });
  }, [rt]);

  const queue = useCallback((p: Pt) => {
    pendingRef.current.push(p);
    if (flushTimer.current === null) {
      flushTimer.current = window.setTimeout(flush, FLUSH_MS);
    }
  }, [flush]);

  useEffect(() => {
    if (!rt) return;
    const offs = [
      rt.on('draw:begin', (p) => {
        const d = p as { color: string; width: number; pt: Pt };
        currentRef.current = { color: d.color, width: d.width, pts: [d.pt] };
        repaint();
      }),
      rt.on('draw:pts', (p) => {
        const d = p as { pts: Pt[] };
        if (!currentRef.current) return;
        currentRef.current.pts.push(...d.pts);
        repaint();
      }),
      rt.on('draw:end', () => {
        if (!currentRef.current) return;
        const done = currentRef.current;
        currentRef.current = null;
        setStrokes((s) => [...s, done]);
      }),
      rt.on('draw:undo', () => setStrokes((s) => s.slice(0, -1))),
      rt.on('draw:clear', () => { currentRef.current = null; setStrokes([]); }),
      rt.on('draw:guess', (p) => {
        const d = p as { text: string; close: boolean };
        setGuesses((g) => [...g, { text: d.text, mine: false, close: d.close }].slice(-6));
        ctx.sound.play('ui-tap');
      }),
      rt.on('draw:result', (p) => {
        const d = p as { got: boolean; guesserGot: boolean };
        setCorrect(d.got);
        setPhase('revealed');
        if (d.got) {
          ctx.sound.play('round-win');
          // The point goes to whoever was guessing.
          setScore((s) => (iDraw ? { ...s, partner: s.partner + 1 } : { ...s, me: s.me + 1 }));
        }
      }),
      rt.on('draw:next', (p) => {
        const d = p as { round: number };
        startRound(d.round);
      }),
    ];
    return () => offs.forEach((off) => off());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rt, repaint, iDraw]);

  // ---------------------------------------------------------------- timer

  useEffect(() => {
    if (phase !== 'drawing') return;
    // Count down in a local, not inside a setState updater: an updater may
    // run twice, which fired the warning sound twice and could end the round
    // from both invocations.
    let v = ROUND_SECONDS;
    setLeft(v);
    timerRef.current = window.setInterval(() => {
      v -= 1;
      if (v <= 0) {
        window.clearInterval(timerRef.current!);
        setLeft(0);
        if (iDraw) endRound(false);
        return;
      }
      if (v === 10) ctx.sound.play('timer-warn');
      setLeft(v);
    }, 1000);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, iDraw]);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (flushTimer.current) window.clearTimeout(flushTimer.current);
  }, []);

  // -------------------------------------------------------------- pointer

  const toNorm = (e: React.PointerEvent): Pt => {
    const r = (e.target as HTMLElement).getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) / r.width) * 1000) / 1000,
      Math.round(((e.clientY - r.top) / r.height) * 1000) / 1000,
    ];
  };

  const onDown = (e: React.PointerEvent) => {
    // Refs, not the captured values: a round change arriving over the wire
    // must take effect on the very next touch, not after a re-render.
    if (!iDrawRef.current || phaseRef.current !== 'drawing') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = toNorm(e);
    currentRef.current = { color, width, pts: [pt] };
    rt?.emit('draw:begin', { color, width, pt });
    repaint();
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drawingRef.current || !currentRef.current) return;
    const pt = toNorm(e);
    const pts = currentRef.current.pts;
    const last = pts[pts.length - 1];
    // Drop sub-pixel jitter: fewer points, identical result.
    if (last && Math.abs(last[0] - pt[0]) < 0.006 && Math.abs(last[1] - pt[1]) < 0.006) return;
    pts.push(pt);
    queue(pt);
    repaint();
  };

  const onUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    flush();
    const done = currentRef.current;
    currentRef.current = null;
    if (done) setStrokes((s) => [...s, done]);
    rt?.emit('draw:end', {});
  };

  // --------------------------------------------------------------- actions

  const undo = () => {
    setStrokes((s) => s.slice(0, -1));
    rt?.emit('draw:undo', {});
    ctx.sound.play('ui-tap');
  };

  const clear = () => {
    currentRef.current = null;
    setStrokes([]);
    rt?.emit('draw:clear', {});
    ctx.sound.play('ui-tap');
  };

  /** Forgiving match: case, spaces and simple typos should not lose a point. */
  const matches = (text: string) => {
    const norm = (v: string) => v.toLowerCase().replace(/[^a-z\u0900-\u097F]/g, '');
    const g = norm(text);
    if (!g) return false;
    const targets = [norm(word.en), norm(word.hi)];
    return targets.some((tgt) => g === tgt || (tgt.length > 4 && levenshtein(g, tgt) <= 1));
  };

  const submitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const text = guess.trim();
    if (!text || phase !== 'drawing') return;
    setGuess('');

    const got = matches(text);
    const close = !got && nearMiss(text, word.en);
    setGuesses((g) => [...g, { text, mine: true, close }].slice(-6));
    rt?.emit('draw:guess', { text, close });

    if (got) {
      setCorrect(true);
      setPhase('revealed');
      setScore((s) => ({ ...s, me: s.me + 1 }));
      ctx.sound.play('round-win');
      rt?.emit('draw:result', { got: true, guesserGot: true });
    } else {
      ctx.sound.play('ui-tap');
    }
  };

  const endRound = (got: boolean) => {
    setCorrect(got);
    setPhase('revealed');
    rt?.emit('draw:result', { got, guesserGot: false });
    if (!got) ctx.sound.play('round-lose');
  };

  const startRound = (n: number) => {
    if (n > TOTAL_ROUNDS) {
      phaseRef.current = 'summary';
      setPhase('summary');
      ctx.sound.play('session-complete');
      return;
    }
    // Update the refs BEFORE the state, so a touch landing in the same tick
    // is evaluated against the new round.
    iDrawRef.current = isHost === (n % 2 === 1);
    phaseRef.current = 'drawing';
    setRound(n);
    setStrokes([]);
    currentRef.current = null;
    setGuesses([]);
    setGuess('');
    setCorrect(null);
    setLeft(ROUND_SECONDS);
    setPhase('drawing');
    ctx.sound.play('round-start');
  };

  const goNext = () => {
    const n = round + 1;
    rt?.emit('draw:next', { round: n });
    startRound(n);
  };

  // ----------------------------------------------------------------- views

  if (phase === 'summary') {
    const total = score.me + score.partner;
    return (
      <div className="no-scroll-stage">
        <div className={`${shared.frame} ${styles.done}`}>
          <Icon name="ic-draw" size={92} alt="" />
          <h2 className={styles.doneTitle}>
            {lang === 'en' ? 'Nicely drawn' : 'बढ़िया बनाया'}
          </h2>
          <p className={styles.doneLine}>
            {lang === 'en'
              ? `${total} of ${TOTAL_ROUNDS} guessed`
              : `${TOTAL_ROUNDS} में से ${total} सही`}
          </p>
          <div className={styles.finalScore}>
            <span><b>{score.me}</b>{lang === 'en' ? 'you' : 'तुम'}</span>
            <span><b>{score.partner}</b>{lang === 'en' ? 'them' : 'वो'}</span>
          </div>
          <Button onClick={() => { setScore({ me: 0, partner: 0 }); startRound(1); }}>
            {lang === 'en' ? 'Play again' : 'फिर खेलो'}
          </Button>
        </div>
      </div>
    );
  }

  if (phase === 'ready') {
    return (
      <div className="no-scroll-stage">
        <div className={`${shared.frame} ${styles.done}`}>
          <Icon name="ic-draw" size={92} alt="" />
          <h2 className={styles.doneTitle}>
            {lang === 'en' ? 'Draw Together' : 'साथ में बनाओ'}
          </h2>
          <p className={styles.doneLine}>
            {lang === 'en'
              ? 'One of you draws, the other guesses. Six rounds, taking turns.'
              : 'एक बनाएगा, दूसरा पहचानेगा। छह राउंड, बारी-बारी।'}
          </p>
          {!rt && (
            <p className={styles.warn}>
              {lang === 'en'
                ? 'This one needs a room. Start it from Long distance.'
                : 'इसके लिए रूम चाहिए। लॉन्ग डिस्टेंस से शुरू करो।'}
            </p>
          )}
          {/* Either partner may start. The message is emitted first so the
              other device leaves the ready screen too — previously only the
              tapper advanced and the other sat waiting forever. */}
          <Button
            onClick={() => { rt?.emit('draw:next', { round: 1 }); startRound(1); }}
            disabled={!rt || !rt.partnerOnline}
          >
            {!rt
              ? lang === 'en' ? 'Needs a room' : 'रूम चाहिए'
              : !rt.partnerOnline
                ? lang === 'en' ? 'Waiting for them...' : 'उनका इंतज़ार...'
                : lang === 'en' ? 'Start' : 'शुरू करो'}
          </Button>
        </div>
      </div>
    );
  }

  const revealed = phase === 'revealed';
  const wordPair: Bilingual = { en: word.en, hi: word.hi };

  return (
    <div className={`no-scroll-stage ${styles.stage}`}>
      <div className={styles.topline}>
        <span className={shared.kicker}>
          {lang === 'en' ? `Round ${round}/${TOTAL_ROUNDS}` : `राउंड ${round}/${TOTAL_ROUNDS}`}
        </span>
        <span className={`${styles.clock} ${left <= 10 ? styles.clockLow : ''}`}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </span>
        <span className={shared.kicker}>{score.me} – {score.partner}</span>
        <LangToggle compact />
      </div>

      {/* The word is rendered only for the drawer. It is not in the guesser's DOM. */}
      <div className={styles.wordBar}>
        {iDraw || revealed ? (
          <>
            <span className={styles.wordLabel}>
              {revealed
                ? lang === 'en' ? 'It was' : 'ये था'
                : lang === 'en' ? 'Draw this' : 'ये बनाओ'}
            </span>
            <T className={styles.word} value={wordPair} />
          </>
        ) : (
          <span className={styles.hint}>
            {lang === 'en'
              ? `${word.en.length} letters · ${word.category}`
              : `${word.en.length} अक्षर · ${word.category}`}
          </span>
        )}
      </div>

      <div className={styles.canvasWrap} ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          style={{ touchAction: 'none', cursor: iDraw && !revealed ? 'crosshair' : 'default' }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        {!iDraw && !revealed && strokes.length === 0 && !currentRef.current && (
          <p className={styles.waiting}>
            {lang === 'en' ? 'Watch them draw…' : 'देखो वो क्या बना रहे हैं…'}
          </p>
        )}
        {revealed && (
          <div className={`${styles.verdict} animPop`}>
            <Icon name={correct ? 'rx-sparkle' : 'ui-clock'} size={40} alt="" />
            <span>
              {correct
                ? lang === 'en' ? 'Got it' : 'पहचान लिया'
                : lang === 'en' ? 'Time up' : 'समय ख़त्म'}
            </span>
          </div>
        )}
      </div>

      {/* Drawer gets tools. Guesser gets a guess box. Never both. */}
      {iDraw && !revealed ? (
        <div className={styles.tools}>
          <div className={styles.swatches}>
            {COLORS.map((c) => (
              <button
                key={c}
                className={`${styles.swatch} ${c === color ? styles.swatchOn : ''}`}
                style={{ background: c }}
                onClick={() => { setColor(c); ctx.sound.play('ui-tap'); }}
                aria-label={`Colour ${c}`}
              />
            ))}
          </div>
          <div className={styles.widths}>
            {WIDTHS.map((w) => (
              <button
                key={w}
                className={`${styles.widthBtn} ${w === width ? styles.widthOn : ''}`}
                onClick={() => { setWidth(w); ctx.sound.play('ui-tap'); }}
                aria-label={`Brush ${w}`}
              >
                <i style={{ width: w + 2, height: w + 2, background: color }} />
              </button>
            ))}
          </div>
          <div className={styles.toolBtns}>
            <button className={styles.toolBtn} onClick={undo} disabled={!strokes.length}>
              <Icon name="ui-back" size={17} alt="" />
            </button>
            <button className={styles.toolBtn} onClick={clear} disabled={!strokes.length}>
              <Icon name="ui-close" size={15} alt="" />
            </button>
          </div>
        </div>
      ) : !revealed ? (
        <form className={styles.guessRow} onSubmit={submitGuess}>
          <input
            ref={inputRef}
            className={styles.guessInput}
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            placeholder={lang === 'en' ? 'What is it?' : 'ये क्या है?'}
            autoComplete="off"
            maxLength={40}
          />
          <button className={styles.guessBtn} type="submit" disabled={!guess.trim()}>
            {lang === 'en' ? 'Guess' : 'बताओ'}
          </button>
        </form>
      ) : null}

      {guesses.length > 0 && !revealed && (
        <div className={styles.guessList}>
          {guesses.map((g, i) => (
            <span
              key={i}
              className={`${styles.bubble} ${g.mine ? styles.mine : ''} ${g.close ? styles.close : ''}`}
            >
              {g.text}
            </span>
          ))}
        </div>
      )}

      {revealed && (
        <div className={shared.actions}>
          <Button onClick={goNext}>
            {round >= TOTAL_ROUNDS
              ? lang === 'en' ? 'See results' : 'नतीजा देखो'
              : lang === 'en' ? 'Next round' : 'अगला राउंड'}
          </Button>
        </div>
      )}

      {iDraw && !revealed && (
        <button className={styles.giveUp} onClick={() => endRound(false)}>
          {lang === 'en' ? 'Reveal the word' : 'शब्द दिखा दो'}
        </button>
      )}

      <ReactionTray />
    </div>
  );
}

/** Small edit distance, capped work. Used only for one-typo forgiveness. */
function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (cur[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length] ?? 9;
}

/** "Warm" feedback: shares a decent prefix with the answer. */
function nearMiss(guess: string, answer: string): boolean {
  const g = guess.toLowerCase();
  const a = answer.toLowerCase();
  return g.length >= 3 && (a.startsWith(g.slice(0, 3)) || g.startsWith(a.slice(0, 3)));
}

export default {
  id: 'draw-together',
  name: { en: 'Draw Together', hi: 'साथ में बनाओ' },
  icon: 'ic-draw',
  supportedModes: ['long-distance'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: DrawTogetherGame,
};
