// "Zmínky": where else the site talks about a person, from structured references only:
// people[] on timeline events and zajímavosti, slugs in the houses, the surname card, and /osoba/<slug>/ links in
// the generated stories. Each item carries the sentence that mentions the person. Data text stays Czech.
import { site } from './site';
import { link } from './links';
import { who } from './people';
import { esc, plainHtml, sentences } from './plain';
import { eventIn, localized, storyMarkdown } from './translations';
import { pick, type Lang } from '../i18n';

export interface Mention { kind: 'story' | 'era' | 'fact' | 'house' | 'name'; title: string; href: string; quote: string; year?: number;
  /** set for stories and zajímavosti, which may be translated: true = Czech text on a page in another language */
  cz?: boolean }

const stories = import.meta.glob('../generated/pribeh*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** "{josef-novak-1749}" and "{josef-novak-1749@}" (with age) become the person's name. */
const fillRefs = (text: string) => text.replace(/\{([a-z0-9-]+)@?\}/g, (m, slug: string) => who(slug)?.name ?? m);
/** Markdown links and emphasis to plain text. */
const unmark = (t: string) => t.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_#>]/g, '').replace(/\s+/g, ' ').trim();

export function mentionsOf(slug: string, lang: Lang): Mention[] {
  const w = who(slug);
  if (!w) return [];
  const out: Mention[] = [];

  for (const [file, czMd] of Object.entries(stories)) {
    const needle = `(/osoba/${slug}/)`;
    if (!czMd.includes(needle)) continue;
    const key = file.split('/').pop()!.replace(/\.md$/, '');
    const { md, cz } = storyMarkdown(key, czMd, lang);
    const title = md.match(/^title:\s*(.*)$/m)?.[1]?.trim() ?? key;
    const para = md.replace(/^---[\s\S]*?---\s*/, '').split(/\n{2,}/).find((b) => b.includes(needle)) ?? '';
    const s = sentences(para.replace(/\s+/g, ' ')).find((x) => x.includes(needle)) ?? para;
    out.push({ kind: 'story', title, href: link.story(lang, key, slug), quote: plainHtml(unmark(s), lang), cz });
  }
  for (const e of site.timeline.events) {
    if (!e.people?.includes(slug)) continue;
    const l = eventIn(e, lang);
    const s = sentences(l.text).find((x) => x.includes(`{${slug}`)) ?? sentences(l.text)[0] ?? '';
    out.push({ kind: 'era', title: l.nadpis, href: link.era(lang, e.date), quote: plainHtml(unmark(fillRefs(s)), lang), year: e.date?.y, cz: l.cz });
  }
  for (const z of site.zajimavosti) {
    if (!z.people.includes(slug)) continue;
    const f = localized(`fact:${z.id}`, { title: z.title, text: z.text }, lang);
    out.push({ kind: 'fact', title: f.title, href: link.facts(lang, z.id), quote: plainHtml(unmark(sentences(unmark(f.text))[0] ?? ''), lang), year: z.year, cz: f.cz });
  }
  for (const h of site.houses.domy) {
    const entry = h.lidi.find((l) => l.slug === slug);
    if (!entry) continue;
    const title = pick(lang, { cs: `${h.obec}, dům č. ${h.cp}`, sk: `${h.obec}, dom č. ${h.cp}`, en: `${h.obec}, house no. ${h.cp}` });
    out.push({ kind: 'house', title, href: link.place(lang, h.place), quote: [plainHtml(entry.text, lang), esc(h.stav_text ?? '')].filter(Boolean).join('. ') });
  }
  const surname = w.person?.surname;
  const name = surname && site.names.prijmeni.find((n) => n.jmeno === surname);
  if (name) out.push({ kind: 'name', title: name.jmeno, href: link.names(lang, name.id), quote: plainHtml(name.vyznam ?? '', lang) });
  return out.slice(0, 8);
}
