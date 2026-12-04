// One era set for the whole site: the ten eras of doby.json, which carry the texts and
// images. The old /osa/ had eight eras with other boundaries; its events keep their dates and take their era from
// them here, so "epocha" in the timeline export is ignored.
// Boundary conflicts in doby.json ("1914–1918" then "1918–1938", "1939–1945" then "1945–1969") are settled by
// the day the turn happened: war from 28 July 1914, republic from 28 October 1918, occupation from 15 March 1939,
// after the war from 9 May 1945. An event dated only by a year counts as mid-year (1918 = war, 1945 = after).
// Pure TypeScript: the build (links, era pages) and the browser (timeline) use the same table.
import doby from '../data/doby.json';

export interface When { y: number; m?: number; d?: number }

/** Year as a decimal, for placing on the axis and for picking an era. */
export const dec = (w: When) => (w.m ? w.y + ((w.m - 1) * 30.4 + (w.d ?? 15)) / 365 : w.y + 0.5);

/** Era ids in order with their start (decimal year), from src/data/doby.json: "od" (YYYY-MM-DD, the day the turn
 *  happened) or else the first year of "roky". Add, rename or move eras there; the last era ends at ERA_END. */
export const ERA_STARTS: [string, number][] = (doby as { epochy: { id: string; roky: string; od?: string }[] }).epochy.map((e) => {
  if (e.od) { const [y, m, d] = e.od.split('-').map(Number); return [e.id, dec({ y, m, d })]; }
  return [e.id, Number(e.roky.match(/\d{4}/)![0])];
});
export const ERA_END = 1970;

/** Era id for a decimal year; before the first era = the first, after the last = the last. */
export function eraIdAt(x: number): string {
  let id = ERA_STARTS[0][0];
  for (const [e, a] of ERA_STARTS) if (a <= x) id = e;
  return id;
}
