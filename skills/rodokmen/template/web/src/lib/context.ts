// Background a reader would otherwise have to look up (data/kontext.json): what a village was like in our people's
// time, shown under the village name, and what an occupation meant, shown under a person's summary (on the person
// page and on the tree card alike, both through PersonSummary). One short sourced paragraph; translations from
// preklady/kontext.<lang>.json, else the Czech with lang="cs".
import { site, type ContextText } from './site';
import { localized } from './translations';
import type { Lang } from '../i18n';
import { EVENTS } from './eras';
import { link } from './links';
import { livedThrough, sentence, type LivedInput } from './lived-core';

export interface ShownContext extends ContextText { cz: boolean; draft: boolean; term?: string }

/** The village's background paragraph, or null. */
export function placeContext(slug: string, lang: Lang): ShownContext | null {
  const c = site.context?.places[slug];
  if (!c) return null;
  const l = localized(`context:place:${slug}`, { text: c.text }, lang);
  return { text: l.text, sources: c.sources, cz: l.cz, draft: l.draft };
}

/** What the occupation in this text meant ("zahradník v Nové Vsi" → the zahradník note), at most two terms
 *  ("podruh …, později pasekář"). Each term is matched at the start of a comma- or "později"-separated part. */
export function jobContexts(jobs: string[], lang: Lang): ShownContext[] {
  // every occupation row of the life, in order ("podruh v Holicích čp. 65", then "kovář v Holicích")
  const parts = jobs.flatMap((job) => job.split(/,\s*(?:později\s+)?|\s+později\s+/).map((x) => ({ job, x: x.trim().replace(/^[„"]/, '') })));
  const hits = (site.context?.jobs ?? []).map((j) => {
    const rx = new RegExp(j.re, 'iu');
    const skip = j.skip ? new RegExp(j.skip, 'iu') : null;
    return { j, at: parts.findIndex((p) => rx.test(p.x) && !(skip && skip.test(p.job))) };
  }).filter((h) => h.at >= 0).sort((a, b) => a.at - b.at);
  const out: ShownContext[] = [];
  for (const { j } of hits) {
    const l = localized(`context:job:${j.id}`, { term: j.term, text: j.text }, lang);
    out.push({ text: l.text, term: l.term, sources: j.sources, cz: l.cz, draft: l.draft });
    if (out.length === 2) break;
  }
  return out;
}

/** The big events this person lived through (data/kontext.json "udalosti", matched in lived-core.ts), each as one
 *  sentence with the event words linking to its card on the era page. Same on the person page and the tree card. */
export interface LivedLine { before: string; link: string; after: string; href: string; cz: boolean; draft: boolean }
export function livedLines(slug: string, lang: Lang): { lines: LivedLine[]; sources: ContextText['sources'] } {
  const p = site.people[slug] as unknown as LivedInput | undefined;
  const rules = site.context?.events ?? [];
  if (!p || !rules.length) return { lines: [], sources: [] };
  const hits = livedThrough(p, rules);
  const lines = hits.map(({ rule, age, about }) => {
    const l = localized(`context:event:${rule.id}`, { textM: rule.textM, textF: rule.textF }, lang);
    const ev = EVENTS.find((e) => e.d === rule.card);
    const href = ev ? `${link.era(lang, ev.era)}#u-${ev.n}` : link.era(lang, Number(rule.date.slice(0, 4)));
    const s = sentence(p.sex === 'F' ? l.textF : l.textM, age, about, l.cz || lang !== 'en' ? 'asi' : 'about');
    return { ...s, href, cz: l.cz, draft: l.draft };
  });
  const seen = new Set<string>();
  const sources = hits.flatMap(({ rule }) => rule.sources).filter((s) => (seen.has(s.label) ? false : (seen.add(s.label), true)));
  return { lines, sources };
}
