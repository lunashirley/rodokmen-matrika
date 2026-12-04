// Every internal link goes through here, so a page that does not exist yet can point at its hub today and at
// its own address once its phase builds it.
// Phase 4a made the rest real: /pribeh/<line slug>/ (a story; ?osoba= marks where it names someone),
// /pribehy/zajimavosti/#<id>, /pribehy/jmena/#<id>, /archiv/… and /zapis/<key>/ (one register entry).
// Phase 2 made tree() real: /strom/?osoba=<slug>.
// Phase 3 made place() and era() real: /misto/<slug>/ for the villages on the map, /doba/<id>/ for an era (picked
// from a date or a year by eras-core.ts), /pribehy/doby/ for the timeline.
import { href, type Lang } from '../i18n';
import { site } from './site';
import { dec, eraIdAt, type When } from './eras-core';
import { storySlug } from './story-keys';

const PLACES = new Set(site.places.map((p) => p.slug));

export const link = {
  home: (lang: Lang) => href(lang, '/'),
  person: (lang: Lang, slug: string) => href(lang, `/osoba/${slug}/`),
  /** Strom centred on a person (the fan on desktop, the ladder on phones); no slug = the three siblings. */
  tree: (lang: Lang, slug?: string | null) => href(lang, '/strom/') + (slug ? `?osoba=${encodeURIComponent(slug)}` : ''),
  stories: (lang: Lang) => href(lang, '/pribehy/'),
  /** A lineage story by its export key ("pribeh", "pribeh_kucerovi"); osoba = scroll to where it names that person. */
  story: (lang: Lang, key: string, osoba?: string | null) =>
    href(lang, `/pribeh/${storySlug(key)}/`) + (osoba ? `?osoba=${encodeURIComponent(osoba)}` : ''),
  /** Family memories, all on one page, grouped by person. */
  memories: (lang: Lang) => href(lang, '/pribehy/vzpominky/'),
  facts: (lang: Lang, id?: string | null) => href(lang, '/pribehy/zajimavosti/') + (id ? `#${id}` : ''),
  names: (lang: Lang, id?: string | null) => href(lang, '/pribehy/jmena/') + (id ? `#${id}` : ''),
  /** An era page from its id, a date or a year; nothing = the timeline. */
  era: (lang: Lang, when?: string | number | When | null) => {
    if (when == null) return href(lang, '/pribehy/doby/');
    const id = typeof when === 'string' ? when : eraIdAt(typeof when === 'number' ? when + 0.5 : dec(when));
    return href(lang, `/doba/${id}/`);
  },
  /** The merged timeline, optionally scrolled to a year. */
  timeline: (lang: Lang, year?: number | null) => href(lang, '/pribehy/doby/') + (year ? `?rok=${year}` : ''),
  /** The timeline at one era: the cursor on its first year, the era open (#era-<id>, scripts/doby.ts). */
  timelineEra: (lang: Lang, id: string, year: number) => href(lang, '/pribehy/doby/') + `?rok=${year}#era-${id}`,
  places: (lang: Lang) => href(lang, '/mista/'),
  /** A village page; a place without one (not on the map) goes to the map. */
  place: (lang: Lang, slug?: string | null) => (slug && PLACES.has(slug) ? href(lang, `/misto/${slug}/`) : href(lang, '/mista/')),
  /** A house on its village page (#dum-<cp>, MistoView); a village without a page goes to the map. */
  house: (lang: Lang, slug: string | null | undefined, cp: number) => (slug && PLACES.has(slug) ? href(lang, `/misto/${slug}/`) + `#dum-${cp}` : href(lang, '/mista/')),
  archive: (lang: Lang) => href(lang, '/archiv/'),
  records: (lang: Lang) => href(lang, '/archiv/zapisy/'),
  record: (lang: Lang, key: string) => href(lang, `/zapis/${key}/`),
  /** Fotky a dokumenty; key = scroll to that photo (#f-<img>, FotkyView). */
  photos: (lang: Lang, key?: string | null) => href(lang, '/archiv/fotky/') + (key ? `#f-${key}` : ''),
  /** Co přibylo: what each day added, newest first; day = that day's section (#d-YYYY-MM-DD). */
  news: (lang: Lang, day?: string | null) => href(lang, '/archiv/co-pribylo/') + (day ? `#d-${day}` : ''),
  /** Co hledáme; q = one open question's anchor. */
  open: (lang: Lang, q?: string | null) => href(lang, '/archiv/hledame/') + (q ? `#${q}` : ''),
  search: (lang: Lang) => href(lang, '/hledat/'),
  /** Doplnit, the (+) form; page = a person or village page the form starts about (?o=). */
  add: (lang: Lang, page?: string | null) => href(lang, '/doplnit/') + (page && /^\/(osoba|misto)\/[a-z0-9-]+\/$/.test(page) ? `?o=${encodeURIComponent(page)}` : ''),
};

/** Image of a register crop or a photo (public/img and public/zdroje, written by the export). */
export const img = (key: string) => `/img/${key}.jpg`;
export const fullImg = (key: string) => `/zdroje/${key}.jpg`;
