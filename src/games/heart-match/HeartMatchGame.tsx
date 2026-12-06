import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { assets } from '@/domain/assets';
import { shuffle, derive } from '@/domain/rng';
import { useLang } from '@/services/i18n';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { LinkPill } from '@/games/_shared/LinkPill';
import { sound } from '@/services/sound';
import type { GameContext } from '@/games/_shared/GameModule';
import shared from '@/games/_shared/shared.module.css';
import styles from './HeartMatch.module.css';

/** Tiles reuse the icon set — no extra art needed. */
const ICONS = [
  'rx-heart', 'rx-flame', 'rx-sparkle', 'rx-kiss', 'rx-note', 'rx-drop',
  'rx-bolt', 'rx-flower', 'ic-cards', 'ic-dice', 'ic-hearts', 'ic-puzzle',
  'ic-brain', 'ic-roulette', 'ic-hot', 'ic-quiz', 'ic-draw', 'ic-photo',
] as const;

const SIZES = [
  { id: 'easy', cols: 4, pairs: 8, en: 'Easy', hi: 'आसान' },
  { id: 'medium', cols: 4, pairs: 10, en: 'Medium', hi: 'मध्यम' },
  { id: 'hard', cols: 6, pairs: 18, en: 'Hard', hi: 'मुश्किल' },
] as const;

interface Tile {
  key: number;
  icon: string;
  matched: boolean;
}

type MatchAction =
  | { t: 'flip'; i: number }
  | { t: 'begin'; size: (typeof SIZES)[number] }
  | { t: 'exit' };

export function HeartMatchGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [size, setSize] = useState<(typeof SIZES)[number] | null>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const locked = useRef(false);
  const timers = useRef<number[]>([]);

  /*
   * Live mirrors of the board.
   *
   * applyFlip runs from two places: a local tap, and a message from the
   * partner. Both schedule a 380ms timeout that rebuilds the board. That
   * timeout closed over `tiles`, `open` and `streak` as they were when it
   * was SCHEDULED, so a partner tap arriving inside that window was
   * silently reverted — the tile flipped back and the match was lost.
   *
   * Refs are read at call time, so both paths always see the live board.
   */
  const tilesRef = useRef<Tile[]>([]);
  const openRef = useRef<number[]>([]);
  const streakRef = useRef(0);
  const doneRef = useRef(false);

  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);

  useEffect(() => {
    if (!startedAt || done) return;
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [startedAt, done]);

  const applyBegin = (s: (typeof SIZES)[number]) => {
    sound.unlock();
    // Two INDEPENDENT generators, not two draws from the shared stream.
    // ctx.rng's output depends on how many times it has already been called,
    // so one extra call on one device desynced the board permanently.
    const rPick = derive(ctx.seed, 'hm:pick', s.pairs);
    const rDeck = derive(ctx.seed, 'hm:deck', s.pairs);
    const picked = shuffle(ICONS, rPick).slice(0, s.pairs);
    const deck = shuffle([...picked, ...picked], rDeck).map((icon, i) => ({
      key: i, icon, matched: false,
    }));
    // The refs must be reset alongside the state, or a restart keeps
    // playing against the previous board.
    tilesRef.current = deck;
    openRef.current = [];
    streakRef.current = 0;
    doneRef.current = false;
    locked.current = false;

    setSize(s);
    setTiles(deck);
    setOpen([]);
    setMoves(0);
    setStreak(0);
    setBest(0);
    setDone(false);
    setElapsed(0);
    setStartedAt(Date.now());
  };

  /**
   * Long distance.
   *
   * The tile layout is shuffled from ctx.rng, which is seeded the same on both
   * devices, so both see an identical board without it being sent. Only taps
   * travel. Turn taking is intentionally loose here — memory is more fun when
   * either partner can shout and tap — so any player may flip.
   */
  const sync = useSyncedGame<MatchAction>(ctx, (action) => {
    if (action.t === 'flip') applyFlip(action.i);
    else if (action.t === 'begin') applyBegin(action.size);
    else if (action.t === 'exit') setSize(null);
  }, 'heartmatch');

  const applyFlip = useCallback((idx: number) => {
    if (locked.current || doneRef.current) return;
    const tile = tilesRef.current[idx];
    if (!tile || tile.matched || openRef.current.includes(idx)) return;

    sound.play('card-flip');
    const nextOpen = [...openRef.current, idx];
    openRef.current = nextOpen;
    setOpen(nextOpen);

    if (nextOpen.length < 2) return;

    locked.current = true;
    setMoves((m) => m + 1);
    const [a, b] = nextOpen as [number, number];

    if (tilesRef.current[a]!.icon === tilesRef.current[b]!.icon) {
      timers.current.push(window.setTimeout(() => {
        // Everything is computed here, outside any updater. The previous
        // version nested three updaters and scheduled the win timer from
        // inside one of them, so under StrictMode the completion sound could
        // fire twice and `best` could jump by two.
        const matched = tilesRef.current.map((x, i) =>
          i === a || i === b ? { ...x, matched: true } : x);
        const ns = streakRef.current + 1;

        tilesRef.current = matched;
        openRef.current = [];
        streakRef.current = ns;
        setTiles(matched);
        setOpen([]);
        locked.current = false;
        sound.play('match');
        ctx.haptics.tap();
        setStreak(ns);
        setBest((bst) => Math.max(bst, ns));

        if (matched.every((x) => x.matched)) {
          timers.current.push(window.setTimeout(() => {
            doneRef.current = true;
            setDone(true);
            sound.play('session-complete');
            // No game was reporting completion, so the shared summary and
            // the progress page never saw a finished Heart Match.
            ctx.finish({
              gameId: 'heart-match',
              rounds: matched.length / 2,
              durationMs: Date.now() - startedAt,
            });
          }, 420));
        }
      }, 380));
    } else {
      timers.current.push(window.setTimeout(() => {
        openRef.current = [];
        streakRef.current = 0;
        setOpen([]);
        locked.current = false;
        setStreak(0);
      }, 780));
    }
    // Deps are minimal on purpose: everything mutable is read through a
    // ref, so the callback does not need to be rebuilt to stay correct.
  }, [ctx, startedAt]);

  const flip = (i: number) => sync.dispatch({ t: 'flip', i });
  const begin = (s: (typeof SIZES)[number]) => sync.dispatch({ t: 'begin', size: s });

  if (!size) {
    return (
      <div className={shared.centered}>
        <Icon name="ic-hearts" size={64} alt="" />
        <h2>{lang === 'en' ? 'Heart Match' : 'हार्ट मैच'}</h2>
        <p className={shared.muted}>
          {lang === 'en' ? 'Clear the board together. No timer pressure, no failure.' : 'साथ मिलकर बोर्ड साफ़ करो। न टाइमर का दबाव, न हार।'}
        </p>
        <div className={styles.sizeRow}>
          {SIZES.map((s) => (
            <Button key={s.id} variant="secondary" onClick={() => begin(s)}>
              {lang === 'en' ? s.en : s.hi}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className={shared.centered}>
        <div className={`${styles.finish} animPop`}>
          <Icon name="ic-hearts" size={56} alt="" />
          <h2>{lang === 'en' ? 'Board cleared' : 'बोर्ड साफ़'}</h2>
          <div className={styles.statRow}>
            <Stat v={String(moves)} l={lang === 'en' ? 'Moves' : 'चालें'} />
            <Stat v={`${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`} l={lang === 'en' ? 'Time' : 'समय'} />
            <Stat v={String(best)} l={lang === 'en' ? 'Best streak' : 'सबसे लंबी लड़ी'} />
          </div>
          <Button full onClick={() => begin(size)}>{lang === 'en' ? 'Again' : 'फिर से'}</Button>
          <Button full variant="ghost" onClick={() => sync.dispatch({ t: 'exit' })}>
            {lang === 'en' ? 'Change size' : 'साइज़ बदलो'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
        <span className={shared.kicker}>{lang === 'en' ? `${moves} moves` : `${moves} चालें`}</span>
        {streak >= 2 && (
          <span className={`${styles.streakPill} animPop`}>
            {lang === 'en' ? `${streak} in a row` : `लगातार ${streak}`}
          </span>
        )}
        <span className={shared.kicker}>
          {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
        </span>
      </div>

      <div className={shared.arena}>
        <div
          className={styles.board}
          style={{ gridTemplateColumns: `repeat(${size.cols}, 1fr)` }}
        >
          {tiles.map((tile, i) => {
            const faceUp = tile.matched || open.includes(i);
            return (
              <button
                key={tile.key}
                className={`${styles.tile} ${tile.matched ? styles.matched : ''}`}
                onClick={() => flip(i)}
                aria-label={faceUp ? tile.icon : 'Hidden tile'}
              >
                <span className={styles.tileInner} data-up={faceUp}>
                  <span className={`${styles.face} ${styles.faceBack}`} />
                  <span className={`${styles.face} ${styles.faceFront}`}>
                    <img src={assets.ui(tile.icon)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={shared.actions}>
        <Button variant="ghost" onClick={() => sync.dispatch({ t: 'exit' })}>
          {lang === 'en' ? 'Quit' : 'छोड़ो'}
        </Button>
      </div>
    </div>
  );
}

function Stat({ v, l }: { v: string; l: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statV}>{v}</span>
      <span className={shared.kicker}>{l}</span>
    </div>
  );
}

export default {
  id: 'heart-match',
  name: { en: 'Heart Match', hi: 'हार्ट मैच' },
  icon: 'ic-hearts',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const,
  maxPlayers: 2 as const,
  View: HeartMatchGame,
};
