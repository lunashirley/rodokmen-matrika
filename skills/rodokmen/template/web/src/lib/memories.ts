// Who told a family memory, as the credit under the quote ("Vypráví maminka Jana"): the person page,
// Vzpomínky and the home page all use it, so a credit reads the same everywhere. The relation word sits in a
// data-rel="mem:<teller>" span that person.ts swaps per viewer (people.ts addMemRel fills those keys); for "one of us
// three" it stays hidden for the cold visitor, as it would not read as a credit.
import { relationText, ROOTS, who } from './people';
import { link } from './links';
import { esc } from './plain';
import type { Lang } from '../i18n';

export function memoryCredit(teller: { slug?: string; name?: string }, lang: Lang): string {
  const w = who(teller.slug);
  if (!w) return esc(teller.name ?? '');
  const rel = ROOTS.includes(w.slug) ? undefined : relationText('nobody', w.slug, lang)?.[0];
  return `<span class="mem-rel" data-rel="mem:${w.slug}"${rel ? '' : ' hidden'}>${esc(rel ?? '')}</span> <a href="${link.person(lang, w.slug)}">${esc(w.called)}</a>`;
}
