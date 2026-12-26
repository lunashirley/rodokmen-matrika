// Old addresses of the first site (web/, before the redesign) to their new places (ia_ux.md section 2), written
// after every build as dist/presmerovani.json and applied by the login gate (brana/worker.js) once the visitor
// is logged in, so a bookmark from the old site lands on the right page. A JSON file read by the gate rather than
// Cloudflare's own _redirects, because the gate runs first for every request (run_worker_first) and must work
// the same in the local test (brana/worker.test.mjs).
// exact: old path -> new path. prefix: [old prefix, new prefix], the rest of the path is kept (/dnes/x/ -> /osoba/x/).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { enabledLangs } from '../src/i18n/langs.ts';

export function redirectTable(site) {
  const exact = {
    '/dnes/': '/strom/', 
    '/zajimavosti/': '/pribehy/zajimavosti/', '/jmena/': '/pribehy/jmena/', '/osa/': '/pribehy/doby/', '/doby/': '/pribehy/doby/',
    '/domy/': '/mista/', '/rody/': '/strom/', '/mapa/': '/mista/', '/vejir/': '/strom/', '/predci/': '/strom/',
    '/zapisy/': '/archiv/zapisy/', '/fotky/': '/archiv/fotky/', '/hledame/': '/archiv/hledame/', '/prihlaseni.html': '/',
    // Jak to víme was folded into Zápisy (web review 2026-11-15).
    '/archiv/jak-to-vime/': '/archiv/zapisy/', '/en/archiv/jak-to-vime/': '/en/archiv/zapisy/',
    '/sk/archiv/jak-to-vime/': '/sk/archiv/zapisy/',
  };
  // /rod/<line>/ opened the line's page: now the tree centred on the line's first ancestor.
  for (const l of Object.values(site.lines ?? {})) exact[`/rod/${l.slug}/`] = l.root ? `/strom/?osoba=${l.root}` : '/strom/';
  // /rodina/<id>/ was one couple: now the father's page, else the mother's, else the child's.
  const pages = new Set([...Object.keys(site.people ?? {}), ...Object.keys(site.living ?? {})]);
  for (const f of Object.values(site.families ?? {})) {
    const to = [f.father, f.mother, f.child].find((s) => s && pages.has(s));
    exact[`/rodina/${f.id}/`] = to ? `/osoba/${to}/` : '/strom/';
  }
  const prefix = [['/dnes/', '/osoba/'], ['/zdroj/', '/zapis/']];
  return { exact, prefix, langs: enabledLangs(site.config?.jazyky) };
}

export default function redirects() {
  return {
    name: 'rodokmen-redirects',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const site = JSON.parse(readFileSync(new URL('../src/data/site.json', import.meta.url), 'utf8'));
        const table = redirectTable(site);
        writeFileSync(fileURLToPath(new URL('presmerovani.json', dir)), JSON.stringify(table));
        logger.info(`${Object.keys(table.exact).length + table.prefix.length} old addresses redirected (dist/presmerovani.json)`);
      },
    },
  };
}
