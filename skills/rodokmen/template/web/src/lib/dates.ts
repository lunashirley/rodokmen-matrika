// Plain-language dates from the export's structured Datum {y, m?, d?, q, y2?, uncertain?}:
// "25. ledna 1881", "kolem roku 1845", "mezi lety 1881 a 1907", never "asi", "*" or "†".
import type { Lang } from '../i18n/index.ts';

export interface DateValue { y: number; m?: number; d?: number; q?: 'exact' | 'approx' | 'range' | 'before' | 'after'; y2?: number; uncertain?: boolean }
export interface LifeEst { from?: number | null; to?: number | null; fromQ?: string | null; toQ?: string | null }

const CZ_MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const CZ_MONTHS_NOM = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const SK_MONTHS = ['januára', 'februára', 'marca', 'apríla', 'mája', 'júna', 'júla', 'augusta', 'septembra', 'októbra', 'novembra', 'decembra'];
const SK_MONTHS_NOM = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NBSP = String.fromCharCode(0xa0);

/** Date in words for a life row: "25. ledna 1881", "leden 1881", "kolem roku 1845", "mezi lety 1881 a 1907". */
export function dateWords(d: DateValue, lang: Lang): string {
  const w = (cs: string, sk: string, en: string) => ({ cs, sk, en })[lang];
  if (d.q === 'range' && d.y2) return w(`mezi lety ${d.y} a ${d.y2}`, `medzi rokmi ${d.y} a ${d.y2}`, `between ${d.y} and ${d.y2}`);
  if (d.q === 'before') return w(`před rokem${NBSP}${d.y}`, `pred rokom${NBSP}${d.y}`, `before ${d.y}`);
  if (d.q === 'after') return w(`po roce${NBSP}${d.y}`, `po roku${NBSP}${d.y}`, `after ${d.y}`);
  if (d.q === 'approx') return w(`kolem roku${NBSP}${d.y}`, `okolo roku${NBSP}${d.y}`, `around ${d.y}`);
  if (d.m && d.d) return lang === 'en' ? `${d.d} ${EN_MONTHS[d.m - 1]} ${d.y}` : `${d.d}.${NBSP}${w(CZ_MONTHS[d.m - 1], SK_MONTHS[d.m - 1], '')} ${d.y}`;
  if (d.m) return `${w(CZ_MONTHS_NOM[d.m - 1], SK_MONTHS_NOM[d.m - 1], EN_MONTHS[d.m - 1])} ${d.y}`;
  return String(d.y);
}

/** Short form of one end of a life for lists and chips: "1881", "kolem 1765", "před 1883", "1851/52". */
export function yearShort(d: DateValue, lang: Lang): string {
  const w = (cs: string, sk: string, en: string) => ({ cs, sk, en })[lang];
  const after = w(`po${NBSP}${d.y}`, `po${NBSP}${d.y}`, `after ${d.y}`);
  if (d.q === 'approx') return w(`kolem${NBSP}${d.y}`, `okolo${NBSP}${d.y}`, `c.${NBSP}${d.y}`);
  if (d.q === 'before') return w(`před${NBSP}${d.y}`, `pred${NBSP}${d.y}`, `before ${d.y}`);
  if (d.q === 'after') return after;
  if (d.q === 'range' && d.y2) {
    if (d.y2 - d.y <= 1) return `${d.y}/${String(d.y2).slice(-2)}`;          // "1851/52": one of two years
    return after;                                                              // "mezi 1881 a 1907" in short
  }
  return String(d.y);
}

const fuzzy = (d?: DateValue | null) => !!d && d.q !== undefined && d.q !== 'exact';

/** Years for lists and chips: "1881–1967", "kolem 1765 – 1832", "nar. 1858", "zemř. 1832", "kolem 1800". */
export function yearsShort(birth: DateValue | null | undefined, death: DateValue | null | undefined, est: LifeEst | null | undefined, lang: Lang, guesses = true): string {
  const w = (cs: string, sk: string, en: string) => ({ cs, sk, en })[lang] + NBSP;
  if (birth && death) return `${yearShort(birth, lang)}${fuzzy(birth) || fuzzy(death) ? ' – ' : '–'}${yearShort(death, lang)}`;
  if (birth) return w('nar.', 'nar.', 'b.') + yearShort(birth, lang);
  if (death) return w('zemř.', 'zom.', 'd.') + yearShort(death, lang);
  // A year only guessed from generations ("odhadem") is not the same as one worked out from an age ("kolem").
  if (est?.from && guesses && est.fromQ === 'estimate') return w('odhadem', 'odhadom', 'est.') + est.from;
  if (est?.from) return w('kolem', 'okolo', 'c.') + est.from;
  return '';
}

/** Age at death in whole years, and whether it is only approximate (missing day or month, or fuzzy dates). */
export function ageAtDeath(birth?: DateValue | null, death?: DateValue | null): { age: number; approx: boolean } | null {
  if (!birth || !death) return null;
  // "před 1866", "po 1881" or "mezi 1881 a 1907" say too little for an age.
  if ([birth.q, death.q].some((q) => q === 'before' || q === 'after' || q === 'range')) return null;
  let age = death.y - birth.y;
  const exact = !fuzzy(birth) && !fuzzy(death) && !!(birth.m && birth.d && death.m && death.d);
  if (exact && (death.m! < birth.m! || (death.m === birth.m && death.d! < birth.d!))) age -= 1;
  if (age <= 0 || age > 110) return null;
  return { age, approx: !exact };
}

/** The year a date stands for when sorting (first year of a range). */
export const sortYear = (d?: DateValue | null) => d?.y ?? null;

/** "1931 a 1952", "1931, 1940 a 1952" (en: "1931 and 1952"): the language's own list words. */
export const listWords = (items: (string | number)[], lang: Lang) =>
  new Intl.ListFormat(lang, { type: 'conjunction' }).format(items.map(String));
