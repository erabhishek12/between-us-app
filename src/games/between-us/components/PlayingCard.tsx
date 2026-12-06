import { useState } from 'react';
import { assets } from '@/domain/assets';
import { useLang } from '@/services/i18n';
import { T } from '@/components/T';
import type { Card } from '../engine/registry';
import styles from './PlayingCard.module.css';

interface Props {
  card: Card;
  flipped: boolean;
  onClick?: () => void;
  /** Names shown instead of he/she once the couple has set them up. */
  names?: { a: string; b: string };
}

const EMBLEM: Record<string, string> = {
  soft: 'em-soft',
  sensual: 'em-sensual',
  wild: 'em-wild',
};

export function PlayingCard({ card, flipped, onClick, names }: Props) {
  const lang = useLang((s) => s.lang);
  const [artFailed, setArtFailed] = useState(false);
  const src = assets.card(card.cardNumber);

  const performerLabel =
    card.performer === 'both'
      ? lang === 'en' ? 'Both' : 'दोनों'
      : card.performer === 'she'
        ? names?.b ?? (lang === 'en' ? 'She does it' : 'वो करेगी')
        : names?.a ?? (lang === 'en' ? 'He does it' : 'वो करेगा');

  return (
    <div className={styles.scene}>
      <article
        className={styles.card}
        role="group"
        aria-labelledby={`card-title-${card.id}`}
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
      >
        <div className={styles.shadow} aria-hidden="true" />

        <div className={styles.inner} data-flipped={flipped}>
          {/* BACK — same asset, heavily masked. Contains zero challenge text. */}
          <div className={`${styles.face} ${styles.back}`} aria-hidden="true">
            {artFailed ? (
              <div className={styles.artFallback} />
            ) : (
              <img className={styles.art} src={src} alt="" onError={() => setArtFailed(true)} />
            )}
            <div className={styles.mask} />
            <div className={styles.pattern} />
            <img
              className={styles.emblem}
              src={assets.ui(EMBLEM[card.mode] ?? 'em-soft')}
              alt=""
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <div className={styles.frame} />
            <div className={styles.sheen} />
          </div>

          {/* FRONT — identical src, resolves from cache. */}
          <div className={`${styles.face} ${styles.front}`}>
            {artFailed ? (
              <div className={styles.artFallback} />
            ) : (
              <img
                className={styles.art}
                src={src}
                alt=""
                decoding="async"
                onError={() => setArtFailed(true)}
              />
            )}
            <div className={styles.scrim} />
            <div className={styles.frame} />
            <div className={styles.sheen} />

            <div className={styles.topRow}>
              <span className={styles.badge}>{card.baseTitle.split('(')[0]?.trim()}</span>
              <span className={styles.number}>
                {String(card.index).padStart(2, '0')}
              </span>
            </div>

            {/* Content mounts only once flipped — nothing leaks into the DOM. */}
            {flipped && (
              <div className={styles.content}>
                <span className={styles.performer} data-who={card.performer}>
                  {performerLabel}
                </span>
                <h3 id={`card-title-${card.id}`} className={styles.title}>
                  {card.title}
                </h3>
                <T as="p" className={styles.prompt} value={card.prompt} />
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
