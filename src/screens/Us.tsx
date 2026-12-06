/**
 * Us.tsx — partner pairing, and what the two of you share.
 *
 * Four states, and the screen has to be honest in all of them:
 *   no backend  -> say so, offer nothing fake
 *   signed out  -> explain what pairing gives you, offer sign in
 *   unpaired    -> show an invite code, or take one
 *   paired      -> the good one. This is the page they come back to.
 *
 * The paired state used to be two initials in circles and a day count. It is
 * now the centrepiece: real avatars, a large counter, the next milestone with
 * a progress bar, and what the two of you have actually done together. All of
 * it is derived from data already on the device — nothing new is stored.
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/services/auth';
import { useLang } from '@/services/i18n';
import { isBackendConfigured } from '@/services/backendStatus';
import { cachedDate, fetchTogetherDate, setTogetherDate, leaveCouple,
         todayLocal, parseLocalDate } from '@/services/couple';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { sound } from '@/services/sound';
import { copyText } from '@/services/clipboard';
import { computeStats } from '@/services/progress';
import { useProfile, avatarSrc } from '@/services/profile';
import { AnniversaryCountdown } from '@/components/Countdown';
import styles from './Us.module.css';

/**
 * Round numbers people actually celebrate. 100 days is a real milestone;
 * 500 days is not, but 1 year is, so the ladder mixes days and years.
 */
const MILESTONES = [
  { d: 30, en: 'One month', hi: 'एक महीना' },
  { d: 100, en: '100 days', hi: '100 दिन' },
  { d: 182, en: 'Half a year', hi: 'आधा साल' },
  { d: 365, en: 'One year', hi: 'एक साल' },
  { d: 500, en: '500 days', hi: '500 दिन' },
  { d: 730, en: 'Two years', hi: 'दो साल' },
  { d: 1000, en: '1000 days', hi: '1000 दिन' },
  { d: 1095, en: 'Three years', hi: 'तीन साल' },
  { d: 1825, en: 'Five years', hi: 'पाँच साल' },
  { d: 3650, en: 'Ten years', hi: 'दस साल' },
];

export function Us() {
  const lang = useLang((s) => s.lang);
  const nav = useNavigate();
  const { user, couple, ready, busy, error, createCouple, joinCouple, loadCouple, clearError } = useAuth();
  const { me, partner: partnerProfile, load, loadPartner } = useProfile();

  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [since, setSince] = useState(() => cachedDate());
  const [dateErr, setDateErr] = useState('');
  const [editingDate, setEditingDate] = useState(false);
  const [draftDate, setDraftDate] = useState('');

  useEffect(() => { if (user && !couple) void loadCouple(); }, [user]); // eslint-disable-line
  useEffect(() => { void load(); void loadPartner(); }, [load, loadPartner]);

  /*
   * Pull the shared date from the database.
   *
   * This is the fix for "I set the date on my phone and my laptop asks for
   * it again": the value lives on the couple row, so any signed-in device
   * reads the same one, and either partner may have set it.
   */
  useEffect(() => {
    if (!user) return;
    void fetchTogetherDate().then((d) => setSince(d?.date ?? ''));
  }, [user]);

  const saveDate = async (value: string): Promise<boolean> => {
    setDateErr('');
    setSince(value);                       // optimistic, so the UI never lags
    const res = await setTogetherDate(value);
    if (!res.ok) {
      setDateErr(
        res.error === 'future'
          ? lang === 'en' ? 'That date is in the future.' : 'ये तारीख़ आने वाली है।'
          : lang === 'en' ? 'Saved on this device only.' : 'सिर्फ़ इसी डिवाइस पर सेव हुआ।',
      );
    }
    return res.ok;
  };

  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const doLeave = async () => {
    setLeaving(true);
    const res = await leaveCouple();
    setLeaving(false);
    if (res.ok) {
      setConfirmLeave(false);
      setSince('');
      await loadCouple();
      await loadPartner();
    }
  };

  const copy = async () => {
    if (!couple?.inviteCode) return;
    // copyText falls back to execCommand, so this also works over plain
    // http where navigator.clipboard is simply not defined.
    const ok = await copyText(couple.inviteCode);
    sound.play('ui-tap');
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const days = since
    ? Math.max(0, Math.floor((Date.now() - (parseLocalDate(since)?.getTime() ?? Date.now())) / 86_400_000))
    : null;

  const stats = computeStats(lang);

  /** The next milestone, and how far along we are towards it. */
  const next = useMemo(() => {
    if (days === null) return null;
    const m = MILESTONES.find((x) => x.d > days);
    if (!m) return null;
    const prev = [...MILESTONES].reverse().find((x) => x.d <= days)?.d ?? 0;
    const span = m.d - prev;
    return { ...m, left: m.d - days, pct: Math.round(((days - prev) / span) * 100) };
  }, [days]);

  const fmt = (n: number) => n.toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN');

  // ---------------------------------------------------------- no backend
  if (!isBackendConfigured) {
    return (
      <Panel icon="ui-wifi-off"
        title={lang === 'en' ? 'Offline build' : 'ऑफ़लाइन बिल्ड'}
        body={lang === 'en'
          ? 'No backend configured, so pairing is off. Every game still works on this device.'
          : 'बैकएंड सेट नहीं है, इसलिए पेयरिंग बंद है। सारे खेल इस फ़ोन पर चलते हैं।'} />
    );
  }

  if (!ready) {
    return <Panel icon="ui-spinner" title="" body={lang === 'en' ? 'One moment...' : 'एक पल...'} />;
  }

  // --------------------------------------------------------- signed out
  if (!user) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <Icon name="ui-us" size={72} alt="" />
          <h2 className={styles.title}>{lang === 'en' ? 'Just you so far' : 'अभी सिर्फ़ तुम'}</h2>
          <p className={styles.sub}>
            {lang === 'en'
              ? 'Sign in to connect with your partner. Then notes sync between you, and long distance games work.'
              : 'पार्टनर से जुड़ने के लिए लॉगिन करो। फिर नोट्स दोनों में सिंक होंगे और लॉन्ग डिस्टेंस खेल चलेंगे।'}
          </p>
          <Button onClick={() => nav('/signin')}>
            {lang === 'en' ? 'Sign in' : 'लॉगिन करो'}
          </Button>
          <p className={styles.foot}>
            {lang === 'en'
              ? 'Not signing in is fine. Everything on this device keeps working.'
              : 'लॉगिन न करना भी ठीक है। इस फ़ोन पर सब चलता रहेगा।'}
          </p>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------- paired
  if (couple?.partner) {
    const partnerName = partnerProfile?.displayName ?? couple.partner.name;

    return (
      <div className={styles.wrap}>
        {/* ------------------------------------------------ the two of you */}
        <section className={styles.banner}>
          <span className={styles.bannerGlowA} aria-hidden="true" />
          <span className={styles.bannerGlowB} aria-hidden="true" />

          <div className={styles.faces}>
            <span className={styles.face}>
              <img src={avatarSrc(me)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            </span>
            <span className={styles.heart}>
              <Icon name="rx-heart" size={20} alt="" />
            </span>
            <span className={styles.face}>
              <img src={avatarSrc(partnerProfile)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            </span>
          </div>

          <h2 className={styles.names}>
            {me.displayName} <span className={styles.amp}>&</span> {partnerName}
          </h2>

          {days !== null ? (
            <>
              <p className={styles.bigCount}>
                <b>{fmt(days)}</b>
                <span>{lang === 'en' ? days === 1 ? 'day together' : 'days together' : 'दिन साथ'}</span>
              </p>

              <div className={styles.annivSlot}>
                <AnniversaryCountdown />
              </div>

              {next && (
                <div className={styles.milestone}>
                  <div className={styles.msTop}>
                    <span>{lang === 'en' ? next.en : next.hi}</span>
                    <span>
                      {lang === 'en'
                        ? `${fmt(next.left)} ${next.left === 1 ? 'day' : 'days'} to go`
                        : `${fmt(next.left)} दिन बाक़ी`}
                    </span>
                  </div>
                  <div className={styles.msTrack}>
                    <div className={styles.msFill} style={{ width: `${next.pct}%` }} />
                  </div>
                </div>
              )}
            </>
          ) : (
            <label className={styles.sinceRow}>
              <Icon name="ui-calendar" size={15} alt="" />
              <span>{lang === 'en' ? 'Together since' : 'साथ कब से'}</span>
              <input type="date" className={styles.dateInput}
                /* todayLocal(), not toISOString(): the latter is UTC, so in
                   IST it caps the picker at yesterday until 05:30. */
                max={todayLocal()}
                onChange={(e) => { void saveDate(e.target.value); }} />
            </label>
          )}
        </section>

        {/* --------------------------------------------- change partner */}
        {/* There was no way out of a couple before this: once linked you
            were linked forever, and switching meant a new account. */}
        <section className={styles.card}>
          <h3 className={styles.cardHead}>
            {lang === 'en' ? 'Partner' : 'पार्टनर'}
          </h3>

          {dateErr && <p className={styles.warn}>{dateErr}</p>}

          {!confirmLeave ? (
            <>
              <p className={styles.cardBody}>
                {lang === 'en'
                  ? `You are linked with ${partnerName}. Removing them keeps your own notes and memories, and frees you to link with someone else.`
                  : `तुम ${partnerName} से जुड़े हो। हटाने पर तुम्हारे अपने नोट्स और यादें रहेंगी, और किसी और से जुड़ सकोगे।`}
              </p>
              <Button variant="secondary" onClick={() => setConfirmLeave(true)}>
                {lang === 'en' ? 'Remove partner' : 'पार्टनर हटाओ'}
              </Button>
            </>
          ) : (
            <>
              <p className={styles.cardBody}>
                {lang === 'en'
                  ? 'Are you sure? You will both need a new code to link again.'
                  : 'पक्का? दोबारा जुड़ने के लिए नया कोड चाहिए होगा।'}
              </p>
              <div className={styles.rowBtns}>
                <Button variant="secondary" onClick={() => setConfirmLeave(false)} disabled={leaving}>
                  {lang === 'en' ? 'Cancel' : 'रहने दो'}
                </Button>
                <Button onClick={() => void doLeave()} disabled={leaving}>
                  {leaving
                    ? lang === 'en' ? 'Removing' : 'हट रहा है'
                    : lang === 'en' ? 'Yes, remove' : 'हाँ, हटाओ'}
                </Button>
              </div>
            </>
          )}
        </section>

        {/* ------------------------------------------------------- numbers */}
        {stats.totalSessions > 0 && (
          <section className={styles.tiles}>
            <div className={styles.tile}>
              <b>{fmt(stats.totalSessions)}</b>
              <small>{lang === 'en' ? 'sessions played' : 'सेशन खेले'}</small>
            </div>
            <div className={styles.tile}>
              <b>{fmt(stats.totalRounds)}</b>
              <small>{lang === 'en' ? 'rounds' : 'राउंड'}</small>
            </div>
            <div className={styles.tile}>
              <b>{fmt(stats.gamesTried)}</b>
              <small>{lang === 'en' ? 'of 17 games' : '17 में से खेले'}</small>
            </div>
            <div className={styles.tile}>
              <b>{fmt(stats.longestStreak)}</b>
              <small>{lang === 'en' ? 'best streak' : 'सबसे लंबी लड़ी'}</small>
            </div>
          </section>
        )}

        {/* ------------------------------------------------------ shortcuts */}
        <section className={styles.links}>
          <LinkRow to="/join" icon="ui-link" tint="a"
            title={lang === 'en' ? 'Long distance room' : 'लॉन्ग डिस्टेंस रूम'}
            body={lang === 'en' ? 'One code, two phones.' : 'एक कोड, दो फ़ोन।'}
            nav={nav} />
          <LinkRow to="/chat" icon="ui-note" tint="b"
            title={lang === 'en' ? 'Chat' : 'चैट'}
            body={lang === 'en' ? 'Messages, and the miss you button.' : 'मैसेज, और याद आने वाला बटन।'}
            nav={nav} />
          <LinkRow to="/notes" icon="ui-memories" tint="c"
            title={lang === 'en' ? 'Leave a note' : 'नोट छोड़ो'}
            body={lang === 'en' ? 'They see it next time they open the app.' : 'अगली बार ऐप खोलने पर उन्हें दिखेगा।'}
            nav={nav} />
          <LinkRow to="/memories" icon="ui-camera" tint="d"
            title={lang === 'en' ? 'Memories' : 'यादें'}
            body={lang === 'en' ? 'Photos only the two of you can see.' : 'तस्वीरें जो सिर्फ़ तुम दोनों देख सकते हो।'}
            nav={nav} />
          <LinkRow to="/progress" icon="rx-flame" tint="a"
            title={lang === 'en' ? 'Progress' : 'प्रगति'}
            body={lang === 'en' ? 'Streaks, favourites, everything so far.' : 'लड़ी, पसंदीदा, अब तक का सब।'}
            nav={nav} />
        </section>

        {/*
          * Editing the date, properly.
          *
          * The old button just blanked local state, so the value came
          * straight back from the database on the next load and the date
          * looked uneditable. This opens a real picker seeded with the
          * current value and writes the new one through.
          */}
        {since && !editingDate && (
          <button className={styles.reset} onClick={() => { setDraftDate(since); setEditingDate(true); }}>
            {lang === 'en' ? 'Change the date' : 'तारीख़ बदलो'}
          </button>
        )}

        {editingDate && (
          <section className={styles.card}>
            <h3 className={styles.cardHead}>
              {lang === 'en' ? 'Together since' : 'साथ कब से'}
            </h3>
            <p className={styles.cardBody}>
              {lang === 'en'
                ? 'Either of you can change this. It updates on both your phones.'
                : 'दोनों में से कोई भी बदल सकता है। दोनों के फ़ोन पर अपडेट हो जाएगा।'}
            </p>
            <input
              type="date"
              className={styles.dateInput}
              value={draftDate}
              max={todayLocal()}
              onChange={(e) => setDraftDate(e.target.value)}
            />
            {dateErr && <p className={styles.warn}>{dateErr}</p>}
            <div className={styles.rowBtns}>
              <Button variant="secondary" onClick={() => { setEditingDate(false); setDateErr(''); }}>
                {lang === 'en' ? 'Cancel' : 'रहने दो'}
              </Button>
              <Button
                disabled={!draftDate}
                onClick={async () => {
                  // Close only on success. Closing regardless hid the error
                  // message saveDate had just set, so a failed save looked
                  // like nothing happened at all.
                  const ok = await saveDate(draftDate);
                  if (ok) setEditingDate(false);
                }}
              >
                {lang === 'en' ? 'Save' : 'सेव करो'}
              </Button>
            </div>
          </section>
        )}
      </div>
    );
  }

  // ----------------------------------------------------------- unpaired
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <Icon name="ui-link" size={64} alt="" />
        <h2 className={styles.title}>{lang === 'en' ? 'Connect' : 'जुड़ो'}</h2>
        <p className={styles.sub}>
          {lang === 'en'
            ? 'One of you shares a code, the other enters it. Once only.'
            : 'एक कोड शेयर करे, दूसरा डाले। सिर्फ़ एक बार।'}
        </p>
      </div>

      <div className={styles.card}>
        <span className={styles.kicker}>{lang === 'en' ? 'Share this' : 'ये शेयर करो'}</span>
        {couple?.inviteCode ? (
          <>
            <button className={styles.codeBox} onClick={copy}>
              <span className={`${styles.code} select-text`}>{couple.inviteCode}</span>
              <Icon name={copied ? 'ui-check' : 'ui-copy'} size={18} alt="" />
            </button>
            <p className={styles.foot}>
              {copied
                ? lang === 'en' ? 'Copied' : 'कॉपी हो गया'
                : lang === 'en' ? 'Send it to your partner.' : 'पार्टनर को भेज दो।'}
            </p>
          </>
        ) : (
          <Button onClick={() => void createCouple()} disabled={busy}>
            {busy
              ? lang === 'en' ? 'One moment...' : 'एक पल...'
              : lang === 'en' ? 'Get my code' : 'मेरा कोड लो'}
          </Button>
        )}
      </div>

      <div className={styles.card}>
        <span className={styles.kicker}>{lang === 'en' ? 'Or enter theirs' : 'या उनका डालो'}</span>
        <div className={styles.joinRow}>
          <input
            className={styles.codeInput}
            value={code}
            onChange={(e) => { clearError(); setCode(e.target.value.toUpperCase().slice(0, 6)); }}
            placeholder="ABC234"
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
          />
          <Button size="sm" disabled={code.length < 6 || busy}
            onClick={() => void joinCouple(code)}>
            {lang === 'en' ? 'Join' : 'जुड़ो'}
          </Button>
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </div>
    </div>
  );
}

function LinkRow(props: {
  to: string; icon: string; tint: string; title: string; body: string;
  nav: ReturnType<typeof useNavigate>;
}) {
  return (
    <button className={styles.linkRow} data-tint={props.tint} onClick={() => props.nav(props.to)}>
      <span className={styles.linkIcon}>
        <Icon name={props.icon} size={22} alt="" />
      </span>
      <span className={styles.linkText}>
        <b>{props.title}</b>
        <small>{props.body}</small>
      </span>
      <Icon name="ui-chevron" size={15} alt="" />
    </button>
  );
}

function Panel({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <Icon name={icon} size={64} alt="" />
        {title && <h2 className={styles.title}>{title}</h2>}
        <p className={styles.sub}>{body}</p>
      </div>
    </div>
  );
}
