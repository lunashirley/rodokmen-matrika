// The family a house belonged to, for its label on the village map ("Novákovi", "Horáčkovi", "Dvorští").
// Takes the names of the people linked to the house (domy.json people, in data order) and picks the most frequent
// men's surname (women's "-ová"/"-á" forms only when there is no man); ties go to the first one named.

const surname = (name: string) => name.replace(/\s*\(.*?\)\s*/g, ' ').trim().split(/\s+/).pop() ?? '';
const feminine = (s: string) => /(ová|á)$/.test(s);

/** Czech family plural of a men's surname: Kovář → Kovářovi, Horáček → Horáčkovi, Dvorský → Dvorští. */
export function familyPlural(s: string): string {
  if (/ský$/.test(s)) return s.replace(/ský$/, 'ští');
  if (/cký$/.test(s)) return s.replace(/cký$/, 'čtí');
  if (/ý$/.test(s)) return s.replace(/ý$/, 'í');
  if (/a$/.test(s)) return s.replace(/a$/, 'ovi');
  if (/ek$/.test(s)) return s.replace(/ek$/, 'kovi');
  if (/ec$/.test(s)) return s.replace(/ec$/, 'covi');
  return s + 'ovi';
}

export function houseFamily(names: string[]): string | null {
  const all = names.map(surname).filter(Boolean);
  const men = all.filter((s) => !feminine(s));
  const pool = men.length ? men : all;
  if (!pool.length) return null;
  const count = new Map<string, number>();
  for (const s of pool) count.set(s, (count.get(s) ?? 0) + 1);
  const best = pool.reduce((a, b) => ((count.get(b) ?? 0) > (count.get(a) ?? 0) ? b : a));
  return men.length ? familyPlural(best) : best;
}
