// Archiv data: the records index with its facets and the "Pásek
// zápisů" year strip, photos and documents, and the coverage grid "Kolik předků známe" (decision 7: only here).
import { familyText } from './clean';
import { site, type Person, type RecordEntry } from './site';
import { records, who } from './people';

/* ------------------------------------------------------------------ records index */
export interface RecRow { r: RecordEntry; y: number | null; lines: number[]; people: string[]; century: number | null }

export const REC_ROWS: RecRow[] = site.records.map((r) => {
  const people = r.people.filter((s) => who(s));
  const y = r.when?.y ?? r.y ?? null;
  const lines = [...new Set([...(r.lines ?? []), ...people.map((s) => who(s)!.line).filter((k): k is number => !!k)])].sort();
  return { r, y, lines, people, century: y ? Math.floor(y / 100) + 1 : null };
}).sort((a, b) => (a.y ?? 9999) - (b.y ?? 9999) || a.r.key.localeCompare(b.r.key));

/** The year strip: one mark per record, stacked by year; x in a 1000-wide box. */
export function yearStrip(rows: RecRow[]) {
  const ys = rows.map((x) => x.y).filter((y): y is number => !!y);
  const y0 = Math.floor(Math.min(...ys) / 10) * 10, y1 = Math.ceil((Math.max(...ys) + 1) / 10) * 10;
  const W = 1000, pad = 6, step = 7;
  const x = (y: number) => pad + ((y - y0) / (y1 - y0)) * (W - 2 * pad);
  const stack = new Map<number, number>();
  const marks = rows.filter((r) => r.y).map((r) => {
    const n = stack.get(r.y!) ?? 0;
    stack.set(r.y!, n + 1);
    return { key: r.r.key, kind: r.r.kind, y: r.y!, x: x(r.y!), level: n, line: r.lines[0] ?? 0 };
  });
  const H = 22 + step * Math.max(...stack.values(), 1);
  const ticks: number[] = [];
  for (let t = Math.ceil(y0 / 50) * 50; t <= y1; t += 50) ticks.push(t);
  return { W, H, y0, y1, step, pad: pad / W, marks, ticks: ticks.map((t) => ({ t, x: x(t) })) };
}

/* ------------------------------------------------------------------ photos and documents */
/** Every photo and document, with the people it shows (living relatives included since 2026-11-11). */
export const PHOTOS = (() => {
  const out: { img: string; caption: string; people: string[]; kind: 'foto' | 'doc'; added?: string }[] = [];
  const all = [...site.docs, ...Object.values(site.people).flatMap((p) => p.docs.map((d) => ({ ...d, people: d.people ?? [p.slug] }))),
    ...Object.values(site.living).flatMap((l) => (l.docs ?? []).map((d) => ({ ...d, people: d.people ?? [l.slug] })))];
  // The same image can come from several lists; the first with people named wins (living relatives' photos carry
  // no people in site.docs, only in their own docs list).
  const byImg = new Map<string, (typeof out)[number]>();
  for (const d of all) {
    const people = (d.people ?? []).filter((s) => who(s));
    const had = byImg.get(d.img);
    if (had) { if (!had.people.length && people.length) had.people = people; continue; }
    const item = { img: d.img, caption: familyText(d.caption), people, kind: (d.img.startsWith('foto_') ? 'foto' : 'doc') as 'foto' | 'doc', added: d.added };
    byImg.set(d.img, item); out.push(item);
  }
  return out;
})();

/* ------------------------------------------------------------------ coverage grid */
const byK = new Map<number, Person>(Object.values(site.people).filter((p) => p.k).map((p) => [p.k, p]));
export const GENS = [1, 2, 3, 4, 5, 6, 7, 8];
export type Cell = { s: 'k' | 'p' | 'u' | 'c'; slug?: string; tree?: string; k: number };

/** One square: known, probable, still searched, or closed (the record names no father / mother). */
function stateOf(k: number): Cell {
  const p = byK.get(k);
  if (p) return { s: p.st === 'prob' || p.st === 'mh' ? 'p' : 'k', slug: p.slug, k };
  let x = k;
  while (x > 1 && !byK.get(x >> 1)) x >>= 1;
  const c = byK.get(x >> 1);
  if (c && (x % 2 === 0 ? c.fatherUnknown : c.motherUnknown)) return { s: 'c', k };
  return { s: 'u', tree: c && x === k ? c.slug : undefined, k };
}

/** The grid as cells of one CSS grid: rows = the 8 lines (Kekulé 8..15, father's side first), columns =
 *  generations 1 to 8. Parents and grandparents sit above the split into lines, so their cells span 4 or 2 rows;
 *  from the great-grandparents on, each line has its own cell of 1, 2, 4 … 32 squares. */
export function coverage() {
  const lines = Object.values(site.lines).sort((a, b) => a.k - b.k);
  const totals = Object.fromEntries(GENS.map((g) => [g, 0])) as Record<number, number>;
  const cells: { g: number; row: number; span: number; n: number; known: number; sq: Cell[]; line?: (typeof lines)[number] }[] = [];
  for (const g of GENS) {
    if (g < 3) {
      const n = 2 ** g, span = 8 / n;
      for (let i = 0; i < n; i++) {
        const sq = [stateOf(n + i)];
        const known = sq.filter((c) => c.s === 'k' || c.s === 'p').length;
        totals[g] += known;
        cells.push({ g, row: i * span, span, n: 1, known, sq });
      }
    } else {
      lines.forEach((ln, r) => {
        const n = 2 ** (g - 3), from = ln.k * n;
        const sq = Array.from({ length: n }, (_, i) => stateOf(from + i));
        const known = sq.filter((c) => c.s === 'k' || c.s === 'p').length;
        totals[g] += known;
        cells.push({ g, row: r, span: 1, n, known, sq, line: ln });
      });
    }
  }
  return { lines, cells, totals };
}

export const recordOf = (key: string) => records.get(key);
