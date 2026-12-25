// "Životní cesta": the export's events[] turned into readable rows (date in words | sentence | source), plus at
// most three grey markers from history ("1914: začala válka, bylo mu 33").
// Sentences are HTML (escaped), because partner names are links.
import { site, type LifeEvent, type RecordEntry } from './site';
import { dateWords, listWords, type DateValue } from './dates';
import { cap, esc, plainHtml, unsureHtml } from './plain';
import { inPlace, placeName } from './places';
import { link } from './links';
import { records, who, type Life } from './people';
import { eventIn } from './translations';
import { pick, type Lang } from '../i18n';
import { tradeSk } from '../i18n/trades.ts';

export type SourceKind = 'doc' | 'prob' | 'mh' | 'land' | 'fam' | 'grave' | 'est';
export interface Row {
  kind: LifeEvent['type'] | 'era';
  date: string;            // words, may be empty
  approx: boolean;         // italic date
  uncertain: boolean;      // "?" after the date: hard to read
  main: string;            // HTML
  sub: string;             // HTML, may be empty
  textLang?: 'cs';         // set on non-Czech pages when the sentence is Czech data text
  source: { kind: SourceKind; record?: RecordEntry; note?: string } | null;
  year: number | null;
}

const ORD_CS = ['', 'první', 'druhý', 'třetí', 'čtvrtý'];
const ORD_SK = ['', 'prvý', 'druhý', 'tretí', 'štvrtý'];
const ORD_EN = ['', 'first', 'second', 'third', 'fourth'];
const YEARS_SK: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'rok', few: 'roky' };
const NBSP = String.fromCharCode(0xa0);

function where(e: LifeEvent, lang: Lang): string {
  const name = placeName(e.place, e.placeName);
  if (!name) return '';
  const house = e.house ? pick(lang, { cs: `, dům č.${NBSP}${e.house}`, sk: `, dom č.${NBSP}${e.house}`, en: `, house no.${NBSP}${e.house}` }) : '';
  const place = esc(inPlace(name, lang));
  return ` ${e.placeUncertain ? unsureHtml(place, lang) : place}${house}`;
}

function partnerHtml(e: LifeEvent, lang: Lang): string {
  if (!e.partner) return '';
  const w = e.partner.slug ? who(e.partner.slug) : null;
  const unsure = e.partner.uncertain;
  if (!w) return unsure ? unsureHtml(esc(e.partner.name), lang) : esc(e.partner.name);
  const tip = unsure ? ` title="${pick(lang, { cs: 'nejisté čtení', sk: 'neisté čítanie', en: 'hard to read' })}"` : '';
  return `<a class="plink${unsure ? ' is-unsure' : ''}" href="${link.person(lang, w.slug)}"${tip}><span data-vt="person-name">${esc(w.name)}</span></a>`;
}

/** An occupation in the page's language, as HTML; `cz` when it had to stay Czech. */
export function jobIn(e: LifeEvent, lang: Lang): { html: string; cz: boolean } {
  const place = placeName(e.place, e.placeName);
  const sk = lang === 'sk' ? tradeSk(e.text, inPlace(place, lang), place) : null;
  return sk ? { html: esc(sk), cz: false } : { html: plainHtml(e.text, lang), cz: lang !== 'cs' };
}

function sentence(p: Life, e: LifeEvent, lang: Lang): { main: string; sub: string; czechText: boolean } {
  const f = p.sex === 'F';
  const notes = (e.notes ?? []).map((n) => plainHtml(n, lang)).join('; ');
  const said = (cs: string, sk: string, en: string) => ({ main: pick(lang, { cs, sk, en }) + where(e, lang), sub: notes, czechText: false });
  switch (e.type) {
    case 'birth': return said(f ? 'Narodila se' : 'Narodil se', f ? 'Narodila sa' : 'Narodil sa', 'Born');
    case 'baptism': return said(f ? 'Pokřtěna' : 'Pokřtěn', f ? 'Pokrstená' : 'Pokrstený', 'Baptised');
    case 'death': return said(f ? 'Zemřela' : 'Zemřel', f ? 'Zomrela' : 'Zomrel', 'Died');
    case 'burial': return said(f ? 'Pohřbena' : 'Pohřben', f ? 'Pochovaná' : 'Pochovaný', 'Buried');
    case 'marriage': {
      const nth = e.nth && e.nth <= 4 ? pick(lang, { cs: `${ORD_CS[e.nth]} sňatek`, sk: `${ORD_SK[e.nth]} sobáš`, en: `${ORD_EN[e.nth]} marriage` }) : '';
      const head = pick(lang, { cs: 'Svatba', sk: 'Sobáš', en: 'Married' }) + where(e, lang) + (nth ? ` (${nth})` : '');
      const label = pick(lang, { cs: f ? 'Manžel' : 'Manželka', sk: f ? 'Manžel' : 'Manželka', en: f ? 'Husband' : 'Wife' });
      const partner = partnerHtml(e, lang);
      return { main: head, sub: [partner ? `${label}: ${partner}` : '', notes].filter(Boolean).join(' · '), czechText: false };
    }
    case 'occupation': {
      const job = jobIn(e, lang);
      const text = job.cz ? `<span lang="cs">${job.html}</span>` : job.html;
      const main = pick(lang, { cs: cap(text), sk: `Povolanie: ${text}`, en: `Occupation: ${text}` });
      return { main, sub: notes, czechText: false };
    }
    default:
      return { main: cap(plainHtml(e.text, lang)), sub: notes, czechText: lang !== 'cs' };
  }
}

const TREE = /FamilySearch|MyHeritage|cizí(?:ho)? (?:strom|rodokmen)/i;
const LAND = /gruntovn\w* knih|pozemkov\w* knih|\bG \d+ fol/i;
/** The land-book entry a fact cites ("gruntovní kniha G 594 fol. 97"), when the person cites one with that folio. */
function landRecord(p: Life, text: string): RecordEntry | undefined {
  const fol = text.match(/fol\.\s*(\d+)/)?.[1];
  if (!fol) return undefined;
  return p.records.map((k) => records.get(k)).find((r): r is RecordEntry => !!r && r.kind === 'G'
    && !!(r.source?.folio ?? '').match(/\d+/g)?.includes(fol));
}
const rawOf = (e: LifeEvent) => (e as LifeEvent & { raw?: string }).raw ?? '';
const ownEventRecords = (p: Life) => new Set(p.events.map((e) => e.record).filter(Boolean));

/** A record the data ties to an event that has no `record` of its own, only when exactly one fits:
 *  a "před 1866" death named by a marriage of that year ("po zemřelém"), a marginal note "u křtu" or "u sňatku 1903",
 *  an occupation read from the one record of that year. Several candidates or none: no link. */
function impliedRecord(p: Life, e: LifeEvent, lang: Lang): { record: RecordEntry; note?: string } | null {
  const mine = p.records.map((k) => records.get(k)).filter((r): r is RecordEntry => !!r);
  const yearOf = (r: RecordEntry) => r.when?.y ?? r.y;
  const one = (list: RecordEntry[]) => (list.length === 1 ? list[0] : null);
  const raw = rawOf(e);
  const own = ownEventRecords(p);
  if (e.date?.q === 'before' && e.type === 'death') {
    const r = one(mine.filter((x) => x.kind === 'O' && yearOf(x) === e.date!.y && !own.has(x.key)));
    if (!r) return null;
    const note = pick(lang, {
      cs: `Ve sňatku z roku ${yearOf(r)} je ${p.sex === 'F' ? 'uvedena jako zemřelá' : 'uveden jako zemřelý'}.`,
      sk: `Pri sobáši z roku ${yearOf(r)} je ${p.sex === 'F' ? 'uvedená ako zomrelá' : 'uvedený ako zomrelý'}.`,
      en: `The marriage of ${yearOf(r)} names ${p.sex === 'F' ? 'her' : 'him'} as already dead.`,
    });
    return { record: r, note };
  }
  if (/poznámk\w*[^)]*\b(?:křtu|křtě)/.test(raw)) {
    const b = p.events.find((x) => (x.type === 'birth' || x.type === 'baptism') && x.record)?.record;
    const r = b ? records.get(b) : undefined;
    return r ? { record: r } : null;
  }
  const m = raw.match(/poznámk\w* u sňatku (\d{4})/);
  if (m) {
    const r = one(mine.filter((x) => x.kind === 'O' && yearOf(x) === Number(m[1])));
    return r ? { record: r } : null;
  }
  if (e.type === 'occupation' && e.years?.length) {
    const r = one(mine.filter((x) => e.years!.includes(yearOf(x) ?? -1)));
    return r ? { record: r } : null;
  }
  return null;
}

function sourceOf(p: Life, e: LifeEvent, lang: Lang): Row['source'] {
  // A register entry on a probable person fits, but we do not know for sure that it is about him or her.
  const probNote = pick(lang, {
    cs: `Zápis sedí, ale jistě nevíme, že je o ${p.sex === 'F' ? 'ní' : 'něm'}.`,
    sk: `Zápis sedí, ale s istotou nevieme, že je o ${p.sex === 'F' ? 'nej' : 'ňom'}.`,
    en: 'The entry fits, but we are not sure it is about this person.',
  });
  const withRecord = (record: RecordEntry, note?: string): Row['source'] => p.st === 'prob'
    ? { kind: 'prob', record, note: [note, probNote].filter(Boolean).join(' ') }
    : { kind: 'doc', record, note };
  const rec = e.record ? records.get(e.record) : undefined;
  if (rec) return withRecord(rec);
  const text = [rawOf(e), ...(e.notes ?? [])].join(' ');
  if (TREE.test(text) || p.st === 'mh') return { kind: 'mh' };
  if (LAND.test(text)) {
    const record = landRecord(p, text);
    return record ? { kind: 'land', record } : { kind: 'land' };
  }
  const implied = impliedRecord(p, e, lang);
  if (implied) return withRecord(implied.record, implied.note);
  if (e.sourceKind === 'grave') return { kind: 'grave' };
  if (e.sourceKind === 'family') return { kind: 'fam' };
  const q = e.date?.q;
  if (q && q !== 'exact') {
    const note = q === 'range'
      ? pick(lang, {
        cs: 'Víme jen, že to bylo mezi těmito roky: v prvním ještě žil(a), v druhém už ne.',
        sk: 'Vieme len, že to bolo medzi týmito rokmi: v prvom ešte žil(a), v druhom už nie.',
        en: 'We only know it happened between these years.',
      })
      : undefined;
    return { kind: 'est', note };
  }
  if (p.st === 'fam') return { kind: 'fam' };
  return null;
}

function dateOf(e: LifeEvent, lang: Lang): { text: string; approx: boolean; year: number | null } {
  if (e.date) return { text: dateWords(e.date, lang), approx: !!e.date.q && e.date.q !== 'exact', year: e.date.y };
  if (e.years?.length) {
    const ys = listWords(e.years, lang);
    return { text: e.yearsApprox ? pick(lang, { cs: `kolem ${ys}`, sk: `okolo ${ys}`, en: `around ${ys}` }) : ys, approx: !!e.yearsApprox, year: e.years[0] };
  }
  return { text: '', approx: false, year: null };
}

export function lifeRows(p: Life, lang: Lang): Row[] {
  const rows: Row[] = p.events.map((e) => {
    const d = dateOf(e, lang);
    const s = sentence(p, e, lang);
    return {
      kind: e.type, date: d.text, approx: d.approx, uncertain: !!e.date?.uncertain, main: s.main, sub: s.sub,
      textLang: s.czechText ? 'cs' : undefined, source: sourceOf(p, e, lang), year: d.year,
    };
  });
  // Dated rows in time order; undated ones (an occupation without a year) keep their place after them.
  const dated = rows.filter((r) => r.year !== null).sort((a, b) => a.year! - b.year!);
  const undated = rows.filter((r) => r.year === null);
  const eras = p.eras === false ? [] : eraRows(p, lang);   // PARTNERI with doby=False: the villages' history is not theirs
  return [...[...dated, ...eras].sort((a, b) => a.year! - b.year!), ...undated];
}

/** The years a life covers, for history around it: birth (or an approximate estimate) to death (or the estimate,
 *  or 70 years when nothing is known). Null without any start. */
export function lifeSpan(p: Life): { from: number; to: number } | null {
  const from = p.birth?.date?.y ?? (p.lifeEst?.fromQ === 'approx' ? p.lifeEst.from : null);
  if (!from) return null;
  const to = p.death?.date.y ?? (p.lifeEst?.to && p.lifeEst.toQ !== 'living' ? p.lifeEst.to : from + 70);
  return { from, to };
}

/** Up to three moments of history inside the lifespan, with the person's age then. */
function eraRows(p: Life, lang: Lang): Row[] {
  const b: DateValue | undefined = p.birth?.date;
  const span = lifeSpan(p);
  if (!span) return [];
  const { from, to } = span;
  const approxAge = !b || (!!b.q && b.q !== 'exact');
  // Relevant history only: events that name a village of this life (by stem, "Holic" matches every case of
  // Holice), or the big turns everyone lived through.
  const stems = [...new Set(p.events.map((e) => placeName(e.place, e.placeName)).filter(Boolean))]
    .map((n) => n.slice(0, Math.max(4, n.length - 2)));
  const BIG = /válk|republik|robot|patent|cholera|okupac|protektor|osvoboz|monarchi|únor|kolektiv/i;
  // A card that names a village in its title ("Válka v Holicích") belongs only to a life that touched that village.
  const VILLAGE = /\bve? ([A-ZÁ-Ž][\p{L}-]+)/u;
  const events = site.timeline.events.filter((e) => {
    if (!(e.typ === 'dejiny' && e.date && e.date.y > from && e.date.y < to)) return false;
    const village = e.nadpis.match(VILLAGE)?.[1];
    if (village) return stems.some((s) => village.includes(s));
    return BIG.test(e.nadpis) || stems.some((s) => (e.nadpis + ' ' + e.text).includes(s));
  });
  if (!events.length) return [];
  const chosen = events.length <= 3 ? events : [events[0], events[Math.floor(events.length / 2)], events[events.length - 1]];
  const f = p.sex === 'F';
  return chosen.map((e) => {
    const y = e.date!.y;
    const l = eventIn(e, lang);
    const age = y - from;
    const ageText = pick(lang, {
      cs: `${f ? 'bylo jí' : 'bylo mu'} ${approxAge ? 'asi ' : ''}${age}`,
      sk: `${f ? 'mala' : 'mal'} ${approxAge ? 'asi ' : ''}${age}${NBSP}${YEARS_SK[new Intl.PluralRules('sk').select(age)] ?? 'rokov'}`,
      en: `${f ? 'she' : 'he'} was ${approxAge ? 'about ' : ''}${age}`,
    });
    return {
      kind: 'era', date: String(y), approx: false, uncertain: false,
      main: `<a href="${link.era(lang, e.date)}"${l.cz ? ' lang="cs"' : ''}>${esc(l.nadpis)}</a>, ${ageText}`, sub: '',
      source: null, year: y,
    } satisfies Row;
  });
}
