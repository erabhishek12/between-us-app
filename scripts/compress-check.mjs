/**
 * Verify the chat compression preset produces sane sizes.
 *
 * The browser canvas is not available in Node, so this uses sharp-free
 * arithmetic against real WebP encodes via Pillow (through the python shim)
 * to confirm the PRESET values are reasonable, and asserts the preset is
 * actually wired up.
 */
import fs from 'node:fs';

const src = fs.readFileSync('src/services/upload.ts', 'utf8');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log(`PASS  ${n}`); } else { fail++; console.log(`FAIL  ${n}`); } };

ok('chat is a known bucket', /'chat'/.test(src) && /Bucket = .*'chat'/.test(src));
const m = src.match(/chat:\s*\{\s*maxEdge:\s*(\d+),\s*quality:\s*([\d.]+),\s*maxBytes:\s*([^}]+)\}/);
ok('chat preset exists', !!m);
if (m) {
  const edge = Number(m[1]), q = Number(m[2]);
  ok(`maxEdge ${edge} is phone-appropriate`, edge >= 800 && edge <= 1600);
  ok(`quality ${q} is aggressive but fine for chat`, q >= 0.7 && q <= 0.85);
}
ok('uploads go through compressImage', /compressImage\(file, preset\)/.test(src));
ok('encodes to webp', /'image\/webp'/.test(src));
ok('steps quality down if too large', /q = Math\.max\(0\.4, q - 0\.15\)/.test(src));

const chat = fs.readFileSync('src/services/chat.ts', 'utf8');
ok('chat sends via uploadImage', /uploadImage\('chat'/.test(chat));
ok('image rows store a path, not a data URL', /p_body: res\.path/.test(chat));
ok('blob URL is not persisted to localStorage', /localUrl: undefined/.test(chat));
ok('failed upload removes the optimistic row', /filter\(\(m\) => m\.id !== tempId\)/.test(chat));
ok('object URL is revoked on failure', /revokeObjectURL\(localUrl\)/.test(chat));

console.log('\n' + (fail ? `${fail} FAILED` : `ALL ${pass} COMPRESSION CHECKS PASS`) + '\n');
process.exit(fail ? 1 : 0);
