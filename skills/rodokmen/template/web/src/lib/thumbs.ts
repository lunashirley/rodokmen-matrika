// Small WebP copies of the pictures (scripts/thumbs.mjs, art review item 7): what prints, cameos, the gallery, the
// Domů postcard and the story plates load. The list is optional: a build without `npm run data` shows the full files.
const lists = import.meta.glob('../generated/thumbs.json', { import: 'default', eager: true }) as Record<string, Record<string, { w: number[]; full: number }>>;
const THUMBS = Object.values(lists)[0] ?? {};

const NAMES = [480, 960];   // scripts/thumbs.mjs WIDTHS: the file names; the list has each copy's real width
const file = (key: string, i: number) => `/img/s/${key}-${NAMES[i]}.webp`;

/** The smallest copy (480 px wide), or null when the picture has none. Enough for cameos and prints at 3x. */
export const thumb = (key: string) => (THUMBS[key] ? file(key, 0) : null);

/** All copies as a srcset, plus the full file when it is wider; pair it with `sizes`. */
export function thumbSet(key: string, full?: string) {
  const t = THUMBS[key];
  if (!t) return undefined;
  const set = t.w.map((w, i) => (i && w === t.w[i - 1] ? '' : `${file(key, i)} ${w}w`)).filter(Boolean);
  if (full && t.full > t.w[t.w.length - 1]) set.push(`${full} ${t.full}w`);
  return set.join(', ');
}

/** An era picture (/doby/<file>) as src + srcset; the file itself when it has no copies. */
export function eraPicture(src: string) {
  const key = src.match(/^\/doby\/(.+)\.(jpe?g|png)$/i)?.[1];
  return key && THUMBS[`doby/${key}`] ? { src: thumb(`doby/${key}`)!, srcset: thumbSet(`doby/${key}`, src) } : { src, srcset: undefined };
}
