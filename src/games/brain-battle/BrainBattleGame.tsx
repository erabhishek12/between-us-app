import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useLang } from '@/services/i18n';
import { derive } from '@/domain/rng';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { WinnerBanner } from '@/games/_shared/WinnerBanner';
import { LinkPill } from '@/games/_shared/LinkPill';
import { sound } from '@/services/sound';
import type { GameContext } from '@/games/_shared/GameModule';
import {
  generateQuestion, difficultyForRound, scoreAnswer, type Question,
} from '@content/brain-battle.templates';
import shared from '@/games/_shared/shared.module.css';
import styles from './BrainBattle.module.css';

const ROUNDS = 10;

interface PlayerRun {
  score: number;
  correct: number;
  streak: number;
  combo: boolean;
}

const emptyRun = (): PlayerRun => ({ score: 0, correct: 0, streak: 0, combo: false });

type BrainAction = { t: 'score'; score: number } | { t: 'restart' };

export function BrainBattleGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  /*
   * Together mode gets its own generator, seeded from ctx.seed once.
   * Long distance never reaches here — it uses drawShared/derive, which
   * are positionless. Keeping ONE source per game means no future edit
   * can accidentally point the synced path at a positional stream.
   */
  const localRng = useMemo(() => derive(ctx.seed, 'local'), [ctx.seed]);
  const [phase, setPhase] = useState<'intro' | 'play' | 'handover' | 'done'>('intro');
  const [player, setPlayer] = useState<0 | 1>(0);
  const [runs, setRuns] = useState<[PlayerRun, PlayerRun]>([emptyRun(), emptyRun()]);
  /** Mirror of `runs` for reads that must not happen inside an updater. */
  const runsRef = useRef(runs);
  runsRef.current = runs;
  const [round, setRound] = useState(1);
  const [question, setQuestion] = useState<Question | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [gain, setGain] = useState<number | null>(null);

  const seen = useRef<Set<string>>(new Set());
  const timers = useRef<number[]>([]);
  const tickRef = useRef<number | null>(null);

  useEffect(() => () => {
    timers.current.forEach(window.clearTimeout);
    if (tickRef.current) window.clearInterval(tickRef.current);
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const stopClock = () => {
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  };

  /**
   * Long distance.
   *
   * Brain Battle is the one game where the two players do not share a board —
   * each answers their own ten questions, then the scores are compared. So
   * the only thing worth syncing is the final score: each device plays its
   * own run and reports the total when finished.
   *
   * Questions still come from localRng, which is seeded per room, so both
   * players get the SAME ten questions and the comparison is fair.
   */
  const sync = useSyncedGame<BrainAction>(ctx, (action, origin) => {
    if (action.t === 'score' && origin === 'remote') {
      setRuns((r) => {
        const copy = [...r] as typeof r;
        // Remote result always lands in the other player's slot.
        const slot = sync.isHost ? 1 : 0;
        copy[slot] = { ...copy[slot]!, score: action.score };
        return copy;
      });
    } else if (action.t === 'restart') {
      setRuns([emptyRun(), emptyRun()]);
      setPhase('intro');
    }
  }, 'brainbattle');

  const names = usePlayerNames(sync.isHost, sync.isRemote);

  const nextQuestion = useCallback((r: number) => {
    // One generator per round index, not a shared stream: both devices must
    // produce the SAME question for round r regardless of render counts.
    const q = generateQuestion(derive(ctx.seed, 'brain', r), difficultyForRound(r), seen.current);
    seen.current.add(q.id);
    if (seen.current.size > 40) {
      const first = seen.current.values().next().value as string | undefined;
      if (first) seen.current.delete(first);
    }
    setQuestion(q);
    setPicked(null);
    setGain(null);
    setRemainingMs(q.timeLimitSec * 1000);

    // Drive the clock from a ref, not from inside a setState updater. The
    // updater form ran the tick sound and the timeout twice under StrictMode,
    // which double-resolved the question.
    stopClock();
    let ms = q.timeLimitSec * 1000;
    tickRef.current = window.setInterval(() => {
      ms -= 100;
      if (ms <= 0) {
        stopClock();
        setRemainingMs(0);
        later(() => resolve(null, q, 0), 0);
        return;
      }
      if (ms <= q.timeLimitSec * 1000 * 0.25 && ms % 1000 < 100) sound.play('timer-tick');
      setRemainingMs(ms);
    }, 100);
  }, [localRng]);

  const resolve = useCallback((choice: number | null, q: Question, leftMs: number) => {
    stopClock();
    setPicked(choice ?? -1);
    const correct = choice === q.answer;

    setRuns((prev) => {
      const run = prev[player];
      const res = scoreAnswer({
        correct,
        remainingMs: leftMs,
        timeLimitSec: q.timeLimitSec,
        streak: run.streak,
        comboActive: run.combo,
      });
      setGain(res.points);
      const updated: PlayerRun = {
        score: run.score + res.points,
        correct: run.correct + (correct ? 1 : 0),
        streak: res.nextStreak,
        combo: res.comboTriggered,
      };
      const copy: [PlayerRun, PlayerRun] = [prev[0], prev[1]];
      copy[player] = updated;
      return copy;
    });

    sound.play(correct ? 'match' : 'card-pass');
    ctx.haptics.tap();

    later(() => {
      if (round >= ROUNDS) {
        // Long distance: there is no device to hand over. Each player runs
        // their own ten, publishes the score, and waits for the other.
        if (sync.isRemote) {
          // Read the score from a ref rather than inside a setState updater.
          // React may invoke an updater twice (StrictMode, and any future
          // concurrent re-render), which would emit the score twice and let
          // the partner's slot flicker. Updaters must stay side-effect free.
          const mine = sync.isHost ? 0 : 1;
          sync.dispatch({ t: 'score', score: runsRef.current[mine]!.score });
          setPhase('done');
          sound.play('session-complete');
        } else if (player === 0) {
          setPhase('handover');
        } else {
          setPhase('done');
          sound.play('session-complete');
        }
      } else {
        setRound((r) => r + 1);
        nextQuestion(round + 1);
      }
    }, correct ? 750 : 1100);
  }, [player, round, ctx, nextQuestion, sync]);

  const begin = (who: 0 | 1) => {
    sound.unlock();
    setPlayer(who);
    setRound(1);
    setPhase('play');
    nextQuestion(1);
  };

  // ------------------------------------------------------------------ intro
  if (phase === 'intro') {
    return (
      <div className={shared.centered}>
        <Icon name="ic-brain" size={64} alt="" />
        <h2>{lang === 'en' ? 'Brain Battle' : 'ब्रेन बैटल'}</h2>
        <p className={shared.muted}>
          {lang === 'en'
            ? 'Ten questions each, then compare. Speed and streaks add points. A wrong answer never subtracts.'
            : 'दोनों के दस-दस सवाल, फिर मुक़ाबला। रफ़्तार और लगातार सही पर पॉइंट। ग़लत पर कुछ नहीं कटता।'}
        </p>
        <Button full onClick={() => begin(sync.isRemote ? (sync.isHost ? 0 : 1) : 0)}>
          {sync.isRemote
            ? lang === 'en' ? 'Start my ten' : 'मेरे दस सवाल शुरू'
            : lang === 'en' ? 'Player A starts' : 'खिलाड़ी A शुरू करे'}
        </Button>
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
      </div>
    );
  }

  // --------------------------------------------------------------- handover
  if (phase === 'handover') {
    return (
      <div className={shared.centered}>
        <Icon name="ui-forward" size={56} alt="" />
        <h2>{lang === 'en' ? 'Pass the device' : 'फ़ोन दूसरे को दो'}</h2>
        <p className={shared.muted}>
          {lang === 'en' ? `Player A scored ${runs[0].score}.` : `खिलाड़ी A ने ${runs[0].score} बनाए।`}
        </p>
        <Button full onClick={() => begin(1)}>
          {lang === 'en' ? 'Player B is ready' : 'खिलाड़ी B तैयार है'}
        </Button>
      </div>
    );
  }

  // ------------------------------------------------------------------- done
  if (phase === 'done') {
    const [a, b] = runs;
    // Slot 0 is seat A (the host), matching begin()/isHost everywhere else.
    const champ = a.score === b.score ? null : a.score > b.score ? 'a' : 'b';
    return (
      <WinnerBanner
        winner={champ}
        meSeat={sync.isHost ? 'a' : 'b'}
        names={{ a: names.a, b: names.b }}
        score={{ a: a.score, b: b.score }}
        subtitle={
          lang === 'en'
            ? `${a.correct}/${ROUNDS} vs ${b.correct}/${ROUNDS} correct`
            : `${a.correct}/${ROUNDS} बनाम ${b.correct}/${ROUNDS} सही`
        }
        onRestart={() => { sync.dispatch({ t: 'restart' }); }}
        isRemote={sync.isRemote}
        haptics={ctx.haptics}
      />
    );
  }

  // ------------------------------------------------------------------- play
  if (!question) return null;
  const run = runs[player];
  const pct = remainingMs / (question.timeLimitSec * 1000);

  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        <span className={player === 0 ? shared.scoreA : shared.scoreB}>
          {player === 0 ? names.a : names.b}
        </span>
        <span className={shared.kicker}>{round} / {ROUNDS}</span>
        <span className={styles.runScore}>{run.score}</span>
      </div>

      <div className={styles.timeBar}>
        <div
          className={`${styles.timeFill} ${pct <= 0.25 ? styles.timeLow : ''}`}
          style={{ transform: `scaleX(${Math.max(0, pct)})` }}
        />
      </div>

      {run.streak >= 2 && (
        <div className={styles.streak}>
          <span className={run.combo ? styles.comboOn : ''}>
            {run.combo
              ? lang === 'en' ? 'Combo x1.5' : 'कॉम्बो x1.5'
              : lang === 'en' ? `${run.streak} in a row` : `लगातार ${run.streak}`}
          </span>
        </div>
      )}

      <div className={shared.arena}>
        <div className={styles.qCard}>
          <span className={shared.tag}>{question.category}</span>
          <p className={styles.question}>{question.text[lang]}</p>
          {gain !== null && gain > 0 && (
            <span className={`${styles.gain} animFloat`}>+{gain}</span>
          )}
        </div>
      </div>

      <div className={styles.choices}>
        {question.choices.map((c) => {
          const isPicked = picked === c;
          const isAnswer = picked !== null && c === question.answer;
          return (
            <button
              key={c}
              className={`${styles.choice} ${isAnswer ? styles.right : ''} ${isPicked && !isAnswer ? styles.wrong : ''}`}
              disabled={picked !== null}
              onClick={() => resolve(c, question, remainingMs)}
            >
              {c}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default {
  id: 'brain-battle',
  name: { en: 'Brain Battle', hi: 'ब्रेन बैटल' },
  icon: 'ic-brain',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const,
  maxPlayers: 2 as const,
  View: BrainBattleGame,
};
