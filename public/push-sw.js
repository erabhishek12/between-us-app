/**
 * push-sw.js — real OS notifications, even when the app is closed.
 *
 * This is imported into the generated Workbox service worker via
 * `workbox.importScripts` in vite.config.ts. It is a plain static file on
 * purpose: vite-plugin-pwa is running in generateSW mode, which writes sw.js
 * itself, so the only supported way to add our own handlers is to import
 * them.
 *
 * WHAT ACTUALLY WORKS WHERE
 * -------------------------
 *   Android (Chrome, Edge, Firefox, Samsung) — full support. Notifications
 *     arrive with the app closed and the phone locked.
 *   Desktop (Chrome, Edge, Firefox) — full support.
 *   iOS / iPadOS 16.4+ — supported, but ONLY after the user adds the app to
 *     the Home Screen. Web push does not work in the Safari tab. This is an
 *     Apple restriction, not something the code can work around.
 *
 * Everything here is free: the browser's own push service delivers the
 * message, and Supabase Edge Functions send it.
 */

/* global self, clients */

self.addEventListener('push', (event) => {
  /*
   * A push with no readable payload still has to show something.
   *
   * On Android, a push that resolves without calling showNotification is
   * treated as an abuse of the API and the browser eventually revokes the
   * subscription. So every branch below must show a notification.
   */
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    try {
      data = { body: event.data ? event.data.text() : '' };
    } catch {
      data = {};
    }
  }

  const title = data.title || 'Between Us';
  const options = {
    body: data.body || 'You have a new message',
    icon: data.icon || '/assets/pwa/icon-192.png',
    badge: '/assets/pwa/icon-192.png',
    // Grouping by tag means ten messages replace each other instead of
    // stacking into ten separate notifications.
    tag: data.tag || 'between-us-chat',
    renotify: true,
    // A nudge should be felt; a normal message should not buzz twice.
    vibrate: data.kind === 'nudge' ? [90, 60, 90, 60, 140] : [60],
    data: { url: data.url || '/chat' },
    // Do not silently swallow it if the phone is in use.
    requireInteraction: false,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/chat';

  /*
   * Focus an existing window rather than opening a second copy.
   *
   * Without this, tapping a notification while the app was already open
   * launched a duplicate instance, which on Android looks like the app
   * restarting and loses whatever was on screen.
   */
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((list) => {
        for (const client of list) {
          if ('focus' in client) {
            if ('navigate' in client) {
              return client.navigate(target).then((c) => (c ? c.focus() : null));
            }
            return client.focus();
          }
        }
        return clients.openWindow(target);
      }),
  );
});

/**
 * The browser can rotate a subscription at any time. When it does, the old
 * endpoint stops working, so the app must hear about it on next open.
 */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    self.registration.pushManager
      .subscribe(event.oldSubscription ? event.oldSubscription.options : undefined)
      .then((sub) =>
        // The page re-registers on next load; flag it so it knows to hurry.
        self.clients.matchAll({ includeUncontrolled: true }).then((list) => {
          list.forEach((c) =>
            c.postMessage({ type: 'push-subscription-changed', endpoint: sub.endpoint }),
          );
        }),
      )
      .catch(() => {
        /* Nothing more we can do from here; the page will re-subscribe. */
      }),
  );
});
