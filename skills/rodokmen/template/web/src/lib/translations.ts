// English versions of the long texts (stories, zajímavosti, Jména, era texts and image captions) for /en/ pages.
// The translations are hand-kept files in web/preklady/ (format and states in preklady-core.mjs). On English
// pages a translated text replaces the Czech; a text without one stays Czech with lang="cs". Every result says
// which language it is in (`cz`) and whether it is still a draft, so pages can show the right note.
import { site } from './site';
import doby from '../data/doby.json';
import { entryFor, statusOf, units } from './preklady-core.mjs';
import type { Lang } from '../i18n';

const czStories = Object.fromEntries(Object.entries(
  import.meta.glob('../generated/pribeh*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
).map(([f, md]) => [f.split('/').pop()!.replace(/\.md$/, ''), md]));

const files: Record<string, unknown> = Object.fromEntries([
  ...Object.entries(import.meta.glob('../../preklady/*.en.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>),
  ...Object.entries(import.meta.glob('../../preklady/*.en.json', { import: 'default', eager: true }) as Record<string, unknown>),
].map(([f, v]) => [f.split('/').pop()!, v]));

const UNITS = new Map(units({ site, doby, stories: czStories }).map((u) => [u.id, u]));

/** Text in the page's language: the Czech fields, overlaid with the English ones on /en/ when a translation exists. */
export type Localized<T> = T & { cz: boolean; draft: boolean };

export function localized<T extends object>(id: string, czech: T, lang: Lang): Localized<T> {
  if (lang === 'cs') return { ...czech, cz: false, draft: false };
  const unit = UNITS.get(id);
  const entry = unit ? entryFor(unit, files) : null;
  if (!unit || !entry) return { ...czech, cz: true, draft: false };
  const en = Object.fromEntries(Object.entries(entry).filter(([k, v]) => !['stav', 'zdroj'].includes(k) && v != null && v !== ''));
  return { ...czech, ...en, cz: false, draft: statusOf(unit, entry) !== 'ok' } as Localized<T>;
}

/** The story Markdown for a page: English file on /en/ when there is one, else the Czech export. */
export function storyMarkdown(key: string, czech: string, lang: Lang): Localized<{ md: string }> {
  const r = localized(`story:${key}`, { md: czech }, lang);
  return r;
}

/** One note for a page that shows several texts: "draft" when an English draft is shown, "cz" when everything is
 *  still Czech, "some" when English and Czech are mixed. */
export function pageNote(items: { cz: boolean; draft: boolean }[]): ('draft' | 'cz' | 'some')[] {
  const out: ('draft' | 'cz' | 'some')[] = [];
  const en = items.filter((x) => !x.cz);
  if (en.some((x) => x.draft)) out.push('draft');
  if (items.some((x) => x.cz)) out.push(en.length ? 'some' : 'cz');
  return out;
}
