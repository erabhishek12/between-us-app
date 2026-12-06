import { useCallback, useRef, useState, useMemo } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { derive } from '@/domain/rng';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { storage } from '@/services/storage';
import { createDrawSession, createSeenState, draw, drawShared, seenStorageKey,
  type DrawSession, type SeenState } from '@/domain/seenSet';
import { BandSelect } from '@/games/_shared/BandSelect';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { SimultaneousReveal, type RevealRound } from '@/games/_shared/SimultaneousReveal';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import shared from '@/games/_shared/shared.module.css';

interface Q {
  id: string; category?: string; en: string; hi: string;
  choices: { en: string; hi: string }[];
}

/**
 * Each band is a separate JSON file loaded on demand.
 *
 * Blush Quiz carries four bilingual choices per question, so all three bands
 * together are about twice the weight of any other game. A player only ever
 * reads one band per session, so downloading all three was pure waste — and it
 * pushed the lazy chunk past its size budget. Vite turns each of these into its
 * own chunk, fetched the moment a band is picked.
 *
 * Files are generated from content/blush-quiz.json by tools/split-bands.py.
 */
const BAND_LOADERS: Record<Band, () => Promise<{ items: Q[] }>> = {
  soft: () => import('@content/blush-quiz.soft.json'),
  sensual: () => import('@content/blush-quiz.sensual.json'),
  wild: () => import('@content/blush-quiz.wild.json'),
};

/** Bands already fetched, so re-picking one never re-downloads it. */
const poolCache = new Map<Band, Q[]>();

const ROUNDS = 10;

export function BlushQuizGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  /*
   * Together mode gets its own generator, seeded from ctx.seed once.
   * Long distance never reaches here — it uses drawShared/derive, which
   * are positionless. Keeping ONE source per game means no future edit
   * can accidentally point the synced path at a positional stream.
   */
  const localRng = useMemo(() => derive(ctx.seed, 'local'), [ctx.seed]);
  const [band, setBand] = useState<Band | null>(null);
  const [round, setRound] = useState<RevealRound | null>(null);
  const [n, setN] = useState(1);
  const [score, setScore] = useState({ a: 0, b: 0, matches: 0 });
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const seenRef = useRef<SeenState | null>(null);
  const sessRef = useRef<DrawSession>(createDrawSession());

  const nextRound = useCallback((b: Band, pool: Q[], turnIndex: number) => {
    if (!pool.length) return;

    /**
     * LONG DISTANCE must not consult the local seen-set.
     *
     * It is stored per device, so two phones drew DIFFERENT questions — and
     * then the reveal compared answer indices, so picking choice 2 on two
     * unrelated questions was reported as "you matched". Meaningless output,
     * and the single worst bug in the app.
     *
     * drawShared() depends only on (seed, turnIndex), which both devices
     * agree on by construction.
     */
    if (ctx.mode === 'long-distance') {
      const item = drawShared(pool, ctx.seed, turnIndex);
      setRound({
        id: item.id,
        prompt: { en: item.en, hi: item.hi },
        choices: item.choices.map((c, i) => ({ key: String(i), label: c })),
        ...(item.category ? { tag: item.category } : {}),
      });
      return;
    }

    if (!seenRef.current) {
      seenRef.current = storage.get<SeenState>(
        seenStorageKey('blush-quiz', b), createSeenState('blush-quiz', b));
    }
    const res = draw(pool, seenRef.current, sessRef.current, localRng);
    seenRef.current = res.state;
    sessRef.current = res.session;
    storage.set(seenStorageKey('blush-quiz', b), res.state);
    setRound({
      id: res.item.id,
      prompt: { en: res.item.en, hi: res.item.hi },
      choices: res.item.choices.map((c, i) => ({ key: String(i), label: c })),
      ...(res.item.category ? { tag: res.item.category } : {}),
    });
  }, [localRng, ctx.mode, ctx.seed]);

  /**
   * The BAND CHOICE has to cross the wire.
   *
   * SimultaneousReveal syncs the answers, but the heat band was picked
   * locally on each device. Two people could sit in one room on soft and
   * wild, drawing from different pools, and every round would then be
   * "different questions" all over again. The band is the one decision that
   * must be made once, by whoever taps first.
   */
  const startRef = useRef<((b: Band) => Promise<void>) | null>(null);
  const sync = useSyncedGame<{ t: 'band'; band: Band }>(ctx, (action) => {
    // Through a ref: `start` is declared below, and useSyncedGame keeps the
    // latest reducer anyway, so this stays correct without a hoist dance.
    if (action.t === 'band') void startRef.current?.(action.band);
  }, 'blushquiz');

  const start = useCallback(async (b: Band) => {
    setBand(b); setN(1); setDone(false);
    setScore({ a: 0, b: 0, matches: 0 });
    setRound(null);

    let pool = poolCache.get(b);
    if (!pool) {
      setLoading(true);
      try {
        const mod = await BAND_LOADERS[b]();
        pool = mod.items as Q[];
        poolCache.set(b, pool);
      } catch {
        // Offline with this band uncached. Bail back to the picker rather
        // than sitting on a blank screen.
        setLoading(false);
        setBand(null);
        return;
      }
      setLoading(false);
    }
    nextRound(b, pool, 0);
  }, [nextRound]);
  startRef.current = start;

  if (!band) return <BandSelect onPick={(b) => sync.dispatch({ t: 'band', band: b })} />;

  if (loading) {
    return (
      <div className={shared.centered}>
        <Icon name="ic-hot" size={60} alt="" />
        <p className={shared.muted}>
          {lang === 'en' ? 'Loading questions…' : 'सवाल लोड हो रहे हैं…'}
        </p>
      </div>
    );
  }

  if (done) {
    return (
      <div className={shared.centered}>
        <Icon name="ic-hot" size={60} alt="" />
        <h2>{lang === 'en' ? 'Round complete' : 'राउंड ख़त्म'}</h2>
        <p className={shared.muted}>
          {lang === 'en'
            ? `You matched on ${score.matches} of ${ROUNDS}.`
            : `${ROUNDS} में से ${score.matches} पर दोनों का जवाब एक था।`}
        </p>
        <Button full onClick={() => sync.dispatch({ t: 'band', band })}>{lang === 'en' ? 'Play again' : 'फिर खेलो'}</Button>
        <Button full variant="ghost" onClick={() => setBand(null)}>
          {lang === 'en' ? 'Change level' : 'लेवल बदलो'}
        </Button>
      </div>
    );
  }

  if (!round) return null;

  return (
    <SimultaneousReveal
      ctx={ctx}
      icon="ic-hot"
      round={round}
      roundNumber={n}
      totalRounds={ROUNDS}
      score={score}
      onResolved={(_a, _b, matched) => {
        if (matched) {
          // Matching answers score double.
          setScore((s) => ({ matches: s.matches + 1, a: s.a + 2, b: s.b + 2 }));
          sound.play('match');
        } else {
          setScore((s) => ({ ...s, a: s.a + 1, b: s.b + 1 }));
        }
      }}
      onNext={() => {
        if (n >= ROUNDS) { setDone(true); sound.play('session-complete'); }
        else {
          setN((v) => v + 1);
          // The band is guaranteed cached by now: we could not be mid-round
          // otherwise. Fall back to the picker if that ever stops holding.
          const pool = poolCache.get(band);
          // `n` is the 1-based round number, so the 0-based turn index for
          // the round we are about to show is simply `n`.
          if (pool) nextRound(band, pool, n); else setBand(null);
        }
      }}
      secondPrompt={{ en: 'Player B answers the same question.', hi: 'अब खिलाड़ी B वही सवाल जवाब देगा।' }}
    />
  );
}

export default {
  id: 'blush-quiz',
  name: { en: 'Blush Quiz', hi: 'ब्लश क्विज़' },
  icon: 'ic-hot',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: BlushQuizGame,
};
