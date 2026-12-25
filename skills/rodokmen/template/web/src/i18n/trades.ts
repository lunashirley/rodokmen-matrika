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

/** "rychtář a sedlák" → "richtár a sedliak"; "kovář v Holicích" → "kováč" + ` ${where}` when the event knows the place.
 *  null when a word is not on the list. */
export function tradeSk(text: string, where = ''): string | null {
  const m = text.trim().match(/^(.+?)( ve? \p{Lu}[^,;(]*)?$/u);
  if (!m || (m[2] && (!where || /\d/.test(m[2])))) return null;
  const words = m[1].split(/( a |, )/);
  const out = words.map((w, i) => (i % 2 ? w : SK[w.toLowerCase()]));
  return out.every(Boolean) ? out.join('') + (m[2] ? ` ${where}` : '') : null;
}
