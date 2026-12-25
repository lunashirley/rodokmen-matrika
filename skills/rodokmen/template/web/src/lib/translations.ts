// Slovak and English versions of the long texts (stories, zajímavosti, Jména, era texts and image captions).
// The translations are hand-kept files in web/preklady/ (format and states in preklady-core.mjs). On a page in
// that language a translated text replaces the Czech; a text without one stays Czech with lang="cs". Every result
// says which language it is in (`cz`) and whether it is still a draft, so pages can show the right note.
import { site, SITE_NAME, type TimelineEvent } from './site';
import doby from '../data/doby.json';
import { entryFor, eventKey, statusOf, units } from './preklady-core.mjs';
import { SITE_LANGS, type Lang } from '../i18n';

const czStories = Object.fromEntries(Object.entries(
  import.meta.glob('../generated/{pribeh,jak_se_zilo}*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
).map(([f, md]) => [f.split('/').pop()!.replace(/\.md$/, ''), md]));

const files: Record<string, unknown> = Object.fromEntries([
  ...Object.entries(import.meta.glob('../../preklady/*.{sk,en}.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>),
  ...Object.entries(import.meta.glob('../../preklady/*.{sk,en}.json', { import: 'default', eager: true }) as Record<string, unknown>),
].map(([f, v]) => [f.split('/').pop()!, v]));

const UNITS = new Map(SITE_LANGS.filter((l) => l !== 'cs')
  .map((l) => [l, new Map(units({ site, doby, stories: czStories }, l).map((u) => [u.id, u]))]));

/** Text in the page's language: the Czech fields, overlaid with the translated ones when a translation exists. */
export type Localized<T> = T & { cz: boolean; draft: boolean };

export function localized<T extends object>(id: string, czech: T, lang: Lang): Localized<T> {
  if (lang === 'cs') return { ...czech, cz: false, draft: false };
  const unit = UNITS.get(lang)?.get(id);
  const entry = unit ? entryFor(unit, files) : null;
  if (!unit || !entry) return { ...czech, cz: true, draft: false };
  const translated = Object.fromEntries(Object.entries(entry).filter(([k, v]) => !['stav', 'zdroj'].includes(k) && v != null && v !== ''));
  return { ...czech, ...translated, cz: false, draft: statusOf(unit, entry) !== 'ok' } as Localized<T>;
}

/** The story Markdown for a page: the translated file when there is one, else the Czech export. */
export function storyMarkdown(key: string, czech: string, lang: Lang): Localized<{ md: string }> {
  const r = localized(`story:${key}`, { md: czech }, lang);
  return r;
}

/** A timeline event in the page's language; its source and a period quote stay as they are. */
export const eventIn = <E extends TimelineEvent>(e: E, lang: Lang): Localized<E> =>
  ({ ...e, ...localized(`event:${eventKey(e)}`, { nadpis: e.nadpis, text: e.text, dnes: e.dnes }, lang) });
/** A family line with its name ("Novákové") and description in the page's language. */
export const lineIn = <L extends { k: number; name: string; desc?: string }>(l: L, lang: Lang): Localized<L> =>
  ({ ...l, ...localized(`line:${l.k}`, { name: l.name, desc: l.desc }, lang) });
/** The site's own name (web.json "nazev") in the page's language. */
export const siteName = (lang: Lang) => localized('home:nazev', { nazev: SITE_NAME }, lang).nazev;

/** One note for a page that shows several texts: "draft" when a draft translation is shown, "cz" when everything is
 *  still Czech, "some" when translated and Czech texts are mixed. */
export function pageNote(items: { cz: boolean; draft: boolean }[]): ('draft' | 'cz' | 'some')[] {
  const out: ('draft' | 'cz' | 'some')[] = [];
  const translated = items.filter((x) => !x.cz);
  if (translated.some((x) => x.draft)) out.push('draft');
  if (items.some((x) => x.cz)) out.push(translated.length ? 'some' : 'cz');
  return out;
}
