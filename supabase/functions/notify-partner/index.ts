/**
 * notify-partner — send a web push to the caller's partner.
 *
 * Deployed as a Supabase Edge Function (Deno). Free tier allows 500,000
 * invocations a month; a couple will use a few hundred.
 *
 * WHY AN EDGE FUNCTION AT ALL
 * ---------------------------
 * A web push must be signed with the VAPID PRIVATE key. That key can never
 * go in the browser bundle — anyone could then send notifications to your
 * users. So the signing happens here, server-side, where the secret lives.
 *
 * DEPLOY
 * ------
 *   supabase functions deploy notify-partner
 *   supabase secrets set VAPID_PUBLIC_KEY=...  VAPID_PRIVATE_KEY=...  \
 *                        VAPID_SUBJECT=mailto:you@example.com
 *
 * See PUSH-SETUP.md for how to generate the keys (one command, free).
 */

import { createClient } from 'jsr:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:hello@example.com';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    // Explicit, so a missing secret is obvious in the logs rather than
    // looking like "notifications just do not work".
    return json({ error: 'VAPID keys are not configured' }, 500);
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) return json({ error: 'missing authorization' }, 401);

    /*
     * Run as the CALLER, not as the service role.
     *
     * partner_push_targets() resolves the partner from auth.uid(), so the
     * caller's JWT must be forwarded. Using the service role here would make
     * auth.uid() null and the function would silently find no targets.
     */
    const sb = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: user } = await sb.auth.getUser();
    if (!user?.user) return json({ error: 'not authenticated' }, 401);

    const payload = await req.json().catch(() => ({}));
    const title = String(payload.title ?? 'Between Us').slice(0, 80);
    const body = String(payload.body ?? 'New message').slice(0, 200);
    const kind = String(payload.kind ?? 'text').slice(0, 20);
    const url = String(payload.url ?? '/chat').slice(0, 200);

    const { data: targets, error } = await sb.rpc('partner_push_targets');
    if (error) return json({ error: error.message }, 400);
    if (!targets || targets.length === 0) return json({ sent: 0, reason: 'no devices' });

    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

    const message = JSON.stringify({ title, body, kind, url });

    const results = await Promise.allSettled(
      (targets as { endpoint: string; p256dh: string; auth_key: string }[]).map((t) =>
        webpush.sendNotification(
          { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth_key } },
          message,
          { TTL: 3600 },
        ),
      ),
    );

    /*
     * Clean up dead endpoints.
     *
     * 404 and 410 mean the subscription is permanently gone (app
     * uninstalled, browser data cleared). Leaving those rows in place means
     * every future send retries them forever.
     */
    const dead: string[] = [];
    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        const code = (r.reason as { statusCode?: number })?.statusCode;
        if (code === 404 || code === 410) {
          dead.push((targets as { endpoint: string }[])[i].endpoint);
        }
      }
    });

    if (dead.length) {
      const admin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      );
      await admin.from('push_subscriptions').delete().in('endpoint', dead);
    }

    const sent = results.filter((r) => r.status === 'fulfilled').length;
    return json({ sent, pruned: dead.length });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'failed' }, 500);
  }
});
