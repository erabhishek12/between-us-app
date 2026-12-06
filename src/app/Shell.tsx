import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { useLang, t } from '@/services/i18n';
import { LangToggle } from '@/components/LangToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useChat } from '@/services/chat';
import ui from '@content/ui-copy.json';
import styles from './Shell.module.css';

/**
 * Five is the practical ceiling for a bottom bar on a 360px phone — a sixth
 * tab drops each target below the 44px minimum. Settings is the one people
 * visit least often, so it lives in the header instead.
 */
const TABS = [
  { to: '/', icon: 'ui-home', key: 'home' },
  { to: '/play', icon: 'ui-play', key: 'play' },
  { to: '/notes', icon: 'ui-note', key: 'notes' },
  { to: '/memories', icon: 'ui-memories', key: 'memories' },
  { to: '/us', icon: 'ui-us', key: 'us' },
] as const;

export function Shell() {
  const lang = useLang((s) => s.lang);
  const nav = ui.nav as Record<string, { en: string; hi: string }>;

  // The chat channel is opened by the Shell, not by the Chat screen, so a
  // message lands (and the phone buzzes) wherever in the app you happen to
  // be. The unread badge is the only visible trace until you open it.
  const { unread, connect, refreshUnread } = useChat();
  useEffect(() => {
    void connect();
    void refreshUnread();
  }, [connect, refreshUnread]);

  return (
    <div className={styles.shell}>
      <header className={styles.top}>
        <div className={styles.brand}>
          <Icon name="mark" size={32} alt="" />
          <span className={styles.brandName}>Between Us</span>
        </div>
        <div className={styles.topActions}>
          <NavLink
            to="/chat"
            className={({ isActive }) => `${styles.settingsBtn} ${isActive ? styles.settingsOn : ''}`}
            aria-label={lang === 'en' ? 'Chat' : 'चैट'}
          >
            <Icon name="ui-note" size={20} alt="" />
            {unread > 0 && (
              <span className={styles.badge} aria-label={`${unread} unread`}>
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </NavLink>
          <ThemeToggle />
          <LangToggle />
          <NavLink
            to="/settings"
            className={({ isActive }) => `${styles.settingsBtn} ${isActive ? styles.settingsOn : ''}`}
            aria-label={t(nav['settings'] ?? { en: 'Settings', hi: 'सेटिंग्स' }, lang)}
          >
            <Icon name="ui-settings" size={20} alt="" />
          </NavLink>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <nav className={styles.tabs} aria-label="Main">
        {TABS.map((tab) => (
          <NavLink
            key={tab.key}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ''}`}
          >
            <Icon name={tab.icon} size={26} alt="" />
            <span>{t(nav[tab.key], lang)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
