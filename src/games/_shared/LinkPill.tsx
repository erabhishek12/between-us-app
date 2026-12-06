/**
 * LinkPill — the long-distance connection indicator every synced game shows.
 *
 * Deliberately tiny and always in the same corner: players need to know at a
 * glance whether the other side is actually there, and a game that silently
 * stops syncing is far worse than one that says "waiting".
 */

import { useLang } from '@/services/i18n';
import styles from './linkPill.module.css';

export function LinkPill({ online }: { online: boolean }) {
  const lang = useLang((s) => s.lang);
  return (
    <span
      className={`${styles.pill} ${online ? styles.on : ''}`}
      title={online ? 'Partner connected' : 'Waiting for partner'}
    >
      <i />
      {online
        ? lang === 'en' ? 'Linked' : 'जुड़े'
        : lang === 'en' ? 'Waiting' : 'इंतज़ार'}
    </span>
  );
}
