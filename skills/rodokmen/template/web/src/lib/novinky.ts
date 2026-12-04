// Co přibylo (/archiv/co-pribylo/): what each day added to the site, newest day first, and the corrections to
// names and proof. Everything comes from the export's `added` dates and `changes` (tools/export_pridano.py reads
// them from git, nothing is kept by hand); a day's note, when there is one, from data/novinky.json.
import { site, type Change, type Memory } from './site';
import { PHOTOS, REC_ROWS, type RecRow } from './archive';
import { EVENTS, type EraEvent } from './eras';
import { who, type Who } from './people';
import { dateWords } from './dates';
import { familyText } from './clean';
import { isResolved, resolution } from './issues';
import { useT, type Lang } from '../i18n';
import { CLIPS, printSrc } from './clips';

type House = (typeof site.houses.domy)[number];
/** An AI-animated photo on a person page (data/animace.json keeps its own `added`, it is not in the export). */
/** slug: first person; slugs: everyone in it; thumb: the clip's cover frame if it has one, else the photo. */
export interface ClipNews { img: string; thumb: string; slug: string; slugs: string[] }
/** A question answered on that day ("Vyřešeno D. M. RRRR:" in the data). */
export interface Solved { id: string; title: string; answer: string }
export interface Day {
  date: string;                        // "YYYY-MM-DD"
  people: Who[];                       // ancestors in tree order, then living relatives
  records: RecRow[];                   // oldest entry first, as in the records index
  photos: (typeof PHOTOS)[number][];
  clips: ClipNews[];
  houses: House[];
  memories: Memory[];
  events: EraEvent[];                  // timeline cards in date order
  changes: Change[];
  solved: Solved[];
}

const NBSP = String.fromCharCode(0xa0);
const EN_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ymd = (day: string) => { const [y, m, d] = day.split('-').map(Number); return { y, m, d }; };

/** The day's counts in one line, in the order the groups appear on Co přibylo. */
export function dayCounts(d: Day, t: ReturnType<typeof useT>): string {
  return [
    d.memories.length ? t.n('n.memories', d.memories.length) : '',
    d.solved.length ? t.n('n.solved', d.solved.length) : '',
    d.clips.length ? t.n('n.clips', d.clips.length) : '',
    d.photos.length ? t.n('n.docs', d.photos.length) : '',
    d.houses.length ? t.n('n.houses', d.houses.length) : '',
    d.events.length ? t.n('n.cards', d.events.length) : '',
    d.records.length ? t.n('n.records', d.records.length) : '',
    d.people.length ? t.n('n.people', d.people.length) : '',
    d.changes.length ? t.n('n.fixes', d.changes.length) : '',
  ].filter(Boolean).join(' · ');
}

/** "13. listopadu 2026" / "13 November 2026". */
export const dayWords = (day: string, lang: Lang) => dateWords({ ...ymd(day), q: 'exact' }, lang);
/** "13. 11. 2026" / "13 Nov 2026", for list rows. */
export function dayShort(day: string, lang: Lang): string {
  const { y, m, d } = ymd(day);
  return lang === 'cs' ? `${d}.${NBSP}${m}.${NBSP}${y}` : `${d}${NBSP}${EN_MON[m - 1]}${NBSP}${y}`;
}

export const DAYS: Day[] = (() => {
  const days = new Map<string, Day>();
  const at = (date: string) => {
    if (!days.has(date)) days.set(date, { date, people: [], records: [], photos: [], clips: [], houses: [], memories: [], events: [], changes: [], solved: [] });
    return days.get(date)!;
  };
  for (const p of Object.values(site.people).sort((a, b) => a.k - b.k)) if (p.added && who(p.slug)) at(p.added).people.push(who(p.slug)!);
  for (const l of Object.values(site.living)) if (l.added && who(l.slug)) at(l.added).people.push(who(l.slug)!);
  for (const x of REC_ROWS) if (x.r.added) at(x.r.added).records.push(x);
  for (const ph of PHOTOS) if (ph.added) at(ph.added).photos.push(ph);
  // One entry per clip, named and linked for everyone in it (a couple's clip shows on both pages but once here).
  for (const c of CLIPS) {
    const slugs = c.people.filter((s) => who(s));
    const thumb = printSrc(c.img, c);
    if (c.added && slugs.length) at(c.added).clips.push({ img: c.img, thumb, slug: slugs[0], slugs });
  }
  for (const h of site.houses.domy) if (h.added) at(h.added).houses.push(h);
  for (const m of site.memories ?? []) if (m.added) at(m.added).memories.push(m);
  for (const e of EVENTS) if (e.added) at(e.added).events.push(e);
  for (const c of site.changes ?? []) if (who(c.slug)) at(c.date).changes.push(c);
  for (const q of site.issues ?? []) {
    if (!isResolved(q)) continue;
    const r = resolution(q.text);
    if (!r.date) continue;
    const [d, m, y] = r.date.split('.').map((s) => Number(s.trim()));
    const first = familyText(r.answer).split(/(?<=\p{Ll}[.!?])\s+(?=\p{Lu})/u)[0];
    at(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`).solved.push({ id: q.id, title: familyText(q.title), answer: first });
  }
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
})();
