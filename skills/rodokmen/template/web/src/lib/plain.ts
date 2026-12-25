// Plain language for free text from the export (researcher notes, event texts, captions, transcription labels):
// no "čp.", "*", "†" or "×" in reading text, "(?)" becomes a dotted "?" that explains itself.
// Output is HTML (escaped first), for set:html. Data text stays Czech; only the substituted words follow the
// page language.
import type { Lang } from '../i18n/langs.ts';

const CZ_MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const NBSP = String.fromCharCode(0xa0);

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** An uncertain reading (art review item 8): the word itself gets a dotted underline and the tap popover, instead of
 *  a raised "?" that read as a typo. `inner` is HTML (escaped text). */
export function unsureHtml(inner: string, lang: Lang): string {
  const tip = { cs: 'nejisté čtení', sk: 'neisté čítanie', en: 'hard to read' }[lang];
  return `<abbr class="unsure" tabindex="0" role="button" title="${tip}" data-tip="${tip}">${inner}</abbr>`;
}
const UNSURE_WORD = /([\p{L}\p{N}][\p{L}\p{N}.…’'-]*)\s*\(\?\)/gu;   // "Loha…ka (?)": the word as written

export function plainHtml(text: string | null | undefined, lang: Lang): string {
  return esc(text)
    .replace(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/g, (_, d, m, y) => `${+d}.${NBSP}${CZ_MONTHS[+m - 1] ?? m + '.'} ${y}`)
    // "čp." reads "dům č.", declined after a preposition ("z čp. 247" → "z domu č. 247"). A spot may start right at
    // "čp.": its private-use character (lib/spots.ts) stays in front of the replaced words.
    .replace(/(^|[^\p{L}])(dům|domě|domu)\s+([\ue000-\uefff]?)čp\.\s*/giu, `$1$2 $3č.${NBSP}`)
    .replace(/(^|[^\p{L}])(z|ze|do|od|u)\s+([\ue000-\uefff]?)čp\.\s*/giu, `$1$2 $3domu č.${NBSP}`)
    .replace(/(^|[^\p{L}])(v|ve)\s+([\ue000-\uefff]?)čp\.\s*/giu, `$1v $3domě č.${NBSP}`)
    .replace(/(^|[^\p{L}])na\s+([\ue000-\uefff]?)čp\.\s*/giu, `$1na $2domě č.${NBSP}`)
    .replace(/čp\.\s*/g, `dům č.${NBSP}`)
    .replace(/†\s*/g, 'zemř. ')
    .replace(/(^|\s)\*\s*(?=\d)/g, '$1nar. ')
    .replace(/\s×\s/g, ' a ')
    .replace(UNSURE_WORD, (_, w) => unsureHtml(w, lang))
    .replace(/\broz\.\s*/g, 'rozená ')
    .replace(/\basi\s+(\d{4})/g, 'kolem roku $1')
    .replace(/mezi\s+(\d{4})\s+a\s+(\d{4})/g, 'mezi lety $1 a $2');
}

/** A family memory as HTML. Verbatim words stay as told (only "word (?)" becomes the unsure mark): the plain-language
 *  rewrites above ("asi 1925" → "kolem roku 1925", dates in words) are for research notes, never for a quotation. */
export function memoryQuote(text: string, verbatim: boolean, quoteLang: Lang, lang: Lang): string {
  if (!verbatim) return plainHtml(text, lang);
  return esc(quoteLang === 'en' ? `“${text}”` : `„${text}“`).replace(UNSURE_WORD, (_, w) => unsureHtml(w, lang));
}

/** Same, without markup: for title attributes and alt texts. */
export const plainText = (text: string | null | undefined) =>
  String(text ?? '').replace(/čp\.\s*/g, 'dům č. ').replace(/\s*\(\?\)/g, '?').replace(/\broz\.\s*/g, 'rozená ');

/** A transcription as [column, text] rows. "[Column] text" starts a row and the lines under it belong to it; text
 *  before the first column gets a row with an empty column name. No line is ever dropped. */
export function transcriptRows(orig: string | null | undefined): [string, string][] {
  const rows: [string, string][] = [];
  for (const line of (orig ?? '').split('\n')) {
    const m = line.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (m) rows.push([m[1], m[2]]);
    else if (rows.length) rows[rows.length - 1][1] += (rows[rows.length - 1][1] && '\n') + line;
    else if (line.trim()) rows.push(['', line]);
  }
  return rows;
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Split Czech prose into sentences without breaking on "čp. 7", "28. 4. 1867" or "č. 12". */
export const sentences = (t: string) => String(t || '').split(/(?<=[.!?])\s+(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ„])/).filter(Boolean);

/** Initials for a monogram: the first and the last capitalised word ("Jana (Johana) Nováková" → "JN"). */
export function initials(name: string): string {
  const w = name.split(/\s+/).filter((x) => /^\p{Lu}/u.test(x));
  return (w[0]?.[0] ?? '') + (w.length > 1 ? w[w.length - 1][0] : '');
}
