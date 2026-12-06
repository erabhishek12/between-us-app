/**
 * T.tsx — renders a bilingual pair according to the current language mode.
 *
 * In 'en' or 'hi' it renders one line. In 'both' it stacks the two, with the
 * secondary line visually quieter so the card still reads cleanly. This is the
 * component every piece of *content* should use; plain t() is for aria labels
 * and anywhere a single string is required.
 */

import type { ElementType } from 'react';
import { useLang } from '@/services/i18n';
import type { Bilingual } from '@/games/_shared/GameModule';
import styles from './T.module.css';

interface Props {
  value: Bilingual | undefined;
  /** Element to render as. Defaults to a span. */
  as?: ElementType | undefined;
  /** CSS-module lookups are `string | undefined`, so accept that. */
  className?: string | undefined;
  /** Secondary line size relative to the primary. */
  quiet?: boolean | undefined;
}

export function T({ value, as: Tag = 'span', className = '', quiet = true }: Props) {
  const mode = useLang((s) => s.mode);
  if (!value) return null;

  if (mode === 'both') {
    return (
      <Tag className={`${styles.stack} ${className}`}>
        <span className={styles.primary}>{value.en}</span>
        <span className={quiet ? styles.secondary : styles.primary} lang="hi">
          {value.hi}
        </span>
      </Tag>
    );
  }

  return (
    <Tag className={className} lang={mode}>
      {mode === 'hi' ? value.hi : value.en}
    </Tag>
  );
}
