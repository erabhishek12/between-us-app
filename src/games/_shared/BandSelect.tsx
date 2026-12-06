import { Icon } from '@/components/Icon';
import { useLang, t } from '@/services/i18n';
import { sound } from '@/services/sound';
import type { Band } from './GameModule';
import ui from '@content/ui-copy.json';
import styles from './shared.module.css';

const BANDS: { id: Band; en: string; hi: string; age: number }[] = [
  { id: 'soft', en: 'Soft', hi: 'सॉफ्ट', age: 15 },
  { id: 'sensual', en: 'Sensual', hi: 'सेंसुअल', age: 18 },
  { id: 'wild', en: 'Wild', hi: 'वाइल्ड', age: 21 },
];

export function BandSelect({ onPick }: { onPick: (b: Band) => void }) {
  const lang = useLang((s) => s.lang);
  const copy = ui as any;
  return (
    <div className={styles.centered}>
      <h2>{lang === 'en' ? 'Choose a level' : 'लेवल चुनो'}</h2>
      <div className={styles.bandList}>
        {BANDS.map((b, i) => (
          <button
            key={b.id}
            className={`${styles.bandCard} animDeckIntro`}
            style={{ animationDelay: `${i * 80}ms` }}
            data-band={b.id}
            onClick={() => { sound.unlock(); sound.play('ui-tap'); onPick(b.id); }}
          >
            <Icon name={`em-${b.id}`} size={38} alt="" />
            <span className={styles.bandName}>{lang === 'en' ? b.en : b.hi}</span>
            <span className={styles.bandDesc}>{t(copy.bandSheet.descriptions[b.id], lang)}</span>
            <span className={styles.bandAge}>{b.age}+</span>
          </button>
        ))}
      </div>
    </div>
  );
}
