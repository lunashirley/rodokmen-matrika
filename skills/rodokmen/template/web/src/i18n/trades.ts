// Trades and standings from the registers in Slovak. An occupation is Czech data text, but it is the first thing a
// person's page says, and the old trades are a short list of words, so /sk/ translates the plain ones. Anything more
// than a trade (and perhaps where) stays as written, marked lang="cs".
const SK: Record<string, string> = {
  'bednář': 'debnár', 'čeledín': 'sluha', 'dělník': 'robotník', 'dělnice': 'robotníčka', 'domkář': 'domkár', 'domkářka': 'domkárka',
  'děvečka': 'slúžka', 'havíř': 'baník', 'horník': 'baník', 'hospodář': 'gazda', 'hostinský': 'hostinský', 'hrnčíř': 'hrnčiar', 'chalupník': 'chalupník',
  'kameník': 'kamenár', 'kočí': 'kočiš', 'kolář': 'kolár', 'koželuh': 'garbiar', 'kovář': 'kováč', 'krejčí': 'krajčír', 'lékař': 'lekár',
  'měšťan': 'mešťan', 'mlynář': 'mlynár', 'myslivec': 'horár', 'nádeník': 'nádenník', 'ovčák': 'ovčiar', 'pastýř': 'pastier',
  'pekař': 'pekár', 'podruh': 'podruh', 'podruhyně': 'podruhyňa', 'pradlena': 'práčka', 'rolník': 'roľník', 'rychtář': 'richtár',
  'řezník': 'mäsiar', 'řídící učitel': 'riadiaci učiteľ', 'sedlák': 'sedliak', 'sládek': 'sládok', 'služka': 'slúžka', 'soukeník': 'súkenník', 'starosta': 'starosta',
  'strojvedoucí': 'rušňovodič', 'švadlena': 'krajčírka', 'švec': 'obuvník', 'tesař': 'tesár', 'tkadlec': 'tkáč', 'topič': 'kurič', 'truhlář': 'stolár',
  'učitel': 'učiteľ', 'učitelka': 'učiteľka', 'úředník': 'úradník', 'voják': 'vojak', 'zahradník': 'záhradník', 'zámečník': 'zámočník',
  'zedník': 'murár', 'zemědělec': 'roľník', 'železničář': 'železničiar',
};

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** "Dolní Rovni" is an inflected "Dolní Roveň": word by word the same stem and about the same length. */
function samePlace(inflected: string, name: string): boolean {
  const a = plain(inflected).split(/\s+/), b = plain(name).split(/\s+/);
  return a.length === b.length && a.every((w, i) => {
    let n = 0;
    while (n < w.length && w[n] === b[i][n]) n++;
    return n > b[i].length / 2 && Math.abs(w.length - b[i].length) <= 2;
  });
}

/** "rychtář a sedlák" → "richtár a sedliak"; "kovář v Holicích" → "kováč" + ` ${where}` when that is the event's own `place`.
 *  null when a word is not on the list or the text says more than that. */
export function tradeSk(text: string, where = '', place = ''): string | null {
  const m = text.trim().match(/^(.+?)(?: ve? (\p{Lu}[^,;(]*))?$/u);
  if (!m || (m[2] && (!where || !samePlace(m[2], place)))) return null;
  const words = m[1].split(/( a |, )/);
  const out = words.map((w, i) => (i % 2 ? w : SK[w.toLowerCase()]));
  return out.every(Boolean) ? out.join('') + (m[2] ? ` ${where}` : '') : null;
}
