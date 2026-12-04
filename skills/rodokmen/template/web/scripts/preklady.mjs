// `npm run preklady`: how far the English texts are (checked, draft, out of date, untranslated), with the ids.
// `npm run preklady -- --razitko` writes the fingerprint of the current Czech ("zdroj") into every translation that
// has none, so a later change of the Czech shows up as "out of date". After updating an out-of-date translation,
// re-stamp it by id: `npm run preklady -- --razitko fact:nejstarsi-predek-1720` (several ids allowed).
import { readFileSync, writeFileSync } from 'node:fs';
import { loadAll, PREKLADY } from './preklady-files.mjs';
import { entryFor, fingerprint, report, reportLine, statusOf } from '../src/lib/preklady-core.mjs';

const args = process.argv.slice(2);
const stamp = args.includes('--razitko');
const ids = new Set(args.filter((a) => !a.startsWith('--')));
const { list, files } = loadAll();

if (stamp) {
  const touched = new Set();
  let n = 0;
  for (const u of list) {
    const e = entryFor(u, files);
    if (!e || (e.zdroj && !ids.has(u.id))) continue;
    const fp = fingerprint(u.src);
    if (typeof files[u.file] === 'string') {
      const md = files[u.file];
      files[u.file] = /^zdroj:.*$/m.test(md) ? md.replace(/^zdroj:.*$/m, `zdroj: ${fp}`) : md.replace(/^(stav:.*)$/m, `$1\nzdroj: ${fp}`);
    } else {
      e.zdroj = fp;
    }
    touched.add(u.file);
    n++;
  }
  for (const f of touched) {
    const v = files[f];
    writeFileSync(new URL(f, PREKLADY), typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n');
  }
  console.log(`Stamped ${n} translation(s) in ${[...touched].join(', ') || 'no file'}.`);
}

const r = report(list, files);
console.log(reportLine(r));
const by = (s) => list.filter((u) => statusOf(u, entryFor(u, files)) === s).map((u) => u.id);
if (r.stale) console.log(`Out of date (the Czech changed): ${by('stale').join(', ')}`);
if (r.missing) console.log(`Untranslated: ${by('missing').join(', ')}`);
if (args.includes('--draft')) console.log(`Draft: ${by('draft').join(', ')}`);
