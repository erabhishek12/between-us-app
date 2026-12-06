/**
 * Countdown.tsx — two counters that share one date.
 *
 *   TogetherCount   counts UP from the together-since date
 *   AnniversaryCountdown counts DOWN to the next yearly return of it
 *
 * Both read the same `together-since` key the Us page already writes, so
 * setting the date once lights up every surface.
 *
 * The tick is once a second only while a seconds field is visible. A day
 * counter re-rendering every second would be pure waste, so the interval is
 * chosen from what is actually on screen.
 */

import { useEffect, useMemo, useState } from 'react';
import { useLang } from '@/services/i18n';
import { cachedDate, fetchTogetherDate, onCoupleChange, parseLocalDate } from '@/services/couple';
import styles from './Countdown.module.css';

export function useTogetherSince(): Date | null {
  // Start from the cache so the first paint is instant, then reconcile with
  // the database. Before this the date was localStorage-only, so signing in
  // on a second device showed "not set" and asked for it again.
  const [raw, setRaw] = useState(() => cachedDate());

  useEffect(() => {
    let alive = true;

    // The server holds the shared value: either partner may have set it,
    // from any device.
    fetchTogetherDate().then((d) => {
      if (alive) setRaw(d?.date ?? '');
    });

    // Same-tab writes do not raise a storage event, so the service emits.
    const off = onCoupleChange(() => setRaw(cachedDate()));
    const reread = () => { fetchTogetherDate().then((d) => { if (alive) setRaw(d?.date ?? ''); }); };
    window.addEventListener('focus', reread);

    return () => { alive = false; off(); window.removeEventListener('focus', reread); };
  }, []);

  return useMemo(() => {
    if (!raw) return null;
    // parseLocalDate, not new Date(): the latter reads YYYY-MM-DD as UTC
    // midnight, which in IST is 05:30 the same morning and made the day
    // counter read one short until half past five.
    return parseLocalDate(raw);
  }, [raw]);
}

interface Parts { days: number; hours: number; mins: number; secs: number }

function breakdown(ms: number): Parts {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3_600),
    mins: Math.floor((s % 3_600) / 60),
    secs: s % 60,
  };
}

function useTick(everyMs: number) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => force((n) => n + 1), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
}

/**
 * The next anniversary of `since`.
 *
 * 29 February is the edge case: in a non-leap year there is no 29th, and
 * JavaScript would roll it to 1 March silently. Clamping to the last day of
 * February is the behaviour people expect.
 */
function nextAnniversary(
  since: Date,
  now: Date,
): { date: Date; years: number; isToday: boolean } {
  const m = since.getMonth();
  const d = since.getDate();

  const build = (year: number) => {
    const last = new Date(year, m + 1, 0).getDate();
    return new Date(year, m, Math.min(d, last), 0, 0, 0, 0);
  };

  const thisYear = build(now.getFullYear());

  /*
   * Compare CALENDAR DAYS, not instants.
   *
   * The old test was `target <= now`, and target is midnight. So from 00:00:01
   * on the anniversary itself the date had already "passed" and the widget
   * rolled to next year — meaning on the one day it exists to celebrate, it
   * showed "364 days to go" and never once said happy anniversary.
   */
  const sameDay =
    thisYear.getFullYear() === now.getFullYear() &&
    thisYear.getMonth() === now.getMonth() &&
    thisYear.getDate() === now.getDate();

  if (sameDay) {
    return { date: thisYear, years: now.getFullYear() - since.getFullYear(), isToday: true };
  }

  const target = thisYear.getTime() < now.getTime() ? build(now.getFullYear() + 1) : thisYear;
  return { date: target, years: target.getFullYear() - since.getFullYear(), isToday: false };
}

// ===========================================================================
// COUNTING UP
// ===========================================================================
export function TogetherCount({ compact = false }: { compact?: boolean }) {
  const lang = useLang((s) => s.lang);
  const since = useTogetherSince();
  // Seconds are shown in the full version only, so only that one ticks fast.
  useTick(compact ? 60_000 : 1_000);

  if (!since) return null;

  const p = breakdown(Date.now() - since.getTime());
  const fmt = (n: number) => n.toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN');

  if (compact) {
    return (
      <span className={styles.compact}>
        <b>{fmt(p.days)}</b>
        <small>{lang === 'en' ? (p.days === 1 ? 'day together' : 'days together') : 'दिन साथ'}</small>
      </span>
    );
  }

  return (
    <div className={styles.grid}>
      <Cell v={fmt(p.days)} l={lang === 'en' ? 'days' : 'दिन'} big />
      <Cell v={String(p.hours).padStart(2, '0')} l={lang === 'en' ? 'hrs' : 'घंटे'} />
      <Cell v={String(p.mins).padStart(2, '0')} l={lang === 'en' ? 'min' : 'मिनट'} />
      <Cell v={String(p.secs).padStart(2, '0')} l={lang === 'en' ? 'sec' : 'सेकंड'} />
    </div>
  );
}

// ===========================================================================
// COUNTING DOWN
// ===========================================================================
export function AnniversaryCountdown() {
  const lang = useLang((s) => s.lang);
  const since = useTogetherSince();
  useTick(1_000);

  if (!since) return null;

  const now = new Date();
  const { date, years, isToday } = nextAnniversary(since, now);
  // On the day itself the remaining time is meaningless, so it is not shown.
  const p = breakdown(Math.max(0, date.getTime() - now.getTime()));

  const ordinal = (n: number) => {
    if (lang === 'hi') return `${n}वीं`;
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
  };

  return (
    <div className={styles.anniv}>
      <span className={styles.annivHead}>
        {isToday
          ? lang === 'en' ? `Happy ${ordinal(years)} anniversary` : `${ordinal(years)} सालगिरह मुबारक`
          : lang === 'en' ? `${ordinal(years)} anniversary in` : `${ordinal(years)} सालगिरह में`}
      </span>

      {!isToday && (
        <div className={styles.grid}>
          <Cell v={String(p.days)} l={lang === 'en' ? 'days' : 'दिन'} big />
          <Cell v={String(p.hours).padStart(2, '0')} l={lang === 'en' ? 'hrs' : 'घंटे'} />
          <Cell v={String(p.mins).padStart(2, '0')} l={lang === 'en' ? 'min' : 'मिनट'} />
          <Cell v={String(p.secs).padStart(2, '0')} l={lang === 'en' ? 'sec' : 'सेकंड'} />
        </div>
      )}

      <span className={styles.annivDate}>
        {date.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
          day: 'numeric', month: 'long', year: 'numeric',
        })}
      </span>
    </div>
  );
}

function Cell({ v, l, big = false }: { v: string; l: string; big?: boolean }) {
  return (
    <span className={`${styles.cell} ${big ? styles.cellBig : ''}`}>
      {/* key on the value so the digit re-animates only when it changes */}
      <b key={v}>{v}</b>
      <small>{l}</small>
    </span>
  );
}
