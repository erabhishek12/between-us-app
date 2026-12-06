/**
 * auth.ts — sessions, sign-in, and the couple pairing calls.
 *
 * Two rules shape this file:
 *
 *  1. The app must work signed out. Auth is an enhancement (sync, partner,
 *     long distance), never a gate. So every screen reads `user` and simply
 *     shows less when it is null — nothing redirects to a login wall.
 *
 *  2. Supabase stays lazily imported. Loading the SDK on boot costs ~55 KB
 *     gzipped for a visitor who may never sign in, so the client is fetched
 *     on first use and cached.
 */

import { create } from 'zustand';
import { isBackendConfigured } from './backendStatus';

export interface AuthUser {
  id: string;
  email: string | null;
  name: string;
  avatarUrl: string | null;
}

export interface Partner {
  userId: string;
  name: string;
  avatarUrl: string | null;
}

export interface CoupleInfo {
  id: string;
  inviteCode: string | null;
  status: string;
  partner: Partner | null;
}

interface AuthState {
  user: AuthUser | null;
  couple: CoupleInfo | null;
  /** False until the first session check resolves, so UI can avoid flicker. */
  ready: boolean;
  busy: boolean;
  error: string | null;

  init(): Promise<void>;
  signUp(email: string, password: string, name: string): Promise<boolean>;
  signIn(email: string, password: string): Promise<boolean>;
  signInWithGoogle(): Promise<void>;
  resetPassword(email: string): Promise<boolean>;
  signOut(): Promise<void>;
  loadCouple(): Promise<void>;
  createCouple(): Promise<string | null>;
  joinCouple(code: string): Promise<boolean>;
  clearError(): void;
}

/** Turn Supabase's terse errors into something a person can act on. */
function humanise(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email or password is wrong.';
  if (m.includes('email not confirmed')) return 'Check your inbox and confirm your email first.';
  if (m.includes('already registered')) return 'That email already has an account. Try signing in.';
  if (m.includes('password should be')) return 'Password needs at least 6 characters.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries. Wait a minute.';
  if (m.includes('invalid invite')) return 'That code does not match any invite.';
  if (m.includes('already complete')) return 'That couple already has two people.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'No connection. Try again.';

  // Pairing RPC failures. 42702 was a real bug: create_couple() had a column
  // reference that collided with its own RETURNS TABLE parameter name, so
  // every attempt to generate an invite code 400'd. Fixed in migration 0005 —
  // but if an older database is still live, say so precisely instead of
  // leaking raw Postgres at the user.
  if (m.includes('ambiguous')) {
    return 'The server needs migration 0005. Run supabase/migrations/0005_fix_ambiguous_invite_code.sql.';
  }
  if (m.includes('could not allocate an invite code')) {
    return 'Could not make a code just now. Try once more.';
  }

  // OAuth misconfiguration. Google returns redirect_uri_mismatch when the
  // callback URL is not on its allow list, which is a dashboard problem, not
  // something the user can fix by retrying.
  if (m.includes('redirect_uri_mismatch') || m.includes('redirect uri')) {
    return 'Google sign in is not set up for this address yet. Use email for now.';
  }
  if (m.includes('provider is not enabled')) {
    return 'Google sign in is switched off for this project. Use email for now.';
  }

  return message;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  couple: null,
  ready: false,
  busy: false,
  error: null,

  clearError() {
    set({ error: null });
  },

  async init() {
    if (!isBackendConfigured) {
      set({ ready: true });
      return;
    }
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) {
        set({ ready: true });
        return;
      }

      const apply = (u: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null) => {
        if (!u) {
          set({ user: null, couple: null });
          return;
        }
        const meta = u.user_metadata ?? {};
        set({
          user: {
            id: u.id,
            email: u.email ?? null,
            name: String(meta['full_name'] ?? meta['name'] ?? (u.email ?? 'You').split('@')[0]),
            avatarUrl: (meta['avatar_url'] as string | undefined) ?? null,
          },
        });
      };

      const { data } = await sb.auth.getUser();
      apply(data?.user ?? null);

      sb.auth.onAuthStateChange((_evt, session) => {
        apply(session?.user ?? null);
        if (session?.user) void get().loadCouple();
      });

      set({ ready: true });
      if (get().user) await get().loadCouple();
    } catch {
      set({ ready: true });
    }
  },

  async signUp(email, password, name) {
    set({ busy: true, error: null });
    try {
      const { requireSupabase } = await import('./supabase');
      const sb = await requireSupabase();
      const { error } = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name.trim() || email.split('@')[0] } },
      });
      if (error) {
        set({ busy: false, error: humanise(error.message) });
        return false;
      }
      set({ busy: false });
      return true;
    } catch (e) {
      set({ busy: false, error: humanise(e instanceof Error ? e.message : 'Sign up failed') });
      return false;
    }
  },

  async signIn(email, password) {
    set({ busy: true, error: null });
    try {
      const { requireSupabase } = await import('./supabase');
      const sb = await requireSupabase();
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        set({ busy: false, error: humanise(error.message) });
        return false;
      }
      set({ busy: false });
      await get().loadCouple();
      return true;
    } catch (e) {
      set({ busy: false, error: humanise(e instanceof Error ? e.message : 'Sign in failed') });
      return false;
    }
  },

  async signInWithGoogle() {
    set({ busy: true, error: null });
    try {
      const { requireSupabase, authRedirectUrl } = await import('./supabase');
      const sb = await requireSupabase();
      const { isNative, openAuthUrl } = await import('@/native');

      const { data, error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: authRedirectUrl,
          /**
           * skipBrowserRedirect is what makes this work in the APK.
           *
           * By default supabase-js sets window.location to the authorize URL
           * immediately, which inside a WebView loads Google's "this browser
           * or app may not be secure" page and dead-ends. Instead we take the
           * URL and open it ourselves — in a Custom Tab on Android, in the
           * same tab on the web.
           */
          skipBrowserRedirect: isNative,
        },
      });
      if (error) {
        set({ busy: false, error: humanise(error.message) });
        return;
      }
      if (isNative && data?.url) {
        const opened = await openAuthUrl(data.url);
        if (!opened) {
          set({ busy: false, error: 'Could not open the sign-in page.' });
          return;
        }
        // Stay busy: the Custom Tab is open and the deep link will land in
        // services/nativeAuth.ts, which flips `ready` and clears busy.
        return;
      }
      // Web: the browser has already navigated away.
    } catch (e) {
      set({ busy: false, error: humanise(e instanceof Error ? e.message : 'Google sign in failed') });
    }
  },

  async resetPassword(email) {
    set({ busy: true, error: null });
    try {
      const { requireSupabase } = await import('./supabase');
      const sb = await requireSupabase();
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/`,
      });
      set({ busy: false, ...(error ? { error: humanise(error.message) } : {}) });
      return !error;
    } catch (e) {
      set({ busy: false, error: humanise(e instanceof Error ? e.message : 'Could not send the email') });
      return false;
    }
  },

  async signOut() {
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      await sb?.auth.signOut();
    } catch {
      // Signing out locally is what matters.
    }
    set({ user: null, couple: null });
  },

  async loadCouple() {
    const me = get().user;
    if (!me || !isBackendConfigured) return;
    try {
      const { getSupabase } = await import('./supabase');
      const sb = await getSupabase();
      if (!sb) return;

      const { data: conn } = await sb
        .from('couple_connections')
        .select('couple_id')
        .eq('user_id', me.id)
        .maybeSingle();

      if (!conn?.couple_id) {
        set({ couple: null });
        return;
      }

      const { data: couple } = await sb
        .from('couples')
        .select('id, invite_code, status')
        .eq('id', conn.couple_id)
        .maybeSingle();

      const { data: others } = await sb
        .from('couple_connections')
        .select('user_id')
        .eq('couple_id', conn.couple_id)
        .neq('user_id', me.id);

      let partner: Partner | null = null;
      const otherId = others?.[0]?.user_id as string | undefined;
      if (otherId) {
        const { data: prof } = await sb
          .from('profiles')
          .select('display_name, avatar_url')
          .eq('user_id', otherId)
          .maybeSingle();
        partner = {
          userId: otherId,
          name: prof?.display_name ?? 'Them',
          avatarUrl: prof?.avatar_url ?? null,
        };
      }

      set({
        couple: {
          id: conn.couple_id as string,
          inviteCode: (couple?.invite_code as string | null) ?? null,
          status: (couple?.status as string) ?? 'pending',
          partner,
        },
      });
    } catch {
      // Schema not migrated yet, or offline. Signed-in but unpaired is fine.
    }
  },

  async createCouple() {
    set({ busy: true, error: null });
    try {
      const { requireSupabase } = await import('./supabase');
      const sb = await requireSupabase();
      const { data, error } = await sb.rpc('create_couple');
      if (error) {
        set({ busy: false, error: humanise(error.message) });
        return null;
      }
      const row = Array.isArray(data) ? data[0] : data;
      const code = (row?.invite_code as string | undefined) ?? null;
      set({ busy: false });
      await get().loadCouple();
      return code;
    } catch (e) {
      set({ busy: false, error: humanise(e instanceof Error ? e.message : 'Could not create the invite') });
      return null;
    }
  },

  async joinCouple(code) {
    set({ busy: true, error: null });
    try {
      const { requireSupabase } = await import('./supabase');
      const sb = await requireSupabase();
      const { error } = await sb.rpc('join_couple', { p_code: code.trim().toUpperCase() });
      if (error) {
        set({ busy: false, error: humanise(error.message) });
        return false;
      }
      set({ busy: false });
      await get().loadCouple();
      return true;
    } catch (e) {
      set({ busy: false, error: humanise(e instanceof Error ? e.message : 'Could not join') });
      return false;
    }
  },
}));
