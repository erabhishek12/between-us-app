/**
 * WinnerBanner — one ending screen for every competitive game.
 *
 * Before this, each game ended differently and most of them ended badly:
 * Tic-Tac-Toe announced "Player A wins", which tells you nothing when you
 * are two people in different cities who never agreed who is "A". Several
 * games simply stopped with no result at all.
 *
 * This shows the winner's real name and profile picture, says plainly
 * whether that is you or your partner, fires confetti and a fanfare, and
 * renders IDENTICALLY on both devices — the same winner seat is passed in
 * from synced state, so nobody sees a different outcome.
 */

import { useEffect, useRef } from 'react';
import { useLang } from '@/services/i18n';
import { useProfile, avatarSrc, NEUTRAL_AVATAR } from '@/services/profile';
import { sound } from '@/services/sound';
import { Button } from '@/components/Button';
import styles from './winnerBanner.module.css';

export interface WinnerBannerProps {
  /**
   * Which seat won, or null for a draw. Seat A is always the host, so both
   * devices agree without sending any extra message.
   */
  winner: 'a' | 'b' | null;
  /** Which seat the local player is sitting in. */
  meSeat: 'a' | 'b';
  /** Display names for the two seats. */
  names: { a: string; b: string };
  /** Optional final score, shown as A — B. */
  score?: { a: number; b: number } | undefined;
  /** Label above the score, e.g. "Best of 5". */
  subtitle?: string | undefined;
  /** Play again. */
  onRestart?: (() => void) | undefined;
  /** Leave to the library. */
  onExit?: (() => void) | undefined;
  /** True in a linked session; changes "You win" vs "A wins" phrasing. */
  isRemote?: boolean | undefined;
  /** Haptics come from the game context, not a global module. */
  haptics?: { tap(): void; impact(): void } | undefined;
}

/** Confetti pieces. Fixed count so the layout cost is predictable. */
const PIECES = 26;

export function WinnerBanner({
  winner,
  meSeat,
  names,
  score,
  subtitle,
  onRestart,
  onExit,
  isRemote = false,
  haptics,
}: WinnerBannerProps) {
  const lang = useLang((s) => s.lang);
  const me = useProfile((s) => s.me);
  const partner = useProfile((s) => s.partner);
  const played = useRef(false);

  const iWon = winner !== null && winner === meSeat;
  const isDraw = winner === null;

  /*
   * Celebrate exactly once.
   *
   * A guard is required because this component re-renders whenever the
   * profile store settles, and without it the fanfare retriggered on every
   * one of those renders.
   */
  useEffect(() => {
    if (played.current) return;
    played.current = true;

    if (isDraw) {
      sound.play('good-game');
      haptics?.tap();
      return;
    }
    sound.play('victory');
    haptics?.impact();
    // Two pops, offset, so it reads as a burst rather than one blip.
    const t1 = window.setTimeout(() => sound.play('confetti-pop'), 90);
    const t2 = window.setTimeout(() => sound.play('confetti-pop'), 340);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // haptics is intentionally out of the deps: celebrating once is the
    // whole point, and ctx identity can change mid-session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDraw]);

  // The winner's profile, so the right face appears on both screens.
  const winnerProfile = winner === null ? null : winner === meSeat ? me : partner;
  const winnerName = winner === null ? '' : names[winner];

  const headline = isDraw
    ? lang === 'en'
      ? 'A perfect tie'
      : 'बिल्कुल बराबरी'
    : isRemote
      ? iWon
        ? lang === 'en'
          ? 'You win!'
          : 'तुम जीते!'
        : lang === 'en'
          ? `${winnerName} wins!`
          : `${winnerName} जीत गए!`
      : lang === 'en'
        ? `${winnerName} wins!`
        : `${winnerName} जीत गए!`;

  const sub = isDraw
    ? lang === 'en'
      ? 'Nobody blinked. Run it back?'
      : 'कोई नहीं झुका। एक बार और?'
    : iWon
      ? lang === 'en'
        ? 'Enjoy it while it lasts.'
        : 'जब तक चले, मज़े लो।'
      : lang === 'en'
        ? 'Your turn to take one back.'
        : 'अब बदला लेने की बारी।';

  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      {/* Confetti sits behind the card and never intercepts taps. */}
      {!isDraw && (
        <div className={styles.confetti} aria-hidden="true">
          {Array.from({ length: PIECES }, (_, i) => (
            <span
              key={i}
              className={styles.piece}
              style={{
                left: `${(i * 97) % 100}%`,
                animationDelay: `${(i % 7) * 0.13}s`,
                animationDuration: `${1.7 + ((i * 13) % 9) * 0.14}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className={`${styles.card} animPop`}>
        <div className={styles.crownRow}>
          <div className={`${styles.avatarRing} ${isDraw ? styles.ringDraw : ''}`}>
            {isDraw ? (
              <div className={styles.drawPair}>
                <img
                  className={styles.miniDp}
                  src={avatarSrc(me)}
                  alt=""
                  onError={(e) => { e.currentTarget.src = NEUTRAL_AVATAR; }}
                />
                <img
                  className={styles.miniDp}
                  src={avatarSrc(partner)}
                  alt=""
                  onError={(e) => { e.currentTarget.src = NEUTRAL_AVATAR; }}
                />
              </div>
            ) : (
              <img
                className={styles.dp}
                src={avatarSrc(winnerProfile)}
                alt={winnerName}
                width={96}
                height={96}
                onError={(e) => { e.currentTarget.src = NEUTRAL_AVATAR; }}
              />
            )}
          </div>
        </div>

        <h2 className={styles.headline}>{headline}</h2>
        <p className={styles.sub}>{sub}</p>

        {score && (
          <div className={styles.scoreBox}>
            {subtitle && <span className={styles.scoreLabel}>{subtitle}</span>}
            <div className={styles.scoreRow}>
              <span className={styles.scoreSide}>
                <b className={styles.scoreVal}>{score.a}</b>
                <span className={styles.scoreName}>{names.a}</span>
              </span>
              <span className={styles.dash}>—</span>
              <span className={styles.scoreSide}>
                <b className={styles.scoreVal}>{score.b}</b>
                <span className={styles.scoreName}>{names.b}</span>
              </span>
            </div>
          </div>
        )}

        <div className={styles.actions}>
          {onRestart && (
            <Button full onClick={onRestart}>
              {lang === 'en' ? 'Play again' : 'फिर खेलो'}
            </Button>
          )}
          {onExit && (
            <Button full variant="ghost" onClick={onExit}>
              {lang === 'en' ? 'Back to games' : 'खेलों पर वापस'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
