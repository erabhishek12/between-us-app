/**
 * profile.ts — the member's own profile, and their partner's.
 *
 * Avatar precedence, decided once here so every screen agrees:
 *
 *   1. avatar_url     their own uploaded photo
 *   2. avatar_preset  a built-in chibi they chose
 *   3. gender default a chibi chosen for them
 *   4. neutral        the app mark
 *
 * Rule 3 is the point of storing gender at all. A member who never opens
 * settings still gets a face instead of an empty grey circle, and the couple
 * still sees two distinct people on the home screen.
 *
 * Reads are dual-persisted like everything else: localStorage answers
 * instantly and offline, the database is the source of truth when reachable.
 */

import { create } from 'zustand';
import { storage } from './storage';

export type Gender = 'feminine' | 'masculine' | 'other' | 'unset';

export interface Profile {
  displayName: string;
  avatarUrl: string | null;
  avatarPreset: string | null;
  gender: Gender;
  tagline: string | null;
}

/** Built-in avatars that ship with the app. */
export const AVATAR_PRESETS = {
  feminine: ['av-f-01', 'av-f-02', 'av-f-03'],
  masculine: ['av-m-01', 'av-m-02', 'av-m-03'],
} as const;

export const ALL_PRESETS = [
  ...AVATAR_PRESETS.feminine,
  ...AVATAR_PRESETS.masculine,
] as const;

const PRESET_PATH = (id: string) => `/assets/avatars/${id}.png`;
/**
 * Fallback avatar. Exported so an <img onError> can fall back to the same
 * asset the store uses, rather than each caller inventing its own path.
 */
export const NEUTRAL_AVATAR = '/assets/ui/mark.png';
const NEUTRAL = NEUTRAL_AVATAR;

/** The one function every screen should call to render an avatar. */
export function avatarSrc(p: Profile | null | undefined): string {
  if (!p) return NEUTRAL;
  if (p.avatarUrl) return p.avatarUrl;
  if (p.avatarPreset) return PRESET_PATH(p.avatarPreset);
  if (p.gender === 'feminine') return PRESET_PATH('av-f-01');
  if (p.gender === 'masculine') return PRESET_PATH('av-m-01');
  return NEUTRAL;
}

/** Presets to offer, ordered so the member's own gender comes first. */
export function presetsFor(gender: Gender): readonly string[] {
  if (gender === 'feminine') return [...AVATAR_PRESETS.feminine, ...AVATAR_PRESETS.masculine];
  if (gender === 'masculine') return [...AVATAR_PRESETS.masculine, ...AVATAR_PRESETS.feminine];
  return ALL_PRESETS;
}

export const presetSrc = PRESET_PATH;

const EMPTY: Profile = {
  displayName: 'You',
  avatarUrl: null,
  avatarPreset: null,
  gender: 'unset',
  tagline: null,
};

const KEY_ME = 'profile:me';
const KEY_PARTNER = 'profile:partner';

interface ProfileState {
  me: Profile;
  partner: Profile | null;
  busy: boolean;
  error: string | null;

  load(): Promise<void>;
  save(patch: Partial<Profile> & { clearAvatar?: boolean }): Promise<boolean>;
  loadPartner(): Promise<void>;
}

type Row = {
  display_name?: string | null;
  avatar_url?: string | null;
  avatar_preset?: string | null;
  gender?: string | null;
  tagline?: string | null;
};

function fromRow(r: Row | null | undefined): Profile {
  return {
    displayName: r?.display_name ?? 'You',
    avatarUrl: r?.avatar_url ?? null,
    avatarPreset: r?.avatar_preset ?? null,
    gender: (r?.gender as Gender) ?? 'unset',
    tagline: r?.tagline ?? null,
  };
}

export const useProfile = create<ProfileState>((set, get) => ({
  // Seed from localStorage so the first paint already has a name and a face.
  me: storage.get<Profile>(KEY_ME, EMPTY),
  partner: storage.get<Profile | null>(KEY_PARTNER, null),
  busy: false,
  error: null,

  async load() {
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) return;
      const { data: auth } = await sb.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) return;

      const { data } = await sb
        .from('profiles')
        .select('display_name, avatar_url, avatar_preset, gender, tagline')
        .eq('user_id', uid)
        .maybeSingle();

      const p = fromRow(data as Row);
      // Fall back to the Google display name rather than showing "You" to
      // someone who never opened settings.
      if (p.displayName === 'You') {
        const meta = auth.user?.user_metadata as Record<string, unknown> | undefined;
        const gname = (meta?.['full_name'] ?? meta?.['name']) as string | undefined;
        if (gname) p.displayName = gname;
      }
      storage.set(KEY_ME, p);
      set({ me: p });
    } catch {
      // Offline. The localStorage copy already loaded is correct.
    }
  },

  async save(patch) {
    set({ busy: true, error: null });

    // Optimistic: write locally first so the UI never waits on the network.
    const next: Profile = {
      ...get().me,
      ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
      ...(patch.avatarPreset !== undefined ? { avatarPreset: patch.avatarPreset } : {}),
      ...(patch.gender !== undefined ? { gender: patch.gender } : {}),
      ...(patch.tagline !== undefined ? { tagline: patch.tagline } : {}),
      ...(patch.clearAvatar
        ? { avatarUrl: null }
        : patch.avatarUrl !== undefined
          ? { avatarUrl: patch.avatarUrl }
          : {}),
    };
    storage.set(KEY_ME, next);
    set({ me: next });

    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) { set({ busy: false }); return true; }

      const { data, error } = await sb.rpc('update_my_profile', {
        p_display_name: patch.displayName ?? null,
        p_avatar_url: patch.avatarUrl ?? null,
        p_avatar_preset: patch.avatarPreset ?? null,
        p_gender: patch.gender ?? null,
        p_tagline: patch.tagline ?? null,
        p_clear_avatar: patch.clearAvatar ?? false,
      });

      if (error) {
        set({ busy: false, error: error.message });
        return false;
      }
      const row = Array.isArray(data) ? (data[0] as Row) : (data as Row);
      if (row) {
        const saved = fromRow(row);
        storage.set(KEY_ME, saved);
        set({ me: saved });
      }
      set({ busy: false });
      return true;
    } catch (e) {
      // Saved locally, could not reach the server. Say so honestly rather
      // than claiming success or rolling the change back under them.
      set({
        busy: false,
        error: e instanceof Error ? e.message : 'Saved on this device only',
      });
      return false;
    }
  },

  async loadPartner() {
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) return;
      const { data, error } = await sb.rpc('get_partner_profile');
      if (error) return;
      const row = Array.isArray(data) ? (data[0] as Row | undefined) : (data as Row);
      if (!row) { set({ partner: null }); return; }
      const p = fromRow(row);
      storage.set(KEY_PARTNER, p);
      set({ partner: p });
    } catch {
      // Offline: keep whatever was cached.
    }
  },
}));
