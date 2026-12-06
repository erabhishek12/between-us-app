/**
 * supabase.ts — the single client instance.
 *
 * The publishable key is safe in the browser; Row Level Security is what
 * protects the data. The secret key must NEVER appear in this codebase.
 *
 * The app is local-first: if these env vars are absent, everything except
 * accounts and long-distance still works.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { isBackendConfigured } from './backendStatus';
import { isNative, AUTH_CALLBACK_URL } from '@/native';

export { isBackendConfigured };

const url = import.meta.env['VITE_SUPABASE_URL'] as string | undefined;
const key = import.meta.env['VITE_SUPABASE_ANON_KEY'] as string | undefined;

let client: SupabaseClient | null = null;

/**
 * Lazily construct the client on first use. Callers await this, so the
 * Supabase bundle is only fetched when an account feature is actually opened.
 */
export async function getSupabase(): Promise<SupabaseClient | null> {
  if (!isBackendConfigured) return null;
  if (client) return client;
  const { createClient } = await import('@supabase/supabase-js');
  client = createClient(url!, key!, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      /**
       * detectSessionInUrl MUST be false in the APK.
       *
       * In a browser the OAuth callback lands back on the page with ?code=...
       * in the address, and supabase-js reads it automatically. In a Capacitor
       * app the WebView's address never changes to anything meaningful — the
       * callback arrives as a DEEP LINK (betweenus://auth-callback?code=...)
       * which JS has to hand to exchangeCodeForSession() itself, in
       * services/nativeAuth.ts. Leaving this true makes the client try to
       * parse a URL that has no code in it.
       */
      detectSessionInUrl: !isNative,
      flowType: 'pkce',
    },
  });
  return client;
}

/**
 * Where the provider should send the user back to.
 *
 * On the web this is the current origin. In the APK it is the custom scheme
 * the manifest declares — a provider will not redirect to https://localhost,
 * and Google in particular refuses to run the flow inside the WebView at all,
 * so the whole round trip happens in a Custom Tab.
 */
export const authRedirectUrl: string =
  isNative ? AUTH_CALLBACK_URL : (typeof window !== 'undefined' ? window.location.origin + '/' : '');

export async function requireSupabase(): Promise<SupabaseClient> {
  const c = await getSupabase();
  if (!c) throw new Error('[supabase] backend not configured');
  return c;
}
