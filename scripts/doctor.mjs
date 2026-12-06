/**
 * doctor — catch an environment that does not match the project.
 *
 * The build once emitted a wall of `oxc` / `rolldownOptions` deprecation
 * warnings and a TS2769 in vite.config.ts. The cause was not the code: the
 * machine had Vite 8 (rolldown) installed while the lockfile pinned 5.4.21.
 * A plain `npm install` after someone runs `npm install vite@latest` is
 * enough to cause it, and nothing else reports the drift.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
let bad = 0;

const check = (name, expectedMajor) => {
  let v;
  try {
    v = JSON.parse(
      fs.readFileSync(require.resolve(`${name}/package.json`), 'utf8'),
    ).version;
  } catch {
    try {
      // Some packages do not export package.json.
      v = require(`${name}/package.json`).version;
    } catch {
      console.log(`  ?  ${name}: not resolvable`);
      return;
    }
  }
  const major = Number(v.split('.')[0]);
  if (major === expectedMajor) {
    console.log(`  ok ${name} ${v}`);
  } else {
    bad++;
    console.log(`  !! ${name} ${v} — expected major ${expectedMajor}`);
  }
};

console.log('\nenvironment check\n');
console.log(`  node ${process.version}`);
if (Number(process.version.slice(1).split('.')[0]) < 18) {
  bad++;
  console.log('  !! Node 18 or newer is required');
}
check('vite', 5);
check('typescript', 5);

if (bad) {
  console.log(
    '\n' +
      'Versions do not match the lockfile. Fix with:\n\n' +
      '    npm ci\n\n' +
      '`npm ci` installs exactly what package-lock.json specifies.\n' +
      '`npm install` can drift when a package was ever installed by hand.\n',
  );
  process.exit(1);
}
console.log('\nenvironment OK\n');
