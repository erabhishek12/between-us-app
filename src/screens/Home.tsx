/**
 * Home.tsx — the first screen after sign-in.
 *
 * What was wrong with the old one
 * -------------------------------
 * It was a stack of four boxes of near-equal weight: hero, surprise button,
 * streak strip, four game tiles. Nothing was bigger than anything else, so
 * the eye had nowhere to land and the whole page read as a menu. It also
 * greeted you identically at 7am and 1am, and said "Seventeen games" whether
 * you had played none or four hundred rounds.
 *
 * What this one does differently
 * ------------------------------
 * 1. ONE dominant element. The hero is a full-bleed card with the two of you
 *    on it, and it is roughly twice the visual weight of anything else.
 * 2. It knows the time. Morning, afternoon, evening and late night each get
 *    their own greeting and their own gradient, so the app does not feel
 *    identical on every open.
 * 3. It knows whether you have played. A first-time visitor gets an invitation;
 *    someone with a streak gets their streak; someone mid-session gets a
 *    "carry on" card pointing at the last game.
 * 4. Content is staged. Rows fade up in sequence rather than all at once,
 *    which is what makes a screen feel built rather than assembled.
 */

import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { GAMES } from '@/games/registry';
import { useLang, t } from '@/services/i18n';
import { computeStats, surprisePick } from '@/services/progress';
import { sound } from '@/services/sound';
import { useProfile, avatarSrc } from '@/services/profile';
import { TogetherCount, AnniversaryCountdown, useTogetherSince } from '@/components/Countdown';
import { ProfilePrompt } from '@/components/ProfilePrompt';
import styles from './Home.module.css';

/**
 * Four slots, not two. A "good evening" at 1am is the kind of small wrongness
 * that makes software feel unattended.
 */
function slotOfDay(h: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 22) return 'evening';
  return 'night';
}

const GREETING = {
  morning: { en: 'Good morning', hi: 'सुप्रभात' },
  afternoon: { en: 'Good afternoon', hi: 'नमस्ते' },
  evening: { en: 'Good evening', hi: 'शुभ संध्या' },
  night: { en: 'Still awake', hi: 'अभी तक जाग रहे हो' },
} as const;

/** A second line that changes with the hour, so the hero is never static. */
const MOOD = {
  morning: { en: 'The day is yours. Start it together.', hi: 'दिन तुम्हारा है। साथ में शुरू करो।' },
  afternoon: { en: 'Take a break with each other.', hi: 'थोड़ा वक़्त एक-दूसरे के नाम।' },
  evening: { en: 'The good part of the day starts now.', hi: 'दिन का सबसे अच्छा हिस्सा अब शुरू।' },
  night: { en: 'Nobody else is up. Perfect.', hi: 'और कोई जाग नहीं रहा। बिलकुल सही।' },
} as const;

export function Home() {
  const lang = useLang((s) => s.lang);
  const nav = useNavigate();
  const { me, partner, load, loadPartner } = useProfile();
  const stats = computeStats(lang);

  useEffect(() => {
    void load();
    void loadPartner();
  }, [load, loadPartner]);

  const slot = useMemo(() => slotOfDay(new Date().getHours()), []);
  const since = useTogetherSince();

  // Four games, but rotated by the day of the year so the shelf is not the
  // same four forever. Deterministic, so it does not shuffle under you on a
  // re-render — it changes once a day.
  const featured = useMemo(() => {
    const day = Math.floor(Date.now() / 86_400_000);
    const start = day % GAMES.length;
    return Array.from({ length: 4 }, (_, i) => GAMES[(start + i) % GAMES.length]!);
  }, []);

  const surprise = () => {
    const pick = surprisePick();
    if (!pick) return;
    sound.play('card-draw');
    nav(`/play/${pick.gameId}${pick.band ? `?band=${pick.band}` : ''}`);
  };

  const played = stats.totalSessions > 0;

  return (
    <div className={styles.page} data-slot={slot}>
      {/* Asks for a name and picture once, on first run. Self-hiding when
          the profile is already set. */}
      <ProfilePrompt />

      {/* ================================================== hero */}
      <section className={styles.hero} style={{ '--i': 0 } as React.CSSProperties}>
        <div className={styles.heroGlowA} aria-hidden="true" />
        <div className={styles.heroGlowB} aria-hidden="true" />

        <div className={styles.heroInner}>
          <Link to="/profile" className={styles.pair} aria-label={lang === 'en' ? 'Your profile' : 'तुम्हारी प्रोफ़ाइल'}>
            <span className={styles.face}>
              <img src={avatarSrc(me)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            </span>
            <span className={styles.heartDot}>
              <Icon name="rx-heart" size={18} alt="" />
            </span>
            <span className={`${styles.face} ${partner ? '' : styles.faceEmpty}`}>
              <img src={avatarSrc(partner)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            </span>
          </Link>

          <p className={styles.greeting}>
            {GREETING[slot][lang]}
            {me.displayName && me.displayName !== 'You' ? `, ${me.displayName}` : ''}
          </p>

          <h1 className={styles.heroTitle}>
            {partner
              ? `${me.displayName} & ${partner.displayName}`
              : lang === 'en' ? 'Made for two' : 'दो के लिए बना'}
          </h1>

          {since ? (
            <div className={styles.counters}>
              <TogetherCount />
              <span className={styles.countDivide} aria-hidden="true" />
              <AnniversaryCountdown />
            </div>
          ) : (
            <p className={styles.heroSub}>{MOOD[slot][lang]}</p>
          )}

          <div className={styles.heroActions}>
            <Link to="/play" className={styles.cta}>
              {lang === 'en' ? 'Open the library' : 'लाइब्रेरी खोलो'}
              <Icon name="ui-forward" size={16} alt="" />
            </Link>
            <button className={styles.ctaGhost} onClick={surprise}>
              <Icon name="rx-sparkle" size={18} alt="" />
              {lang === 'en' ? 'Surprise us' : 'सरप्राइज़'}
            </button>
          </div>
        </div>
      </section>

      {/* ============================================ set the date */}
      {!since && partner && (
        <Link to="/us" className={styles.dateNudge} style={{ '--i': 1 } as React.CSSProperties}>
          <span className={styles.dateIcon}>
            <Icon name="ui-calendar" size={20} alt="" />
          </span>
          <span className={styles.ldText}>
            <b>{lang === 'en' ? 'When did you two start?' : 'तुम दोनों कब से हो?'}</b>
            <small>
              {lang === 'en'
                ? 'Set the date to see your day count and anniversary.'
                : 'तारीख़ डालो, फिर दिन और सालगिरह दिखेगी।'}
            </small>
          </span>
          <Icon name="ui-chevron" size={16} alt="" />
        </Link>
      )}

      {/* ================================================== stats */}
      {played && (
        <Link
          to="/progress"
          className={styles.statRow}
          style={{ '--i': 1 } as React.CSSProperties}
        >
          <span className={styles.stat}>
            <b>{stats.streak}</b>
            <small>{lang === 'en' ? 'day streak' : 'दिन लगातार'}</small>
          </span>
          <span className={styles.statDivider} aria-hidden="true" />
          <span className={styles.stat}>
            <b>{stats.totalSessions}</b>
            <small>{lang === 'en' ? 'sessions' : 'सेशन'}</small>
          </span>
          <span className={styles.statDivider} aria-hidden="true" />
          <span className={styles.stat}>
            <b>{stats.gamesTried}</b>
            <small>{lang === 'en' ? 'games tried' : 'खेल आज़माए'}</small>
          </span>
          <Icon name="ui-chevron" size={16} alt="" />
        </Link>
      )}

      {/* ================================================== favourite */}
      {stats.favourite && (
        <Link
          to={`/play/${stats.favourite.gameId}`}
          className={styles.resume}
          style={{ '--i': 2 } as React.CSSProperties}
        >
          <span className={styles.resumeArt}>
            <Icon name="rx-flame" size={24} alt="" />
          </span>
          <span className={styles.resumeText}>
            <small>{lang === 'en' ? 'Your favourite' : 'तुम्हारा पसंदीदा'}</small>
            <b>{stats.favourite.name}</b>
          </span>
          <span className={styles.resumeCount}>
            {stats.favourite.count}x
          </span>
          <Icon name="ui-chevron" size={16} alt="" />
        </Link>
      )}

      {/* ================================================== long distance */}
      <Link
        to="/join"
        className={styles.ldBanner}
        style={{ '--i': played ? 3 : 1 } as React.CSSProperties}
      >
        <span className={styles.ldIcon}>
          <Icon name="ui-link" size={26} alt="" />
        </span>
        <span className={styles.ldText}>
          <b>{lang === 'en' ? 'Apart tonight?' : 'आज दूर हो?'}</b>
          <small>
            {lang === 'en'
              ? 'Share one code and play from two phones.'
              : 'एक कोड भेजो और दो फ़ोन से खेलो।'}
          </small>
        </span>
        <Icon name="ui-chevron" size={16} alt="" />
      </Link>

      {/* ================================================== shelf */}
      <section style={{ '--i': played ? 4 : 2 } as React.CSSProperties}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>
            {played
              ? lang === 'en' ? 'Try tonight' : 'आज ये आज़माओ'
              : lang === 'en' ? 'Start here' : 'यहाँ से शुरू करो'}
          </h2>
          <Link to="/play" className={styles.seeAll}>
            {lang === 'en' ? 'All 17' : 'सभी 17'}
          </Link>
        </div>

        <div className={styles.shelf}>
          {featured.map((g, i) => (
            <Link
              key={g.id}
              to={`/play/${g.id}`}
              className={styles.tile}
              style={{ '--d': i } as React.CSSProperties}
            >
              <span className={styles.tileArt}>
                <Icon name={g.icon} size={56} alt="" />
              </span>
              <span className={styles.tileName}>{t(g.name, lang)}</span>
              <span className={styles.tileMeta}>{g.minutes} min</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ================================================== footer note */}
      <p className={styles.footNote} style={{ '--i': played ? 5 : 3 } as React.CSSProperties}>
        {lang === 'en'
          ? 'Nothing leaves this device unless you say so.'
          : 'तुम्हारी मर्ज़ी के बिना कुछ भी बाहर नहीं जाता।'}
      </p>
    </div>
  );
}
