// What a village shows on /mista/ besides the map numbers, the same in the list card and the map panel: the first
// sentence of the village's lead (the kontext.json paragraph that opens its page), one picture of a family house
// there, and the family lines in words. All from shared data; a village without any of them simply shows less.
import { site } from './site';
import { placeContext } from './context';
import { sentences } from './plain';
import { img } from './links';
import type { Lang } from '../i18n';
import dnes from '../data/dnes_domy.json';

export interface PlaceLead { text: string; cz: boolean }
export interface PlacePhoto { src: string; zoom?: { x: number; y: number } }

export function placeLead(slug: string, lang: Lang): PlaceLead | null {
  const c = placeContext(slug, lang);
  if (!c) return null;
  return { text: sentences(c.text)[0] ?? c.text, cz: c.cz };
}

type House = (typeof site.houses.domy)[number] & { mapa?: { obrazek?: string } };

/** A family photo of a house there; else the 1830s map crop of the house where most of the family lived,
 *  zoomed on the house where the aerial alignment (dnes_domy.json) knows where it stands. */
export function placePhoto(slug: string): PlacePhoto | null {
  const houses = (site.houses.domy as House[]).filter((h) => h.place === slug);
  const ids = new Set(houses.map((h) => h.id));
  const doc = site.docs.find((d) => d.houses?.some((id) => ids.has(id)));
  if (doc) return { src: img(doc.img) };
  const h = houses.filter((x) => x.mapa?.obrazek).sort((a, b) => b.lidi.length - a.lidi.length)[0];
  if (!h) return null;
  const dum = (dnes.domy as Record<string, { dum: number[] | null }>)[h.id]?.dum;
  return { src: h.mapa!.obrazek!, zoom: dum ? { x: dum[0], y: dum[1] } : undefined };
}

/** Family lines with people there, most people first; "parents and grandparents" (k 0) only when it is all there is. */
export function placeLines(segs: { k: number; who: unknown[] }[]): number[] {
  const ks = segs.slice().sort((a, b) => b.who.length - a.who.length).map((g) => g.k);
  const named = ks.filter((k) => k);
  return named.length ? named : ks;
}
