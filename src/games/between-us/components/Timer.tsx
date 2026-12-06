import { useEffect, useRef, useState } from 'react';
import { sound } from '@/services/sound';
import styles from './Timer.module.css';

interface Props {
  seconds: number;
  /** Timer never forces an advance. The couple decides when to move on. */
  onComplete?: () => void;
}

export function Timer({ seconds, onComplete }: Props) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(false);
  const lastTick = useRef(seconds);
  /** Mirrors `remaining` so the interval can read it without a dependency. */
  const remainingRef = useRef(seconds);

  useEffect(() => {
    setRemaining(seconds);
    setRunning(false);
    lastTick.current = seconds;
    remainingRef.current = seconds;
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    /**
     * The countdown lives in a local, not inside a setState updater.
     *
     * An updater is allowed to run more than once for the same tick, and this
     * one had side effects in it: the warning beep and, worse, onComplete().
     * A double onComplete advances the card twice, so a challenge could be
     * skipped without anyone touching the screen.
     */
    let r = remainingRef.current;
    const id = window.setInterval(() => {
      const next = Math.max(0, r - 0.1);
      r = next;
      remainingRef.current = next;

      const whole = Math.ceil(next);
      if (whole !== lastTick.current) {
        lastTick.current = whole;
        if (whole > 0 && next / seconds <= 0.2) sound.play('timer-warning');
      }

      setRemaining(next);

      if (next === 0) {
        window.clearInterval(id);
        setRunning(false);
        sound.play('card-reveal');
        onComplete?.();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [running, seconds, onComplete]);

  const pct = seconds > 0 ? remaining / seconds : 0;
  const warning = pct <= 0.2 && remaining > 0;
  const mins = Math.floor(Math.ceil(remaining) / 60);
  const secs = Math.ceil(remaining) % 60;

  const R = 22;
  const C = 2 * Math.PI * R;

  return (
    <div className={styles.wrap}>
      <button
        className={styles.ring}
        onClick={() => { sound.play('ui-tap'); setRunning((v) => !v); }}
        aria-label={running ? 'Pause timer' : 'Start timer'}
      >
        <svg viewBox="0 0 52 52" className={styles.svg} aria-hidden="true">
          <circle cx="26" cy="26" r={R} className={styles.track} />
          <circle
            cx="26" cy="26" r={R}
            className={`${styles.progress} ${warning ? styles.warn : ''}`}
            strokeDasharray={C}
            strokeDashoffset={C * (1 - pct)}
          />
        </svg>
        <span className={`${styles.time} ${warning ? styles.warnText : ''}`}>
          {mins}:{String(secs).padStart(2, '0')}
        </span>
      </button>
      {remaining !== seconds && (
        <button
          className={styles.reset}
          onClick={() => { setRunning(false); setRemaining(seconds); }}
        >
          Reset
        </button>
      )}
    </div>
  );
}
