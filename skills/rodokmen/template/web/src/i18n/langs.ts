// The site's languages. Czech is the language of the data and always on; web.json "jazyky" picks the others.
// Kept apart from index.ts so node tests, scripts and the gate's build step can read it without Astro.
export const LANGS = ['cs', 'sk', 'en'] as const;
export type Lang = (typeof LANGS)[number];

/** web.json "jazyky", e.g. ["cs", "sk"]. Without it: Czech and English, as before Slovak was added. */
export function enabledLangs(jazyky?: readonly string[]): Lang[] {
  const want = new Set<string>(['cs', ...(jazyky ?? ['cs', 'en'])]);
  return LANGS.filter((l) => want.has(l));
}

/** The language switch: short code in the header, full name in the footer and for screen readers. */
export const LANG_CODE: Record<Lang, string> = { cs: 'CS', sk: 'SK', en: 'EN' };
export const LANG_NAME: Record<Lang, string> = { cs: 'Česky', sk: 'Slovensky', en: 'English' };
