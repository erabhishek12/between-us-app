/**
 * WhatWasThereGame.tsx — look, remember, then pick what you saw.
 *
 * NOT a pair-matching game. Heart Match already does flip-two-and-match with
 * its own easy/medium/hard, so a second one would have been the same game
 * twice. This tests RECALL instead of position memory:
 *
 *   1. a tray of items is shown for a few seconds
 *   2. it hides
 *   3. you pick which items were there, from a larger set
 *
 * Scoring rewards precision — a wrong pick costs you, so spraying every
 * option is worse than answering honestly.
 *
 * Long distance: the tray and the option set derive from
 * (seed, 'wwt', round), so both devices show an identical puzzle without
 * transmitting it. Only picks travel.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { LangToggle } from '@/components/LangToggle';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { derive, shuffle } from '@/domain/rng';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { LinkPill } from '@/games/_shared/LinkPill';
import { CATCH_ITEMS, catchSrc } from '@/domain/catchItems';
import type { GameContext } from '@/games/_shared/GameModule';
import shared from '@/games/_shared/shared.module.css';
import styles from './whatWasThere.module.css';

type Phase = 'idle' | 'study' | 'answer' | 'result';

interface Level {
  id: 'easy' | 'medium' | 'hard';
  /** How many items are on the tray. */
  show: number;
  /** How many options to choose from afterwards. */
  options: number;
  /** Seconds the tray stays visible. */
  seconds: number;
  en: string;
  hi: string;
}

const LEVELS: Level[] = [
  { id: 'easy',   show: 3, options: 6, seconds: 5, en: 'Easy',   hi: 'आसान' },
  { id: 'medium', show: 5, options: 8, seconds: 4, en: 'Medium', hi: 'मध्यम' },
  { id: 'hard',   show: 6, options: 8, seconds: 3, en: 'Hard',   hi: 'मुश्किल' },
];

type WwtAction =
  | { t: 'level'; id: Level['id'] }
  | { t: 'begin' }
  | { t: 'pick'; item: string }
  | { t: 'submit' }
  | { t: 'next' };

export function WhatWasThereGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [level, setLevel] = useState<Level | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [round, setRound] = useState(0);
  const [tray, setTray] = useState<string[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [left, setLeft] = useState(0);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);

  const pickedRef = useRef<string[]>([]);
  const phaseRef = useRef<Phase>('idle');
  const startRef = useRef(Date.now());
  const scoreRef = useRef(0);
  const timers = useRef<number[]>([]);
  const tick = useRef<number | null>(null);
  /** Live countdown value, so the interval never reads stale state. */
  const leftRef = useRef(0);

  useEffect(() => () => {
    timers.current.forEach(window.clearTimeout);
    if (tick.current) window.clearInterval(tick.current);
  }, []);

  const setPhaseBoth = (p: Phase) => { phaseRef.current = p; setPhase(p); };

  /** Build a round. Pure in (seed, round, level) so both devices match. */
  const build = useCallback((lv: Level, r: number) => {
    const rng = derive(ctx.seed, `wwt:${lv.id}`, r);
    const pool = shuffle(CATCH_ITEMS.map((i) => i.id), rng);
    const shown = pool.slice(0, lv.show);
    // Options are the shown items plus decoys, reshuffled so position
    // carries no information.
    const decoys = pool.slice(lv.show, lv.options);
    return {
      tray: shown,
      options: shuffle([...shown, ...decoys], derive(ctx.seed, `wwt:opt:${lv.id}`, r)),
    };
  }, [ctx.seed]);

  const startStudy = useCallback((lv: Level, r: number) => {
    const { tray: tr, options: op } = build(lv, r);
    setTray(tr);
    setOptions(op);
    setPicked([]);
    pickedRef.current = [];
    setPhaseBoth('study');
    setLeft(lv.seconds);
    startRef.current = Date.now();
    sound.play('card-reveal');

    /*
     * The countdown is driven by a ref, not by reading state inside the
     * updater.
     *
     * Putting the phase change and the sound inside setLeft() meant they ran
     * twice under StrictMode and concurrent rendering — a setState updater
     * must be pure. The sound double-played and the phase flipped twice.
     */
    if (tick.current) window.clearInterval(tick.current);
    leftRef.current = lv.seconds;
    tick.current = window.setInterval(() => {
      leftRef.current -= 1;
      setLeft(leftRef.current);
      if (leftRef.current <= 0) {
        if (tick.current) window.clearInterval(tick.current);
        tick.current = null;
        setPhaseBoth('answer');
        sound.play('ui-tap');
      }
    }, 1000);
  }, [build]);

  const applyLevel = useCallback((id: Level['id']) => {
    const lv = LEVELS.find((l) => l.id === id)!;
    setLevel(lv);
    setRound(0);
    setScore(0);
    scoreRef.current = 0;
    startStudy(lv, 0);
  }, [startStudy]);

  const applyPick = useCallback((item: string) => {
    if (phaseRef.current !== 'answer') return;
    const cur = pickedRef.current;
    const next = cur.includes(item) ? cur.filter((x) => x !== item) : [...cur, item];
    pickedRef.current = next;
    setPicked(next);
    sound.play('ui-tap');
    ctx.haptics.tap();
  }, [ctx]);

  const applySubmit = useCallback(() => {
    if (phaseRef.current !== 'answer') return;
    setPhaseBoth('result');

    const hits = pickedRef.current.filter((p) => tray.includes(p)).length;
    const wrong = pickedRef.current.length - hits;
    // Precision matters: a wrong pick cancels a right one, so guessing
    // everything scores zero rather than full marks.
    const gained = Math.max(0, hits - wrong);

    // Computed outside the updater for the same reason — nesting setBest
    // inside setScore made it a side effect that could run twice.
    const total = scoreRef.current + gained;
    scoreRef.current = total;
    setScore(total);
    setBest((b) => Math.max(b, total));

    if (hits === tray.length && wrong === 0) {
      sound.play('match');
      ctx.haptics.impact();
    } else {
      sound.play('card-reveal');
    }
  }, [tray, ctx]);

  const applyNext = useCallback(() => {
    if (!level) return;
    const r = round + 1;
    setRound(r);
    if (r >= 5) {
      setPhaseBoth('idle');
      sound.play('session-complete');
      ctx.finish({
        gameId: 'what-was-there',
        rounds: 5,
        durationMs: Date.now() - startRef.current,
        scores: { you: score },
      });
      setLevel(null);
      return;
    }
    startStudy(level, r);
  }, [level, round, score, ctx, startStudy]);

  const sync = useSyncedGame<WwtAction>(ctx, (a) => {
    if (a.t === 'level') applyLevel(a.id);
    else if (a.t === 'pick') applyPick(a.item);
    else if (a.t === 'submit') applySubmit();
    else if (a.t === 'next') applyNext();
  }, 'wwt');

  const seats = usePlayerNames(sync.isHost, sync.isRemote);

  // ------------------------------------------------------------ level pick
  if (!level) {
    return (
      <div className={shared.centered}>
        <h2>{lang === 'en' ? 'What Was There?' : 'क्या-क्या था?'}</h2>
        <p className={shared.muted}>
          {lang === 'en'
            ? 'A tray appears for a few seconds. Then tell me what you saw.'
            : 'कुछ सेकंड के लिए ट्रे दिखेगी। फिर बताओ उसमें क्या-क्या था।'}
        </p>
        {best > 0 && (
          <p className={styles.best}>
            {lang === 'en' ? `Best score ${best}` : `सबसे अच्छा ${best}`}
          </p>
        )}
        <div className={styles.levels}>
          {LEVELS.map((l) => (
            <button
              key={l.id}
              className={styles.levelBtn}
              onClick={() => sync.dispatch({ t: 'level', id: l.id })}
            >
              <b>{lang === 'en' ? l.en : l.hi}</b>
              <small>
                {lang === 'en'
                  ? `${l.show} items · ${l.seconds}s`
                  : `${l.show} चीज़ें · ${l.seconds} सेकंड`}
              </small>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const correct = tray.filter((t) => picked.includes(t));
  const missed = tray.filter((t) => !picked.includes(t));
  const wrongPicks = picked.filter((p) => !tray.includes(p));

  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        <span className={shared.kicker}>
          {lang === 'en' ? `Round ${round + 1} of 5` : `राउंड ${round + 1}/5`} · {score}
        </span>
        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
      </div>

      <div className={shared.arena}>
        {phase === 'study' && (
          <div className={styles.stage}>
            <div className={styles.timerRing} data-urgent={left <= 2}>
              <span>{left}</span>
            </div>
            <p className={shared.kicker}>
              {lang === 'en' ? 'Remember these' : 'इन्हें याद कर लो'}
            </p>
            <div className={styles.tray}>
              {tray.map((id) => (
                <div key={id} className={styles.trayItem}>
                  <img src={catchSrc(id)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
                </div>
              ))}
            </div>
          </div>
        )}

        {phase === 'answer' && (
          <div className={styles.stage}>
            <p className={shared.kicker}>
              {lang === 'en'
                ? `Pick the ${tray.length} you saw`
                : `जो ${tray.length} देखे थे वो चुनो`}
            </p>
            <div className={styles.grid}>
              {options.map((id) => (
                <button
                  key={id}
                  className={styles.opt}
                  data-on={picked.includes(id)}
                  onClick={() => sync.dispatch({ t: 'pick', item: id })}
                >
                  <img src={catchSrc(id)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 'result' && (
          <div className={styles.stage}>
            <p className={styles.verdict}>
              {missed.length === 0 && wrongPicks.length === 0
                ? lang === 'en' ? 'Perfect' : 'एकदम सही'
                : lang === 'en'
                  ? `${correct.length} right, ${wrongPicks.length} wrong`
                  : `${correct.length} सही, ${wrongPicks.length} ग़लत`}
            </p>
            <div className={styles.grid}>
              {options.map((id) => {
                const wasThere = tray.includes(id);
                const chose = picked.includes(id);
                const state = wasThere && chose ? 'hit'
                  : wasThere && !chose ? 'missed'
                  : !wasThere && chose ? 'wrong' : 'idle';
                return (
                  <div key={id} className={styles.opt} data-state={state}>
                    <img src={catchSrc(id)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className={shared.actions}>
        {phase === 'answer' && (
          <Button
            full
            disabled={picked.length === 0}
            onClick={() => sync.dispatch({ t: 'submit' })}
          >
            {lang === 'en' ? 'Check' : 'जाँचो'}
          </Button>
        )}
        {phase === 'result' && (
          <Button full onClick={() => sync.dispatch({ t: 'next' })}>
            {round >= 4
              ? lang === 'en' ? 'Finish' : 'ख़त्म'
              : lang === 'en' ? 'Next round' : 'अगला राउंड'}
          </Button>
        )}
        {phase === 'study' && (
          <p className={shared.muted}>
            {lang === 'en' ? `${seats.mine}, look carefully.` : `${seats.mine}, ध्यान से देखो।`}
          </p>
        )}
      </div>
    </div>
  );
}

export default {
  id: 'what-was-there',
  name: { en: 'What Was There?', hi: 'क्या-क्या था?' },
  icon: 'ic-tray',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const,
  maxPlayers: 2 as const,
  View: WhatWasThereGame,
};
