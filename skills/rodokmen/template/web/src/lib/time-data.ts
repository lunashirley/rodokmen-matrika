// The timeline's data from structured export fields only: birth/death Datum,
// event years, records (kind, year, people). TPerson is also the page's JSON slice for the browser (alive()).
import { site, type Person, type RecordEntry } from './site';
import { who } from './people';
import { EVENTS, refSlug, type EraEvent } from './eras';
import { link } from './links';
import { esc, plainHtml } from './plain';
import type { DateValue } from './dates';
import { ageAt, makePlan, type End, type Plan, type TPerson } from './time-core';
import { useT, type Lang } from '../i18n';

const birthEnd = (d?: DateValue): End | undefined => {
  if (!d) return undefined;
  if (!d.q || d.q === 'exact') return { kind: 'exact', y: d.y };
  return { kind: 'approx', y: d.q === 'range' && d.y2 ? Math.round((d.y + d.y2) / 2) : d.y };
};
const deathEnd = (d?: DateValue): End | undefined => {
  if (!d) return undefined;
  if (!d.q || d.q === 'exact') return { kind: 'exact', y: d.y };
  if (d.q === 'range' && d.y2) return { kind: 'range', y: d.y, lo: d.y, hi: d.y2 };
  return { kind: d.q === 'range' ? 'approx' : d.q, y: d.y };
};

/** Colour slot: the family line (1..8), grandparents take their father's line, the siblings' row the accent. */
const GRAND: Record<number, number> = { 4: 8, 5: 10, 6: 12, 7: 14 };
const slotOf = (p: Person) => (p.k === 1 ? 9 : (() => { const k = p.line ?? GRAND[p.k]; return k && k >= 8 && k <= 15 ? k - 7 : 0; })());

/** Records whose subject the person is (first named in a baptism or death, first two in a marriage), when the
 *  record year agrees with the person's own dates (sibling and child records name them too). */
export function ownRecords(p: Person): RecordEntry[] {
  const b = birthEnd(p.birth?.date), d = deathEnd(p.death?.date);
  const my = p.events.find((e) => e.type === 'marriage' && (e.date?.y || e.years?.length));
  const marriageY = my?.date?.y ?? my?.years?.[0];
  return site.records.filter((r) => {
    if (!r.y || r.kind === 'G') return false;   // land books are not life events
    const subj = r.kind === 'O' ? r.people.slice(0, 2) : r.people.slice(0, 1);
    if (!subj.includes(p.slug)) return false;
    if (r.kind === 'N') return !b || Math.abs(b.y - r.y) <= 1;
    if (r.kind === 'Z') return !d || d.kind !== 'exact' || Math.abs(d.y - r.y) <= 1;
    return !marriageY || marriageY === r.y;
  });
}
export const marriageYear = (p: Person) => { const e = p.events.find((x) => x.type === 'marriage' && (x.date?.y || x.years?.length)); return e?.date?.y ?? e?.years?.[0] ?? null; };

export function tPerson(p: Person): TPerson {
  const b = birthEnd(p.birth?.date), d = p.living ? undefined : deathEnd(p.death?.date);
  const att = new Set<number>();
  for (const e of p.events) {
    if (e.type === 'birth' || e.type === 'death') continue;
    if (e.date?.y) att.add(e.date.y);
    for (const y of e.years ?? []) att.add(y);
  }
  for (const r of ownRecords(p)) att.add(r.y!);
  if (b) att.add(b.y);
  if (d?.kind === 'exact') att.add(d.y);
  const w = who(p.slug)!;
  const tp: TPerson = { slug: p.slug, name: w.name, sex: p.sex, c: slotOf(p), att: [...att].filter((y) => y > 1600).sort((x, y) => x - y) };
  if (b) tp.b = b;
  if (d) tp.d = d;
  if (p.living) tp.liv = 1;
  return tp;
}

/** Everyone in the tree with a tree number, in tree order. */
export const PEOPLE: Person[] = Object.values(site.people).filter((p) => p.k).sort((a, b) => a.k - b.k);
export const T_PEOPLE: TPerson[] = PEOPLE.map(tPerson);
export const PLANS: Plan[] = T_PEOPLE.map(makePlan);
export const planOf = new Map(PLANS.map((pl) => [pl.p.slug, pl]));

/** Family events (not history) that name a person. */
export const familyEvents = (slug: string): EraEvent[] => EVENTS.filter((e) => e.typ !== 'dejiny' && e.people?.includes(slug));

/** "narodil se 1881, zemřel 1967" in words, for tooltips and screen readers. */
export function lifeWords(pl: Plan, lang: Lang): string {
  const t = useT(lang);
  const p = pl.p, b = p.b, d = p.d, sx = p.sex;
  if (pl.kind === 'dots') {
    const a = p.att[0], z = p.att[p.att.length - 1];
    return a ? t.g('doby.dots', sx, { a, b: z }) : t('doby.no_dates');
  }
  const parts = [b ? t.g(b.kind === 'exact' ? 'doby.born' : 'doby.born_approx', sx, { y: b.y }) : t('doby.birth_unknown')];
  if (p.liv) return parts.join(', ');
  if (!d) parts.push(t.g('doby.last_seen', sx, { y: pl.solidEnd }));
  else if (d.kind === 'range') parts.push(t.g('doby.died_range', sx, { a: d.lo!, b: d.hi! }));
  else parts.push(t.g(d.kind === 'exact' ? 'doby.died' : `doby.died_${d.kind}`, sx, { y: d.y }));
  return parts.join(', ');
}

/** Data text with people in braces ("{slug}", "{slug@}" = with age at the event, doby.json's "{120}") as plain
 *  language HTML with links; living relatives get their name only. */
export function refHtml(text: string, lang: Lang, when?: DateValue): string {
  const t = useT(lang);
  return plainHtml(text, lang).replace(/\{([a-z0-9-]+)(@?)\}/g, (_m, ref: string, at: string) => {
    const slug = refSlug(ref);
    const w = slug ? who(slug) : null;
    if (!w || !slug) return '';
    let age = '';
    const pl = planOf.get(slug), b = w.person?.birth?.date;
    if (at && when && pl) {
      const a = ageAt(pl, when.y);
      if (a) {
        let n = a.age, approx = a.approx;
        if (b?.m && b.d && when.m && when.d && !approx) { if (when.m < b.m || (when.m === b.m && when.d < b.d)) n -= 1; }
        else approx = true;
        if (n >= 0) age = ` <span class="v">(${approx ? t('doby.about', { n }) : n})</span>`;
      }
    }
    return `<a class="plink" href="${link.person(lang, slug)}">${esc(w.name)}</a>${age}`;
  });
}
