/**
 * Privacy.tsx — what the app stores, where, and for how long.
 *
 * Written from the actual code rather than from a template. Every claim here
 * is checkable: the buckets, the retention windows and the cleanup job all
 * exist in supabase/migrations, and the local-only items really are local.
 *
 * Play Store requires a reachable privacy policy, but the better reason is
 * that this app holds a couple's private writing and photographs. They should
 * be able to read exactly what happens to it.
 */

import { useLang } from '@/services/i18n';
import { Icon } from '@/components/Icon';
import styles from './Privacy.module.css';

interface Row {
  what: { en: string; hi: string };
  where: { en: string; hi: string };
  keeps: { en: string; hi: string };
}

const ROWS: Row[] = [
  {
    what:  { en: 'Game progress, streaks, seen cards', hi: 'खेल की प्रगति, स्ट्रीक, देखे हुए कार्ड' },
    where: { en: 'Your device only', hi: 'सिर्फ़ तुम्हारे फ़ोन पर' },
    keeps: { en: 'Until you clear it', hi: 'जब तक तुम न हटाओ' },
  },
  {
    what:  { en: 'Love notes', hi: 'लव नोट्स' },
    where: { en: 'Device, plus your account if signed in', hi: 'फ़ोन पर, और लॉगिन हो तो खाते में' },
    keeps: { en: 'Until you delete them', hi: 'जब तक तुम न हटाओ' },
  },
  {
    what:  { en: 'Memories and their photos', hi: 'यादें और उनकी फ़ोटो' },
    where: { en: 'Device, plus a private bucket if signed in', hi: 'फ़ोन पर, और लॉगिन हो तो प्राइवेट स्टोरेज में' },
    keeps: { en: 'Until you delete them', hi: 'जब तक तुम न हटाओ' },
  },
  {
    what:  { en: 'Puzzle photo shared in long distance', hi: 'लॉन्ग डिस्टेंस में भेजी पज़ल फ़ोटो' },
    where: { en: 'Temporary private storage', hi: 'अस्थायी प्राइवेट स्टोरेज' },
    keeps: { en: 'Deleted after 24 hours', hi: '24 घंटे बाद अपने आप हट जाती है' },
  },
  {
    what:  { en: 'Room codes and game events', hi: 'रूम कोड और गेम इवेंट' },
    where: { en: 'Server, briefly', hi: 'सर्वर पर, थोड़ी देर' },
    keeps: { en: 'Events 1 hour, rooms 24 hours', hi: 'इवेंट 1 घंटा, रूम 24 घंटे' },
  },
  {
    what:  { en: 'Reactions', hi: 'रिएक्शन' },
    where: { en: 'Server, briefly', hi: 'सर्वर पर, थोड़ी देर' },
    keeps: { en: 'Deleted after 24 hours', hi: '24 घंटे बाद हट जाते हैं' },
  },
  {
    what:  { en: 'Music you add', hi: 'तुम्हारा जोड़ा म्यूज़िक' },
    where: { en: 'Never leaves your device', hi: 'फ़ोन से कभी बाहर नहीं जाता' },
    keeps: { en: 'Only while the app is open', hi: 'सिर्फ़ ऐप खुली रहने तक' },
  },
  {
    what:  { en: 'Your own puzzle photo (offline play)', hi: 'तुम्हारी पज़ल फ़ोटो (ऑफ़लाइन)' },
    where: { en: 'Never leaves your device', hi: 'फ़ोन से कभी बाहर नहीं जाती' },
    keeps: { en: 'Only while the app is open', hi: 'सिर्फ़ ऐप खुली रहने तक' },
  },
];

export function Privacy() {
  const lang = useLang((s) => s.lang);
  const en = lang === 'en';

  return (
    <div className={styles.wrap}>
      <header className={styles.head}>
        <h2 className={styles.title}>{en ? 'Privacy' : 'प्राइवेसी'}</h2>
        <p className={styles.sub}>
          {en
            ? 'Plain language, no lawyer words. Last updated August 2026.'
            : 'सीधी बात, कोई वकीली भाषा नहीं। आख़िरी अपडेट अगस्त 2026।'}
        </p>
      </header>

      <section className={`${styles.card} ${styles.hero}`}>
        <Icon name="ui-lock" size={44} alt="" />
        <p className={styles.heroText}>
          {en
            ? 'This app is for two people. Nothing you write is read by us, sold, or used for advertising. There are no trackers and no analytics.'
            : 'ये ऐप दो लोगों के लिए है। तुम जो लिखते हो वो न हम पढ़ते हैं, न बेचते हैं, न विज्ञापन में लगाते हैं। कोई ट्रैकर नहीं, कोई एनालिटिक्स नहीं।'}
        </p>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{en ? 'What is stored' : 'क्या सेव होता है'}</span>
        <ul className={styles.rows}>
          {ROWS.map((r, i) => (
            <li key={i} className={styles.row}>
              <span className={styles.rowWhat}>{en ? r.what.en : r.what.hi}</span>
              <span className={styles.rowMeta}>
                {en ? r.where.en : r.where.hi}
                <b>{en ? r.keeps.en : r.keeps.hi}</b>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{en ? 'Without an account' : 'बिना खाते के'}</span>
        <p className={styles.body}>
          {en
            ? 'Every game works signed out. Nothing at all leaves your device. Signing in only adds three things: your notes and memories sync, your partner can find you, and long distance play works.'
            : 'सारे खेल बिना लॉगिन चलते हैं। तब कुछ भी फ़ोन से बाहर नहीं जाता। लॉगिन करने से सिर्फ़ तीन चीज़ें जुड़ती हैं — नोट्स और यादें सिंक होती हैं, पार्टनर तुम्हें ढूँढ पाता है, और लॉन्ग डिस्टेंस चलता है।'}
        </p>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{en ? 'Who can see your things' : 'तुम्हारी चीज़ें कौन देख सकता है'}</span>
        <p className={styles.body}>
          {en
            ? 'Only you and the partner you connect with. This is enforced by the database itself, not just by the app — every table checks who is asking before it returns a single row. Your partner can view your memories but can never delete them.'
            : 'सिर्फ़ तुम और तुम्हारा जुड़ा हुआ पार्टनर। ये सिर्फ़ ऐप में नहीं, डेटाबेस में ही लगा है — हर टेबल पहले देखती है कि कौन माँग रहा है। पार्टनर तुम्हारी यादें देख सकता है, पर मिटा कभी नहीं सकता।'}
        </p>
        <p className={styles.body}>
          {en
            ? 'A sealed note is genuinely sealed: the server refuses to hand it over before the date you set, even to your partner.'
            : 'सील किया हुआ नोट सच में सील रहता है — तय तारीख़ से पहले सर्वर उसे पार्टनर को भी नहीं देता।'}
        </p>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{en ? 'Photos' : 'फ़ोटो'}</span>
        <p className={styles.body}>
          {en
            ? 'Photos are compressed on your phone before upload and stored in a private bucket. They are served through links that expire in an hour, so a copied link goes stale. Buckets are never public.'
            : 'फ़ोटो अपलोड से पहले फ़ोन पर ही कंप्रेस होती हैं और प्राइवेट स्टोरेज में जाती हैं। लिंक एक घंटे में एक्सपायर हो जाता है। स्टोरेज कभी पब्लिक नहीं है।'}
        </p>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{en ? 'Your data is yours' : 'डेटा तुम्हारा है'}</span>
        <p className={styles.body}>
          {en
            ? 'Progress has an export button that gives you everything as a readable page or a JSON file. Deleting a note or a memory deletes it, including its photos. Deleting your account removes everything tied to it.'
            : 'प्रगति स्क्रीन पर एक्सपोर्ट बटन है — सब कुछ पढ़ने लायक पेज या JSON में मिल जाएगा। नोट या याद हटाओगे तो फ़ोटो समेत हट जाएगी। खाता हटाओगे तो उससे जुड़ा सब कुछ हट जाएगा।'}
        </p>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{en ? 'Adult content' : 'वयस्क सामग्री'}</span>
        <p className={styles.body}>
          {en
            ? 'Some levels are for adults. The app asks you to confirm your age before unlocking them and remembers your answer. It cannot verify age, so this is a declaration you make honestly.'
            : 'कुछ लेवल वयस्कों के लिए हैं। ऐप खोलने से पहले उम्र पूछती है और जवाब याद रखती है। ऐप उम्र जाँच नहीं सकती, इसलिए ये तुम्हारी ईमानदारी पर है।'}
        </p>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{en ? 'Who runs this' : 'ये कौन चलाता है'}</span>
        <p className={styles.body}>
          {en
            ? 'Built by Er. Abhi at Credixaa. Questions or a deletion request, email abhishekyadav954698@gmail.com and you will get a reply.'
            : 'Credixaa में Er. Abhi ने बनाया है। कोई सवाल हो या डेटा हटवाना हो, abhishekyadav954698@gmail.com पर लिखो, जवाब मिलेगा।'}
        </p>
        <a className={styles.link} href="mailto:abhishekyadav954698@gmail.com">
          abhishekyadav954698@gmail.com
        </a>
      </section>
    </div>
  );
}
