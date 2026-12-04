// UI language: catalogues, the build guard that keeps them in step, t() with Czech plurals, and locale links.
import { getRelativeLocaleUrl } from 'astro:i18n';
import cs from './cs';
import en from './en';
import type { Entry, Plural } from './types';

export const LANGS = ['cs', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export type Key = keyof typeof cs;

const CATALOGUES: Record<Lang, Record<Key, Entry>> = { cs, en };

/* Build guard. Every page imports this module, so a
   mismatch stops `astro build` with the list of problems: a key only in one file, a key that is text in one and
   plural in the other, or a plural without every form the language needs (Czech: one, few, many, other). */
(function checkCatalogues() {
  const problems: string[] = [];
  const keys = new Set<string>([...Object.keys(cs), ...Object.keys(en)]);
  for (const lang of LANGS) {
    const cat = CATALOGUES[lang] as Record<string, Entry | undefined>;
    const other = CATALOGUES[lang === 'cs' ? 'en' : 'cs'] as Record<string, Entry | undefined>;
    const forms = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
    for (const key of keys) {
      const v = cat[key];
      if (v === undefined) {
        problems.push(`${lang}.ts has no "${key}"`);
        continue;
      }
      if (lang === 'cs' && other[key] !== undefined && typeof v !== typeof other[key]) {
        problems.push(`"${key}" is plain text in one catalogue and plural forms in the other`);
      }
      if (typeof v === 'object') {
        for (const f of forms) if (!v[f]) problems.push(`${lang}.ts "${key}" lacks the plural form "${f}"`);
      }
    }
  }
  if (problems.length) {
    throw new Error(`UI catalogues src/i18n/cs.ts and en.ts do not match:\n  - ${problems.join('\n  - ')}`);
  }
})();

const fill = (text: string, vars?: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, name: string) => (vars && vars[name] !== undefined ? String(vars[name]) : m));

// Czech typesetting rule: a one-letter word (v, u, z, k, s, o, a, i) never ends a line, so it is tied to the next
// word with a no-break space. Counts are tied to their noun the same way ("130 předků") in both languages.
const NBSP = String.fromCharCode(0xa0);
const tieShortWords = (lang: Lang, text: string) =>
  lang === 'cs' ? text.replace(/(^|[\s(])([vkszuoaiVKSZUOAI]) /g, `$1$2${NBSP}`) : text;

/** t('nav.home'), t('viewer.me', { name }) for text; t.n('n.ancestors', 130) for plural forms ("130 předků").
 *  Unknown placeholders stay as they are, so the browser can fill {name} later. */
export function useT(lang: Lang) {
  const cat = CATALOGUES[lang];
  const rules = new Intl.PluralRules(lang);
  const numbers = new Intl.NumberFormat(lang);
  const t = (key: Key, vars?: Record<string, string | number>): string => {
    const v = cat[key];
    if (v === undefined) throw new Error(`i18n: no key "${key}" in ${lang}.ts`);
    if (typeof v !== 'string') throw new Error(`i18n: "${key}" has plural forms; use t.n("${key}", count)`);
    return fill(tieShortWords(lang, v), vars);
  };
  t.n = (key: Key, count: number): string => {
    const v = cat[key];
    if (typeof v === 'string') throw new Error(`i18n: "${key}" is plain text; use t("${key}")`);
    const forms = v as Plural;
    const form = tieShortWords(lang, (forms[rules.select(count)] ?? forms.other).replace('{n} ', `{n}${NBSP}`));
    return fill(form, { n: numbers.format(count) });
  };
  /** The plural forms of a key as an object, for scripts that count in the browser (Intl.PluralRules there). */
  t.forms = (key: Key): Record<string, string> => {
    const v = cat[key];
    if (typeof v === 'string') throw new Error(`i18n: "${key}" is plain text; use t("${key}")`);
    return Object.fromEntries(Object.entries(v as Plural).map(([k, f]) => [k, tieShortWords(lang, f.replace('{n} ', `{n}${NBSP}`))]));
  };
  t.num = (count: number) => numbers.format(count);
  /** Gendered text: t.g('person.born', 'F', vars) reads "person.born_f". */
  t.g = (base: string, sex: 'M' | 'F', vars?: Record<string, string | number>) => t(`${base}_${sex === 'F' ? 'f' : 'm'}` as Key, vars);
  return t;
}

export const otherLang = (lang: Lang): Lang => (lang === 'cs' ? 'en' : 'cs');

/** Link to a page in a language: path is the Czech path ("/strom/"); English adds /en/ in front. */
export const href = (lang: Lang, path: string) => getRelativeLocaleUrl(lang, path.replace(/^\//, ''));
