/**
 * storage.ts — namespaced, versioned, quota-safe local storage.
 * Every key is prefixed bu:v1: so a future migration can find them all.
 */

const PREFIX = 'bu:v1:';

function full(key: string): string {
  return key.startsWith(PREFIX) ? key : PREFIX + key;
}

export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(full(key));
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  },

  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(full(key), JSON.stringify(value));
    } catch (err) {
      // Quota exceeded: drop the oldest session history, warn once, continue.
      if (err instanceof DOMException) {
        pruneOldest();
        try {
          localStorage.setItem(full(key), JSON.stringify(value));
        } catch {
          console.warn('[storage] still full after pruning; write dropped');
        }
      }
    }
  },

  remove(key: string): void {
    try {
      localStorage.removeItem(full(key));
    } catch { /* ignore */ }
  },

  keys(): string[] {
    const out: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFIX)) out.push(k);
    }
    return out;
  },

  clearAll(): void {
    storage.keys().forEach((k) => localStorage.removeItem(k));
  },
};

function pruneOldest(): void {
  const history = storage
    .keys()
    .filter((k) => k.includes(':history:'))
    .sort();
  history.slice(0, Math.ceil(history.length / 2)).forEach((k) => localStorage.removeItem(k));
}

/** Stale sessions older than 7 days are pruned on boot. */
export function pruneStaleSessions(): void {
  const WEEK = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  storage.keys()
    .filter((k) => k.includes(':session:'))
    .forEach((k) => {
      try {
        const v = JSON.parse(localStorage.getItem(k) ?? '{}') as { startedAt?: number };
        if (v.startedAt && now - v.startedAt > WEEK) localStorage.removeItem(k);
      } catch {
        localStorage.removeItem(k);
      }
    });
}
