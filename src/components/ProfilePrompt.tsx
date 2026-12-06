/**
 * ProfilePrompt.tsx — the "set up your profile" nudge.
 *
 * Shown on Home after the tour finishes, and only while the profile is
 * still unset. Skipping is a first-class option, not a hidden X: the app is
 * fully usable without a profile, so blocking on it would be hostile.
 *
 * It will not ask twice. Once dismissed the flag is stored, because being
 * nagged on every launch is how people learn to ignore a prompt.
 */

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useProfile } from '@/services/profile';
import { useLang } from '@/services/i18n';
import { storage } from '@/services/storage';
import styles from './ProfilePrompt.module.css';
import { useBackLayer } from '@/native';

const DISMISS_KEY = 'profile-prompt-dismissed';

export function ProfilePrompt() {
  const nav = useNavigate();
  const lang = useLang((s) => s.lang);
  const me = useProfile((s) => s.me);
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  useBackLayer(open, () => setOpen(false));

  // 'You' is the store's placeholder for "never set", so it counts as unset.
  const needsSetup = !me?.displayName || me.displayName === 'You';

  useEffect(() => {
    const asked = params.get('setup') === '1';
    const dismissed = storage.get<boolean>(DISMISS_KEY, false);
    if (needsSetup && (asked || !dismissed)) setOpen(true);
  }, [needsSetup, params]);

  const close = (remember: boolean) => {
    if (remember) storage.set(DISMISS_KEY, true);
    setOpen(false);
    // Clear ?setup=1 so a refresh does not reopen the sheet.
    if (params.get('setup')) {
      params.delete('setup');
      setParams(params, { replace: true });
    }
  };

  if (!open || !needsSetup) return null;

  const copy = lang === 'hi'
    ? {
        title: 'प्रोफ़ाइल बना लो',
        body: 'नाम और फ़ोटो सेट करो ताकि खेलते वक़्त पार्टनर को तुम्हारा नाम दिखे।',
        go: 'अभी बनाओ',
        skip: 'बाद में',
      }
    : {
        title: 'Set up your profile',
        body: 'Add a name and a picture so your partner sees you by name while you play.',
        go: 'Set it up',
        skip: 'Later',
      };

  return (
    <div className={styles.scrim} role="dialog" aria-modal="true" aria-label={copy.title}>
      <div className={styles.sheet}>
        <div className={styles.art}>
          <Icon name="ui-us" size={64} alt="" />
        </div>

        <h3 className={styles.title}>{copy.title}</h3>
        <p className={styles.body}>{copy.body}</p>

        <div className={styles.actions}>
          <Button variant="secondary" onClick={() => close(true)}>{copy.skip}</Button>
          <Button onClick={() => { close(true); nav('/profile'); }}>{copy.go}</Button>
        </div>
      </div>
    </div>
  );
}
