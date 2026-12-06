/**
 * Progress.tsx — what the two of you have actually done.
 *
 * Deliberately not a leaderboard and not a nag. The streak celebrates what
 * happened; it never counts what did not. A missed day simply stops the
 * number growing, and the longest streak is kept forever so a quiet week
 * cannot erase a good month.
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { computeStats, formatDuration, readLog, surprisePick } from '@/services/progress';
import { useLang } from '@/services/i18n';
import { useMemories } from '@/services/memories';
import { useNotes } from '@/services/notes';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { sound } from '@/services/sound';
import styles from './Progress.module.css';
import { isNative, saveTextFile, shareFile } from '@/native';

export function Progress() {
  const lang = useLang((s) => s.lang);
  const nav = useNavigate();
  const notes = useNotes((s) => s.notes);
  const loadNotes = useNotes((s) => s.load);
  const mems = useMemories((s) => s.items);
  const loadMems = useMemories((s) => s.load);
  const [tick, setTick] = useState(0);

  useEffect(() => { loadNotes(); loadMems(); }, []); // eslint-disable-line

  const s = useMemo(() => computeStats(lang), [lang, tick]);

  const surprise = () => {
    const pick = surprisePick();
    if (!pick) return;
    sound.play('card-draw');
    const q = pick.band ? `?band=${pick.band}` : '';
    nav(`/play/${pick.gameId}${q}`);
  };

  const dayLabels = lang === 'en'
    ? ['S', 'M', 'T', 'W', 'T', 'F', 'S']
    : ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'];
  const todayDow = new Date().getDay();

  return (
    <div className={styles.wrap}>
      <header className={styles.head}>
        <h2 className={styles.title}>{lang === 'en' ? 'Progress' : 'प्रगति'}</h2>
        <p className={styles.sub}>
          {lang === 'en' ? 'Everything you two have played.' : 'तुम दोनों ने जो खेला।'}
        </p>
      </header>

      {/* -------------------------------------------------------- streak */}
      <section className={styles.streakCard}>
        <div className={styles.streakTop}>
          <Icon name="rx-flame" size={40} alt="" />
          <div>
            <span className={styles.streakNum}>{s.streak}</span>
            <span className={styles.streakWord}>
              {s.streak === 1
                ? lang === 'en' ? 'day in a row' : 'दिन लगातार'
                : lang === 'en' ? 'days in a row' : 'दिन लगातार'}
            </span>
          </div>
        </div>

        <div className={styles.dots} aria-hidden="true">
          {s.recentDays.map((on, i) => {
            const dow = (todayDow - 13 + i + 21) % 7;
            return (
              <span key={i} className={styles.dotCol}>
                <span className={`${styles.dot} ${on ? styles.dotOn : ''}`} />
                <span className={styles.dotLabel}>{dayLabels[dow]}</span>
              </span>
            );
          })}
        </div>

        <p className={styles.streakNote}>
          {s.playedToday
            ? lang === 'en' ? 'Played today.' : 'आज खेल लिया।'
            : s.streak > 0
              ? lang === 'en' ? 'Still going. Play whenever you like.' : 'चल रहा है। जब मन हो खेल लेना।'
              : lang === 'en' ? 'Play anything to start one.' : 'कुछ भी खेलो, शुरू हो जाएगा।'}
          {s.longestStreak > s.streak && (
            <> {lang === 'en'
              ? `Best so far: ${s.longestStreak} days.`
              : `अब तक सबसे लंबा: ${s.longestStreak} दिन।`}</>
          )}
        </p>
      </section>

      {/* ------------------------------------------------------ surprise */}
      <button className={styles.surprise} onClick={surprise}>
        <Icon name="rx-sparkle" size={28} alt="" />
        <span>
          <b>{lang === 'en' ? 'Surprise us' : 'सरप्राइज़ दो'}</b>
          <small>
            {lang === 'en'
              ? 'Picks something you have not played lately'
              : 'जो हाल में नहीं खेला, वो चुनेगा'}
          </small>
        </span>
        <Icon name="ui-chevron" size={18} alt="" />
      </button>

      {/* --------------------------------------------------------- stats */}
      <div className={styles.grid}>
        <Stat n={s.totalSessions} label={lang === 'en' ? 'sessions' : 'सेशन'} />
        <Stat n={s.gamesTried} label={lang === 'en' ? `of 17 tried` : `/ 17 खेले`} />
        <Stat n={s.totalRounds} label={lang === 'en' ? 'rounds' : 'राउंड'} />
        <Stat text={formatDuration(s.totalMs, lang)} label={lang === 'en' ? 'played' : 'समय'} />
        <Stat n={notes.length} label={lang === 'en' ? 'notes' : 'नोट्स'} />
        <Stat n={mems.length} label={lang === 'en' ? 'memories' : 'यादें'} />
      </div>

      {/* ------------------------------------------------------ per game */}
      {s.perGame.length > 0 && (
        <section className={styles.card}>
          <span className={styles.kicker}>{lang === 'en' ? 'Most played' : 'सबसे ज़्यादा'}</span>
          <ul className={styles.gameList}>
            {s.perGame.slice(0, 6).map((g) => {
              const pct = Math.round((g.count / s.perGame[0]!.count) * 100);
              return (
                <li key={g.gameId}>
                  <button className={styles.gameRow} onClick={() => nav(`/play/${g.gameId}`)}>
                    <Icon name={g.icon} size={26} alt="" />
                    <span className={styles.gameName}>{g.name}</span>
                    <span className={styles.bar}>
                      <span className={styles.barFill} style={{ width: `${pct}%` }} />
                    </span>
                    <span className={styles.gameCount}>{g.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {s.totalSessions === 0 && (
        <div className={styles.empty}>
          <Icon name="ui-star" size={64} alt="" />
          <p>{lang === 'en'
            ? 'Nothing played yet. Finish a game and it shows up here.'
            : 'अभी कुछ नहीं खेला। एक खेल पूरा करो, यहाँ दिखेगा।'}</p>
          <Button onClick={() => nav('/play')}>
            {lang === 'en' ? 'Pick a game' : 'खेल चुनो'}
          </Button>
        </div>
      )}

      {/* -------------------------------------------------------- export */}
      <section className={styles.card}>
        <span className={styles.kicker}>{lang === 'en' ? 'Your data' : 'तुम्हारा डेटा'}</span>
        <p className={styles.exportNote}>
          {lang === 'en'
            ? 'Notes, memories and history, as one file you keep.'
            : 'नोट्स, यादें और इतिहास — एक फ़ाइल जो तुम्हारे पास रहेगी।'}
        </p>
        <div className={styles.exportRow}>
          <Button size="sm" variant="secondary" onClick={() => void exportData('html', lang)}>
            {lang === 'en' ? 'Readable page' : 'पढ़ने लायक पेज'}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void exportData('json', lang)}>
            JSON
          </Button>
        </div>
      </section>

      <button className={styles.refresh} onClick={() => setTick((t) => t + 1)}>
        {lang === 'en' ? 'Refresh' : 'ताज़ा करो'}
      </button>
    </div>
  );
}

function Stat({ n, text, label }: { n?: number; text?: string; label: string }) {
  return (
    <div className={styles.stat}>
      <b>{text ?? (n ?? 0).toLocaleString('en-IN')}</b>
      <span>{label}</span>
    </div>
  );
}

/**
 * Export everything to a file the user owns. HTML rather than only JSON
 * because notes and memories are emotional data — a person should be able to
 * open the backup and just read it, without a developer.
 */
async function exportData(format: 'html' | 'json', lang: 'en' | 'hi') {
  // These modules are statically imported at the top of this file already,
  // so a dynamic import here bought nothing and only made the bundler warn
  // that the split was ineffective.
  const notes = useNotes.getState().notes;
  const memories = useMemories.getState().items;
  const sessions = readLog();
  const stamp = new Date().toISOString().slice(0, 10);

  let blob: Blob;
  let name: string;

  if (format === 'json') {
    blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), notes, memories, sessions }, null, 2)],
      { type: 'application/json' },
    );
    name = `between-us-${stamp}.json`;
  } else {
    const esc = (v: string) => v.replace(/[&<>"]/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
    const fmt = (ts: number) => new Date(ts).toLocaleDateString('en-IN',
      { day: 'numeric', month: 'long', year: 'numeric' });

    const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Between Us — ${stamp}</title>
<style>
 body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;max-width:720px;
      margin:0 auto;padding:32px 20px;background:#FFF5F8;color:#3A1F2B;line-height:1.6}
 h1{font-size:28px;color:#E01E63} h2{font-size:20px;margin-top:40px;color:#B01050;
    border-bottom:2px solid #FFD6E5;padding-bottom:6px}
 .item{background:#fff;border-radius:14px;padding:16px;margin:12px 0;
       box-shadow:0 2px 10px rgba(214,110,150,.14)}
 .meta{font-size:12px;color:#9A7686;text-transform:uppercase;letter-spacing:.06em}
 .body{white-space:pre-wrap;margin-top:6px}
 .foot{margin-top:48px;font-size:12px;color:#9A7686;text-align:center}
</style></head><body>
<h1>Between Us</h1>
<p class="meta">Exported ${stamp} &middot; ${notes.length} notes &middot; ${memories.length} memories &middot; ${sessions.length} sessions</p>

<h2>Love Notes</h2>
${notes.length ? notes.map((n) => `<div class="item">
  <div class="meta">${esc(n.mood)} &middot; ${fmt(n.createdAt)}${n.pinned ? ' &middot; pinned' : ''}</div>
  <div class="body">${esc(n.body)}</div></div>`).join('\n') : '<p>None yet.</p>'}

<h2>Memories</h2>
${memories.length ? memories.map((m) => `<div class="item">
  <div class="meta">${esc(m.occurredOn)}${m.place ? ' &middot; ' + esc(m.place) : ''}${m.photos.length ? ' &middot; ' + m.photos.length + ' photo(s)' : ''}</div>
  <strong>${esc(m.title)}</strong>
  ${m.description ? `<div class="body">${esc(m.description)}</div>` : ''}</div>`).join('\n') : '<p>None yet.</p>'}

<h2>Games played</h2>
${sessions.length ? `<div class="item">${sessions.slice(0, 60).map((x) =>
  `${esc(x.gameId)} &middot; ${x.rounds} rounds`).join('<br>')}</div>` : '<p>None yet.</p>'}

<p class="foot">Photos are not included in this file. They stay in the app.</p>
</body></html>`;
    blob = new Blob([html], { type: 'text/html' });
    name = `between-us-${stamp}.html`;
  }

  /**
   * Save the export.
   *
   * On Android this MUST go through the Filesystem plugin: `<a download>` is a
   * silent no-op inside a WebView, so the export button appeared to do nothing
   * — the single most-reported bug of this kind. Documents/ needs no runtime
   * permission on Android 11+, and the file is visible in the Files app, which
   * is what "I exported my data" is supposed to mean.
   *
   * On the web the original anchor path stays, unchanged.
   */
  if (isNative) {
    const text = await blob.text();
    const res = await saveTextFile(name, text, blob.type || 'text/plain');
    if (res.ok) {
      // Offer the OS share sheet straight away: on a phone "where did it go?"
      // is a real question, and a share target is a much better answer than a
      // path the user has to go hunting for.
      if (res.uri) {
        await shareFile(res.uri, {
          title: name,
          text: lang === 'hi' ? 'Between Us से निर्यात' : 'Exported from Between Us',
          dialogTitle: lang === 'hi' ? 'साझा करो' : 'Share export',
        });
      }
      return;
    }
    // Honest failure: say so instead of pretending it worked.
    window.dispatchEvent(new CustomEvent('native:auth', {
      detail: { ok: false, message: res.reason ?? 'Could not save the file.' },
    }));
    return;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  // Give the browser a beat to start the download before revoking.
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
