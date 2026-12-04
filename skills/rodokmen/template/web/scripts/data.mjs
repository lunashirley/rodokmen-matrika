// `npm run data`: refresh the export the site reads.
//  1. Runs ../tools/export_web.py (Windows: python -I -X utf8, since -I ignores PYTHONUTF8). It writes straight into
//     this folder: src/data/site.json, src/generated/*.md, public/img/ and public/zdroje/ (all gitignored).
//  2. Checks that site.json has schemaVersion 2 or higher (tools/export_struktura.py adds the fields the site needs).
//  3. Makes the small WebP copies of new or changed photos (scripts/thumbs.mjs).
// Flag --jen-kopie: skip step 1 and only check (the export is fresh already, e.g. a research round just ran it).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readSite } from './site-check.mjs';
import { makeThumbs } from './thumbs.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const args = process.argv.slice(2);

function runExport() {
  const script = here('../../tools/export_web.py');
  const candidates = process.platform === 'win32' ? [['python'], ['py', '-3'], ['python3']] : [['python3'], ['python']];
  for (const [cmd, ...pre] of candidates) {
    const probe = spawnSync(cmd, [...pre, '-c', 'import sys; sys.exit(sys.version_info < (3, 9))'], { stdio: 'ignore' });
    if (probe.status !== 0) continue;
    const run = spawnSync(cmd, [...pre, '-I', '-X', 'utf8', script, ...args.filter((a) => a !== '--jen-kopie')], { stdio: 'inherit' });
    return run.status ?? 1;
  }
  console.error('Python 3.9+ not found (python, py -3 or python3). Install it from python.org and try again.');
  return 1;
}

if (!args.includes('--jen-kopie')) {
  const status = runExport();
  if (status !== 0) {
    console.error(`\nThe export (tools/export_web.py) failed with exit code ${status}.`);
    process.exit(status);
  }
}

try {
  const site = readSite(here('../src/data/site.json'), 'Run `npm run data` (it runs the export).');
  const people = Object.keys(site.people || {}).length;
  console.log(`web: export ready (schemaVersion ${site.schemaVersion}, ${people} people, ${site.viewers?.length ?? 0} viewers).`);
  makeThumbs();
} catch (e) {
  console.error(`web: ${e.message}`);
  process.exit(1);
}
