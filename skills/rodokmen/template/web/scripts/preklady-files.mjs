// Reads the Czech sources (the export snapshot in src/data/) and the translations (preklady/) from disk for the
// build report and `npm run preklady`. Pages read the same files through Vite (src/lib/translations.ts).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { enabledLangs } from '../src/i18n/langs.ts';
import { units } from '../src/lib/preklady-core.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => readFileSync(new URL(rel, root), 'utf8');

export const PREKLADY = new URL('preklady/', root);

/** One { lang, list, files } per language of the site (web.json "jazyky") other than Czech. */
export function loadAll() {
  const site = JSON.parse(read('src/data/site.json'));
  const doby = existsSync(new URL('src/data/doby.json', root)) ? JSON.parse(read('src/data/doby.json')) : null;
  const stories = Object.fromEntries(readdirSync(new URL('src/generated/', root))
    .filter((f) => /^(pribeh|jak_se_zilo).*\.md$/.test(f)).map((f) => [f.replace(/\.md$/, ''), read(`src/generated/${f}`)]));
  return enabledLangs(site.config?.jazyky).filter((l) => l !== 'cs').map((lang) => {
    const files = {};
    if (existsSync(PREKLADY)) {
      for (const f of readdirSync(PREKLADY)) {
        if (f.endsWith(`.${lang}.md`)) files[f] = read(`preklady/${f}`);
        else if (f.endsWith(`.${lang}.json`)) files[f] = JSON.parse(read(`preklady/${f}`));
      }
    }
    return { lang, list: units({ site, doby, stories }, lang), files };
  });
}
