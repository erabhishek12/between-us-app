/**
 * usePlayerNames.ts — real names instead of "A" and "B".
 *
 * Every game labelled its turn indicator with the literal letters A and B.
 * When two people join by room code that is meaningless: you cannot tell
 * which letter you are, so you cannot tell whose turn it is.
 *
 * This resolves the two seats to actual display names. Seat A is always the
 * host, matching the existing isHost convention, so both devices agree on
 * which name sits in which seat.
 *
 * It reads the existing useProfile store rather than fetching separately —
 * that store already holds `me` and `partner`, seeded from localStorage so
 * the first paint has a name.
 */

import { useEffect } from 'react';
import { useProfile } from '@/services/profile';
import { useLang } from '@/services/i18n';

export interface SeatNames {
  /** Seat A — the host. */
  a: string;
  /** Seat B — the guest. */
  b: string;
  /** Which seat the local player occupies. */
  me: 'a' | 'b';
  /** The other side's name, whichever seat that is. */
  them: string;
  /** Your own name. */
  mine: string;
}

export function usePlayerNames(isHost: boolean, isRemote: boolean): SeatNames {
  const lang = useLang((s) => s.lang);
  const meProfile = useProfile((s) => s.me);
  const partnerProfile = useProfile((s) => s.partner);
  const loadPartner = useProfile((s) => s.loadPartner);

  // The partner's profile is only meaningful in a linked session.
  useEffect(() => {
    if (isRemote && !partnerProfile) void loadPartner?.();
  }, [isRemote, partnerProfile, loadPartner]);

  const fallbackMine = lang === 'en' ? 'You' : 'तुम';
  const fallbackThem = lang === 'en' ? 'Partner' : 'पार्टनर';

  // 'You' is the store's own placeholder for "not set yet", so it is treated
  // as absent rather than shown as if it were a chosen name.
  const mine =
    meProfile?.displayName && meProfile.displayName !== 'You'
      ? meProfile.displayName
      : fallbackMine;

  const them =
    isRemote && partnerProfile?.displayName && partnerProfile.displayName !== 'You'
      ? partnerProfile.displayName
      : fallbackThem;

  return {
    a: isHost ? mine : them,
    b: isHost ? them : mine,
    me: isHost ? 'a' : 'b',
    them,
    mine,
  };
}
