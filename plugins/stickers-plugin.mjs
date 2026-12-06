/**
 * stickers-plugin — auto-detect stickers, no build step to remember.
 *
 * WHY THIS EXISTS
 * ---------------
 * Stickers used to require `npm run stickers` after every change. Forget it
 * and the tray silently shows the old set, which looks exactly like a bug.
 * Worse, the manifest is a committed file, so it drifted between machines.
 *
 * This plugin regenerates the manifest automatically:
 *   - once when the dev server or a build starts
 *   - again whenever a file is added, renamed or deleted in the folder,
 *     while the dev server is running (the tray hot-reloads)
 *
 * So the whole workflow is now: drop files in the folder. That is it.
 *
 * CATEGORIES
 * ----------
 * A sticker's category is the SUBFOLDER it sits in:
 *
 *   public/assets/stickers/            -> category "all"      (the default tab)
 *   public/assets/stickers/romantic/   -> category "romantic"
 *
 * Any other subfolder becomes its own category automatically, so adding
 * `funny/` later needs no code change.
 */

import { readdirSync, statSync, writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname, basename, dirname } from 'node:path';

const DIR = 'public/assets/stickers';
const OUT = 'content/stickers.json';
/*
 * Every sticker format the app can render.
 *
 *   .webp .gif .png .apng   plain <img>, animation included
 *   .webm                   video sticker (VP9 with alpha) -> <video>
 *   .tgs                    Telegram animated sticker: gzipped Lottie JSON,
 *                           inflated in the browser and rendered by
 *                           lottie-web, which is loaded lazily
 *
 * Telegram exports are .tgs and .webm, so accepting them means a pack can be
 * dropped in untouched instead of being converted first.
 */
const EXTS = new Set(['.webp', '.gif', '.png', '.apng', '.webm', '.tgs']);

/** How a given file must be rendered. */
function renderKind(ext) {
  if (ext === '.webm') return 'video';
  if (ext === '.tgs') return 'lottie';
  return 'image';
}

/** Categories get a label in both languages; unknown folders fall back. */
const CATEGORY_LABELS = {
  all: { en: 'Stickers', hi: 'स्टिकर' },
  romantic: { en: 'Romantic', hi: 'रोमांटिक' },
  funny: { en: 'Funny', hi: 'मज़ेदार' },
  cute: { en: 'Cute', hi: 'क्यूट' },
};

function titleCase(s) {
  return s
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Collect stickers from one directory (non-recursive). */
function scanDir(absDir, category) {
  let names;
  try {
    names = readdirSync(absDir);
  } catch {
    return { files: [], subdirs: [] };
  }

  const files = [];
  const subdirs = [];
  let n = 0;

  for (const name of names.sort()) {
    const full = join(absDir, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      subdirs.push(name);
      continue;
    }
    const ext = extname(name).toLowerCase();
    if (!EXTS.has(ext)) continue;

    n += 1;
    const stem = basename(name, ext);
    // `kiss__किस.webp` gives a Hindi label too.
    const [rawEn, rawHi] = stem.split('__');
    const en = titleCase(rawEn || `Sticker ${n}`);
    const hi = (rawHi || '').trim() || en;

    files.push({
      id: `${category === 'all' ? '' : `${category}/`}${stem}`,
      file: `${category === 'all' ? '' : `${category}/`}${name}`,
      category,
      en,
      hi,
      // How the client must render it. Without this the UI would have to
      // sniff the extension in three different places.
      render: renderKind(ext),
      animated: ext !== '.png',
      bytes: st.size,
    });
  }
  return { files, subdirs };
}

export function buildStickerManifest(root = process.cwd(), { log = false } = {}) {
  const absRoot = join(root, DIR);

  // Make sure the folders exist so the user has somewhere obvious to drop
  // files, even on a fresh clone.
  for (const d of [absRoot, join(absRoot, 'romantic')]) {
    if (!existsSync(d)) {
      try { mkdirSync(d, { recursive: true }); } catch { /* read-only fs */ }
    }
  }

  const top = scanDir(absRoot, 'all');
  let stickers = [...top.files];
  const categories = [{ id: 'all', ...(CATEGORY_LABELS.all) }];

  for (const sub of top.subdirs) {
    const cat = sub.toLowerCase();
    const found = scanDir(join(absRoot, sub), cat);
    if (!found.files.length) continue;
    stickers = stickers.concat(found.files);
    categories.push({
      id: cat,
      ...(CATEGORY_LABELS[cat] ?? { en: titleCase(cat), hi: titleCase(cat) }),
    });
  }

  const manifest = {
    // Written by this plugin. Editing it by hand is pointless — it is
    // regenerated on every dev start, every build, and every file change.
    _generated: 'plugins/stickers-plugin.mjs — do not edit by hand',
    dir: '/assets/stickers',
    categories,
    stickers,
  };

  const outPath = join(root, OUT);
  const next = JSON.stringify(manifest, null, 2) + '\n';

  // Only write when something actually changed, or the watcher would loop
  // forever: write -> file change -> rebuild -> write.
  let prev = '';
  try { prev = readFileSync(outPath, 'utf8'); } catch { /* first run */ }
  if (prev !== next) {
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, next);
    if (log) {
      const perCat = categories
        .map((c) => `${c.id}:${stickers.filter((s) => s.category === c.id).length}`)
        .join(' ');
      console.log(`  stickers: ${stickers.length} found  (${perCat})`);
    }
    return true;
  }
  return false;
}

export function stickersPlugin() {
  return {
    name: 'between-us:stickers',
    // Run before the build so the manifest import is already correct.
    buildStart() {
      buildStickerManifest(process.cwd(), { log: true });
    },
    configureServer(server) {
      const abs = join(process.cwd(), DIR);
      server.watcher.add(abs);

      const onChange = (file) => {
        if (!file.startsWith(abs)) return;
        const ext = extname(file).toLowerCase();
        // Ignore the manifest itself and any non-sticker file.
        if (!EXTS.has(ext)) return;
        if (buildStickerManifest(process.cwd(), { log: true })) {
          // Nudge the client so the tray re-renders with the new set.
          server.ws.send({ type: 'full-reload' });
        }
      };

      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
      server.watcher.on('change', onChange);
    },
  };
}
