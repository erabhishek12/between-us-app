/**
 * nativeAuth.ts — completing an OAuth round trip that happened in another app.
 *
 * THE PROBLEM
 * -----------
 * Google refuses to run OAuth inside an embedded WebView. It detects the
 * WebView user-agent and returns:
 *
 *     403 disallowed_useragent
 *
 * So on Android the sign-in page must be opened in a Custom Tab (a real
 * browser surface). That means the redirect comes back to us as a DEEP LINK,
 * not as a page load — two completely different mechanisms from the web build:
 *
 *   web:    redirect -> https://app.example.com/?code=...   (page loads)
 *   APK:    redirect -> betweenus://auth-callback?code=...  (activity intent)
 *
 * THE TWO PATHS THAT BOTH HAVE TO WORK
 * ------------------------------------
 *   1. COLD START — the app was killed and the link launched it. The URL is
 *      only available from App.getLaunchUrl(), which resolves once, early.
 *      Forgetting this path is the classic bug: login works when the app is
 *      already open and silently does nothing when Android has reclaimed it.
 *
 *   2. WARM START — the app was still alive, so the link arrives on the
 *      appUrlOpen event.
 *
 * initNative() dispatches both into a single `native:url` DOM event, so this
 * module only has to care about one shape.
 */

import { isNative, closeAuthTab } from '@/native';

/** Result of handling a callback, for the UI to react to. */
export type CallbackResult =
  | { ok: true }
  | { ok: false; error: string };

let installed = false;
let handling = false;

/** Show the user something without a native dialog (there are none). */
function announce(detail: { ok: boolean; message: string }) {
  window.dispatchEvent(new CustomEvent('native:auth', { detail }));
}

/**
 * Parse a callback URL and exchange the code for a session.
 *
 * Handles BOTH shapes on purpose:
 *   ?code=...            PKCE — what Supabase sends, and what we want
 *   #access_token=...    implicit — legacy, or a provider that ignored PKCE
 *
 * The implicit fallback exists because a misconfigured dashboard silently
 * downgrades the flow, and a login button that does nothing is worse than one
 * that works slightly differently.
 */
export async function handleAuthCallback(rawUrl: string): Promise<CallbackResult> {
  // Guard against a double-delivery (cold start + event can both fire for one
  // intent on some OEM launchers, and a consumed PKCE verifier cannot be used
  // twice — the second attempt would throw a confusing "invalid code").
  if (handling) return { ok: false, error: 'duplicate' };
  handling = true;

  try {
    const url = new URL(rawUrl);
    const hash = url.hash?.startsWith('#') ? url.hash.slice(1) : '';
    const hashParams = new URLSearchParams(hash);
    const query = url.searchParams;

    const code = query.get('code');
    const errorDescription =
      query.get('error_description') ?? hashParams.get('error_description');
    const errorCode = query.get('error') ?? hashParams.get('error');

    if (errorCode) {
      const message = errorDescription ?? errorCode ?? 'Sign in was cancelled.';
      announce({ ok: false, message });
      return { ok: false, error: message };
    }

    const { getSupabase } = await import('./supabase');
    const sb = await getSupabase();
    if (!sb) {
      const message = 'No backend configured.';
      announce({ ok: false, message });
      return { ok: false, error: message };
    }

    if (code) {
      const { error } = await sb.auth.exchangeCodeForSession(code);
      if (error) {
        const message = error.message.includes('expired')
          ? 'That sign-in link expired. Try again.'
          : error.message;
        announce({ ok: false, message });
        return { ok: false, error: message };
      }
      await closeAuthTab();
      announce({ ok: true, message: 'Signed in.' });
      return { ok: true };
    }

    // Implicit fallback: tokens in the fragment.
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');
    if (accessToken && refreshToken) {
      const { error } = await sb.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) {
        announce({ ok: false, message: error.message });
        return { ok: false, error: error.message };
      }
      await closeAuthTab();
      announce({ ok: true, message: 'Signed in.' });
      return { ok: true };
    }

    // A link that carries neither is not ours to act on. This happens when the
    // user taps a betweenus:// link that was really an invite, not a login.
    return { ok: false, error: 'no-credentials' };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Sign-in link could not be read.';
    announce({ ok: false, message });
    return { ok: false, error: message };
  } finally {
    handling = false;
  }
}

/**
 * Route every incoming deep link.
 *
 * Called once from initNative's dispatch, and safe to call again.
 */
export async function onDeepLink(url: string): Promise<void> {
  if (!isNative) return;

  // Auth callbacks are handled here and stop.
  if (url.includes('auth-callback')) {
    await handleAuthCallback(url);
    return;
  }

  // Invite / join links: betweenus://join/ABC123 -> /join/ABC123
  try {
    const u = new URL(url);
    if (u.host === 'join' || u.pathname.startsWith('/join')) {
      const code = (u.pathname.replace(/^\/+/, '') || u.searchParams.get('code') || '').toUpperCase();
      const target = code ? `/join/${code}` : '/join';
      window.dispatchEvent(new CustomEvent('native:navigate', { detail: target }));
    }
  } catch {
    /* not a URL we understand — ignore rather than crash the shell */
  }
}

/** Install the one listener that bridges the shell's event into this module. */
export function installNativeAuth(): void {
  if (installed || !isNative) return;
  installed = true;
  window.addEventListener('native:url', (e) => {
    const url = (e as CustomEvent<string>).detail;
    if (typeof url === 'string' && url) void onDeepLink(url);
  });
}
