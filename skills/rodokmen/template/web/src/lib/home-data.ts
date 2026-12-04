// Facts the home page picks from the export. Pure functions of site.json, no authored text.
import { site, type Person, type RecordEntry } from './site';
import { who } from './people';
import { STORY_KEYS } from './story-keys';
import { mapData } from './map-data';
import { CLIPS } from './clips';

const ancestors = () => Object.values(site.people).filter((p) => p.k && !p.living && p.role !== 'self');

/** The village of a person for short cards: birth place, else death place, else the first event with a place. */
export const homePlace = (p: Person) => p.birth?.place ?? p.death?.place ?? p.events.find((e) => e.place)?.place ?? null;

/** Ancestors in a family line (k 8..15), the line's head included. */
export const lineCount = (k: number) => ancestors().filter((p) => p.line === k).length;

/** Register entries with a full day and month: candidates for "Dnes před N lety". */
export const dated = (): (RecordEntry & { when: { y: number; m: number; d: number } })[] =>
  site.records.filter((r): r is RecordEntry & { when: { y: number; m: number; d: number } } =>
    !!(r.when && r.when.q === 'exact' && r.when.d && r.when.m && r.img && r.kind !== 'G') && r.people.some((s) => who(s)));

/** Distance in days from a day of the year to a record's day, preferring today and the days to come. */
export function annivScore(m: number, d: number, today: Date): number {
  const a = Date.UTC(2001, today.getMonth(), today.getDate());
  let diff = Math.round((Date.UTC(2001, m - 1, d) - a) / 864e5);
  if (diff < -182) diff += 365;
  if (diff > 182) diff -= 365;
  return diff >= 0 ? diff : 10 - diff * 2;
}

/** "Víte, že…?": the first zajímavost the home config names, else the first one. */
export function featuredFact() {
  const picks = site.config.zajimavosti_na_uvodu ?? [];
  for (const z of picks) {
    const hit = site.zajimavosti.find((x) => x.title.startsWith(z.nadpis));
    if (hit) return hit;
  }
  return site.zajimavosti[0] ?? null;
}

/* ---------- the hero, true for each viewer */
type Anchors = { k: number; depth: number }[];
/** Is Kekulé number k in the subtree of anchor a (a itself only when the viewer is `depth` > 0 generations below it)? */
export const under = (k: number, a: { k: number; depth: number }) => {
  let kk = k;
  while (kk > a.k) kk = Math.floor(kk / 2);
  return kk === a.k && (k !== a.k || a.depth > 0);
};
export interface HeroSet { n: number; documented: number; places: number; wide: boolean; oldest: { p: Person; year: number; approx: boolean; seen: boolean } | null }
const clusterOf = (() => {
  let m: Map<string, string> | null = null;
  return (slug: string) => (m ??= new Map(mapData('cs').places.map((p) => [p.slug, p.cluster]))).get(slug) ?? 'X';
})();
const heroCache = new Map<string, HeroSet>();
/** Deceased ancestors of one viewer (their anchors; none = everyone, the "Našich" version): how many, how many have a
 *  register entry, in how many places they lived, whether any is outside the home region, and the oldest one we can date
 *  (a `doc` person by exact or approximate birth year; without one, by the year of their earliest record, `seen`;
 *  never a generation estimate). */
export function heroSet(anchors: Anchors): HeroSet {
  const use = anchors.length ? anchors : [{ k: 1, depth: 0 }];
  const key = use.map((a) => `${a.k}.${a.depth}`).sort().join(',');
  const hit = heroCache.get(key);
  if (hit) return hit;
  const set = ancestors().filter((p) => use.some((a) => under(p.k, a)));
  const places = new Set<string>();
  for (const p of set) for (const x of [p.birth?.place, p.death?.place, ...p.events.map((e) => e.place)]) if (x) places.add(x);
  let oldest: HeroSet['oldest'] = null;
  for (const p of set) {
    if (p.st !== 'doc') continue;
    const b = p.birth?.date;
    const born = !!b?.y && (b.q === 'exact' || b.q === 'approx');
    const seenY = (p.attested ?? []).reduce((m, a) => Math.min(m, a.y), Infinity);
    const year = born ? b!.y! : seenY;
    if (!Number.isFinite(year)) continue;
    if (!oldest || year < oldest.year) oldest = { p, year, approx: born && b!.q !== 'exact', seen: !born };
  }
  const out = { n: set.length, documented: set.filter((p) => p.st === 'doc').length, places: places.size,
    wide: [...places].some((x) => clusterOf(x) !== 'B'), oldest };
  heroCache.set(key, out);
  return out;
}

/** Eight lines to stories: a line's own story (its `rod`), or another line's story (SHARED_STORY, e.g. {11: 10}). */
const SHARED_STORY: Record<number, number> = {};
export const storyOfLine = (k: number) => STORY_KEYS.find((s) => s.rod === (SHARED_STORY[k] ?? k)) ?? null;

/** The picture on the home page's Příběhy door: the first story's (story-keys.ts). */
export const mainStory = () => STORY_KEYS[0];

/* ---------- picks that change every day: the animated photo and the family memory. The build renders every
   candidate (hidden) and shows the build day's; scripts/home.ts shows the visitor's day with the same dayIndex. */
/** Days since 1970 in local time, the same number at build and in the browser on the same calendar day. */
export const dayIndex = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

/** Gemini clips (the MyHeritage ones are older and stay on person pages only) of people with a page. */
export const homeClips = () => CLIPS.filter((c) => /gemini/i.test(c.tool) && c.people.some((s) => who(s)));

/** Memories the family told in their own words, short enough for a card, about someone with a page. */
export const homeMemories = () => (site.memories ?? []).filter((m) => m.verbatim && m.text.length <= 220 && m.people.some((s) => who(s)));
