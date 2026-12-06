import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { prefetchShellArt } from '@/services/prefetch';
import { GAMES, type GameMeta } from '@/games/registry';
import { useLang, t } from '@/services/i18n';
import type { PlayMode } from '@/games/_shared/GameModule';
import ui from '@content/ui-copy.json';
import styles from './Library.module.css';

const BAND_LABEL = { soft: 'S', sensual: 'M', wild: 'H' } as const;

export function Library() {
  // Warm the cache while the user is deciding what to play.
  useEffect(() => { prefetchShellArt(GAMES.map((g) => g.icon)); }, []);

  const lang = useLang((s) => s.lang);
  const [mode, setMode] = useState<PlayMode | 'all'>('all');
  const nav = useNavigate();
  const modes = ui.modes as Record<string, { en: string; hi: string }>;

  const list = GAMES.filter((g) => mode === 'all' || g.supportedModes.includes(mode));

  return (
    <div className={styles.page}>
      <h2>{lang === 'en' ? 'Games' : 'खेल'}</h2>

      <div className={styles.filters} role="tablist">
        {([
          ['all', lang === 'en' ? 'All' : 'सब'],
          ['together', t(modes['together'], lang)],
          ['long-distance', t(modes['longDistance'], lang)],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            role="tab"
            aria-selected={mode === value}
            className={`${styles.filter} ${mode === value ? styles.filterOn : ''}`}
            onClick={() => setMode(value as PlayMode | 'all')}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'long-distance' && (
        <button className={styles.ldBanner} onClick={() => nav('/join')}>
          <Icon name="ui-link" size={30} alt="" />
          <span>
            <strong>{lang === 'en' ? 'Create or join a room' : 'कमरा बनाओ या जुड़ो'}</strong>
            <small>{lang === 'en' ? 'Two devices, in sync' : 'दो फ़ोन, एक साथ'}</small>
          </span>
          <Icon name="ui-forward" size={20} alt="" />
        </button>
      )}

      <ul className={styles.grid}>
        {list.map((g) => (
          <li key={g.id}>
            <GameCard game={g} lang={lang} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function GameCard({ game, lang }: { game: GameMeta; lang: 'en' | 'hi' }) {
  const ldOnly = game.supportedModes.length === 1 && game.supportedModes[0] === 'long-distance';
  return (
    <Link to={ldOnly ? `/join?game=${game.id}` : `/play/${game.id}`} className={styles.card}>
      <div className={styles.iconWrap}>
        <Icon name={game.icon} size={64} alt="" />
      </div>
      <div className={styles.body}>
        <span className={styles.name}>{t(game.name, lang)}</span>
        <span className={styles.tagline}>{t(game.tagline, lang)}</span>
        <div className={styles.metaRow}>
          <span className={styles.minutes}>{game.minutes} min</span>
          {game.bands && (
            <span className={styles.bands}>
              {game.bands.map((b) => (
                <span key={b} className={styles.band} data-band={b}>
                  {BAND_LABEL[b]}
                </span>
              ))}
            </span>
          )}
          {game.supportedModes.length === 1 && (
            <span className={styles.ldOnly}>{lang === 'en' ? 'Long distance' : 'दूर से'}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
