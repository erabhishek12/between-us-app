/**
 * py.mjs — run a Python tool on any OS.
 *
 * The scripts called `python3`, which does not exist on Windows: the
 * launcher there is `python` (or `py`). That made every validation script
 * fail on a Windows checkout even though the tools themselves were fine.
 *
 * This tries each candidate until one starts.
 */
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
if (!args.length) {
  console.error('usage: node scripts/py.mjs <script.py> [args]');
  process.exit(1);
}

// Order matters: python3 is correct on macOS and Linux, python on Windows,
// py is the Windows launcher when python is not on PATH.
const candidates = ['python3', 'python', 'py'];

for (const bin of candidates) {
  const r = spawnSync(bin, args, { stdio: 'inherit' });
  // ENOENT means this interpreter is not installed; try the next one.
  if (r.error && r.error.code === 'ENOENT') continue;
  process.exit(r.status ?? 0);
}

console.error(
  '\n  No Python found. Install Python 3 and make sure one of these works:\n' +
  '    python3 --version\n    python --version\n',
);
process.exit(1);
