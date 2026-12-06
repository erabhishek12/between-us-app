/**
 * Developer.tsx — who built this.
 *
 * A card rather than a wall of text: photo, name, what he does, the numbers,
 * and the ways to reach him. Every link opens in a new tab with rel=noopener
 * so the app is never navigated away from by accident.
 */

import { useLang } from '@/services/i18n';
import { Icon } from '@/components/Icon';
import { sound } from '@/services/sound';
import styles from './Developer.module.css';

interface LinkItem {
  label: string;
  value: string;
  href: string;
  icon: string;
}

/** No phone number here on purpose — email is enough for a support contact. */
const LINKS: LinkItem[] = [
  { label: 'Portfolio',    value: 'erabhi.in',                    href: 'https://erabhi.in',                          icon: 'ui-link' },
  { label: 'Credixaa',     value: 'credixaa.netlify.app',         href: 'https://credixaa.netlify.app/',              icon: 'ui-star' },
  { label: 'Email',        value: 'abhishekyadav954698@gmail.com', href: 'mailto:abhishekyadav954698@gmail.com',      icon: 'ui-share' },
  { label: 'GitHub',       value: 'erabhishek12',                 href: 'https://github.com/erabhishek12',            icon: 'ui-copy' },
  { label: 'Instagram',    value: 'naturelensbyabhi',             href: 'https://www.instagram.com/naturelensbyabhi', icon: 'ui-camera' },
];

export function Developer() {
  const lang = useLang((s) => s.lang);

  return (
    <div className={styles.wrap}>
      <header className={styles.head}>
        <h2 className={styles.title}>{lang === 'en' ? 'The developer' : 'बनाने वाला'}</h2>
        <p className={styles.sub}>
          {lang === 'en' ? 'Who made this app.' : 'ये ऐप किसने बनाई।'}
        </p>
      </header>

      <section className={styles.card}>
        <div className={styles.photoRing}>
          <img src="/assets/dev/dev-chibi.png" alt="Er. Abhi"
            className={styles.photo} width={132} height={132} loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
        </div>

        <h3 className={styles.name}>Er. Abhi</h3>
        <span className={styles.role}>
          {lang === 'en' ? 'Web Developer & Digital Craftsman' : 'वेब डेवलपर'}
        </span>
        <a href="https://credixaa.netlify.app/" target="_blank" rel="noopener noreferrer"
          className={styles.org}>Credixaa</a>
        <span className={styles.place}>
          {lang === 'en' ? 'Bihar, India' : 'बिहार, भारत'}
        </span>

        <div className={styles.stats}>
          <span><b>16</b>{lang === 'en' ? 'projects' : 'प्रोजेक्ट'}</span>
          <span><b>6</b>{lang === 'en' ? 'clients' : 'क्लाइंट'}</span>
          <span><b>17</b>{lang === 'en' ? 'games here' : 'खेल यहाँ'}</span>
        </div>

        <p className={styles.bio}>
          {lang === 'en'
            ? 'A second-year B.Tech Computer Science student who started building websites out of curiosity and has not stopped since. Cares about the details most people skip: load times, spacing rhythm, and the way a button feels when you press it.'
            : 'बी.टेक कंप्यूटर साइंस का दूसरे साल का छात्र, जिसने शौक़ से वेबसाइट बनाना शुरू किया और फिर रुका नहीं। उन बारीक़ियों पर ध्यान देता है जो ज़्यादातर लोग छोड़ देते हैं — लोडिंग स्पीड, स्पेसिंग, और बटन दबाने पर कैसा लगता है।'}
        </p>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{lang === 'en' ? 'Reach out' : 'संपर्क करो'}</span>
        <ul className={styles.links}>
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener noreferrer"
                className={styles.link} onClick={() => sound.play('ui-tap')}>
                <Icon name={l.icon} size={20} alt="" />
                <span className={styles.linkText}>
                  <b>{l.label}</b>
                  <small>{l.value}</small>
                </span>
                <Icon name="ui-chevron" size={14} alt="" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.card}>
        <span className={styles.kicker}>{lang === 'en' ? 'Also built' : 'ये भी बनाया'}</span>
        <ul className={styles.projects}>
          {[
            { n: 'Study Hub',      d: { en: 'Offline-first study companion', hi: 'ऑफ़लाइन स्टडी ऐप' },      u: 'https://erabhishek12.github.io/study-hub-promo' },
            { n: 'JavaSourceCode', d: { en: 'First paid client build',       hi: 'पहला पेड क्लाइंट काम' },   u: 'https://ranvircmd.github.io/javasourcecode/' },
            { n: 'Dukan Wala',     d: { en: 'Assistant for shopkeepers',     hi: 'दुकानदारों के लिए सहायक' }, u: 'http://erabhi.in/dukaan-wala-promo/' },
          ].map((p) => (
            <li key={p.n}>
              <a href={p.u} target="_blank" rel="noopener noreferrer" className={styles.project}>
                <span className={styles.projName}>{p.n}</span>
                <span className={styles.projDesc}>{lang === 'en' ? p.d.en : p.d.hi}</span>
              </a>
            </li>
          ))}
        </ul>
        <a href="https://erabhi.in/projects.html" target="_blank" rel="noopener noreferrer"
          className={styles.allLink}>
          {lang === 'en' ? 'See all 16 projects' : 'सारे 16 प्रोजेक्ट देखो'}
        </a>
      </section>

      <p className={styles.foot}>
        {lang === 'en'
          ? 'Built with care, for two people at a time.'
          : 'प्यार से बनाया गया, एक बार में दो लोगों के लिए।'}
      </p>
    </div>
  );
}
