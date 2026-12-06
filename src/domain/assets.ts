/**
 * assets.ts — the single place that turns an asset id into a URL.
 *
 * HARD RULES (ASSETS.md / CARD-SYSTEM.md):
 *  - Cards 1-99 are TWO digit zero padded. Cards 100-180 are three digits.
 *    padStart(3,'0') is WRONG: it yields card-001, which does not exist.
 *  - The extension is discovered, never hardcoded in components.
 *  - A missing asset is a loud error, never a silent fallback to another card.
 */

const BASE = '/assets';

/** Boundary-aware card name. Do NOT "simplify" this. */
export function cardBaseName(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 180) {
    throw new Error(`[assets] card number out of range: ${n}`);
  }
  return n < 100 ? `card-${String(n).padStart(2, '0')}` : `card-${n}`;
}

/** Extension is configured in one place so a future .png swap is one line. */
const CARD_EXT = 'webp';
const RASTER_EXT = 'png';

export const assets = {
  card(n: number): string {
    return `${BASE}/between-us/cards/${cardBaseName(n)}.${CARD_EXT}`;
  },
  /** Game icons, UI icons, emblems, patterns, reactions, app marks. */
  ui(name: string): string {
    return `${BASE}/ui/${name}.${RASTER_EXT}`;
  },
  keyArt(gameId: string): string {
    return `${BASE}/keyart/key-${gameId}.${CARD_EXT}`;
  },
  pattern(name: string): string {
    return `${BASE}/between-us/patterns/${name}.${RASTER_EXT}`;
  },
} as const;

/**
 * Development-time existence check. Never used to substitute an image —
 * it exists so a missing file fails loudly and early.
 */
export async function verifyCardAssets(sample = 8): Promise<void> {
  if (!import.meta.env.DEV) return;
  const probes = Array.from({ length: sample }, (_, i) =>
    Math.floor((i * 180) / sample) + 1,
  );
  const missing: string[] = [];
  await Promise.all(
    probes.map(async (n) => {
      try {
        const r = await fetch(assets.card(n), { method: 'HEAD' });
        if (!r.ok) missing.push(cardBaseName(n));
      } catch {
        missing.push(cardBaseName(n));
      }
    }),
  );
  if (missing.length) {
    console.warn(
      `[assets] ${missing.length}/${sample} sampled card images are missing: ${missing.join(', ')}\n` +
        `Drop your 180 files into public/assets/between-us/cards/`,
    );
  }
}
