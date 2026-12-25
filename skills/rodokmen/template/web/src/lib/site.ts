// The export snapshot (src/data/site.json, made by `npm run data`), typed for the fields the new site reads.
// Rule: read only the structured schemaVersion 2 fields; never parse fact strings, `y`,
// or "{244}" references. Add a field to these types when a page starts using it.
import raw from '../data/site.json';
import type { DateValue, LifeEst } from './dates';
import type { LifeEventRule } from './lived-core';
import type { Sex } from './relations.ts';

export interface Viewer {
  id: string;
  slug: string;
  kind: 'a' | 'l';             // a = in the ancestor tree, l = living relative outside it
  given: string;
  knownAs?: string;
  sex: Sex;
  minor: boolean;
  anchors: { k: number; depth: number }[];
  partnerOf?: string;
}

export type EventType = 'birth' | 'baptism' | 'marriage' | 'death' | 'burial' | 'residence' | 'origin' | 'occupation' | 'other';
export interface LifeEvent {
  type: EventType;
  date?: DateValue;
  years?: number[];
  yearsApprox?: boolean;
  place?: string;
  placeName?: string;
  placeUncertain?: boolean;
  house?: number;
  partner?: { name: string; slug?: string; uncertain?: boolean };
  nth?: number;
  text: string;
  notes?: string[];
  sourceKind?: 'family' | 'grave';
  record?: string;
}
export interface Doc { img: string; caption?: string; people?: string[]; houses?: string[]; id?: string; added?: string }   // houses: house ids (domy.json)
export interface Side { name: string; text: string; records?: string[] }
export interface ContextText { text: string; sources: { label: string; url?: string }[] }

export interface Person {
  k: number;
  also?: { k: number }[];   // the same ancestor at other Kekulé numbers (SAME)
  slug: string;
  name: string;
  st: 'doc' | 'prob' | 'fam' | 'mh';
  gen: number;
  sex: Sex;
  line: number | null;
  note?: string;
  records: string[];
  father: string | null;
  mother: string | null;
  fatherUnknown: boolean;
  motherUnknown: boolean;
  spouse: string | null;
  children: string[];
  today: { k: string; s: string }[];
  side: Side[];
  docs: Doc[];
  given: string;
  surname: string | null;
  knownAs?: string;
  nameNote?: string;
  nameUncertain: boolean;
  role: 'self' | 'ancestor';
  living: boolean;
  events: LifeEvent[];
  birth?: { date: DateValue; place?: string; house?: number; record?: string };
  death?: { date: DateValue; place?: string; house?: number; record?: string; note?: string };
  lifeEst?: LifeEst;
  attested?: { y: number; kind: string; record?: string }[];
  added?: string;              // "YYYY-MM-DD": the day it first appeared in git (tools/export_pridano.py)
}

export interface Living {
  id: string;
  slug: string;
  name: string;
  minor: boolean;
  sex: Sex;
  years: string;
  docs?: Doc[];
  parents: { k: string; s: string }[];
  spouse: { k: string; s: string } | null;
  children: { k: string; s: string }[];
  siblings: { k: string; s: string }[];
  given: string;
  surname: string | null;
  birthSurname?: string;
  added?: string;
  died?: boolean;               // a late partner of an ancestor with a page of his own (osoby.py PARTNERI)
  text?: string;                // that partner's short life story (Czech); blank lines part paragraphs
  // that partner's facts as an ancestor's (osoby.py PARTNERI `f`): Životní cesta and "dožil se"
  events?: LifeEvent[];
  birth?: Person['birth'];
  death?: Person['death'];
  eras?: false;                 // lived away from the tree's villages: no "Žil v době" and no history rows
}

/** Baptism, marriage, death, land book, census, index, other source (KINDS in tools/export_web.py). */
export const RECORD_KINDS = ['N', 'O', 'Z', 'G', 'S', 'I', 'J'] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];
/** Only baptisms, marriages and deaths are events of a life; the rest only mentions a person. */
export const isLifeRecord = (kind: string) => kind === 'N' || kind === 'O' || kind === 'Z';

export interface RecordEntry {
  key: string;
  kind: RecordKind;     // G = land book (gruntovní kniha), source.folio and source.read
  title: string;
  summary?: string;
  cs?: string;
  orig?: string;
  img: boolean;
  full: boolean;
  boxes: [number, number, number, number][];
  people: string[];
  lines?: number[];
  y?: number;
  when?: DateValue;
  place?: string;
  vdesc?: string;
  source?: { archive?: string; fond?: string; portal?: string; volume?: string; sign?: string; inv?: string; book?: string;
    parish?: string; frame?: number | string; url?: string; folio?: string; read?: 'sken' | 'opis' };
  added?: string;
}

export interface Surname {
  id: string; jmeno: string; vyznam?: string; place?: string; region?: string; obec?: string; typ?: string;
  dnes?: string; zajimavost?: string; pozor?: string; text?: string;
  nejstarsi?: { text?: string; slug?: string };
}

export interface TimelineEvent {
  typ: string; nadpis: string; text: string; people?: string[]; date?: DateValue; d?: string; zdroj?: string;
  // "kus" cards (a period source): the quote as printed, its language when not Czech, a plain retelling, a clipping.
  citat?: string; citat_jazyk?: string; dnes?: string; obrazek?: string; obrazek_popis?: string;
  added?: string;
}

/** A correction to a person between two days (tools/export_pridano.py): the name, or how well it is proved. */
/** A family memory (data/vzpominky.json): who told it, when, and the people whose pages show it. */
export interface Memory { id: string; people: string[]; houses?: string[]; text: string; verbatim: boolean; teller: { slug?: string; name?: string }; told: string; fact?: string; added?: string }
export interface Change { date: string; slug: string; field: 'name' | 'status'; from: string; to: string }

export interface Site {
  schemaVersion: number;
  stats: { ancestors: number; documented: number; records: number; generations: number };
  viewers: Viewer[];
  siblings: { ref: { k: string; s: string } }[];
  people: Record<string, Person>;
  living: Record<string, Living>;
  relationWords?: { viewer: string; target: string; cs: string; sk?: string; en: string }[];   // osoby.py OSLOVENI
  records: RecordEntry[];
  lines: Record<string, { k: number; slug: string; name: string; desc?: string; root?: string }>;
  places: { slug: string; name: string }[];
  zajimavosti: { id: string; title: string; year?: number; yearTo?: number; text: string; people: string[] }[];
  docs: Doc[];
  issues: { id: string; title: string; text: string; people?: string[] }[];
  hypotheses?: { line?: number; title: string; text: string }[];
  timeline: { eras: { id: string; name: string; from: number; to: number }[]; events: TimelineEvent[] };
  houses: { domy: { id: string; obec: string; cp: number; stav_text?: string; place?: string; added?: string;
    lidi: { slug?: string; text: string }[];
    majitele?: { zdroj?: string; rada: { rok: number | string; kdo: string; jak?: string; sken?: string }[] } }[] };   // owners, oldest first
  memories?: Memory[];
  // data/kontext.json: a village's background (place pages) and what an occupation meant (person summary)
  context?: {
    places: Record<string, ContextText>;
    jobs: (ContextText & { id: string; term: string; re: string; skip?: string })[];
    events?: LifeEventRule[];   // big events a life went through (lib/lived-core.ts matches them)
  };
  changes?: Change[];
  novinky?: Record<string, { cs?: string; sk?: string; en?: string }>;   // data/novinky.json: one note per day, optional
  names: {
    nadpis?: string; uvod?: string[]; jak_cist?: string; zdroje?: string[];
    regiony: { id: string; nazev: string; podtitul?: string; obce?: string[]; facety?: { titulek: string; text: string }[] }[];
    prijmeni: Surname[];
    slovnik?: { titulek?: string; uvod?: string; slova: [string, string][]; hypoteza?: string };
  };
  config: {
    nazev?: string;
    obrazek_uvod?: string;
    obrazek_uvod_tady?: [number, number, number, number];   // red box "Tady" on that picture: x0, y0, x1, y1 as fractions
    hosting?: 'cloudflare' | 'netlify' | 'server' | 'apache';
    // Map regions (Místa): names of the home region B and a second region D, and per village slug its region,
    // label offset in px and a short name. Villages not listed: region X ("other places"), label to the right.
    mapa?: { kraje?: { B?: string; D?: string; B_v?: string };
      obce?: Record<string, { kraj?: 'B' | 'D' | 'X'; popisek?: [number, number]; kratce?: string }> };   // where the site runs; Doplnit needs Cloudflare   // key in doby.json "obrazky" for the Home hero picture
    uvod?: { nadpis?: string; odstavce?: string[]; foto?: string; foto_popis?: string };
    pribeh?: { rod?: number };
    zajimavosti_na_uvodu?: { nadpis: string; text: string }[];
  };
}

export const site = raw as unknown as Site;

// Optional data files (casova_osa.json, domy.json, koreny.json, kontext.json, vzpominky.json) may be missing in a
// young project: the export then leaves their keys out and the pages show nothing for them.
site.timeline ??= { eras: [], events: [] };
site.houses ??= { domy: [] } as unknown as Site['houses'];
site.names ??= { nadpis: '', uvod: [], jak_cist: '', zdroje: [], regiony: [], prijmeni: [] } as unknown as Site['names'];
site.memories ??= [];
site.context ??= { places: {}, jobs: [], events: [] } as unknown as Site['context'];
site.changes ??= [];
site.novinky ??= {};

/** Doplnit (the family inbox) and the family link need the Cloudflare gate; other hosts hide them. */
/** Site name: web.json "nazev" ("Rodokmen Novákových"), else a neutral default. Same in both languages. */
export const SITE_NAME = site.config.nazev || 'Příběh naší rodiny';

export const DOPLNIT = (site.config.hosting ?? 'cloudflare') === 'cloudflare';

if (!(site.schemaVersion >= 2)) {
  // `npm run data` checks the same; this guards a stale dev server.
  throw new Error(`src/data/site.json has schemaVersion ${site.schemaVersion}; run \`npm run data\` (needs 2 or higher).`);
}
