// Build report for the English texts (ia_ux.md section 9, risk 4 "translation debt"): after every build, one line
// with how many long texts are checked, draft, out of date or untranslated, and the ids of the out-of-date ones.
// Same counting as `npm run preklady` (scripts/preklady.mjs); the logic lives in src/lib/preklady-core.mjs.
import { loadAll } from '../scripts/preklady-files.mjs';
import { report, reportLine } from '../src/lib/preklady-core.mjs';

export default function prekladyReport() {
  return {
    name: 'rodokmen-preklady',
    hooks: {
      'astro:build:done': ({ logger }) => {
        const { list, files } = loadAll();
        const r = report(list, files);
        logger.info(reportLine(r));
        if (r.staleIds.length) logger.warn(`Czech changed after translation (check and re-stamp): ${r.staleIds.join(', ')}`);
      },
    },
  };
}
