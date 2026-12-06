/**
 * build-stickers.mjs — manual sticker rescan.
 *
 * You should not normally need this. The Vite plugin in
 * plugins/stickers-plugin.mjs regenerates the manifest automatically on dev
 * start, on build, and whenever a file in the sticker folder changes.
 *
 * This remains for the case where you want to refresh the manifest without
 * starting Vite at all (a CI check, or a quick sanity look at the counts).
 */
import { buildStickerManifest } from '../plugins/stickers-plugin.mjs';

const changed = buildStickerManifest(process.cwd(), { log: true });
console.log(changed ? 'stickers.json updated' : 'stickers.json already up to date');
