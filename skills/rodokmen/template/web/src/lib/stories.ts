// Lineage stories (web/src/generated/pribeh*.md) as chapters for the story page. The Markdown is small and regular (## chapters, paragraphs, "- " lists, links, bold), so a
// thirty-line renderer does it at build time: no Markdown package, and the plain-language pass (no "čp.", "*",
// "†", dotted "?") runs on the text before it becomes HTML. Person links become a.plink with data-slug; the first
// mention of an ancestor per chapter carries their years.
import { STORY_KEYS, type StoryKey } from './story-keys';
import { link } from './links';
import { who, yearsOf } from './people';
import { esc, plainHtml } from './plain';
import { storyMarkdown } from './translations';
import type { Lang } from '../i18n';

export interface Chapter { i: number; title: string; when: string; html: string; people: string[]; sources: boolean; tail: boolean }
export interface Story extends StoryKey { title: string; lead: string; intro: string; chapters: Chapter[]; words: number;
  /** cz: an English page shows the Czech original; draft: the English text is a draft (preklady/) */
  cz: boolean; draft: boolean }

/** Inline Markdown on one block: escape and plain-language first, then links and emphasis. */
function inline(text: string, lang: Lang, seen: Set<string>): string {
  // Links are lifted out before plainHtml so their URLs are not touched, then put back.
  const links: string[] = [];
  const lifted = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label: string, url: string) => {
    links.push(`${label}\u0000${url}`);
    return `\u0001${links.length - 1}\u0001`;
  });
  return plainHtml(lifted, lang)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\u0001(\d+)\u0001/g, (_, n: string) => {
      const [label, url] = links[Number(n)].split('\u0000');
      const m = url.match(/^\/osoba\/([a-z0-9-]+)\/$/);
      const text = plainHtml(label, lang);
      if (m) {
        const w = who(m[1]);
        if (!w) return text;
        seen.add(w.slug);
        // Years stay out of the prose ("kolem 1827" breaks the reading); the chapter's
        // people chips show them, and the link carries them as a hover title.
        const yrs = w.living ? '' : yearsOf(w, lang);
        return `<a class="plink" href="${link.person(lang, w.slug)}" data-slug="${w.slug}"${yrs ? ` title="${esc(yrs)}"` : ''}>${text}</a>`;
      }
      return /^https?:/.test(url) ? `<a href="${esc(url)}" rel="noopener" target="_blank">${text}</a>` : `<a href="${esc(url)}">${text}</a>`;
    });
}

function blocks(md: string, lang: Lang, seen: Set<string>): string {
  return md.split(/\n{2,}/).map((block) => {
    const b = block.trim();
    if (!b) return '';
    if (b.startsWith('### ')) return `<h3>${inline(b.slice(4), lang, seen)}</h3>`;
    if (b.startsWith('> ')) return `<blockquote>${inline(b.replace(/^>\s?/gm, '').replace(/\n/g, ' '), lang, seen)}</blockquote>`;
    // A list only when every line is a list item (indented lines continue the item above). A paragraph may open
    // with a date ("15. ledna 1867 se...") and wrap onto a line that starts with a number ("3. pěšího pluku").
    const lines = b.split('\n');
    const allItems = (marker: RegExp) => marker.test(lines[0]) && lines.every((l) => marker.test(l) || /^\s+\S/.test(l));
    if (allItems(/^[-*] /)) return `<ul>${b.split(/\n(?=[-*] )/).map((li) => `<li>${inline(li.replace(/^[-*] /, '').replace(/\n\s*/g, ' '), lang, seen)}</li>`).join('')}</ul>`;
    if (allItems(/^\d+\. /) && lines.filter((l) => /^\d+\. /.test(l)).length > 1) return `<ol>${b.split(/\n(?=\d+\. )/).map((li) => `<li>${inline(li.replace(/^\d+\. /, '').replace(/\n\s*/g, ' '), lang, seen)}</li>`).join('')}</ol>`;
    return `<p>${inline(b.replace(/\n/g, ' '), lang, seen)}</p>`;
  }).join('\n');
}

const front = (md: string, key: string) => md.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'))?.[1]?.trim() ?? '';

export function story(k: StoryKey, lang: Lang): Story {
  const { md, cz, draft } = storyMarkdown(k.key, k.md, lang);
  const body = md.replace(/^---[\s\S]*?---\s*/, '');
  const parts = body.split(/^## /m);
  const introMd = parts.shift() ?? '';
  const chapters = parts.map((part, i): Chapter => {
    const nl = part.indexOf('\n');
    const head = (nl < 0 ? part : part.slice(0, nl)).trim();
    const m = head.match(/^(.*?)\s*\(([^()]*\d[^()]*)\)\s*$/);
    const title = m ? m[1] : head;
    const seen = new Set<string>();
    // The opening words of a chapter in tracked caps (no drop caps: háčky on Č, Š, Ž, Ř collide).
    const html = blocks(nl < 0 ? '' : part.slice(nl + 1), lang, seen)
      .replace(/^<p>([^<\s]+\s+[^<\s]+\s+[^<\s]+)/, '<p><span class="st-open">$1</span>');
    const sources = /^(Prameny|Zdroje|Sources)/.test(title);
    const tail = sources || /^(Co zatím nevíme|Na co se ještě ptáme|Dnes|What we don't know yet|What we are still asking|Today)$/.test(title);
    const people = [...seen].filter((s) => !who(s)?.living);
    return { i, title, when: m ? plainHtml(m[2], lang).replace(/<[^>]+>/g, '') : '', html, people, sources, tail };
  });
  return {
    ...k, md, title: front(md, 'title') || k.key, lead: front(md, 'lead'), intro: blocks(introMd, lang, new Set()),
    chapters, words: body.split(/\s+/).length, cz, draft,
  };
}

export const STORIES = STORY_KEYS;
export const storyByKey = (key: string) => STORY_KEYS.find((x) => x.key === key);

/** Period images that fit a chapter (index of the chapter they follow), only images with credits in doby.json. */
export const STORY_IMAGES: Record<string, [number, string][]> = {
  // pribeh: [[0, 'obec_1900']],   // chapter index → image key in doby.json \"obrazky\"
};

/** Short Markdown-ish text from the export (zajímavosti, surname cards): links, bold, plain language; no years. */
export const mdInline = (text: string, lang: Lang) => inline(text.replace(/\s+/g, ' ').trim(), lang, new Set<string>()).replace(/<span class="yrs">[^<]*<\/span>/g, '');
/** Same, paragraphs kept. */
export const mdBlocks = (text: string, lang: Lang) => blocks(text, lang, new Set()).replace(/<span class="yrs">[^<]*<\/span>/g, '');
