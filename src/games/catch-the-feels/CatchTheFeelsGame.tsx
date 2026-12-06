/**
 * CatchTheFeelsGame.tsx — tap the falling things, never tap the bomb.
 *
 * Replaces the old grid-reveal bomb game, which was structurally the same as
 * Heart Match: a static grid you tapped cells in. This is a live arcade
 * round — objects fall, you tap them before they land, and bombs end a life.
 *
 * THREE LIVES
 * -----------
 * A bomb costs a life; a prize that falls past the bottom does not. Three
 * lives means one mistake is recoverable and the round still has stakes.
 *
 * LONG DISTANCE
 * -------------
 * Both partners get the IDENTICAL spawn sequence, derived from
 * (seed, 'catch', round), and play it at the same time on their own screen.
 * Scores are exchanged at the end. That works far better than sharing one
 * board: an action game cannot tolerate network latency on every tap, and
 * a shared sequence is provably fair.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { LangToggle } from '@/components/LangToggle';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { derive } from '@/domain/rng';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { LinkPill } from '@/games/_shared/LinkPill';
import { CATCH_ITEMS, BOMB_ID, catchSrc, weightedPick } from '@/domain/catchItems';
import type { GameContext } from '@/games/_shared/GameModule';
import shared from '@/games/_shared/shared.module.css';
import styles from './catch.module.css';
import { vibrate } from '@/native';

const LIVES = 3;
const ROUND_MS = 45_000;
/** Chance a spawn is a bomb. Climbs as the round goes on. */
const BOMB_BASE = 0.12;
const BOMB_MAX = 0.3;

interface Faller {
  key: number;
  id: string;
  /** Horizontal position, 0-100 as a percentage of the play area. */
  x: number;
  /** Seconds it takes to cross the screen. */
  dur: number;
  born: number;
  value: number;
  hit?: 'good' | 'bad';
}

type CatchAction = { t: 'start' } | { t: 'score'; value: number };

export function CatchTheFeelsGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [playing, setPlaying] = useState(false);
  const [fallers, setFallers] = useState<Faller[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [combo, setCombo] = useState(0);
  const [left, setLeft] = useState(ROUND_MS / 1000);
  const [over, setOver] = useState(false);
  const [best, setBest] = useState(() => ctx.storage.get<number>('catch-best', 0));
  const [partnerScore, setPartnerScore] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  const scoreRef = useRef(0);
  const livesRef = useRef(LIVES);
  const comboRef = useRef(0);
  const seqRef = useRef(0);
  const keyRef = useRef(0);
  const startedRef = useRef(0);
  const spawnTimer = useRef<number | null>(null);
  const tickTimer = useRef<number | null>(null);
  const sweepTimer = useRef<number | null>(null);

  /** Short tap-feedback timers, cleared alongside everything else. */
  const popTimers = useRef<number[]>([]);

  const clearAll = () => {
    popTimers.current.forEach(window.clearTimeout);
    popTimers.current = [];
    if (spawnTimer.current) window.clearTimeout(spawnTimer.current);
    if (tickTimer.current) window.clearInterval(tickTimer.current);
    if (sweepTimer.current) window.clearInterval(sweepTimer.current);
    spawnTimer.current = tickTimer.current = sweepTimer.current = null;
  };
  useEffect(() => clearAll, []);

  const endRound = useCallback(() => {
    clearAll();
    setPlaying(false);
    setOver(true);
    setFallers([]);
    sound.play('session-complete');

    const finalScore = scoreRef.current;
    if (finalScore > best) {
      setBest(finalScore);
      ctx.storage.set('catch-best', finalScore);
    }
    ctx.finish({
      gameId: 'catch-the-feels',
      rounds: 1,
      durationMs: Date.now() - startedRef.current,
      scores: { you: finalScore },
    });
  }, [best, ctx]);

  /** Schedule the next spawn. Interval shortens as the round progresses. */
  const scheduleSpawn = useCallback((r: () => number) => {
    const elapsed = Date.now() - startedRef.current;
    const progress = Math.min(1, elapsed / ROUND_MS);
    const gap = 820 - progress * 420;          // 820ms down to 400ms

    spawnTimer.current = window.setTimeout(() => {
      if (livesRef.current <= 0) return;

      const bombChance = BOMB_BASE + (BOMB_MAX - BOMB_BASE) * progress;
      const isBomb = r() < bombChance;
      const item = weightedPick(r);

      const f: Faller = {
        key: ++keyRef.current,
        id: isBomb ? BOMB_ID : item.id,
        x: 6 + r() * 78,
        dur: 3.4 - progress * 1.1,             // falls faster later
        born: Date.now(),
        value: isBomb ? 0 : item.value,
      };
      setFallers((list) => [...list, f]);
      scheduleSpawn(r);
    }, gap);
  }, []);

  const applyStart = useCallback(() => {
    const r = derive(ctx.seed, 'catch', round);
    seqRef.current = round;
    scoreRef.current = 0;
    livesRef.current = LIVES;
    comboRef.current = 0;
    keyRef.current = 0;
    startedRef.current = Date.now();

    setScore(0); setLives(LIVES); setCombo(0);
    setFallers([]); setOver(false); setPlaying(true);
    setLeft(ROUND_MS / 1000);
    setPartnerScore(null);
    sound.unlock();
    sound.play('ui-tap');

    scheduleSpawn(r);

    tickTimer.current = window.setInterval(() => {
      const remain = Math.max(0, ROUND_MS - (Date.now() - startedRef.current));
      setLeft(Math.ceil(remain / 1000));
      if (remain <= 0) endRound();
    }, 250);

    // Remove anything that has fallen past the bottom. Missing a prize is
    // free — only bombs cost a life — so this is pure cleanup.
    sweepTimer.current = window.setInterval(() => {
      const now = Date.now();
      setFallers((list) => list.filter((f) => now - f.born < f.dur * 1000 + 200));
    }, 500);
  }, [ctx.seed, round, scheduleSpawn, endRound]);

  const sync = useSyncedGame<CatchAction>(ctx, (a, origin) => {
    if (a.t === 'start') applyStart();
    else if (a.t === 'score' && origin === 'remote') setPartnerScore(a.value);
  }, 'catch');

  const seats = usePlayerNames(sync.isHost, sync.isRemote);

  // Tell the partner the final score once the round ends.
  useEffect(() => {
    if (over && sync.isRemote) sync.dispatch({ t: 'score', value: scoreRef.current });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  const tapFaller = (f: Faller) => {
    if (!playing || f.hit) return;

    if (f.id === BOMB_ID) {
      livesRef.current -= 1;
      comboRef.current = 0;
      setLives(livesRef.current);
      setCombo(0);
      sound.play('card-reveal');
      ctx.haptics.impact();
      vibrate([70, 50, 120]);
      setFallers((list) => list.map((x) => (x.key === f.key ? { ...x, hit: 'bad' } : x)));
      popTimers.current.push(
        window.setTimeout(() => setFallers((l) => l.filter((x) => x.key !== f.key)), 260));
      if (livesRef.current <= 0) endRound();
      return;
    }

    // Combo multiplier rewards a clean streak.
    comboRef.current += 1;
    const mult = comboRef.current >= 10 ? 3 : comboRef.current >= 5 ? 2 : 1;
    scoreRef.current += f.value * mult;
    setScore(scoreRef.current);
    setCombo(comboRef.current);
    sound.play('match');
    ctx.haptics.tap();

    setFallers((list) => list.map((x) => (x.key === f.key ? { ...x, hit: 'good' } : x)));
    popTimers.current.push(
      window.setTimeout(() => setFallers((l) => l.filter((x) => x.key !== f.key)), 240));
  };

  // ------------------------------------------------------------------ idle
  if (!playing && !over) {
    return (
      <div className={shared.centered}>
        <h2>{lang === 'en' ? 'Catch the Feels' : 'कैच द फ़ील्स'}</h2>
        <p className={shared.muted}>
          {lang === 'en'
            ? 'Tap everything that falls. Tap a bomb and you lose a life — you have three.'
            : 'जो भी गिरे उसे दबाओ। बम दबाया तो एक जान गई — तीन जानें हैं।'}
        </p>
        <div className={styles.legend}>
          {CATCH_ITEMS.slice(0, 4).map((i) => (
            <div key={i.id} className={styles.legendItem}>
              <img src={catchSrc(i.id)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
              <span>+{i.value}</span>
            </div>
          ))}
          <div className={styles.legendItem} data-bad="true">
            <img src={catchSrc(BOMB_ID)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            <span>-1</span>
          </div>
        </div>
        {best > 0 && (
          <p className={styles.best}>{lang === 'en' ? `Best ${best}` : `सबसे अच्छा ${best}`}</p>
        )}
        <Button full onClick={() => sync.dispatch({ t: 'start' })}>
          {lang === 'en' ? 'Start' : 'शुरू करो'}
        </Button>
      </div>
    );
  }

  // --------------------------------------------------------------- results
  if (over) {
    return (
      <div className={shared.centered}>
        <h2>{lang === 'en' ? 'Round over' : 'राउंड ख़त्म'}</h2>
        <p className={styles.bigScore}>{score}</p>
        {sync.isRemote && (
          <p className={shared.muted}>
            {partnerScore === null
              ? lang === 'en' ? `Waiting for ${seats.them}` : `${seats.them} का इंतज़ार`
              : partnerScore === score
                ? lang === 'en' ? 'Dead even' : 'बराबरी'
                : partnerScore < score
                  ? lang === 'en' ? `You beat ${seats.them} (${partnerScore})` : `तुमने ${seats.them} को हराया (${partnerScore})`
                  : lang === 'en' ? `${seats.them} scored ${partnerScore}` : `${seats.them} ने ${partnerScore} बनाए`}
          </p>
        )}
        {score >= best && score > 0 && (
          <p className={styles.best}>{lang === 'en' ? 'New best' : 'नया रिकॉर्ड'}</p>
        )}
        <Button full onClick={() => { setRound((n) => n + 1); setOver(false); }}>
          {lang === 'en' ? 'Play again' : 'फिर खेलो'}
        </Button>
      </div>
    );
  }

  // ---------------------------------------------------------------- Playing
  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        <span className={shared.kicker}>{score}</span>
        <span className={styles.lives}>
          {Array.from({ length: LIVES }, (_, i) => (
            <i key={i} className={styles.life} data-gone={i >= lives} />
          ))}
        </span>
        <span className={shared.kicker} data-urgent={left <= 10}>{left}s</span>
        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
      </div>

      {combo >= 5 && (
        <div className={styles.combo}>
          {combo >= 10 ? '3x' : '2x'} {lang === 'en' ? 'combo' : 'कॉम्बो'}
        </div>
      )}

      <div className={styles.field}>
        {fallers.map((f) => (
          <button
            key={f.key}
            className={styles.faller}
            data-bomb={f.id === BOMB_ID ? 'true' : undefined}
            data-hit={f.hit}
            style={{
              left: `${f.x}%`,
              animationDuration: `${f.dur}s`,
            }}
            onPointerDown={() => tapFaller(f)}
            aria-label={f.id}
          >
            <img src={catchSrc(f.id)} alt="" draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
          </button>
        ))}
      </div>
    </div>
  );
}

export default {
  id: 'catch-the-feels',
  name: { en: 'Catch the Feels', hi: 'कैच द फ़ील्स' },
  icon: 'ic-catch',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const,
  maxPlayers: 2 as const,
  View: CatchTheFeelsGame,
};
