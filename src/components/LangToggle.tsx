import { useLang, MODE_LABEL, type LangMode } from '@/services/i18n';
import { sound } from '@/services/sound';
import styles from './LangToggle.module.css';

const LABELS: Record<LangMode, { title: string; next: string }> = {
  en: { title: 'English', next: 'Switch to Hindi' },
  hi: { title: 'हिंदी', next: 'दोनों भाषाएँ दिखाओ' },
  both: { title: 'English + हिंदी', next: 'Switch to English' },
};

/** Compact cycle button: EN -> हि -> EN+हि -> EN */
export function LangToggle({ compact = false }: { compact?: boolean }) {
  const mode = useLang((s) => s.mode);
  const cycle = useLang((s) => s.cycle);

  return (
    <button
      className={`${styles.toggle} ${compact ? styles.compact : ''} ${mode === 'both' ? styles.both : ''}`}
      onClick={() => { sound.play('ui-tap'); cycle(); }}
      title={LABELS[mode].title}
      aria-label={LABELS[mode].next}
    >
      {MODE_LABEL[mode]}
    </button>
  );
}
