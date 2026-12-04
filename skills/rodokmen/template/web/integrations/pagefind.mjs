// Search index (ia_ux.md section 3): after `astro build`, Pagefind indexes dist/ and writes dist/pagefind/. It runs
// locally, no service. Pages opt in with data-pagefind-body (person, story, place, era and record pages, the
// zajímavosti and names lists); everything else (home, Strom, card partials) stays out. Pagefind keeps one index
// per <html lang>, so Czech pages find Czech pages and English pages English ones. Matching ignores diacritics by
// default since Pagefind 1.5 ("novak" finds "Novák"), so no unaccented alias field is needed.
// `npm run dev` has no index: the search box says so and points at `npm run nahled`.
import { fileURLToPath } from 'node:url';
import * as pagefind from 'pagefind';

export default function pagefindIndex() {
  return {
    name: 'rodokmen-pagefind',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const { index, errors } = await pagefind.createIndex({});
        if (!index) throw new Error(`Pagefind could not start: ${errors.join('; ')}`);
        const added = await index.addDirectory({ path: out });
        if (added.errors.length) throw new Error(`Pagefind: ${added.errors.join('; ')}`);
        const written = await index.writeFiles({ outputPath: `${out}/pagefind` });
        if (written.errors.length) throw new Error(`Pagefind: ${written.errors.join('; ')}`);
        logger.info(`indexed ${added.page_count} pages into dist/pagefind/`);
        await pagefind.close();
      },
    },
  };
}
