// English drafts of the long texts: which Czech texts need an English version, where each
// translation lives in web/preklady/, and whether it is missing, a draft, checked ("ok") or out of date
// ("stale": the Czech changed after the translation was stamped). Plain JS without imports so three readers share
// it: the pages (src/lib/translations.ts), the build report (integrations/preklady.mjs) and `npm run preklady`.
//
// Files in preklady/ (all committed, edited by hand):
//   <story key>.en.md      front matter title, lead, stav, zdroj; body with the same ## chapters as the Czech
//   zajimavosti.en.json    { "<id>": { stav, zdroj, title, text } }
//   jmena.en.json          { uvod: {...}, regiony: { "<id>": {...} }, prijmeni: { "<id>": {...} }, slovnik: {...} }
//   doby.en.json           { uvod: {...}, epochy: { "<id>": {...} }, obrazky: { "<key>": { stav, zdroj, popis } } }
//   vzpominky.en.json      { "<id>": { stav, zdroj, text, verbatim? } }  family memories (data/vzpominky.json)
//   kontext.en.json        { mista: { "<place slug>": { stav, zdroj, text } }, povolani: { "<id>": { stav, zdroj, term, text } },
//                          udalosti: { "<id>": { stav, zdroj, textM, textF } } }
// "stav" is "draft" until the owner has read it, then "ok". "zdroj" is a fingerprint of the Czech it was made from,
// written by `npm run preklady -- --razitko`; a translation without one counts as current.

/** 53-bit string hash (cyrb53), as 11 base-36 characters: enough to notice a changed text, no crypto needed. */
export function fingerprint(value) {
  const str = typeof value === 'string' ? value : JSON.stringify(value);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).padStart(11, '0');
}

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] != null && o[k] !== '').map((k) => [k, o[k]]));

/** Every Czech text that should have an English version: { id, file, path, src }. "path" is where its
 *  translation sits inside the file (a key list for JSON, [] for a story file). */
export function units({ site, doby, stories }) {
  const out = [];
  for (const [key, md] of Object.entries(stories)) out.push({ id: `story:${key}`, file: `${key}.en.md`, path: [], src: md });
  for (const z of site.zajimavosti ?? []) out.push({ id: `fact:${z.id}`, file: 'zajimavosti.en.json', path: [z.id], src: pick(z, ['title', 'text']) });
  for (const m of site.memories ?? []) out.push({ id: `memory:${m.id}`, file: 'vzpominky.en.json', path: [m.id], src: pick(m, ['text']) });
  for (const [slug, c] of Object.entries(site.context?.places ?? {})) out.push({ id: `context:place:${slug}`, file: 'kontext.en.json', path: ['mista', slug], src: pick(c, ['text']) });
  for (const j of site.context?.jobs ?? []) out.push({ id: `context:job:${j.id}`, file: 'kontext.en.json', path: ['povolani', j.id], src: pick(j, ['term', 'text']) });
  for (const e of site.context?.events ?? []) out.push({ id: `context:event:${e.id}`, file: 'kontext.en.json', path: ['udalosti', e.id], src: pick(e, ['textM', 'textF']) });
  const N = site.names;
  if (N) {
    out.push({ id: 'names:uvod', file: 'jmena.en.json', path: ['uvod'], src: pick(N, ['nadpis', 'uvod', 'jak_cist']) });
    for (const r of N.regiony ?? []) out.push({ id: `names:region:${r.id}`, file: 'jmena.en.json', path: ['regiony', r.id], src: pick(r, ['nazev', 'podtitul', 'facety']) });
    for (const p of N.prijmeni ?? []) {
      out.push({ id: `names:card:${p.id}`, file: 'jmena.en.json', path: ['prijmeni', p.id],
        src: { ...pick(p, ['typ', 'vyznam', 'text', 'dnes', 'zajimavost', 'pozor']), ...(p.nejstarsi?.text ? { nejstarsi: p.nejstarsi.text } : {}) } });
    }
    if (N.slovnik) out.push({ id: 'names:slovnik', file: 'jmena.en.json', path: ['slovnik'], src: pick(N.slovnik, ['titulek', 'uvod', 'slova', 'hypoteza']) });
  }
  if (doby) {
    out.push({ id: 'doby:uvod', file: 'doby.en.json', path: ['uvod'], src: pick(doby, ['nadpis', 'uvod', 'jak_cist']) });
    for (const e of doby.epochy ?? []) out.push({ id: `doby:era:${e.id}`, file: 'doby.en.json', path: ['epochy', e.id], src: pick(e, ['nazev', 'perex', 'text', 'misto']) });
    for (const [k, im] of Object.entries(doby.obrazky ?? {})) if (im.popis) out.push({ id: `doby:img:${k}`, file: 'doby.en.json', path: ['obrazky', k], src: im.popis });
  }
  return out;
}

/** Story front matter "key: value" lines (one line each, as the export writes them). */
export function frontMatter(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\s*/);
  const meta = {};
  if (m) for (const line of m[1].split(/\r?\n/)) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return { meta, body: m ? md.slice(m[0].length) : md };
}

/** The translation entry for one unit from the loaded files ({ "<file>": string | object }), or null. */
export function entryFor(unit, files) {
  const f = files[unit.file];
  if (f == null) return null;
  if (typeof f === 'string') {
    const { meta, body } = frontMatter(f);
    return { ...meta, md: f, body };
  }
  let node = f;
  for (const k of unit.path) node = node?.[k];
  return node && typeof node === 'object' ? node : null;
}

/** "missing" | "draft" | "ok" | "stale". */
export function statusOf(unit, entry) {
  if (!entry) return 'missing';
  if (entry.zdroj && entry.zdroj !== fingerprint(unit.src)) return 'stale';
  return entry.stav === 'ok' ? 'ok' : 'draft';
}

/** Counts for the build line and `npm run preklady`. */
export function report(list, files) {
  const r = { total: list.length, ok: 0, draft: 0, stale: 0, missing: 0, staleIds: [], missingIds: [] };
  for (const u of list) {
    const s = statusOf(u, entryFor(u, files));
    r[s]++;
    if (s === 'stale') r.staleIds.push(u.id);
    if (s === 'missing') r.missingIds.push(u.id);
  }
  return r;
}

export const reportLine = (r) =>
  `English texts: ${r.ok} checked, ${r.draft} draft, ${r.stale} out of date, ${r.missing} untranslated (of ${r.total})`;
