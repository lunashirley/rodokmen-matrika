// Lineage stories: export key (web/src/generated/<key>.md) to URL slug. The slug is the slug of the family line the
// story follows (front matter "rod:", else config.pribeh.rod), so /pribeh/novakovi/ reads as the line's name.
// Kept apart from stories.ts so links.ts can use it without loading the Markdown renderer.
import { site } from './site';

const files = import.meta.glob('../generated/pribeh*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const defaultRod = Number(site.config?.pribeh?.rod ?? 8);

export interface StoryKey { key: string; slug: string; rod: number; md: string }

export const STORY_KEYS: StoryKey[] = Object.entries(files).map(([file, md]) => {
  const key = file.split('/').pop()!.replace(/\.md$/, '');
  const rod = Number(md.match(/^rod:\s*(\d+)/m)?.[1]) || (key === 'pribeh' ? defaultRod : 0);
  const line = Object.values(site.lines).find((l) => l.k === rod);
  return { key, slug: line?.slug ?? key, rod, md };
}).sort((a, b) => order(a.slug) - order(b.slug) || a.rod - b.rod);

/** Order of the stories everywhere (Příběhy, home door, "another story"): keys listed here
 *  first, in this order. Stories not listed follow by line number. */
function order(slug: string) {
  const i = ([] as string[]).indexOf(slug);
  return i < 0 ? 99 : i;
}

export const storySlug = (key: string) => STORY_KEYS.find((x) => x.key === key)?.slug ?? key;
