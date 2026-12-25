// Ancestor fan and ladder: geometry, label fitting, colours and markup, shared by the build (first paint, no JS)
// and the browser island (src/scripts/strom.ts). Pure TypeScript, no DOM, no D3: the arc path is ten lines.
//
// Kekulé numbers: 1 = the three siblings, 2k = father of k, 2k + 1 = mother. Generation g = floor(log2 k).
// Angles run over the half circle, father's side left: a = -PI/2 + PI * t, t in [0, 1]; 0 is straight up.

import { openPageHtml } from './open-page.ts';
import type { Lang } from '../i18n/langs.ts';

export type Status = 'doc' | 'prob' | 'fam' | 'mh';
export interface FanPerson {
  k: number; slug: string; given: string; surname: string; sex: 'M' | 'F'; st: Status;
  line: number | null; yrs: string; fu?: 1; mu?: 1; liv?: 1;
}
export interface FanData {
  lang: Lang;
  people: FanPerson[];
  also?: [number, number][];             // repeated ancestors: [second number, main number] (repeats.ts)
  lines: { k: number; name: string; root: string | null }[];
  words: string[];                       // relationship words, indexed by rel[viewer][i]
  rel: Record<string, number[]>;         // viewer id -> word index per people[i] (-1: nothing to say)
  me?: Record<string, number>;           // viewer id -> the k whose ancestors are exactly theirs (self, or a sibling)
  self?: Record<string, number>;         // viewer id -> their own k, when they are in the fan
  urls: { person: string; tree: string; card: string };
  s: Record<string, string>;             // UI strings, {name} filled here
  genUp: string[];                       // "O 4 generace výš" by n
  more: string[];                        // "a dál 3 generace" by n
}
export interface Frame { k: number; gf: number; fx0: number; fw: number; D: number; R: number; root: boolean; hub: number; rings: [number, number][]; outer: number }
export interface Geo { a0: number; a1: number; r0: number; r1: number }
export type Item =
  | { key: string; k: number; rel: number; kind: 'known'; p: FanPerson }
  | { key: string; k: number; rel: number; kind: 'unknown' | 'closed'; child: FanPerson; father: boolean };

const PI = Math.PI;
export const genOf = (k: number) => 31 - Math.clz32(k);
export const lineOfK = (k: number) => { const g = genOf(k); return g >= 3 ? k >> (g - 3) : null; };
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const f2 = (n: number) => (Math.round(n * 100) / 100).toString();

/** Annular sector (or pie slice when r0 is 0); empty when it has no area. Same convention as d3.arc. */
export function arcPath(r0: number, r1: number, a0: number, a1: number): string {
  if (a1 - a0 < 1e-6 || r1 - r0 < 1e-6) return '';
  const p = (r: number, a: number) => `${f2(r * Math.sin(a))},${f2(-r * Math.cos(a))}`;
  const large = a1 - a0 > PI ? 1 : 0;
  const outer = `A${f2(r1)},${f2(r1)} 0 ${large} 1 ${p(r1, a1)}`;
  if (r0 < 0.5) return `M0,0L${p(r1, a0)}${outer}Z`;
  return `M${p(r1, a0)}${outer}L${p(r0, a1)}A${f2(r0)},${f2(r0)} 0 ${large} 0 ${p(r0, a0)}Z`;
}
export const polar = (r: number, a: number): [number, number] => [r * Math.sin(a), -r * Math.cos(a)];

/* ---------- label widths: Source Sans 3, advance per 1 px of font size, measured in Chrome (2026-11-10).
   The build has no fonts or canvas, so both sides measure with this table and get the same labels. Summing
   advances ignores kerning and runs about 1 % wide, the safe side. Unknown characters count as 0.55.
   To re-measure (new font or weight): on any page of the site, in the browser console, for each weight run
   `c = document.createElement('canvas').getContext('2d'); c.font = '600 100px ' + getComputedStyle(document.documentElement)
   .getPropertyValue('--font-sans'); [...CH].map((ch) => Math.round(c.measureText(ch).width) / 100).join(',')` (CH as below). */
const CH = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZáčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽäöüëÄÖÜôľĺŕ0123456789 .,-–()/?'’ ×ł";
const W600 = '0.52,0.56,0.46,0.56,0.51,0.32,0.52,0.56,0.26,0.26,0.52,0.27,0.84,0.56,0.55,0.56,0.56,0.37,0.43,0.36,0.56,0.5,0.75,0.48,0.5,0.44,0.56,0.6,0.58,0.63,0.54,0.51,0.63,0.66,0.28,0.49,0.6,0.5,0.75,0.66,0.67,0.58,0.67,0.59,0.55,0.55,0.66,0.54,0.8,0.54,0.5,0.54,0.52,0.46,0.56,0.51,0.51,0.26,0.56,0.55,0.37,0.43,0.36,0.56,0.56,0.5,0.44,0.56,0.58,0.63,0.54,0.54,0.28,0.66,0.67,0.59,0.55,0.55,0.66,0.66,0.5,0.54,0.52,0.55,0.56,0.51,0.56,0.67,0.66,0.55,0.29,0.27,0.37,0.51,0.51,0.51,0.51,0.51,0.51,0.51,0.51,0.51,0.51,0.2,0.28,0.28,0.32,0.48,0.32,0.32,0.34,0.44,0.28,0.28,0.2,0.51,0.33';
const W400 = '0.5,0.55,0.46,0.56,0.5,0.29,0.5,0.54,0.25,0.25,0.5,0.26,0.83,0.55,0.54,0.56,0.56,0.35,0.42,0.34,0.54,0.47,0.72,0.45,0.47,0.43,0.54,0.59,0.57,0.62,0.53,0.49,0.62,0.65,0.26,0.48,0.58,0.49,0.73,0.65,0.66,0.57,0.66,0.57,0.53,0.54,0.65,0.52,0.79,0.51,0.48,0.54,0.5,0.46,0.56,0.5,0.5,0.25,0.55,0.54,0.35,0.42,0.34,0.54,0.54,0.47,0.43,0.54,0.57,0.62,0.53,0.53,0.26,0.65,0.66,0.57,0.53,0.54,0.65,0.65,0.48,0.54,0.5,0.54,0.54,0.5,0.54,0.66,0.65,0.54,0.27,0.26,0.35,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.2,0.25,0.25,0.31,0.48,0.3,0.3,0.35,0.43,0.25,0.25,0.2,0.5,0.3';
const table = (w: string) => { const v = w.split(',').map(Number); return new Map([...CH].map((c, i) => [c, v[i]])); };
const T600 = table(W600), T400 = table(W400);
export const NAME_PX = 14, YEAR_PX = 14, LH = 16;   // the site's 14 px floor (art review item 8)
export function textW(t: string, cls: 'nm' | 'yr', f = 1) {
  const tb = cls === 'yr' ? T400 : T600, px = (cls === 'yr' ? YEAR_PX : NAME_PX) * f;
  let w = 0;
  for (const c of t.replace('…', '...')) w += tb.get(c === ' ' ? ' ' : c) ?? 0.55;
  return w * px;
}

/* ---------- motion helpers that need no DOM */
export function bezier(str: string, fallback: (t: number) => number) {
  const n = (str.match(/-?[\d.]+/g) || []).map(Number);
  if (n.length !== 4) return fallback;
  const [x1, y1, x2, y2] = n;
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t, sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
    if (Math.abs(sx(t) - x) > 1e-3) { let lo = 0, hi = 1; t = x; for (let i = 0; i < 30; i++) { if (sx(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
    return sy(t);
  };
}

/* ===================================================================================================== */
export function createFan(data: FanData) {
  const byK = new Map(data.people.map((p) => [p.k, p]));
  const bySlug = new Map(data.people.map((p) => [p.slug, p]));
  const index = new Map(data.people.map((p, i) => [p.k, i]));
  const lineByK = new Map(data.lines.map((l) => [l.k, l]));
  for (const [slot, main] of data.also ?? []) {
    const p = byK.get(main);
    if (!p) continue;
    byK.set(slot, { ...p, k: slot, line: lineOfK(slot) });
    index.set(slot, index.get(main)!);
  }
  const s = data.s;
  let viewer = 'nobody';

  const full = (p: FanPerson) => [p.given, p.surname].filter(Boolean).join(' ');
  const rel = (p: FanPerson) => {
    const row = data.rel[viewer] ?? data.rel.nobody;
    const w = row?.[index.get(p.k)!] ?? -1;
    return w >= 0 ? data.words[w] : '';
  };
  const fill = (str: string, vars: Record<string, string>) => str.replace(/\{(\w+)\}/g, (m, n) => vars[n] ?? m);
  const personUrl = (p: FanPerson) => `${data.urls.person}${p.slug}/`;
  const treeUrl = (p: FanPerson | null) => (p && p.k !== 1 ? `${data.urls.tree}?osoba=${p.slug}` : data.urls.tree);
  const ancestors = data.people.filter((p) => p.k > 1);

  /* ---------- colour: 4 hue families x 2 tones from tokens.css (slot = line k - 7) ----------
     --line-N fills, --line-N-on labels on it, --line-N-tint chips. Grandparents mix their two lines (60/40 keeps
     the label >= 4.5:1). Probable people are paler and hatched; odd generations sit 14 % toward the paper so a
     focused line, all one tone, still reads as generations. */
  const mark = (lk: number) => `var(--line-${lk - 7})`;
  const onC = (lk: number) => `var(--line-${lk - 7}-on)`;
  const tint = (lk: number) => `var(--line-${lk - 7}-tint)`;
  const doubtful = (st: Status) => st === 'prob' || st === 'mh';
  function markFor(k: number) {
    const g = genOf(k);
    if (g >= 3) return mark(lineOfK(k)!);
    if (g === 2) return `color-mix(in oklab, ${mark(2 * k)} 60%, ${mark(2 * k + 1)})`;
    return 'var(--line-0)';
  }
  function fillFor(k: number, st: Status) {
    if (k === 1) return 'var(--surface)';
    if (doubtful(st)) return `color-mix(in oklab, ${markFor(k)} 42%, var(--paper))`;
    return genOf(k) >= 3 && genOf(k) % 2 ? `color-mix(in oklab, ${markFor(k)} 86%, var(--paper))` : markFor(k);
  }
  function labelColor(k: number, st: Status) {
    if (k === 1 || doubtful(st)) return 'var(--ink)';
    const g = genOf(k);
    if (g >= 3) return onC(lineOfK(k)!);
    if (g === 2) return onC(2 * k);
    return 'var(--line-0-on)';
  }
  const lineColour = (p: FanPerson) => (p.line ? mark(p.line) : markFor(p.k));
  const lineTint = (p: FanPerson) => (p.line ? tint(p.line) : 'var(--sunk)');

  /* ---------- frames and items */
  function depthAbove(k: number, cap: number) {
    let best = 0;
    const walk = (x: number, d: number) => { if (d > best) best = d; if (d >= cap) return; for (const c of [2 * x, 2 * x + 1]) if (byK.has(c)) walk(c, d + 1); };
    walk(k, 0);
    return best;
  }
  /** Overview (k = 1): hub plus 6 rings, fewer in a window too small to name nearly everyone on them. Focus: the person in the hub plus up to 5 generations, or more where the
      tree goes that deep AND every name in the frame still fits at this fan size (lines now reach
      generation 9 and further). Overview depth stops at 6 so every name fits: generation 7 and 8
      slots are 6 to 12 px wide at any screen size. From 6 rings on, the outer two rings are the thickest because
      their names run along the radius; a rim arrow marks where a line goes deeper, and a click shows those
      generations. */
  const FOCUS_MAX = 8;
  const OVERVIEW: Record<number, number[]> = {     // outer edge of each ring; widths tuned to the longest names
    6: [0.245, 0.335, 0.415, 0.565, 0.74, 1], 5: [0.245, 0.355, 0.56, 0.77, 1], 4: [0.32, 0.53, 0.75, 1], 3: [0.46, 0.72, 1],
  };
  function frameOf(k: number, R: number, D: number): Frame {
    const root = k === 1, gf = genOf(k);
    let hub: number, rings: [number, number][];
    if (root) {
      hub = 0.12;
      const o = OVERVIEW[D];
      rings = o.map((x, i) => [i ? o[i - 1] : hub, x]);
    } else if (D <= 5) {
      hub = 0.16;
      const th = Math.min((1 - hub) / D, 0.21);
      rings = Array.from({ length: D }, (_, i) => [hub + th * i, hub + th * (i + 1)] as [number, number]);
    } else {
      hub = 0.16;                    // same hub as 5 rings, so it keeps its size on re-root; rings 1 ... 1, 1.6, 2.2
      const w = Array.from({ length: D }, (_, i) => (i === D - 1 ? 2.2 : i === D - 2 ? 1.6 : 1));
      const unit = (1 - hub) / w.reduce((a, b) => a + b, 0);
      let r = hub;
      rings = w.map((x) => [r, (r += x * unit)] as [number, number]);
      rings[D - 1][1] = 1;
    }
    return { k, gf, fx0: (k - 2 ** gf) / 2 ** gf, fw: 1 / 2 ** gf, D, R, root, hub: hub * R,
      rings: rings.map(([a, b]) => [a * R, b * R] as [number, number]), outer: rings[D - 1][1] * R };
  }
  function makeFrame(k: number, R: number): Frame {
    const named = (fr: Frame, spare = 0) => {
      const known = itemsFor(fr).filter((d) => d.kind === 'known' && d.rel > 0) as Extract<Item, { kind: 'known' }>[];
      return known.filter((d) => !fitLabel(d.p, geoIn(fr, d.k))).length <= spare * known.length;
    };
    if (k === 1) {
      for (let D = 6; D > 3; D--) { const fr = frameOf(1, R, D); if (named(fr, 0.08)) return fr; }
      return frameOf(1, R, 3);
    }
    const dk = depthAbove(k, FOCUS_MAX);                           // deepest known generation above the focus
    // Beyond 5 rings the outermost ring must hold known people: a ring of only unknown slots would take the widest
    // band and shrink every name inside it.
    for (let D = Math.min(FOCUS_MAX, dk); dk >= 6 && D >= 6; D--) {
      const fr = frameOf(k, R, D);
      if (named(fr)) return fr;
    }
    const most = Math.max(1, Math.min(5, dk + 1));
    for (let D = most; D > 1; D--) { const fr = frameOf(k, R, D); if (named(fr, 0.08)) return fr; }
    return frameOf(k, R, most);
  }
  /** Where segment k sits in a frame; outside the frame it collapses to the centre or the rim. */
  function geoIn(fr: Frame, k: number): Geo {
    const g = genOf(k), w = 1 / 2 ** g, x0 = (k - 2 ** g) * w, r = g - fr.gf;
    let t0 = Math.max(0, Math.min(1, (x0 - fr.fx0) / fr.fw)), t1 = Math.max(0, Math.min(1, (x0 + w - fr.fx0) / fr.fw));
    let r0: number, r1: number;
    if (r < 0) { r0 = r1 = 0; t0 = 0; t1 = 1; } else if (r === 0) { r0 = 0; r1 = fr.hub; } else if (r > fr.D) { r0 = r1 = fr.outer; } else { [r0, r1] = fr.rings[r - 1]; }
    return { a0: -PI / 2 + PI * t0, a1: -PI / 2 + PI * t1, r0, r1 };
  }
  /** What a frame shows: the focus, known ancestors up to depth D, and only the FIRST missing generation. */
  function itemsFor(fr: Frame, depth = fr.D): Item[] {
    const out: Item[] = [{ key: `k${fr.k}`, k: fr.k, rel: 0, kind: 'known', p: byK.get(fr.k)! }];
    const walk = (k: number, r: number) => {
      const child = byK.get(k)!;
      for (const [ck, isF] of [[2 * k, true], [2 * k + 1, false]] as [number, boolean][]) {
        if (r + 1 > depth) continue;
        const p = byK.get(ck);
        if (p) { out.push({ key: `k${ck}`, k: ck, rel: r + 1, kind: 'known', p }); walk(ck, r + 1); continue; }
        const closed = isF ? child.fu : child.mu;
        out.push({ key: `k${ck}`, k: ck, rel: r + 1, kind: closed ? 'closed' : 'unknown', child, father: isF });
      }
    };
    walk(fr.k, 0);
    return out;
  }
  const fillPath = (g: Geo) => arcPath(g.r0, Math.max(g.r0, g.r1), g.a0, g.a1);
  const bandPath = (g: Geo) => arcPath(Math.max(g.r0, g.r1 - 3), g.r1, g.a0, g.a1);
  const capPath = (g: Geo) => arcPath(g.r0, Math.min(g.r1, g.r0 + 3), g.a0, g.a1);

  /* ---------- labels: measured per segment. Always the whole name (no initials, no surname
     alone): with years if they fit, else the name alone, both at 14 px, the site's floor (art review item 8: no more
     shrinking to 8 px); makeFrame takes the
     deepest view where nearly every name fits so, and tightLabel handles the odd long one: a coloured tile without
     a name reads as a fault. */
  type Line = { t: string; c: 'nm' | 'yr' };
  const SCALES_YEARS = [1];
  const SCALES_NAME = [1];
  function variants(p: FanPerson): { v: Line[]; f: number }[] {
    const y: Line = { t: p.yrs, c: 'yr' }, N = (t: string): Line => ({ t, c: 'nm' });
    const withYears: Line[][] = [], bare: Line[][] = [];
    if (p.surname) {
      if (p.yrs) withYears.push([N(full(p)), y], [N(p.given), N(p.surname), y]);
      bare.push([N(full(p))], [N(p.given), N(p.surname)]);
    } else {
      if (p.yrs) withYears.push([N(p.given), y]);
      bare.push([N(p.given)]);
    }
    return [...SCALES_YEARS.flatMap((f) => withYears.map((v) => ({ v, f }))), ...SCALES_NAME.flatMap((f) => bare.map((v) => ({ v, f })))];
  }
  const fitLabel = (p: FanPerson, g: Geo) => fitIn(variants(p), g);
  /** No room at 14 px: the name at 12 px, or cut with "…" (the whole name shows on hover and in the card). */
  function tightLabel(p: FanPerson, g: Geo) {
    const f = 12 / NAME_PX, N = (...ts: string[]): { v: Line[]; f: number } => ({ v: ts.map((t) => ({ t, c: 'nm' })), f });
    const parts = [p.given, p.surname].filter(Boolean), name = [...full(p)];
    const whole = fitIn([N(full(p)), N(...parts)], g);
    if (whole) return whole;
    const cut = (t: string, n: number) => (t.length > n ? `${[...t].slice(0, n).join('').trimEnd()}…` : t);
    for (let n = name.length - 1; n >= 2; n--) {
      const fit = fitIn([N(...parts.map((t) => cut(t, n))), N(cut(full(p), n))], g);
      if (fit) return fit;
    }
    return null;
  }
  function fitIn(vs: { v: Line[]; f: number }[], g: Geo) {
    const span = g.a1 - g.a0, th = g.r1 - g.r0, rm = (g.r0 + g.r1) / 2;
    if (span <= 0 || th <= 0) return null;
    for (const { v, f } of vs) {
      const lh = LH * f;
      const tang = { o: 't', len: Math.min(rm * span, 2 * (g.r0 + 6) * Math.tan(Math.min(span / 2, 1.25))) - 10, lines: Math.floor((th - 6) / lh) };
      // Across the segment the outer arc cuts the corners of a wide line.
      if (v.some((ln, i) => Math.hypot(textW(ln.t, ln.c, f) / 2, rm + ((v.length - 1) / 2 - i) * lh + 5) > g.r1)) tang.lines = 0;
      // Along the radius the segment narrows inward: each line must clear the sides where it starts, not at r0.
      const side = Math.tan(Math.min(span / 2, 1.25));
      const clear = v.every((ln, i) => (rm - textW(ln.t, ln.c, f) / 2) * side >= Math.abs(i - (v.length - 1) / 2) * lh + lh / 2);
      const rad = { o: 'r', len: th - 12, lines: clear ? v.length : 0 };
      const order = rm * span >= th ? [tang, rad] : [rad, tang];
      for (const room of order) {
        if (v.length <= room.lines && v.every((ln) => textW(ln.t, ln.c, f) <= room.len)) return { o: room.o, v, f };
      }
    }
    return null;
  }

  /* ---------- markup: segments */
  function aria(p: FanPerson) {
    if (p.k === 1) return `${s.us}. ${s.us_rel}`;
    return [full(p), p.yrs, rel(p), p.st !== 'doc' ? s[`st_${p.st}`] : ''].filter(Boolean).join(', ');
  }
  function segMarkup(it: Item, g: Geo, focusK: number) {
    if (it.kind === 'known') {
      const p = it.p, hub = it.rel === 0;
      const d = fillPath(g);
      const extra = doubtful(p.st)
        ? `<path class="hatch" d="${d}" fill="url(#${p.st === 'mh' ? 'tr-cross' : 'tr-hatch'})"/><path class="band" d="${bandPath(g)}" style="fill:${markFor(p.k)}"/>`
        : '';
      return `<a class="seg known${hub ? ' is-hub' : ''}" data-k="${p.k}" href="${esc(p.k === 1 ? data.urls.tree : personUrl(p))}" tabindex="${p.k === focusK ? 0 : -1}" aria-label="${esc(aria(p))}"><path class="fill" d="${d}" style="fill:${fillFor(p.k, p.st)}"/>${extra}</a>`;
    }
    return `<g class="seg ${it.kind}" data-k="${it.k}" aria-hidden="true"><path class="fill" d="${fillPath(g)}"/>${it.kind === 'closed' ? `<path class="cap" d="${capPath(g)}"/>` : ''}</g>`;
  }
  const segsMarkup = (fr: Frame) => itemsFor(fr).map((it) => segMarkup(it, geoIn(fr, it.k), fr.k)).join('');

  /* ---------- markup: labels, line names on the rim, rim arrows where a line goes on */
  function labelsMarkup(fr: Frame, seq: number) {
    const out: string[] = [];
    const items = itemsFor(fr).filter((d): d is Extract<Item, { kind: 'known' }> => d.kind === 'known' && d.rel >= 1);
    for (const d of items) {
      const g = geoIn(fr, d.k), fit = fitLabel(d.p, g) ?? tightLabel(d.p, g);
      if (!fit) continue;
      const am = ((g.a0 + g.a1) / 2) * 180 / PI, rm = (g.r0 + g.r1) / 2;
      const rot = fit.o === 't' ? '' : am < 0 ? ' rotate(90)' : ' rotate(-90)';
      const n = fit.v.length, fg = labelColor(d.k, d.p.st);
      out.push(`<g class="lab${doubtful(d.p.st) ? ' is-prob' : ''}" data-k="${d.k}" style="--i:${Math.min(d.rel, 9)}" transform="rotate(${f2(am)}) translate(0,${f2(-rm)})${rot}">${
        fit.v.map((ln, i) => `<text class="${ln.c}" text-anchor="middle" y="${f2(((i - (n - 1) / 2) * LH + 4.5) * fit.f)}" style="fill:${fg}${fit.f < 1 ? `;font-size:${f2((ln.c === 'yr' ? YEAR_PX : NAME_PX) * fit.f)}px` : ''}">${esc(ln.t)}</text>`).join('')}</g>`);
    }
    for (const l of data.lines) {
      const g = geoIn(fr, l.k);
      if (g.a1 - g.a0 < 0.12 || (genOf(fr.k) > 3 && lineOfK(fr.k) !== l.k)) continue;
      const rr = fr.outer + 16, [x0, y0] = polar(rr, g.a0), [x1, y1] = polar(rr, g.a1), id = `tr-rim-${seq}-${l.k}`;
      out.push(`<path id="${id}" d="M${f2(x0)},${f2(y0)} A${f2(rr)},${f2(rr)} 0 ${g.a1 - g.a0 > PI ? 1 : 0} 1 ${f2(x1)},${f2(y1)}" fill="none"/><text class="rim" style="fill:${mark(l.k)}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(l.name)}</textPath></text>`);
    }
    for (const d of items.filter((x) => x.rel === fr.D && (byK.has(2 * x.k) || byK.has(2 * x.k + 1)))) {
      const g = geoIn(fr, d.k);
      // A small arrow pointing outward ("the line goes on"), a rim stripe did not read as "more".
      const am = ((g.a0 + g.a1) / 2) * 180 / PI;
      out.push(`<path class="tick" d="M-4,-2.5L4,-2.5L0,-9Z" transform="rotate(${f2(am)}) translate(0,${f2(-fr.outer)})" style="fill:${markFor(d.k)}"/>`);
    }
    return out.join('');
  }

  /* ---------- the hub label (HTML over the SVG, so the name can morph into the person page heading).
     The focus name is sized to the half disc (a long name with a nickname was too big): the
     largest size from 16 px down to 14 at which it fits on one or two lines, each line no wider than the disc at its top
     edge, with the relation word above and the years below. Literata runs about 16 % wider than the sans table. */
  const SERIF = 1.16;
  function hubName(name: string, h: number, yrs: boolean, relWord: string) {
    const words = name.split(' ');
    const room = (y: number) => 2 * Math.sqrt(Math.max(0, h * h - y * y)) - 28;      // 14 px clear of the arc
    const relW = textW(relWord.toUpperCase(), 'nm', 14 / NAME_PX) + relWord.length * 0.84;
    const wide = (t: string, px: number) => textW(t, 'nm', px / NAME_PX) * SERIF;
    const base = 12 + (yrs ? 16 : 0);                        // bottom padding, flex gaps and the years line
    for (const withRel of relWord ? [true, false] : [false]) {
      for (let px = 16; px >= 14; px--) {           // the relation word goes before the name shrinks
        const lh = px * 1.15, top = (n: number) => base + n * lh + (withRel ? 17 : 0);
        const splits: string[][] = [[name], ...words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])];
        for (const ls of splits) {
          if (top(ls.length) > h * 0.88 || (withRel && relW > room(top(ls.length)))) continue;
          if (ls.every((t, i) => wide(t, px) <= room(base + (ls.length - i) * lh))) return { px, lines: ls, rel: withRel };
        }
      }
    }
    return { px: 14, lines: words.length > 1 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : [name], rel: false };
  }
  function hub(fr: Frame) {
    const p = byK.get(fr.k)!;
    const root = fr.k === 1;
    const fit = root ? null : hubName(full(p), fr.hub, !!p.yrs, fr.hub >= 76 ? rel(p) : '');
    return {
      href: root ? null : personUrl(p),
      fg: root ? 'var(--ink)' : labelColor(p.k, p.st),
      small: root ? fr.hub < 76 : !fit!.rel,
      label: root ? s.us : `${full(p)}: ${s.open}`,
      html: root
        ? `<span class="tr-hub-name">${esc(s.us)}</span>`
        : `<span class="tr-hub-rel">${esc(rel(p))}</span><span class="tr-hub-name" data-vt="person-name" style="font-size:${fit!.px}px">${
          fit!.lines.map(esc).join('<br>')}</span><span class="tr-hub-yrs">${esc(p.yrs)}</span>`,
    };
  }

  /* ---------- chips, badges, the stem (chain from the focus down to the three of us) */
  const chip = (lk: number | null) => {
    const l = lk ? lineByK.get(lk) : null;
    return l ? `<span class="tr-chip" style="--lc:${mark(l.k)};--lt:${tint(l.k)}"><i class="tr-trail" aria-hidden="true"></i>${esc(l.name)}</span>` : '';
  };
  const badge = (st: Status) => (st !== 'doc' ? `<span class="tr-badge st-${st}"><i aria-hidden="true"></i>${esc(s[`st_${st}`])}</span>` : '');
  function stemMarkup(k: number, cls: string) {
    const chain: FanPerson[] = [];
    for (let x = k; x >= 1; x >>= 1) { const p = byK.get(x); if (p) chain.unshift(p); }
    if (chain.length < 2) return '';
    return `<nav class="${cls}" aria-label="${esc(s.stem)}">${chain.map((p, i) => {
      const last = i === chain.length - 1;
      const label = p.k === 1 ? s.us_short : p.given;
      const r = p.k === 1 ? '' : rel(p);
      const inner = `<b>${esc(label)}</b>${r ? `<small>${esc(r)}</small>` : ''}`;
      return `${i ? `<span class="${cls}-sep" aria-hidden="true">›</span>` : ''}${last
        ? `<span class="${cls}-item is-current" aria-current="true">${inner}</span>`
        : `<button type="button" class="${cls}-item" data-goto="${esc(p.slug)}">${inner}</button>`}`;
    }).join('')}</nav>`;
  }
  const rootCard = () => `<p class="tr-card-rel">${esc(s.us_rel)}</p><p class="tr-life">${esc(s.us_life)}</p>
    <p class="tr-meta">${esc(s.us_stats)}</p>`;

  /* ---------- Seznam: every known ancestor of the focus, by generation, no depth cap (no-JS view, screen readers,
     and the phone's list). Couples share a row on wider screens (father even k, left; mother odd k, right). Unknown
     slots are in the markup but hidden until the "show unknown" box is ticked; strom.css does that with :has(), so
     the box works without JS too. */
  function slotText(it: Extract<Item, { kind: 'unknown' | 'closed' }>) {
    const key = `${it.kind === 'closed' ? 'closed' : 'unk'}_${it.father ? 'f' : 'm'}`;
    return fill(s[key], { name: full(it.child) });
  }
  const nf = new Intl.NumberFormat({ cs: 'cs-CZ', sk: 'sk-SK', en: 'en-GB' }[data.lang]);
  function listMarkup(k: number, o: { unk?: boolean; goto?: boolean } = {}) {
    const p = byK.get(k)!;
    const items = itemsFor({ k } as Frame, 64).filter((d) => d.rel >= 1);
    const byRel = new Map<number, Item[]>();
    for (const it of items) byRel.set(it.rel, [...(byRel.get(it.rel) ?? []), it]);
    const row = (d: Item) => {
      const side = d.k % 2 ? 'is-m' : 'is-f';
      if (d.kind !== 'known') return `<li class="is-missing ${side}">${esc(slotText(d))}</li>`;
      const meta = [d.p.yrs, rel(d.p)].filter(Boolean).join(' · ');
      return `<li class="${side} st-${d.p.st}" style="--lc:${lineColour(d.p)}"><span class="tr-li-main"><span class="tr-li-name"><a href="${esc(personUrl(d.p))}">${esc(full(d.p))}</a>${badge(d.p.st)}</span>${
        meta ? `<span class="tr-list-meta">${esc(meta)}</span>` : ''}</span>${
        o.goto ? `<a class="tr-linkbtn" href="${esc(treeUrl(d.p))}" data-goto="${esc(d.p.slug)}" aria-label="${esc(`${s.in_fan}: ${full(d.p)}`)}">${esc(s.in_fan)}</a>` : ''}</li>`;
    };
    const me = data.me?.[viewer];                                  // the heading speaks to the viewer: your ancestors, your children's
    const parentOfUs = k === 1 && (data.self?.[viewer] ?? 0) >> 1 === 1;  // a parent looking at the root siblings
    const head = me === k ? s.list_me : parentOfUs ? s.list_kids : fill(s.list_head, { name: k === 1 ? s.us : full(p) });
    return `<div class="tr-list-top"><h2>${esc(head)}</h2>
      <label class="tr-unk"><input type="checkbox" class="tr-unk-in"${o.unk ? ' checked' : ''}>${esc(s.show_unk)}</label></div>${
      [...byRel.keys()].sort((a, b) => a - b).map((r) => {
        const its = byRel.get(r)!, n = its.filter((d) => d.kind === 'known').length;
        return `<section class="tr-gen${n ? '' : ' is-gap'}"><h3><span>${esc(s[`rel_${r}`] ?? data.genUp[r] ?? '')}</span><span class="tr-gen-n">${
          esc(fill(s.of_n, { a: nf.format(n), b: nf.format(2 ** r) }))}</span></h3><ul>${its.map(row).join('')}</ul></section>`;
      }).join('')}`;
  }

  /* ---------- phone ladder: focus card, parents, grandparents, great-grandparents */
  function ladderCard(k: number, r: number) {
    const p = byK.get(k)!;
    const moreN = r === 3 ? depthAbove(k, 12) : 0;
    return `<a class="ld-card tap ld-rel${r} st-${p.st}" href="${esc(personUrl(p))}" data-k="${k}" style="--lc:${lineColour(p)};--lt:${lineTint(p)}">
      <span class="ld-cname">${esc(full(p))}</span>${p.yrs ? `<span class="ld-cyrs">${esc(p.yrs)}</span>` : ''}
      ${r < 3 && rel(p) ? `<span class="ld-crel">${esc(rel(p))}</span>` : ''}${p.st !== 'doc' ? `<span class="ld-cst">${esc(s[`st_${p.st}`])}</span>` : ''}
      ${moreN ? `<span class="ld-more">${esc(data.more[moreN] ?? '')} <span aria-hidden="true">↑</span></span>` : ''}</a>`;
  }
  function ladderMissing(child: FanPerson, isF: boolean) {
    const closed = isF ? child.fu : child.mu;
    return `<span class="ld-unk${closed ? ' is-closed' : ''}">${esc(s[`chip_${closed ? 'closed' : 'unk'}_${isF ? 'f' : 'm'}`])}</span>`;
  }
  function ladderGen(fk: number, r: number) {
    const rows: string[] = [];
    for (let c = fk * 2 ** (r - 1); c < (fk + 1) * 2 ** (r - 1); c++) {
      const child = byK.get(c);
      if (!child) continue;                       // beyond the first missing generation: nothing to draw
      const fa = byK.has(2 * c), mo = byK.has(2 * c + 1);
      const of = r > 1 ? `<p class="ld-of">${esc(full(child))}</p>` : '';
      if (!fa && !mo && !child.fu && !child.mu) { rows.push(`${of}<span class="ld-unk ld-both">${esc(s.both_unknown)}</span>`); continue; }
      rows.push(`${of}${fa ? ladderCard(2 * c, r) : ladderMissing(child, true)}${mo ? ladderCard(2 * c + 1, r) : ladderMissing(child, false)}`);
    }
    if (!rows.length) return '';
    return `<section class="ld-gen ld-anim" aria-label="${esc(s[`rel_${r}`])}"><h2>${esc(s[`rel_${r}`])}</h2><div class="ld-grid">${rows.join('')}</div></section>`;
  }
  function ladderMarkup(k: number) {
    const p = byK.get(k)!, root = k === 1;
    return `<article class="ld-focus"${root ? '' : ` data-preview="${esc(personUrl(p))}"`} style="--lc:${p.line ? mark(p.line) : 'var(--rule-strong)'}">
        <p class="ld-frel ld-anim">${esc(root ? s.us_rel : rel(p))}${p.line ? ` ${chip(p.line)}` : ''}</p>
        <h2 class="ld-fname">${root ? `<span>${esc(s.us)}</span>` : `<a href="${esc(personUrl(p))}" data-dir="past"><span data-vt="person-name">${esc(full(p))}</span></a>`}</h2>
        <p class="ld-life ld-anim num">${esc(root ? s.us_life : p.yrs)}</p>
        <p class="ld-meta ld-anim">${root ? esc(s.us_stats) : badge(p.st)}</p>${root ? '' : openPageHtml({ href: personUrl(p), label: s.open, name: full(p), dir: 'past' })}
      </article>${[1, 2, 3].map((r) => ladderGen(k, r)).join('')}`;
  }

  /* ---------- compass: the whole fan as a colour-only map with the focus wedge outlined */
  function compassMarkup(Rr: number, focusK: number, o: { cx: number; cy: number; tint?: boolean; rim?: string }) {
    const fr = frameOf(1, Rr, 6);   // no names here, so all six rings at any size
    const segs = itemsFor(fr).filter((d) => d.kind === 'known').map((d) =>
      `<path class="cseg" data-k="${d.k}" d="${fillPath(geoIn(fr, d.k))}" style="fill:${d.k === 1 ? 'var(--surface)' : o.tint ? fillFor(d.k, (d as { p: FanPerson }).p.st) : markFor(d.k)}"/>`).join('');
    const rim = o.rim ? data.lines.map((l) => {
      const g = geoIn(fr, l.k), rr = Rr + 11, [x0, y0] = polar(rr, g.a0), [x1, y1] = polar(rr, g.a1), id = `${o.rim}-${l.k}`;
      return `<path id="${id}" d="M${f2(x0)},${f2(y0)} A${rr},${rr} 0 0 1 ${f2(x1)},${f2(y1)}" fill="none"/><text class="rim" style="fill:${mark(l.k)}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(l.name)}</textPath></text>`;
    }).join('') : '';
    const fg = geoIn(fr, focusK);
    return `<g transform="translate(${o.cx},${o.cy})">${segs}${rim}<path class="cfocus" d="${arcPath(fg.r0, Rr, fg.a0, fg.a1)}"/></g>`;
  }

  /** The half fan above the phone ladder: line colours, the focus outlined, hub at (0, 0); a tap opens the full fan. */
  const PHONE_FAN = { w: 264, h: 134, r: 124 };
  const phoneFan = (focusK: number) => compassMarkup(PHONE_FAN.r, focusK, { cx: 0, cy: 0 });

  /* ---------- search: diacritics-insensitive, every token must match name, years or line */
  const hay = new Map(ancestors.map((p) => [p.k, fold(`${full(p)} ${p.yrs} ${p.line ? lineByK.get(p.line)?.name ?? '' : ''}`)]));
  function search(q: string, max = 8) {
    const toks = fold(q.trim()).split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    return ancestors.filter((p) => toks.every((t) => hay.get(p.k)!.includes(t)))
      .sort((a, b) => genOf(a.k) - genOf(b.k) || full(a).localeCompare(full(b), 'cs')).slice(0, max);
  }

  return {
    data, s, byK, bySlug, full, rel, fill, personUrl, treeUrl, mark, markFor, fillFor, labelColor, lineColour, doubtful,
    depthAbove, makeFrame, geoIn, itemsFor, fillPath, bandPath, capPath, segMarkup, segsMarkup, labelsMarkup, hub,
    stemMarkup, rootCard, listMarkup, ladderMarkup, compassMarkup, PHONE_FAN, phoneFan, search, slotText, aria, chip, badge,
    get viewer() { return viewer; },
    setViewer(id: string | null | undefined) { viewer = id && data.rel[id] ? id : 'nobody'; },
  };
}
export type Fan = ReturnType<typeof createFan>;
