// `npm run preklady`: how far the translated texts are (checked, draft, out of date, untranslated), with the ids,
// for every language of the site (web.json "jazyky"); `--jazyk sk` picks one.
// `npm run preklady -- --razitko` writes the fingerprint of the current Czech ("zdroj") into every translation that
// has none, so a later change of the Czech shows up as "out of date". After updating an out-of-date translation,
// re-stamp it by id: `npm run preklady -- --razitko fact:nejstarsi-predek-1720` (several ids allowed; with two
// languages add `--jazyk`, so the other one's out-of-date text is not stamped as current).
import { writeFileSync } from 'node:fs';
import { loadAll, PREKLADY } from './preklady-files.mjs';
import { entryFor, fingerprint, report, reportLine, statusOf } from '../src/lib/preklady-core.mjs';

const args = process.argv.slice(2);
const stamp = args.includes('--razitko');
const at = args.indexOf('--jazyk');
const only = at < 0 ? null : args[at + 1];
const ids = new Set(args.filter((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1)));
const sets = loadAll().filter((s) => at < 0 || s.lang === only);
const stop = (msg) => { console.error(msg); process.exit(1); };
if (at >= 0 && !sets.length) stop(`No such language on this site: ${only ?? ''} (web.json "jazyky").`);
if (stamp && ids.size && sets.length > 1) stop(`Say which language to re-stamp: --jazyk ${sets.map((s) => s.lang).join(' or --jazyk ')}`);

for (const { lang, list, files } of sets) {
  const which = sets.length > 1 ? `${lang}: ` : '';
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
    console.log(`${which}Stamped ${n} translation(s) in ${[...touched].join(', ') || 'no file'}.`);
  }

  const r = report(list, files);
  console.log(reportLine(r, lang));
  const by = (s) => list.filter((u) => statusOf(u, entryFor(u, files)) === s).map((u) => u.id);
  if (r.stale) console.log(`${which}Out of date (the Czech changed): ${by('stale').join(', ')}`);
  if (r.missing) console.log(`${which}Untranslated: ${by('missing').join(', ')}`);
  if (args.includes('--draft')) console.log(`${which}Draft: ${by('draft').join(', ')}`);
}
