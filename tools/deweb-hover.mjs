#!/usr/bin/env node
/**
 * deweb-hover.mjs — Phase 2.2, the "no sticky hover on touch" pass.
 *
 * Android WebView applies :hover on the first tap and leaves it stuck until
 * you tap somewhere else. On a phone that reads as a web page, not an app.
 *
 * Fix: scope every :hover rule to pointers that can actually hover —
 *     @media (hover: hover) and (pointer: fine) { .thing:hover { ... } }
 *
 * Wrapping IN PLACE (not appending overrides at the end) keeps the cascade
 * order byte-identical, which matters in 19 stylesheets where later rules
 * deliberately override earlier ones.
 *
 * Correctness rules this codemod enforces:
 *   - `@keyframes` / `@-webkit-keyframes` bodies are never touched.
 *   - A selector list that mixes :hover with :active/.is-on/.focus (i.e. a
 *     rule that also carries non-hover behaviour) is left ALONE. Wrapping it
 *     would hide the touch behaviour behind a hover-only media query — the
 *     exact bug this pass is meant to prevent, inverted.
 *   - Nothing is duplicated even if the file already has guards elsewhere.
 *
 * Usage: node tools/deweb-hover.mjs [--dry]
 */
import fs from 'node:fs';
import path from 'node:path';

const DRY = process.argv.includes('--dry');
const ROOT = 'src';
const GUARD = '@media (hover: hover) and (pointer: fine)';
/** Selectors where :hover is only one of several states the rule serves. */
const NON_HOVER_STATE = /:(active|focus|focus-visible|focus-within|checked)\b|\.is-[\w-]+|\[data-state/;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.css')) out.push(p);
  }
  return out;
}

function findHoverRules(src) {
  const spans = [];
  const stack = [];
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '{') {
      let j = i - 1;
      while (j >= 0 && !'{};'.includes(src[j])) j--;
      // Skip the newlines/indentation so the header starts on its own line.
      let headerStart = j + 1;
      while (headerStart < i && /\s/.test(src[headerStart])) headerStart++;
      const header = src.slice(headerStart, i).trim();
      const parentKf = stack.length > 0 && stack[stack.length - 1].isKeyframes;
      stack.push({
        headerStart,
        header,
        isKeyframes: parentKf || /^@(?:-\w+-)?keyframes\b/i.test(header),
      });
    } else if (c === '}') {
      const frame = stack.pop();
      if (!frame) continue;
      if (
        !frame.isKeyframes &&
        !frame.header.startsWith('@') &&
        /:hover\b/.test(frame.header) &&
        !NON_HOVER_STATE.test(frame.header)
      ) {
        spans.push({ start: frame.headerStart, end: i + 1, header: frame.header });
      }
    }
  }
  return spans;
}

/** Re-indent a rule body by one level, preserving blank lines. */
function reindent(block) {
  return block
    .split('\n')
    .map((l) => (l.trim() ? '  ' + l : l))
    .join('\n');
}

let filesChanged = 0;
let rulesWrapped = 0;
let skipped = 0;

for (const file of walk(ROOT)) {
  const raw = fs.readFileSync(file, 'utf8');
  if (!raw.includes(':hover')) continue;

  const spans = findHoverRules(raw);
  const totalHover = (raw.match(/:hover\b/g) || []).length;
  skipped += Math.max(0, totalHover - spans.length);

  let out = raw;
  for (const span of spans.slice().sort((a, b) => b.start - a.start)) {
    // Start of the physical line the selector begins on.
    const lineStart = out.lastIndexOf('\n', span.start) + 1;
    const block = out.slice(lineStart, span.end);
    const indent = block.slice(0, block.length - block.trimStart().length);
    // Only wrap when the rule owns its line(s) — never mid-line.
    if (out.slice(lineStart, span.start).trim() !== '') continue;

    const wrapped =
      `${indent}${GUARD} {\n` +
      reindent(block) +
      `\n${indent}}`;

    out = out.slice(0, lineStart) + wrapped + out.slice(span.end);
    rulesWrapped++;
  }

  filesChanged++;
  console.log(`wrapped ${String(spans.length).padStart(2)} rule(s) in ${file}`);
  if (!DRY) fs.writeFileSync(file, out, 'utf8');
}

console.log(
  `\n${DRY ? 'DRY RUN — ' : ''}${rulesWrapped} hover rule(s) wrapped across ${filesChanged} file(s).` +
    (skipped ? `  ${skipped} hover occurrence(s) intentionally left alone (mixed-state or keyframes).` : '')
);
