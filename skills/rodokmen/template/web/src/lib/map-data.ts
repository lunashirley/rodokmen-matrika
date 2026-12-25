// The map's own JSON slice and the facts behind the village pages, from structured export
// fields only: places[] (lat, lon, lines), people[].events (place slug + date or years), houses.domy (place slug).
// Presence = an ancestor attested in a village in a year (birth, marriage, death, residence, ...); nothing inferred.
// Living relatives never appear on the map or the village pages.
import { site, type Person } from './site';
import { who, yearsOf } from './people';
import { link } from './links';
import { lineIn } from './translations';
import { hasMap } from './house-map';
import { type Cluster, type MapData, type MapPlace, type MapRoute } from './map-core';
import { decadeOf, decadesFrom } from './time-core';
import { D0 } from './span';
import { placeLead } from './place-card';
import { useT, type Lang } from '../i18n';

/* Hand-set layout per village (decision 10: cluster and label position are not in the export yet). Add a line
   when research brings a new village; a village without one still gets a mark, labelled to the right, cluster X. */
const GEO: Record<string, { cluster: Cluster; short?: string; lab: [number, number]; stem: string }> = {
  // 'holice': { cluster: 'B', lab: [14, 4], stem: 'holic' },   // example: label right of the mark, slightly lower
};
for (const [slug, o] of Object.entries(site.config.mapa?.obce ?? {})) {   // web.json "mapa" adds to or overrides GEO
  GEO[slug] = { cluster: o.kraj ?? GEO[slug]?.cluster ?? 'X', lab: o.popisek ?? GEO[slug]?.lab ?? [13, 4],
    stem: GEO[slug]?.stem ?? '', ...(o.kratce ? { short: o.kratce } : {}) };
  if (!GEO[slug].stem) delete (GEO[slug] as { stem?: string }).stem;
}
export const fold = (s: string) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const stemOf = (slug: string) => GEO[slug]?.stem || fold(site.places.find((p) => p.slug === slug)?.name ?? slug);

interface RawPlace { slug: string; name: string; lat: number; lon: number; years?: [number, number] | null; hypothesis?: boolean;
  lines: { k: number; people: string[] }[] }
const RAW = site.places as unknown as RawPlace[];
const dead = (slug: string) => { const w = who(slug); return !!w && !w.living && !!w.person; };

export interface Presence { slug: string; place: string; y: number; type: string }

/** Every (person, village, year) the registers give, in time order. */
export const presence: Presence[] = (() => {
  const known = new Set(RAW.map((p) => p.slug));
  const out: Presence[] = [];
  for (const p of Object.values(site.people) as Person[]) {
    if (p.living) continue;
    for (const e of p.events) {
      const y = e.date?.y ?? e.years?.[0];
      if (!y || !e.place || !known.has(e.place)) continue;
      out.push({ slug: p.slug, place: e.place, y, type: e.type });
    }
  }
  return out.sort((a, b) => a.y - b.y);
})();

const cache = new Map<Lang, MapData>();

export function mapData(lang: Lang): MapData {
  const hit = cache.get(lang);
  if (hit) return hit;
  const t = useT(lang);
  const peopleIx = new Map<string, number>();
  const people: MapData['people'] = [];
  const pIx = (slug: string) => {
    if (!peopleIx.has(slug)) {
      const w = who(slug)!;
      peopleIx.set(slug, people.length);
      people.push({ slug, name: w.name, yrs: yearsOf(w, lang), k: w.person?.line ?? 0, places: [] });
    }
    return peopleIx.get(slug)!;
  };
  const placeIx = new Map(RAW.map((p, i) => [p.slug, i]));

  const places: MapPlace[] = RAW.map((p) => {
    const g = GEO[p.slug] ?? { cluster: 'X' as Cluster, lab: [13, 4] as [number, number], stem: fold(p.name) };
    g.stem ||= fold(p.name);
    const segs = p.lines.map((l) => ({ k: l.k, who: l.people.filter(dead).map(pIx) })).filter((s) => s.who.length);
    const n = segs.reduce((a, s) => a + s.who.length, 0);
    const pres = presence.filter((x) => x.place === p.slug);
    const ys = pres.map((x) => x.y);
    const years: [number, number] | null = p.years ?? (ys.length ? [ys[0], ys[ys.length - 1]] : null);
    return {
      slug: p.slug, name: p.name, short: g.short ?? p.name, cluster: g.cluster, lat: p.lat, lon: p.lon, lab: g.lab,
      hyp: p.hypothesis || !years ? 1 : 0, n, segs, years, decs: [...new Set(ys.map((y) => decadeOf(y, D0)))].sort((a, b) => a - b),
    };
  });
  for (const x of presence) {
    const i = pIx(x.slug), pl = placeIx.get(x.place)!;
    if (!people[i].places.includes(pl)) people[i].places.push(pl);
  }

  // Moves: from where someone was born to where they married, one arc per route and line, thicker per repeat.
  const routes: MapRoute[] = [];
  const byKey = new Map<string, MapRoute>();
  for (const p of Object.values(site.people) as Person[]) {
    if (p.living) continue;
    const birth = p.events.find((e) => e.type === 'birth' && e.place && placeIx.has(e.place));
    if (!birth) continue;
    for (const m of p.events.filter((e) => e.type === 'marriage' && e.place && placeIx.has(e.place) && e.place !== birth.place)) {
      const y = m.date?.y ?? m.years?.[0];
      if (!y) continue;
      const k = p.line ?? 0;
      const key = `${birth.place}>${m.place}>${k}`;
      let r = byKey.get(key);
      if (!r) { r = { from: placeIx.get(birth.place!)!, to: placeIx.get(m.place!)!, k, ys: [], who: [], idx: 0, sign: 1 }; byKey.set(key, r); routes.push(r); }
      r.ys.push(y);
      r.who.push(pIx(p.slug));
    }
  }
  // routes that share a pair of villages bulge apart instead of lying on top of each other
  const seen = new Map<string, number>();
  for (const r of routes) {
    const pair = [r.from, r.to].sort((a, b) => a - b).join('|');
    r.idx = (seen.get(pair) ?? -1) + 1;
    seen.set(pair, r.idx);
    r.sign = places[r.from].slug < places[r.to].slug ? 1 : -1;
  }
  // The longest marriage move over 50 km gets a note.
  const km = (r: MapRoute) => Math.hypot((places[r.to].lon - places[r.from].lon) * 72.4, (places[r.to].lat - places[r.from].lat) * 111.2);
  const long = routes.map((r, i) => ({ r, i })).filter(({ r }) => km(r) > 50).sort((a, b) => km(b.r) - km(a.r))[0];

  const decades = decadesFrom(D0);
  const perDec = decades.map((d) => {
    const xs = presence.filter((x) => decadeOf(x.y, D0) === d);
    return { p: new Set(xs.map((x) => x.slug)).size, v: new Set(xs.map((x) => x.place)).size };
  });
  const cap = (head: string, p: number, v: number) => (p
    ? t('mista.cap', { dec: head, ancestors: t.n('n.ancestors', p), inplaces: t.n('n.in_places', v) })
    : t('mista.cap_none', { dec: head }));

  const s: Record<string, string> = {};
  for (const k of ['all', 'B', 'D', 'X', 'play', 'pause', 'whole', 'decade', 'map', 'view', 'list', 'people', 'houses', 'close', 'hl',
    'clear', 'hyp', 'offpanel', 'line0', 'nobody', 'open'] as const) s[k] = t(`mista.${k}`);
  s.show = t('mista.show', { name: '{name}' });
  s.house_no = t('mista.house_no', { cp: '{cp}' });
  s.map_link = t('misto.map_link');
  const kraje = site.config.mapa?.kraje ?? {};
  if (kraje.B) s.B = kraje.B;
  if (kraje.D) s.D = kraje.D;
  for (const p of places) {
    s[`aria_${p.slug}`] = `${p.name}: ${p.n ? t.n('n.people', p.n) : t('mista.nobody')}${p.hyp ? `, ${t('mista.hyp')}` : ''}`;
    s[`sub_${p.slug}`] = [p.years ? t('mista.years', { from: p.years[0], to: p.years[1] }) : t('mista.hyp'), t.n('n.people', p.n),
      p.segs.filter((x) => x.k).length ? t.n('n.lines', p.segs.filter((x) => x.k).length) : ''].filter(Boolean).join(' · ');
    const lead = placeLead(p.slug, lang);
    if (lead) { s[`lead_${p.slug}`] = lead.text; if (lead.cz && lang !== 'cs') s[`leadcs_${p.slug}`] = '1'; }
  }
  for (const l of Object.values(site.lines)) s[`line_${l.k}`] = lineIn(l, lang).name;

  const data: MapData = {
    lang, places, routes, people,
    houses: places.map((p) => site.houses.domy.filter((h) => h.place === p.slug).map((h) => ({ cp: h.cp, id: h.id, text: h.stav_text, map: hasMap(h) }))),
    decades,
    caps: decades.map((d, i) => cap(String(d), perDec[i].p, perDec[i].v)),
    capAll: cap(t('mista.whole'), new Set(presence.map((x) => x.slug)).size, new Set(presence.map((x) => x.place)).size),
    hist: perDec.map((x) => x.p),
    note: long ? { route: long.i, lines: [`${places[long.r.to].name} ${Math.min(...long.r.ys)}`, t('mista.note2'), t('mista.note3')] } : null,
    urls: { person: link.person(lang, 'x').replace(/x\/$/, ''), place: link.place(lang, RAW[0]?.slug ?? 'x').replace(/[^/]+\/$/, '') },
    s,
  };
  cache.set(lang, data);
  return data;
}
