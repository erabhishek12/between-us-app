import { useCallback, useRef, useState, useMemo } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { derive } from '@/domain/rng';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { storage } from '@/services/storage';
import { createDrawSession, createSeenState, draw, drawShared, seenStorageKey,
  type DrawSession, type SeenState } from '@/domain/seenSet';
import { SimultaneousReveal, type RevealRound } from '@/games/_shared/SimultaneousReveal';
import type { GameContext } from '@/games/_shared/GameModule';
import data from '@content/know-me.questions.json';
import shared from '@/games/_shared/shared.module.css';

interface Q {
  id: string; category: string; answerType: string;
  en: string; hi: string;
  choices?: { en: string; hi: string }[];
}

/** Only the multiple-choice questions work as a guess-and-compare round. */
const pool = (data.questions as Q[]).filter((q) => q.choices && q.choices.length >= 2);
const ROUNDS = 8;

export function KnowMeGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  /*
   * Together mode gets its own generator, seeded from ctx.seed once.
   * Long distance never reaches here — it uses drawShared/derive, which
   * are positionless. Keeping ONE source per game means no future edit
   * can accidentally point the synced path at a positional stream.
   */
  const localRng = useMemo(() => derive(ctx.seed, 'local'), [ctx.seed]);
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState<RevealRound | null>(null);
  const [n, setN] = useState(1);
  const [score, setScore] = useState({ a: 0, b: 0, matches: 0 });
  const [done, setDone] = useState(false);
  const seenRef = useRef<SeenState | null>(null);
  const sessRef = useRef<DrawSession>(createDrawSession());

  const nextRound = useCallback((turnIndex: number) => {
    // Long distance: derive from the shared seed, never from this device's
    // history, or the two players answer different questions and any
    // "matched" verdict is fiction. See drawShared() for the full reasoning.
    if (ctx.mode === 'long-distance') {
      const item = drawShared(pool, ctx.seed, turnIndex);
      setRound({
        id: item.id,
        prompt: { en: item.en, hi: item.hi },
        choices: (item.choices ?? []).map((c, i) => ({ key: String(i), label: c })),
        tag: item.category,
      });
      return;
    }

    if (!seenRef.current) {
      seenRef.current = storage.get<SeenState>(
        seenStorageKey('know-me', 'all'), createSeenState('know-me', 'all'));
    }
    const res = draw(pool, seenRef.current, sessRef.current, localRng);
    seenRef.current = res.state;
    sessRef.current = res.session;
    storage.set(seenStorageKey('know-me', 'all'), res.state);
    setRound({
      id: res.item.id,
      prompt: { en: res.item.en, hi: res.item.hi },
      choices: (res.item.choices ?? []).map((c, i) => ({ key: String(i), label: c })),
      tag: res.item.category,
    });
  }, [localRng, ctx.mode, ctx.seed]);

  const start = () => {
    sound.unlock();
    setStarted(true); setN(1); setDone(false);
    setScore({ a: 0, b: 0, matches: 0 });
    nextRound(0);
  };

  if (!started) {
    return (
      <div className={shared.centered}>
        <Icon name="ic-quiz" size={64} alt="" />
        <h2>{lang === 'en' ? 'How well do you know me?' : 'मुझे कितना जानते हो?'}</h2>
        <p className={shared.muted}>
          {lang === 'en'
            ? 'A answers about themselves, B guesses. The score is just for fun.'
            : 'A अपने बारे में जवाब देगा, B अंदाज़ा लगाएगा। स्कोर सिर्फ़ मज़े के लिए है।'}
        </p>
        <Button full onClick={start}>{lang === 'en' ? 'Start' : 'शुरू करो'}</Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className={shared.centered}>
        <Icon name="ic-quiz" size={60} alt="" />
        <h2>{lang === 'en' ? 'All done' : 'हो गया'}</h2>
        <p className={shared.muted}>
          {lang === 'en'
            ? `B guessed ${score.matches} of ${ROUNDS} correctly.`
            : `B ने ${ROUNDS} में से ${score.matches} सही बताए।`}
        </p>
        <Button full onClick={start}>{lang === 'en' ? 'Again' : 'फिर से'}</Button>
      </div>
    );
  }

  if (!round) return null;

  return (
    <SimultaneousReveal
      ctx={ctx}
      icon="ic-quiz"
      round={round}
      roundNumber={n}
      totalRounds={ROUNDS}
      score={score}
      onResolved={(_a, _b, matched) => {
        if (matched) { setScore((s) => ({ ...s, matches: s.matches + 1, b: s.b + 1 })); }
      }}
      onNext={() => {
        if (n >= ROUNDS) { setDone(true); sound.play('session-complete'); }
        else { setN((v) => v + 1); nextRound(n); }
      }}
      secondPrompt={{ en: 'Now guess what they answered.', hi: 'अब अंदाज़ा लगाओ उन्होंने क्या कहा।' }}
    />
  );
}

export default {
  id: 'know-me',
  name: { en: 'How Well Do You Know Me?', hi: 'मुझे कितना जानते हो?' },
  icon: 'ic-quiz',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: KnowMeGame,
};
