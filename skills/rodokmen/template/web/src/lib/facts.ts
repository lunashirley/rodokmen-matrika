// Zajímavosti: each card with its people, the family lines and villages it touches, and its
// century, so the list can filter by line, place and century. Lines come from people[]; villages from the text
// (by the village's stem, so every grammatical case matches), as the export has no place[] on them yet.
import { site } from './site';
import { who } from './people';
import { fold, stemOf } from './map-data';
import { localized } from './translations';
import type { Lang } from '../i18n';

export interface Fact { id: string; title: string; year?: number; yearTo?: number; text: string; people: string[]; lines: number[]; places: string[]; century: number | null }

// A card dated only by century, "Přes zemskou hranici (19. století)", goes in that century, after its dated cards.
const CENTURY = /\((\d{1,2})\.\s*století\)\s*$/;
const key = (f: { year?: number; century: number | null }) => f.year ?? (f.century ? f.century * 100 - 0.5 : 9999);

export const FACTS: Fact[] = site.zajimavosti.map((z) => {
  const people = z.people.filter((s) => who(s));
  const lines = [...new Set(people.map((s) => who(s)!.line).filter((k): k is number => !!k))].sort();
  const text = fold(z.text);
  const places = site.places.filter((p) => text.includes(stemOf(p.slug))).map((p) => p.slug);
  return { ...z, people, lines, places, century: z.year ? Math.floor(z.year / 100) + 1 : Number(z.title.match(CENTURY)?.[1]) || null };
}).sort((a, b) => key(a) - key(b));

/** "1914–1925", "1866", or nothing. */
export const factYears = (f: Fact) => (f.year ? (f.yearTo && f.yearTo !== f.year ? `${f.year}–${f.yearTo}` : String(f.year)) : '');
/** Title without the trailing "(1914–1925)" or "(19. století)": the years show in the eyebrow. */
export const factTitle = (f: { title: string }) => f.title.replace(/\s*\((?:[^()]*\d{4}[^()]*|\d{1,2}(?:\.|st|nd|rd|th)\s*(?:století|century))\)\s*$/, '');

/** Title and text in the page's language: the translation from preklady/zajimavosti.<lang>.json when there is
 *  one (cz = false), else the Czech (cz = true on pages in another language). Filters keep using the Czech fields. */
export const factIn = (f: { id: string; title: string; text: string }, lang: Lang) =>
  localized(`fact:${f.id}`, { title: f.title, text: f.text }, lang);
