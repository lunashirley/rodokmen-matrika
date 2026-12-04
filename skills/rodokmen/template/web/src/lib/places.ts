// Place names in reading text. Czech needs the locative ("v Holicích"); the export has no grammatical forms yet,
// so the villages of the tree are listed here, and any other place falls back to "v obci X", which needs no
// declension. Add a line when research brings a new village.
import { site } from './site';
import type { Lang } from '../i18n';

const LOC: Record<string, string> = {
  'Praha': 'v Praze', 'Brno': 'v Brně', 'Ostrava': 'v Ostravě', 'Plzeň': 'v Plzni', 'Olomouc': 'v Olomouci',
  // add the villages of the tree: 'Holice': 'v Holicích',
};

const bySlug = new Map(site.places.map((p) => [p.slug, p]));

export const placeName = (slug?: string | null, fallback?: string | null) => (slug && bySlug.get(slug)?.name) || fallback || '';

/** "v Holicích" / "in Holice"; unknown villages "v obci Nová Ves". */
export function inPlace(name: string, lang: Lang): string {
  if (!name) return '';
  if (lang === 'en') return `in ${name}`;
  return LOC[name] ?? `v obci ${name}`;
}
