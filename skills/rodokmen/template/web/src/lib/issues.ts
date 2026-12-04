// Co hledáme: an ISSUES answer (data/osoby.py) that starts "Vyřešeno D. M. RRRR:" is a resolved question. Open
// questions are listed and counted; resolved ones go into a folded part of the page with their date and answer.
const DONE = /^Vyřešeno\b/;
const HEAD = /^Vyřešeno\s*(\d{1,2}\.\s*\d{1,2}\.\s*\d{4})?\s*:\s*/;

export const isResolved = (q: { text: string }) => DONE.test(q.text);

/** "Vyřešeno 13. 11. 2026: ano, …" → { date: '13. 11. 2026', sort: 20261113, answer: 'Ano, …' }. */
export function resolution(text: string): { date?: string; sort: number; answer: string } {
  const m = HEAD.exec(text);
  if (!m) return { sort: 0, answer: text };
  const rest = text.slice(m[0].length);
  const [d, mo, y] = (m[1] ?? '').split('.').map((s) => Number(s.trim()));
  return { date: m[1], sort: m[1] ? y * 10000 + mo * 100 + d : 0, answer: rest.charAt(0).toUpperCase() + rest.slice(1) };
}
