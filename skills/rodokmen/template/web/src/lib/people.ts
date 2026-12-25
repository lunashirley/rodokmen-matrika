// People of the site (ancestors from people[], living relatives from living[]) behind one small interface,
// plus everything that depends on the "Kdo jsi?" viewer: relationship words and the path to the viewer.
// Pages render the "Jen se dívám" version (the three siblings' view) and carry the other viewers' versions as
// JSON; the head of every page swaps them in before the first paint (Base.astro, applyViewer).
import { site, type Doc, type Living, type Person, type RecordEntry } from './site';
import { buildGraph } from './graph.ts';
import { overrideWord, shared, type Relation, type Sex } from './relations.ts';
import { relationLong, relationWord, oneOfRoots } from '../i18n/relations';
import { yearsShort } from './dates';
import { clipOf, printSet, printSrc } from './clips';
import { pick, type Lang } from '../i18n';

export const graph = buildGraph(site);
export const records = new Map<string, RecordEntry>(site.records.map((r) => [r.key, r]));
const livingBySlug = new Map<string, Living>(Object.values(site.living).map((l) => [l.slug, l]));
/** The root siblings (web.json "sourozenci"): the reference point when nobody is picked. */
export const ROOTS = site.siblings?.length ? site.siblings.map((s) => s.ref.s) : [site.root];

export interface Who {
  slug: string;
  name: string;          // the name we show: given + surname, no "(?)"; a name someone goes by goes in brackets
  called: string;        // given name for short labels, with that name too: "Jana (Johana)"
  given: string;
  sex: Sex;
  living: boolean;
  minor: boolean;
  line: number | null;   // family line k (8..15), slot = k - 7
  person?: Person;
  liv?: Living;
}

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' ');

/** Given name with the name the person goes by (export knownAs, first word), birth surname kept as everywhere:
 *  "Jana Nováková (Johana Smith)" in osoby.py shows as "Jana (Johana) Nováková". */
export function calledName(p: Pick<Person, 'given' | 'knownAs'>): string {
  const alias = p.knownAs?.trim().split(/\s+/)[0];
  return alias && alias !== p.given ? `${p.given} (${alias})` : p.given;
}

export function who(slug: string | null | undefined): Who | null {
  if (!slug) return null;
  const p = site.people[slug];
  if (p) {
    const called = calledName(p);
    return { slug, name: join(called, p.surname), called, given: p.given, sex: p.sex, living: p.living, minor: false, line: p.line, person: p };
  }
  const l = livingBySlug.get(slug);
  if (l) return { slug, name: join(l.given, l.surname), called: l.given, given: l.given, sex: l.sex, living: !l.died, minor: l.minor, line: null, liv: l };
  return null;
}

export const allSlugs = () => [...Object.keys(site.people), ...livingBySlug.keys()];

/** Years for lists: "1881–1967", "nar. 1976", "odhadem 1759" (a generation guess; pass guesses=false to print "kolem" as the fan does). */
export function yearsOf(w: Who, lang: Lang, guesses = true): string {
  if (w.person) {
    if (w.living) return yearsShort(w.person.birth?.date, null, null, lang);
    return yearsShort(w.person.birth?.date, w.person.death?.date, w.person.lifeEst, lang, guesses);
  }
  if (w.liv) {
    if (w.liv.died) return w.liv.years;              // a late partner (PARTNERI): "1927–2010"
    const y = w.liv.years.match(/\d{4}/)?.[0];     // living[].years is "* 1976" or "asi 1988": year only
    if (y) return `${pick(lang, { cs: 'nar.', sk: 'nar.', en: 'b.' })} ${y}`;
  }
  return '';
}

export const lineSlot = (k: number | null | undefined) => (k && k >= 8 && k <= 15 ? k - 7 : 0);
export const lineVars = (k: number | null | undefined) => `--lc: var(--line-${lineSlot(k)}); --lt: var(--line-${lineSlot(k)}-tint);`;
export const lineOf = (k: number | null | undefined) => Object.values(site.lines).find((l) => l.k === k) ?? null;

/* ------------------------------------------------------------------ photos and records */
export const isLivingSlug = (slug: string) => (livingBySlug.has(slug) && !livingBySlug.get(slug)!.died) || !!site.people[slug]?.living;
const docPeople = new Map(site.docs.map((d) => [d.img, d.people ?? []]));

/** Photos and documents of a person, ancestor or living relative (living relatives show
 *  everything we have; the site is family-only behind the login and never indexed). */
export function photosOfSlug(slug: string): Doc[] {
  const own = site.people[slug]?.docs ?? livingBySlug.get(slug)?.docs ?? [];
  const seen = new Set<string>();
  const list: Doc[] = [
    // The export lists no people on living relatives' photos (an old privacy cut there): the page's own person then.
    ...own.map((d) => ({ ...d, people: [docPeople.get(d.img), d.people].find((x) => x?.length) ?? [slug] })),
    ...site.docs.filter((d) => (d.people ?? []).includes(slug)),
  ];
  return list.filter((d) => (seen.has(d.img) ? false : (seen.add(d.img), true)));
}

/** The oval portrait, the same in every view (person page, Strom card, family rows, Home): a studio photo of this
 *  person alone (most ancestors have none). `src` is what the oval shows: the clip's cover frame when that photo's
 *  clip has one, else the photo (clips.ts printSrc). */
export function portraitOf(slug: string): { img: string; src: string; srcset?: string } | null {
  const key = photosOfSlug(slug).find((d) => d.img.startsWith('foto_') && d.people?.length === 1 && d.people[0] === slug)?.img;
  return key ? { img: key, src: printSrc(key, clipOf(key, slug)), srcset: printSet(key, clipOf(key, slug)) } : null;
}

/** What the life sections (Životní cesta, Žil v době, "dožil se") read: an ancestor, or a late partner (osoby.py
 *  PARTNERI) whose facts the export turns into the same events. Null for living relatives. */
export type Life = Pick<Person, 'slug' | 'sex' | 'st' | 'records' | 'events' | 'birth' | 'death' | 'lifeEst'> & { eras?: false };
export function lifeOf(slug: string): Life | null {
  const p = site.people[slug];
  if (p) return p;
  const l = livingBySlug.get(slug);
  if (!l?.died || !l.events?.length) return null;
  return { slug, sex: l.sex, st: 'fam', records: [], events: l.events, birth: l.birth, death: l.death, eras: l.eras };
}

export const recordsOf = (p: Person) =>
  [...new Set(p.records)].map((k) => records.get(k)).filter((r): r is RecordEntry => !!r).sort((a, b) => (a.y ?? 0) - (b.y ?? 0));

/** The register entry that can stand in for a portrait: own baptism, else own marriage. */
export function ownRecord(p: Person): RecordEntry | null {
  const recs = recordsOf(p);
  const birthRec = p.birth?.record && records.get(p.birth.record);
  if (birthRec && birthRec.img) return birthRec;
  return recs.find((r) => r.img && r.kind === 'N' && r.people[0] === p.slug)
    ?? p.events.filter((e) => e.type === 'marriage' && e.record).map((e) => records.get(e.record!)).find((r) => r?.img)
    ?? null;
}

/** Every known ancestor, living parents included: the one number Domů and Strom give. */
export const knownAncestors = () => Object.values(site.people).filter((p) => p.k && p.gen >= 1);

/** Close family from the graph, the same way for ancestors and living relatives. */
export function familyOf(slug: string) {
  const node = graph.nodes.get(slug);
  const parents = node?.parents ?? [];
  const children: string[] = [];
  const siblings: string[] = [];
  for (const n of graph.nodes.values()) {
    if (n.parents.includes(slug)) children.push(n.slug);
    else if (n.slug !== slug && n.parents.some((x) => parents.includes(x))) siblings.push(n.slug);
  }
  return { parents, spouses: node?.spouses ?? [], children, siblings };
}

/* ------------------------------------------------------------------ viewer-dependent text */
export const VIEWER_IDS = ['nobody', ...site.viewers.map((v) => v.id)];
const viewerSlug = new Map(site.viewers.map((v) => [v.id, v.slug]));

function relationOf(viewerId: string, target: string): Relation | null {
  if (viewerId === 'nobody') return ROOTS.includes(target) ? null : shared(graph, ROOTS, target);
  const v = viewerSlug.get(viewerId);
  return v ? graph.relate(v, target) : null;
}

/** [short, long] relationship words of target for a viewer, or null when there is nothing to say. */
export function relationText(viewerId: string, target: string, lang: Lang): [string, string] | null {
  const w = who(target);
  if (!w) return null;
  const own = overrideWord(site.relationWords ?? [], viewerId, target, lang);
  if (own) return [own, own];
  if (viewerId === 'nobody' && ROOTS.includes(target)) {
    const word = oneOfRoots(w.sex, lang, ROOTS.length);
    return [word, word];
  }
  const rel = relationOf(viewerId, target);
  if (!rel) return null;
  const short = relationWord(rel, w.sex, lang);
  let long = relationLong(rel, w.sex, lang, viewerId === 'nobody');
  if (rel.t === 'other-branch') {
    const forThree = shared(graph, ROOTS, target);
    if (forThree) {
      const word = relationWord(forThree, w.sex, lang);
      long = pick(lang, { cs: `Není tvůj předek. Pro nás: ${word}.`, sk: `Nie je tvoj predok. Pre nás: ${word}.`, en: `Not your ancestor. For us: ${word}.` });
    }
  }
  return [short, long];
}

/** Per viewer, the relationship words of each target: { viewerId: { slug: "word" | ["word", "long form"] } }.
 *  Embedded in the page as JSON; nobody's version is also the HTML default. */
export function relationMap(targets: string[], lang: Lang) {
  const out: Record<string, Record<string, string | [string, string]>> = {};
  for (const id of VIEWER_IDS) {
    const row: Record<string, string | [string, string]> = {};
    for (const t of new Set(targets)) {
      const r = relationText(id, t, lang);
      if (r) row[t] = r[0] === r[1] ? r[0] : r;
    }
    out[id] = row;
  }
  return out;
}

/** relationMap for a person's own sections, as page JSON: the person and `targets`, plus the credits under their
 *  memories (Memories.astro): each teller's words again under "mem:<teller>", minus "one of us three" for nobody.
 *  The person page, the living relative's page and the Strom card all use it, so a credit reads the same in each. */
export function personRelJson(slug: string, targets: (string | null | undefined)[], lang: Lang): string {
  const tellers = (site.memories ?? []).filter((m) => m.people.includes(slug)).map((m) => m.teller.slug).filter((s): s is string => !!s);
  const rel = addMemRel(relationMap([slug, ...targets, ...tellers].filter((s): s is string => !!s), lang), tellers);
  return JSON.stringify(rel).replace(/</g, '\\u003c');
}

/** The memory credits' relation words (lib/memories.ts memoryCredit) under "mem:<teller>", minus "one of us three"
 *  for nobody. `rel` must already hold the tellers themselves (relationMap). */
export function addMemRel(rel: ReturnType<typeof relationMap>, tellers: string[]) {
  for (const x of tellers) for (const v of Object.keys(rel)) {
    const r = rel[v][x];
    if (r && !(v === 'nobody' && ROOTS.includes(x))) rel[v][`mem:${x}`] = r;
  }
  return rel;
}

/** "tři" / "three" for the root siblings; a digit from six up. */
export const rootsWord = (lang: Lang) => {
  // Slovak counts a group with a man in it differently from a group of women only.
  const women = ROOTS.every((r) => who(r)?.sex === 'F');
  const words: Record<number, string> = pick(lang, {
    cs: { 2: 'dva', 3: 'tři', 4: 'čtyři', 5: 'pět' },
    sk: women ? { 2: 'dve', 3: 'tri', 4: 'štyri', 5: 'päť' } : { 2: 'dvaja', 3: 'traja', 4: 'štyria', 5: 'piati' },
    en: { 2: 'two', 3: 'three', 4: 'four', 5: 'five' },
  });
  return words[ROOTS.length] ?? String(ROOTS.length);
};

/** Steps from the viewer to target for "Cesta k tobě": [{slug, label}], viewer first. Empty if not connected. */
export function pathSteps(viewerId: string, target: string, lang: Lang): { slug: string | null; label: string }[] {
  let chain: string[];
  if (viewerId === 'nobody') {
    if (ROOTS.includes(target) || !shared(graph, ROOTS, target)) return [];
    chain = graph.path(ROOTS[ROOTS.length - 1], target);
  } else {
    const v = viewerSlug.get(viewerId);
    if (!v || v === target) return [];
    chain = graph.path(v, target);
  }
  if (chain.length < 2) return [];
  const first = viewerId === 'nobody'
    ? { slug: null, label: ROOTS.length === 1 ? who(ROOTS[0])?.called ?? '' : `${pick(lang, { cs: 'vy', sk: 'vy', en: 'you' })} ${rootsWord(lang)}` }
    : { slug: chain[0], label: who(chain[0])?.called ?? '' };
  return [first, ...chain.slice(1).map((s) => ({ slug: s, label: `${relationText(viewerId, s, lang)?.[0] ?? ''} ${who(s)?.called ?? ''}`.trim() }))];
}

/* ------------------------------------------------------------------ shared by the person page and the Strom card */
/** Partners (spouse and every marriage partner in the tree), children (line and today's), line children. */
export function familySlugs(p: Person) {
  const spouses = [...new Set([p.spouse, ...p.events.filter((e) => e.type === 'marriage').map((e) => e.partner?.slug)]
    .filter((s): s is string => !!s && !!who(s)))];
  const kids = [...new Set([...p.children, ...p.today.map((x) => x.s)])].filter((s) => who(s));
  const lineKids = p.children.filter((s) => who(s));
  return { spouses, kids, lineKids };
}

/** Every register entry the person's sections can open in the record drawer (one <template> each). */
export function templateRecords(p: Person, withSides = true): RecordEntry[] {
  const own = portraitOf(p.slug) ? null : ownRecord(p);
  const keys = new Set<string>([
    ...recordsOf(p).map((r) => r.key), ...p.events.map((e) => e.record).filter((k): k is string => !!k),
    ...(withSides ? p.side.flatMap((s) => s.records ?? []) : []), ...(own ? [own.key] : []),
  ]);
  return [...keys].map((k) => records.get(k)).filter((r): r is RecordEntry => !!r);
}
