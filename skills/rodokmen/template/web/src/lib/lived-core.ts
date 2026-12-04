// Which big events a person lived through (data/kontext.json "udalosti"), matched by rule from their own dates and
// places, never by hand: born before the event (birth year known), seen alive at or after it (death date, or a
// marriage, occupation or residence record that year or later, for a mother her child's birth), the age in the event's range, the right sex, and
// for a local event living in one of its villages then (the nearest dated place within the window). One event per
// group (the heaviest), at most three per person, shown oldest first. Pure: the build and the tests share it.
import type { DateValue } from './dates';

export interface LifeEventRule {
  id: string; date: string; card: string; ages: [number, number]; weight: number; group: string;
  sex?: 'M' | 'F'; places?: string[]; window?: number;
  textM: string; textF: string; sources: { label: string; url?: string }[];
}
export interface LivedInput {
  sex: string; living?: boolean;
  birth?: { date: DateValue };
  death?: { date: DateValue };
  presence?: { place: string; y: number; kind: string }[];
  attested?: { y: number; kind: string }[];
}
export interface LivedMatch { rule: LifeEventRule; age: number; about: boolean }

export const MAX_EVENTS = 3;
const ALIVE_KINDS = new Set(['marriage', 'occupation', 'residence', 'childbirth']);   // childbirth: a mother, her child born then
const LIVED_KINDS = new Set(['birth', 'baptism', 'marriage', 'occupation', 'residence', 'death', 'other']);

const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return { y, m: m || 6, d: d || 15 }; };
const dec = (y: number, m = 6, d = 15) => y + ((m - 1) * 30.4 + d) / 365;

/** Age at the event and whether it is only approximate (birth year estimated or only the year known). */
export function ageAt(birth: DateValue, date: string): { age: number; about: boolean } | null {
  if (birth.q !== 'exact' && birth.q !== 'approx') return null;
  const e = parse(date);
  if (birth.q === 'exact' && birth.m && birth.d) {
    const age = e.y - birth.y - (e.m < birth.m || (e.m === birth.m && e.d < birth.d) ? 1 : 0);
    return { age, about: false };
  }
  return { age: e.y - birth.y, about: true };
}

/** Seen alive at or after the event: a later death date, or a marriage, occupation or residence that year or later. */
export function aliveAt(p: LivedInput, date: string): boolean {
  const e = parse(date);
  const x = dec(e.y, e.m, e.d);
  const d = p.death?.date;
  if (d && (d.q === 'exact' || d.q === 'approx')) {
    const dx = d.m ? dec(d.y, d.m, d.d ?? 15) : d.y + 0.5;
    if (dx < x) return false;                              // died before it, whatever else says
    if (dx > x) return true;
  }
  if (d && d.q === 'before' && d.y <= e.y) return false;
  if (d && d.q === 'after' && d.y >= e.y) return true;
  const signs = [...(p.presence ?? []).filter((s) => ALIVE_KINDS.has(s.kind)), ...(p.attested ?? []).filter((s) => ALIVE_KINDS.has(s.kind))];
  return signs.some((s) => s.y >= e.y);
}

/** The place nearest in time to the year (ties: the earlier record), if within the window. */
export function placeAt(p: LivedInput, year: number, window: number): string | null {
  let best: { place: string; dist: number; y: number } | null = null;
  for (const s of p.presence ?? []) {
    if (!LIVED_KINDS.has(s.kind)) continue;                // not where they lived: "příslušná do", the grave
    const dist = Math.abs(s.y - year);
    if (dist > window) continue;
    if (!best || dist < best.dist || (dist === best.dist && s.y < best.y)) best = { place: s.place, dist, y: s.y };
  }
  return best?.place ?? null;
}

export function livedThrough(p: LivedInput, rules: LifeEventRule[]): LivedMatch[] {
  if (p.living || !p.birth?.date) return [];
  const sex = p.sex === 'F' ? 'F' : 'M';
  const hits: LivedMatch[] = [];
  for (const rule of rules) {
    if (rule.sex && rule.sex !== sex) continue;
    if (!(sex === 'F' ? rule.textF : rule.textM)) continue;
    const a = ageAt(p.birth.date, rule.date);
    if (!a || a.age < rule.ages[0] || a.age > rule.ages[1]) continue;
    if (!aliveAt(p, rule.date)) continue;
    if (rule.places) {
      const at = placeAt(p, parse(rule.date).y, rule.window ?? 15);
      if (!at || !rule.places.includes(at)) continue;
    }
    hits.push({ rule, ...a });
  }
  const best = new Map<string, LivedMatch>();
  for (const h of hits) {
    const b = best.get(h.rule.group);
    if (!b || h.rule.weight > b.rule.weight) best.set(h.rule.group, h);
  }
  return [...best.values()]
    .sort((a, b) => b.rule.weight - a.rule.weight || a.rule.date.localeCompare(b.rule.date))
    .slice(0, MAX_EVENTS)
    .sort((a, b) => a.rule.date.localeCompare(b.rule.date));
}

/** The sentence as HTML parts: {vek} filled, [the linked words] split out. */
export function sentence(template: string, age: number, about: boolean, aboutWord: string): { before: string; link: string; after: string } {
  const t = template.replace('{vek}', about ? `${aboutWord} ${age}` : String(age));
  const m = t.match(/^(.*?)\[(.+?)\](.*)$/s);
  return m ? { before: m[1], link: m[2], after: m[3] } : { before: t, link: '', after: '' };
}
