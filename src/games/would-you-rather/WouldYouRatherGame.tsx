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
import { SimultaneousReveal, type RevealRound } from '@/games/_shared/SimultaneousReveal';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import data from '@content/would-you-rather.json';
import shared from '@/games/_shared/shared.module.css';

interface Wyr {
  id: string; category?: string;
  optionA: { en: string; hi: string };
  optionB: { en: string; hi: string };
}

const pools = data.bands as Record<Band, Wyr[]>;

export function WouldYouRatherGame({ ctx }: { ctx: GameContext }) {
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
  const seenRef = useRef<SeenState | null>(null);
  const sessRef = useRef<DrawSession>(createDrawSession());

  const nextRound = useCallback((b: Band, turnIndex: number) => {
    const pool = pools[b] ?? [];
    if (!pool.length) return;

    // Long distance: never consult this device's seen-set. It differs between
    // phones, so the pair drew different dilemmas and then compared answer
    // keys ('a' vs 'a') across unrelated questions. See drawShared().
    if (ctx.mode === 'long-distance') {
      const item = drawShared(pool, ctx.seed, turnIndex);
      setRound({
        id: item.id,
        prompt: { en: 'Would you rather...', hi: 'तुम क्या चुनोगे...' },
        choices: [
          { key: 'a', label: item.optionA },
          { key: 'b', label: item.optionB },
        ],
      });
      return;
    }

    if (!seenRef.current) {
      seenRef.current = storage.get<SeenState>(
        seenStorageKey('would-you-rather', b), createSeenState('would-you-rather', b));
    }
    const res = draw(pool, seenRef.current, sessRef.current, localRng);
    seenRef.current = res.state;
    sessRef.current = res.session;
    storage.set(seenStorageKey('would-you-rather', b), res.state);
    setRound({
      id: res.item.id,
      prompt: { en: 'Would you rather...', hi: 'तुम क्या चुनोगे...' },
      choices: [
        { key: 'a', label: res.item.optionA },
        { key: 'b', label: res.item.optionB },
      ],
    });
  }, [localRng, ctx.mode, ctx.seed]);

  if (!band) {
    return <BandSelect onPick={(b) => { setBand(b); setN(1); setScore({a:0,b:0,matches:0}); nextRound(b, 0); }} />;
  }
  if (!round) {
    return (
      <div className={shared.centered}>
        <Icon name="ic-fork" size={56} alt="" />
        <Button onClick={() => setBand(null)}>{lang === 'en' ? 'Back' : 'वापस'}</Button>
      </div>
    );
  }

  return (
    <SimultaneousReveal
      ctx={ctx}
      icon="ic-fork"
      round={round}
      roundNumber={n}
      score={score}
      onResolved={(_a, _b, matched) => {
        if (matched) { setScore((s) => ({ ...s, matches: s.matches + 1, a: s.a + 1, b: s.b + 1 })); sound.play('match'); }
      }}
      onNext={() => { setN((v) => v + 1); nextRound(band, n); }}
      secondPrompt={{ en: 'Player B picks now.', hi: 'अब खिलाड़ी B चुनेगा।' }}
    />
  );
}

export default {
  id: 'would-you-rather',
  name: { en: 'Would You Rather', hi: 'क्या चुनोगे' },
  icon: 'ic-fork',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: WouldYouRatherGame,
};
