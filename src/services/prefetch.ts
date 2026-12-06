/**
 * prefetch.ts — warm the image cache so the second visit is instant.
 *
 * The service worker already caches every image it sees, but only AFTER the
 * user has waited for it once. This closes that gap: when the library is open
 * and the network is idle, quietly pull the art the user is about to need.
 *
 * Three rules keep this from being a nuisance:
 *
 *   1. Never block. Everything runs in requestIdleCallback, so a slow prefetch
 *      cannot delay a tap.
 *   2. Respect the connection. On 2G or with Data Saver on, do nothing —
 *      spending someone's limited data to save a future half-second is rude.
 *   3. Never re-fetch. A set of already-requested URLs survives navigation,
 *      and the service worker deduplicates anything that slips through.
 */

const requested = new Set<string>();

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

/** True when we should leave the user's data alone. */
function onExpensiveConnection(): boolean {
  const c = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  if (!c) return false;
  if (c.saveData) return true;
  return c.effectiveType === 'slow-2g' || c.effectiveType === '2g';
}

const idle: (fn: () => void) => void =
  typeof requestIdleCallback === 'function'
    ? (fn) => requestIdleCallback(fn, { timeout: 3000 })
    : (fn) => window.setTimeout(fn, 400);

/**
 * Fetch images into the HTTP/service-worker cache without rendering them.
 * `Image()` is used rather than fetch() so the browser treats them as images
 * and the same cache entry is reused when they are finally displayed.
 */
export function prefetchImages(urls: string[], limit = 24): void {
  if (onExpensiveConnection()) return;

  const todo = urls.filter((u) => u && !requested.has(u)).slice(0, limit);
  if (!todo.length) return;
  todo.forEach((u) => requested.add(u));

  idle(() => {
    // Stagger so a burst of decodes cannot jank a running animation.
    todo.forEach((url, i) => {
      window.setTimeout(() => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
      }, i * 60);
    });
  });
}

/** Every icon the library and shell paint. Cheap, high hit rate. */
export function prefetchShellArt(icons: string[]): void {
  prefetchImages(icons.map((n) => `/assets/ui/${n}.png`), 40);
}

/**
 * Between Us is the heavy one: 180 card images. Pull the first handful of the
 * pile so the opening draws never wait, and let the service worker collect
 * the rest as they are seen.
 */
export function prefetchCards(cardNumbers: number[], count = 8): void {
  const pad = (n: number) => (n < 100 ? `card-${String(n).padStart(2, '0')}` : `card-${n}`);
  prefetchImages(
    cardNumbers.slice(0, count).map((n) => `/assets/between-us/cards/${pad(n)}.webp`),
    count,
  );
}
