/**
 * SignIn.tsx — email and Google, plus a way past the whole thing.
 *
 * The "keep playing without an account" link is deliberate and prominent.
 * Everything offline already works; signing in only adds sync, a partner,
 * and long distance. Hiding that would be a lie about the product.
 */

import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/services/auth';
import { useLang } from '@/services/i18n';
import { isBackendConfigured } from '@/services/backendStatus';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { sound } from '@/services/sound';
import styles from './SignIn.module.css';

type Mode = 'in' | 'up' | 'forgot';

export function SignIn() {
  const lang = useLang((s) => s.lang);
  const nav = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const { signIn, signUp, signInWithGoogle, resetPassword, busy, error, clearError } = useAuth();

  const [mode, setMode] = useState<Mode>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const T = {
    in:     { en: 'Welcome back',    hi: 'फिर से स्वागत है' },
    up:     { en: 'Make an account', hi: 'खाता बनाओ' },
    forgot: { en: 'Reset password',  hi: 'पासवर्ड बदलो' },
  }[mode];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    sound.play('ui-tap');

    if (mode === 'forgot') {
      if (await resetPassword(email)) {
        setNotice(lang === 'en'
          ? 'Check your inbox for the reset link.'
          : 'रीसेट लिंक के लिए इनबॉक्स देखो।');
      }
      return;
    }
    if (mode === 'up') {
      if (await signUp(email, password, name)) {
        setNotice(lang === 'en'
          ? 'Almost there. Confirm your email, then sign in.'
          : 'बस थोड़ा और। ईमेल कन्फ़र्म करो, फिर लॉगिन करो।');
        setMode('in');
      }
      return;
    }
    if (await signIn(email, password)) nav(from, { replace: true });
  };

  const swap = (m: Mode) => { clearError(); setNotice(null); setMode(m); };

  if (!isBackendConfigured) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <Icon name="ui-wifi-off" size={56} alt="" />
          <h2 className={styles.title}>{lang === 'en' ? 'Offline build' : 'ऑफ़लाइन बिल्ड'}</h2>
          <p className={styles.sub}>
            {lang === 'en'
              ? 'No backend is configured, so accounts are off. Everything else works.'
              : 'बैकएंड सेट नहीं है, इसलिए खाता बंद है। बाकी सब चलता है।'}
          </p>
          <Button onClick={() => nav('/')}>{lang === 'en' ? 'Continue' : 'आगे बढ़ो'}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <Icon name="mark" size={64} alt="" />
        <h2 className={styles.title}>{lang === 'en' ? T.en : T.hi}</h2>
        <p className={styles.sub}>
          {lang === 'en'
            ? 'Signing in syncs your notes and connects you to your partner.'
            : 'लॉगिन करने से नोट्स सिंक होंगे और पार्टनर से जुड़ोगे।'}
        </p>

        <button className={styles.google} onClick={() => void signInWithGoogle()} disabled={busy}>
          <span className={styles.gMark} aria-hidden="true">G</span>
          {lang === 'en' ? 'Continue with Google' : 'Google से आगे बढ़ो'}
        </button>

        <div className={styles.or}>
          <span>{lang === 'en' ? 'or' : 'या'}</span>
        </div>

        <form className={styles.form} onSubmit={submit}>
          {mode === 'up' && (
            <input
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'en' ? 'Your name' : 'तुम्हारा नाम'}
              autoComplete="name"
              maxLength={40}
            />
          )}
          <input
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={lang === 'en' ? 'Email' : 'ईमेल'}
            autoComplete="email"
            required
          />
          {mode !== 'forgot' && (
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={lang === 'en' ? 'Password' : 'पासवर्ड'}
              autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
              minLength={6}
              required
            />
          )}

          {error && <p className={styles.error}>{error}</p>}
          {notice && <p className={styles.notice}>{notice}</p>}

          <Button type="submit" disabled={busy}>
            {busy
              ? lang === 'en' ? 'One moment...' : 'एक पल...'
              : mode === 'in' ? (lang === 'en' ? 'Sign in' : 'लॉगिन')
              : mode === 'up' ? (lang === 'en' ? 'Create account' : 'खाता बनाओ')
              : (lang === 'en' ? 'Send reset link' : 'रीसेट लिंक भेजो')}
          </Button>
        </form>

        <div className={styles.links}>
          {mode === 'in' && (
            <>
              <button onClick={() => swap('up')}>
                {lang === 'en' ? 'New here? Make an account' : 'नए हो? खाता बनाओ'}
              </button>
              <button onClick={() => swap('forgot')}>
                {lang === 'en' ? 'Forgot password' : 'पासवर्ड भूल गए'}
              </button>
            </>
          )}
          {mode !== 'in' && (
            <button onClick={() => swap('in')}>
              {lang === 'en' ? 'Back to sign in' : 'लॉगिन पर वापस'}
            </button>
          )}
        </div>

        <p className={styles.skip}>
          {lang === 'en'
            ? 'An account keeps your notes and memories safe, and lets your partner find you.'
            : 'खाता तुम्हारे नोट्स और यादें सुरक्षित रखता है, और पार्टनर तुम्हें ढूँढ पाता है।'}
        </p>
      </div>
    </div>
  );
}
