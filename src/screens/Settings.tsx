import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/services/auth';
import { useLang, MODE_LABEL, type LangMode } from '@/services/i18n';
import { MusicAdd } from '@/components/MusicPlayer';
import { useMusic } from '@/services/music';
import { sound } from '@/services/sound';
import { Button } from '@/components/Button';
import { isBackendConfigured } from '@/services/backendStatus';
import { storage } from '@/services/storage';
import { useTheme, type ThemePref } from '@/services/theme';
import { pushState, enablePush, disablePush, type PushState } from '@/services/push';

export function Settings() {
  const { pref: themePref, setPref: setThemePref } = useTheme();
  const lang = useLang((s) => s.lang);
  const mode = useLang((s) => s.mode);
  const setMode = useLang((s) => s.setMode);
  const musicActive = useMusic((s) => s.active);
  const [sfxOn, setSfxOn] = useState(sound.isEnabled());
  const [vol, setVol] = useState(sound.getVolume());
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  const nav = useNavigate();
  const trackCount = useMusic((s) => s.tracks.length);
  const [push, setPush] = useState<PushState>(() => pushState());
  const [pushBusy, setPushBusy] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
      <h2>{lang === 'en' ? 'Settings' : 'सेटिंग्स'}</h2>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>{lang === 'en' ? 'Language' : 'भाषा'}</h4>
        <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
          {(['en', 'hi', 'both'] as LangMode[]).map((m) => (
            <Button key={m} variant={mode === m ? 'primary' : 'secondary'} size="sm"
              onClick={() => setMode(m)}>
              {m === 'both' ? (lang === 'en' ? 'Both' : 'दोनों') : MODE_LABEL[m]}
            </Button>
          ))}
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-meta)', marginTop: 'var(--sp-2)' }}>
          {lang === 'en'
            ? 'Both shows English and Hindi together on every card.'
            : 'दोनों चुनने पर हर कार्ड पर अंग्रेज़ी और हिंदी साथ दिखेंगी।'}
        </p>
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>{lang === 'en' ? 'Music' : 'म्यूज़िक'}</h4>
        <MusicAdd />
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-meta)', marginTop: 'var(--sp-2)' }}>
          {musicActive
            ? lang === 'en'
              ? `${trackCount} track${trackCount === 1 ? '' : 's'} loaded. The control appears on every screen.`
              : `${trackCount} गाने लोड हैं। कंट्रोल हर स्क्रीन पर दिखेगा।`
            : lang === 'en'
              ? 'Play your own songs while you play. Nothing is uploaded or stored.'
              : 'खेलते हुए अपने गाने चलाओ। कुछ भी अपलोड या सेव नहीं होता।'}
        </p>
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>{lang === 'en' ? 'Sound effects' : 'साउंड इफ़ेक्ट'}</h4>
        <div style={{ display: 'flex', gap: 'var(--sp-2)', marginBottom: 'var(--sp-3)' }}>
          <Button variant={sfxOn ? 'primary' : 'secondary'} size="sm"
            onClick={() => { setSfxOn(true); sound.setEnabled(true); sound.play('ui-tap'); }}>
            {lang === 'en' ? 'On' : 'चालू'}
          </Button>
          <Button variant={!sfxOn ? 'primary' : 'secondary'} size="sm"
            onClick={() => { setSfxOn(false); sound.setEnabled(false); }}>
            {lang === 'en' ? 'Off' : 'बंद'}
          </Button>
        </div>
        {sfxOn && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
            <span style={{ fontSize: 'var(--fs-meta)', color: 'var(--text-meta)' }}>
              {lang === 'en' ? 'Volume' : 'आवाज़'}
            </span>
            <input type="range" min={0} max={1} step={0.05} value={vol}
              style={{ flex: 1 }}
              onChange={(e) => { const v = Number(e.target.value); setVol(v); sound.setVolume(v); }}
              onMouseUp={() => sound.play('ui-tap')}
              onTouchEnd={() => sound.play('ui-tap')} />
          </label>
        )}
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>
          {lang === 'en' ? 'Notifications' : 'नोटिफ़िकेशन'}
        </h4>

        {push === 'granted' && (
          <>
            <p style={{ fontSize: 'var(--fs-meta)', color: 'var(--text-meta)', marginBottom: 'var(--sp-3)' }}>
              {lang === 'en'
                ? 'On. You will be notified even when the app is closed.'
                : 'चालू। ऐप बंद हो तब भी खबर मिलेगी।'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              disabled={pushBusy}
              onClick={async () => {
                setPushBusy(true);
                await disablePush();
                setPush(pushState());
                setPushBusy(false);
              }}
            >
              {lang === 'en' ? 'Turn off' : 'बंद करो'}
            </Button>
          </>
        )}

        {push === 'default' && (
          <>
            <p style={{ fontSize: 'var(--fs-meta)', color: 'var(--text-meta)', marginBottom: 'var(--sp-3)' }}>
              {lang === 'en'
                ? 'Get a real notification when they message you, even with the app closed.'
                : 'जब वो मैसेज करें तो असली नोटिफ़िकेशन मिले — ऐप बंद हो तब भी।'}
            </p>
            <Button
              size="sm"
              disabled={pushBusy}
              onClick={async () => {
                setPushBusy(true);
                sound.play('ui-tap');
                setPush(await enablePush());
                setPushBusy(false);
              }}
            >
              {lang === 'en' ? 'Turn on notifications' : 'नोटिफ़िकेशन चालू करो'}
            </Button>
          </>
        )}

        {push === 'denied' && (
          <p style={{ fontSize: 'var(--fs-meta)', color: 'var(--text-meta)' }}>
            {lang === 'en'
              ? 'Blocked. Allow notifications for this site in your browser settings, then come back.'
              : 'ब्लॉक है। ब्राउज़र की सेटिंग में इस साइट को नोटिफ़िकेशन की इजाज़त दो, फिर यहाँ आओ।'}
          </p>
        )}

        {push === 'ios-needs-install' && (
          <p style={{ fontSize: 'var(--fs-meta)', color: 'var(--text-meta)' }}>
            {lang === 'en'
              ? 'On iPhone, add this app to your Home Screen first — Share, then Add to Home Screen. Notifications work only from the installed app.'
              : 'iPhone पर पहले इसे Home Screen में जोड़ो — Share, फिर Add to Home Screen. उसके बाद ही नोटिफ़िकेशन आते हैं।'}
          </p>
        )}

        {push === 'unconfigured' && (
          <p style={{ fontSize: 'var(--fs-meta)', color: 'var(--text-meta)' }}>
            {lang === 'en'
              ? 'Not set up yet. See PUSH-SETUP.md — it takes about five minutes and costs nothing.'
              : 'अभी सेटअप नहीं है। PUSH-SETUP.md देखो — पाँच मिनट लगते हैं, पैसे कुछ नहीं।'}
          </p>
        )}

        {push === 'unsupported' && (
          <p style={{ fontSize: 'var(--fs-meta)', color: 'var(--text-meta)' }}>
            {lang === 'en'
              ? 'This browser cannot show notifications. In-app vibration still works.'
              : 'यह ब्राउज़र नोटिफ़िकेशन नहीं दिखा सकता। ऐप के अंदर वाइब्रेशन फिर भी चलेगा।'}
          </p>
        )}
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>{lang === 'en' ? 'Account' : 'खाता'}</h4>
        {user ? (
          <>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-body)', marginBottom: 'var(--sp-3)' }}>
              {lang === 'en' ? 'Signed in as ' : 'लॉगिन: '}<b>{user.email ?? user.name}</b>
            </p>
            <Button variant="secondary" size="sm" onClick={() => void signOut().then(() => nav('/signin', { replace: true }))}>
              {lang === 'en' ? 'Sign out' : 'लॉगआउट'}
            </Button>
          </>
        ) : (
          <>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-body)', marginBottom: 'var(--sp-3)' }}>
              {isBackendConfigured
                ? lang === 'en'
                  ? 'Not signed in. Everything works, but nothing syncs.'
                  : 'लॉगिन नहीं है। सब चलता है, पर कुछ सिंक नहीं होता।'
                : lang === 'en' ? 'Running local-only.' : 'सिर्फ़ लोकल पर चल रहा है।'}
            </p>
            {isBackendConfigured && (
              <Button size="sm" onClick={() => nav('/signin')}>
                {lang === 'en' ? 'Sign in' : 'लॉगिन करो'}
              </Button>
            )}
          </>
        )}
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>{lang === 'en' ? 'Appearance' : 'दिखावट'}</h4>
        <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
          {(['light', 'dark', 'system'] as ThemePref[]).map((p) => (
            <Button
              key={p}
              size="sm"
              variant={themePref === p ? 'primary' : 'secondary'}
              onClick={() => setThemePref(p)}
            >
              {p === 'light' ? (lang === 'en' ? 'Light' : 'उजाला')
                : p === 'dark' ? (lang === 'en' ? 'Dark' : 'अँधेरा')
                : (lang === 'en' ? 'Match my phone' : 'फ़ोन जैसा')}
            </Button>
          ))}
        </div>
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>{lang === 'en' ? 'You' : 'तुम'}</h4>
        <Button variant="secondary" size="sm" onClick={() => nav('/profile')}>
          {lang === 'en' ? 'Edit your profile' : 'प्रोफ़ाइल बदलो'}
        </Button>
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>{lang === 'en' ? 'Data' : 'डेटा'}</h4>
        <Button variant="danger" size="sm" onClick={() => { storage.clearAll(); location.reload(); }}>
          {lang === 'en' ? 'Clear local data' : 'लोकल डेटा हटाओ'}
        </Button>
      </section>

      <section style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', boxShadow: 'var(--sh-sm)' }}>
        <h4 style={{ marginBottom: 'var(--sp-3)' }}>{lang === 'en' ? 'About' : 'ऐप के बारे में'}</h4>
        <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" onClick={() => nav('/developer')}>
            {lang === 'en' ? 'Meet the developer' : 'बनाने वाले से मिलो'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => nav('/privacy')}>
            {lang === 'en' ? 'Privacy' : 'प्राइवेसी'}
          </Button>
        </div>
      </section>
    </div>
  );
}
