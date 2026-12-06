/**
 * push.ts — real OS notifications for the PWA.
 *
 * YES, THIS IS POSSIBLE, AND IT IS FREE.
 *
 * A PWA can show the same notifications a native app does — on the lock
 * screen, with the app fully closed. The delivery is handled by the
 * browser's own push service (Google's FCM for Chrome, Mozilla's autopush
 * for Firefox, Apple's APNs for Safari), which costs nothing and needs no
 * account.
 *
 * WHERE IT WORKS
 * --------------
 *   Android Chrome / Edge / Samsung / Firefox   yes, fully
 *   Desktop Chrome / Edge / Firefox             yes, fully
 *   iOS + iPadOS 16.4 and newer                 yes, BUT the app must be
 *                                               installed to the Home Screen
 *                                               first. Web push does not work
 *                                               in a Safari tab. That is an
 *                                               Apple restriction.
 *   Older iOS                                   no. Falls back to in-app
 *                                               vibration, which already
 *                                               works.
 *
 * WHAT IT NEEDS
 * -------------
 *   1. A VAPID key pair. Public half goes in VITE_VAPID_PUBLIC_KEY, private
 *      half stays in the Supabase Edge Function secret. Generating them is
 *      free and takes one command — see PUSH-SETUP.md.
 *   2. The subscription row, saved by save_push_subscription() in 0009.
 *   3. An Edge Function that signs and sends. Free tier covers 500k calls a
 *      month; two people will use a few hundred.
 *
 * Without step 1 this module does nothing and says so honestly, rather than
 * pretending notifications are on.
 */

const VAPID_PUBLIC = import.meta.env['VITE_VAPID_PUBLIC_KEY'] as string | undefined;

export type PushState =
  | 'unsupported'   // browser cannot do push at all
  | 'ios-needs-install' // iOS Safari tab; must add to Home Screen first
  | 'unconfigured'  // no VAPID key set by the developer
  | 'denied'        // user said no
  | 'default'       // never asked
  | 'granted';      // on

/** True when the page is running as an installed app rather than a tab. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS uses a non-standard flag on navigator.
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    // iPadOS 13+ reports as a Mac; the touch check separates them.
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/**
 * What the UI should show right now. Deliberately distinguishes "we cannot"
 * from "you have not been asked" from "the developer has not set this up",
 * because those need three different messages.
 */
export function pushState(): PushState {
  if (typeof window === 'undefined') return 'unsupported';

  const hasApi =
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;

  // iOS only exposes the push API to an installed app. In a tab the check
  // above fails, so the user gets told to install rather than "unsupported".
  if (!hasApi) {
    if (isIos() && !isStandalone()) return 'ios-needs-install';
    return 'unsupported';
  }

  if (!VAPID_PUBLIC) return 'unconfigured';

  const p = Notification.permission;
  if (p === 'granted') return 'granted';
  if (p === 'denied') return 'denied';
  return 'default';
}

/**
 * The push API wants the VAPID key as a Uint8Array, and it is distributed as
 * URL-safe base64. Getting this conversion wrong fails with an opaque
 * "InvalidAccessError", so it lives in one tested place.
 */
function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const normalised = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(normalised);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/**
 * Ask for permission and register. Returns the resulting state.
 *
 * Must be called from a user gesture: browsers reject a permission prompt
 * that was not triggered by a tap, and Chrome permanently blocks a site that
 * asks on page load.
 */
export async function enablePush(): Promise<PushState> {
  const state = pushState();
  if (state !== 'default' && state !== 'granted') return state;

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'default';

  try {
    const reg = await navigator.serviceWorker.ready;

    // Re-use an existing subscription; subscribing twice with a different
    // key throws, and the endpoint would change for no reason.
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        // Required by Chrome: a push that shows no notification is not
        // allowed, and this promises we will always show one.
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC as string),
      });
    }

    await saveSubscription(sub);
    return 'granted';
  } catch {
    // A failure here is not fatal — in-app buzz still works.
    return 'default';
  }
}

/** Send the subscription to the database so the Edge Function can find it. */
async function saveSubscription(sub: PushSubscription): Promise<void> {
  const json = sub.toJSON() as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return;

  const { getSupabase } = await import('./supabase');
  const sb = await getSupabase();
  if (!sb) return;

  await sb.rpc('save_push_subscription', {
    p_endpoint: json.endpoint,
    p_p256dh: json.keys.p256dh,
    p_auth: json.keys.auth,
    p_user_agent: navigator.userAgent.slice(0, 300),
  });
}

/**
 * Refresh the stored subscription on app start.
 *
 * Endpoints rotate silently. If we never re-save, notifications quietly stop
 * working weeks later with no visible cause — a genuinely horrible bug to
 * diagnose, so it is cheaper to re-save on every launch.
 */
export async function refreshPushSubscription(): Promise<void> {
  if (pushState() !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await saveSubscription(sub);
  } catch {
    /* offline, or signed out */
  }
}

/** Turn notifications off from this device. */
export async function disablePush(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;

    const endpoint = sub.endpoint;
    await sub.unsubscribe();

    const { getSupabase } = await import('./supabase');
    const sb = await getSupabase();
    await sb?.from('push_subscriptions').delete().eq('endpoint', endpoint);
  } catch {
    /* already gone */
  }
}

/**
 * Ask the Edge Function to notify the partner.
 *
 * Fire-and-forget on purpose: a chat message must never fail to send just
 * because the notification could not be delivered.
 */
export async function notifyPartner(payload: {
  title: string;
  body: string;
  kind?: string;
  url?: string;
}): Promise<void> {
  try {
    const { getSupabase } = await import('./supabase');
    const sb = await getSupabase();
    if (!sb) return;
    await sb.functions.invoke('notify-partner', { body: payload });
  } catch {
    /* The message itself already went through; this is a bonus. */
  }
}
