/**
 * stickers.ts — the in-game reaction set, built from whatever is in the folder.
 *
 * There is NO hardcoded list and NO build step to remember.
 * `content/stickers.json` is regenerated automatically by the Vite plugin in
 * plugins/stickers-plugin.mjs — on dev start, on build, and whenever a file
 * in the folder is added, renamed or removed.
 *
 * So the workflow is:
 *   drop files in  public/assets/stickers/          -> the "Stickers" tab
 *   drop files in  public/assets/stickers/romantic/ -> the "Romantic" tab
 *
 * Any other subfolder becomes its own tab automatically.
 *
 * Formats: .webp .gif .png .apng .webm .tgs — a Telegram pack can be dropped
 * in exactly as exported, with no conversion.
 *
 * Add five or five hundred; rename them whenever you like. WhatsApp exports
 * (STK-20251009-WA0003.webp) work untouched and are numbered automatically.
 *
 * Optional naming for nicer labels:
 *   kiss.webp          -> "Kiss"
 *   kiss__किस.webp     -> "Kiss" / "किस"
 */

import manifest from '@content/stickers.json';

/** How the client must render a sticker. Decided by the build plugin. */
export type StickerRender = 'image' | 'video' | 'lottie';

export interface Sticker {
  /** Filename stem. This is what crosses the wire, never the file itself. */
  id: string;
  file: string;
  /** Subfolder name, or 'all' for the top level. */
  category: string;
  /**
   * image  -> <img>  (.webp .gif .png .apng)
   * video  -> <video> (.webm — an <img> shows nothing for these)
   * lottie -> gunzip + lottie-web (.tgs Telegram stickers)
   */
  render: StickerRender;
  en: string;
  hi: string;
  animated: boolean;
}

export interface StickerCategory {
  id: string;
  en: string;
  hi: string;
}

interface Manifest {
  dir: string;
  categories: StickerCategory[];
  stickers: Sticker[];
}

const data = manifest as Manifest;

export const STICKER_DIR = data.dir;
export const STICKERS: readonly Sticker[] = data.stickers ?? [];

/** Only categories that actually contain files, so no empty tab is shown. */
export const STICKER_CATEGORIES: readonly StickerCategory[] = (
  data.categories ?? []
).filter((c) => STICKERS.some((s) => s.category === c.id));

/** Stickers in one category. */
export function stickersIn(category: string): readonly Sticker[] {
  return STICKERS.filter((s) => s.category === category);
}

const byId = new Map(STICKERS.map((s) => [s.id, s]));

/**
 * Path for a sticker id.
 *
 * An unknown id falls back to the first sticker rather than an empty src,
 * because ids can arrive from a partner running a build with a different
 * set. An empty src renders as a broken-image icon; a wrong-but-valid
 * sticker is a far smaller glitch.
 */
export function stickerSrc(id: string): string {
  const s = byId.get(id) ?? STICKERS[0];
  if (!s) return '';
  /*
   * Encode each path segment.
   *
   * Telegram exports arrive as `sticker (1).webm` and `AnimatedSticker
   * (2).tgs` — spaces and parentheses. A browser forgives those in an
   * <img src>, but they break a CSS url(), can trip proxies, and fetch()
   * treats them inconsistently. Encoding per segment keeps the slashes
   * intact while making everything else safe.
   */
  const safe = s.file.split('/').map(encodeURIComponent).join('/');
  return `${STICKER_DIR}/${safe}`;
}

/** Full record for an id, so callers know how to render it. */
export function stickerMeta(id: string): Sticker | undefined {
  return byId.get(id);
}

export function stickerLabel(id: string, lang: 'en' | 'hi'): string {
  const s = byId.get(id);
  if (!s) return '';
  return lang === 'hi' ? s.hi : s.en;
}

/** True when no stickers have been added yet, so the UI can say so. */
export const HAS_STICKERS = STICKERS.length > 0;
