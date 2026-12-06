/**
 * ThemeToggle — one button, three states.
 *
 * Light -> Dark -> System -> Light. A single tap target rather than a
 * settings sub-menu, because the whole point of a theme switch is that it
 * is one tap away when the room gets dark.
 *
 * The icon shows what is CURRENTLY APPLIED, and the label announces what the
 * next tap will do, which is the pair of facts a screen reader user needs.
 */

import { useLang } from '@/services/i18n';
import { useTheme, type ThemePref } from '@/services/theme';
import { sound } from '@/services/sound';
import styles from './ThemeToggle.module.css';

const NEXT: Record<ThemePref, ThemePref> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
};

const LABEL: Record<ThemePref, { en: string; hi: string }> = {
  light: { en: 'Light', hi: 'उजाला' },
  dark: { en: 'Dark', hi: 'अँधेरा' },
  system: { en: 'Automatic', hi: 'अपने आप' },
};

export function ThemeToggle() {
  const lang = useLang((s) => s.lang);
  const { pref, resolved, cycle } = useTheme();

  const next = NEXT[pref];

  return (
    <button
      className={styles.btn}
      onClick={() => { sound.play('ui-tap'); cycle(); }}
      aria-label={
        lang === 'en'
          ? `Theme: ${LABEL[pref].en}. Tap for ${LABEL[next].en}.`
          : `थीम: ${LABEL[pref].hi}। ${LABEL[next].hi} के लिए दबाओ।`
      }
      title={LABEL[pref][lang]}
    >
      <span className={styles.glyph} data-mode={pref} data-resolved={resolved}>
        {/* No icon asset for sun/moon yet, and text glyphs are banned
            everywhere except this one control, so the state is drawn with
            CSS: a filled disc for light, a crescent for dark, and a split
            disc for automatic. */}
        <span className={styles.disc} />
      </span>
      {pref === 'system' && <span className={styles.autoDot} aria-hidden="true" />}
    </button>
  );
}
