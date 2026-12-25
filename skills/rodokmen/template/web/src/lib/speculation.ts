// Taps open instantly (art review 2026-11-29, item 2): Chromium browsers prerender a link's page from these rules
// when a finger touches it (phones) or the pointer rests on it for 200 ms (desktop). Browser-native rules rather
// than Astro's prefetch script: its hover strategy never fires on a phone before the click, and this needs no JS.
// Never prerendered: pages that act on load (logout, the family link, the Doplnit form) and files.
import { LANGS } from '../i18n/langs.ts';

export const NO_PRERENDER = ['/odhlasit', '/vstup', '/doplnit'];
export const NO_PRERENDER_LINKS = '[download], [target], [data-no-prerender]';

const where = () => ({
  and: [
    { href_matches: '/*' },
    { not: { or: [...NO_PRERENDER.flatMap((p) => [p, ...LANGS.filter((l) => l !== 'cs').map((l) => `/${l}${p}`)]).map((p) => ({ href_matches: `${p}*` })), { href_matches: '/*.*' }] } },
    { not: { selector_matches: NO_PRERENDER_LINKS } },
  ],
});

export function speculationRules(): string {
  return JSON.stringify({
    prerender: [{ where: where(), eagerness: 'moderate' }],
    prefetch: [{ where: where(), eagerness: 'moderate' }],
  });
}
