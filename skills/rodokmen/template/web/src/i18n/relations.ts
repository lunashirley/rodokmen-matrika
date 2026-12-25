// Relationship words in Czech, Slovak and English.
// CZ: real words through two "pra" (otec, dědeček, pradědeček, prapradědeček), then "3× pradědeček", the digit
// counting the "pra". EN: father … great-great-grandfather, then "3rd great-grandfather", the digit counting the
// "greats". SK: starý otec, prastarý otec, praprastarý otec, then "3× prastarý otec". Same digit in every language,
// so a family that reads two of them can compare notes.
// Kept as code (not catalogue strings) because it is grammar: generations, gender, nesting.
import type { Relation, Sex } from '../lib/relations.ts';
import type { Lang } from './langs.ts';

const ordinal = (n: number) =>
  n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');

function upCs(g: number, f: boolean): string {
  if (g === 1) return f ? 'matka' : 'otec';
  const base = f ? 'babička' : 'dědeček';
  if (g === 2) return base;
  if (g <= 4) return 'pra'.repeat(g - 2) + base;
  return `${g - 2}× pra${base}`;
}
function upSk(g: number, f: boolean): string {
  if (g === 1) return f ? 'matka' : 'otec';
  const base = f ? 'stará mama' : 'starý otec';
  if (g === 2) return base;
  if (g <= 4) return 'pra'.repeat(g - 2) + base;
  return `${g - 2}× pra${base}`;
}
function upEn(g: number, f: boolean): string {
  if (g === 1) return f ? 'mother' : 'father';
  const base = f ? 'grandmother' : 'grandfather';
  if (g === 2) return base;
  if (g <= 4) return 'great-'.repeat(g - 2) + base;
  return `${ordinal(g - 2)} great-${base}`;
}
function downCs(g: number, f: boolean): string {
  if (g === 1) return f ? 'dcera' : 'syn';
  const base = f ? 'vnučka' : 'vnuk';
  if (g === 2) return base;
  if (g <= 4) return 'pra'.repeat(g - 2) + base;
  return `${g - 2}× pra${base}`;
}
function downSk(g: number, f: boolean): string {
  if (g === 1) return f ? 'dcéra' : 'syn';
  const base = f ? 'vnučka' : 'vnuk';
  if (g === 2) return base;
  if (g <= 4) return 'pra'.repeat(g - 2) + base;
  return `${g - 2}× pra${base}`;
}
function downEn(g: number, f: boolean): string {
  if (g === 1) return f ? 'daughter' : 'son';
  const base = f ? 'granddaughter' : 'grandson';
  if (g === 2) return base;
  if (g <= 4) return 'great-'.repeat(g - 2) + base;
  return `${ordinal(g - 2)} great-${base}`;
}

const UP = { cs: upCs, sk: upSk, en: upEn };
const DOWN = { cs: downCs, sk: downSk, en: downEn };

/** [man, woman] per language; the kinds that need more than a word are in relationWord. */
const WORDS = {
  self: { cs: ['to jsi ty', 'to jsi ty'], sk: ['to si ty', 'to si ty'], en: ['that is you', 'that is you'] },
  sibling: { cs: ['bratr', 'sestra'], sk: ['brat', 'sestra'], en: ['brother', 'sister'] },
  nibling: { cs: ['synovec', 'neteř'], sk: ['synovec', 'neter'], en: ['nephew', 'niece'] },
  'grand-nibling': { cs: ['prasynovec', 'praneteř'], sk: ['prasynovec', 'praneter'], en: ['grand-nephew', 'grand-niece'] },
  pibling: { cs: ['strýc', 'teta'], sk: ['strýko', 'teta'], en: ['uncle', 'aunt'] },
  'grand-pibling': { cs: ['prastrýc', 'prateta'], sk: ['prastrýko', 'prateta'], en: ['great-uncle', 'great-aunt'] },
  cousin: { cs: ['bratranec', 'sestřenice'], sk: ['bratranec', 'sesternica'], en: ['cousin', 'cousin'] },
  distant: { cs: ['vzdálený příbuzný', 'vzdálená příbuzná'], sk: ['vzdialený príbuzný', 'vzdialená príbuzná'], en: ['distant relative', 'distant relative'] },
  spouse: { cs: ['manžel', 'manželka'], sk: ['manžel', 'manželka'], en: ['husband', 'wife'] },
  'sibling-in-law': { cs: ['švagr', 'švagrová'], sk: ['švagor', 'švagriná'], en: ['brother-in-law', 'sister-in-law'] },
  'child-in-law': { cs: ['zeť', 'snacha'], sk: ['zať', 'nevesta'], en: ['son-in-law', 'daughter-in-law'] },
  'parent-in-law': { cs: ['tchán', 'tchyně'], sk: ['svokor', 'svokra'], en: ['father-in-law', 'mother-in-law'] },
  'step-parent': { cs: ['nevlastní otec', 'nevlastní matka'], sk: ['nevlastný otec', 'nevlastná matka'], en: ['stepfather', 'stepmother'] },
  'by-marriage': { cs: ['příbuzný sňatkem', 'příbuzná sňatkem'], sk: ['príbuzný sobášom', 'príbuzná sobášom'], en: ['related by marriage', 'related by marriage'] },
  'other-branch': { cs: ['z jiné větve rodu', 'z jiné větve rodu'], sk: ['z inej vetvy rodu', 'z inej vetvy rodu'], en: ['another branch', 'another branch'] },
} satisfies Record<string, Record<Lang, [string, string]>>;

/** Short word for a chip: "prapradědeček", "sestřenice", "3rd great-grandmother". sex = sex of the target. */
export function relationWord(rel: Relation, sex: Sex, lang: Lang): string {
  const f = sex === 'F';
  const word = (kind: keyof typeof WORDS) => WORDS[kind][lang][f ? 1 : 0];
  switch (rel.t) {
    case 'up': return UP[lang](rel.g, f);
    case 'down': return DOWN[lang](rel.g, f);
    case 'nibling': return word(rel.g === 1 ? 'nibling' : 'grand-nibling');
    case 'pibling': return word(rel.g === 1 ? 'pibling' : 'grand-pibling');
    case 'via-partner': {
      const inner = relationWord(rel.rel, sex, lang);
      const she = rel.partnerSex === 'F';
      return { cs: `${inner} ${she ? 'tvé partnerky' : 'tvého partnera'}`, sk: `${inner} ${she ? 'tvojej partnerky' : 'tvojho partnera'}`,
        en: `your partner's ${inner}` }[lang];
    }
    case 'via-children': {
      const inner = relationWord(rel.rel, sex, lang);
      return { cs: `${inner} ${rel.plural ? 'tvých dětí' : 'tvého dítěte'}`, sk: `${inner} ${rel.plural ? 'tvojich detí' : 'tvojho dieťaťa'}`,
        en: rel.plural ? `your children's ${inner}` : `your child's ${inner}` }[lang];
    }
    default: return word(rel.t);
  }
}

/** Longer form for the tooltip: adds the generation count to far ancestors ("6 generací nad tebou"). */
export function relationLong(rel: Relation, sex: Sex, lang: Lang, group = false): string {
  const word = relationWord(rel, sex, lang);
  if (rel.t !== 'up' || rel.g < 3) return word;
  const g = rel.g;
  return `${word}, ` + {
    cs: `${g} ${g < 5 ? 'generace' : 'generací'} nad ${group ? 'námi' : 'tebou'}`,
    sk: `${g} ${g < 5 ? 'generácie' : 'generácií'} nad ${group ? 'nami' : 'tebou'}`,
    en: `${g} generations above ${group ? 'us' : 'you'}`,
  }[lang];
}

// Czech and Slovak in the genitive ("z nás tří", "z nás troch").
const NUM: Record<Lang, Record<number, string>> = {
  cs: { 2: 'dvou', 3: 'tří', 4: 'čtyř', 5: 'pěti', 6: 'šesti', 7: 'sedmi' },
  sk: { 2: 'dvoch', 3: 'troch', 4: 'štyroch', 5: 'piatich', 6: 'šiestich', 7: 'siedmich' },
  en: { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven' },
};

/** Word for a root person when nobody is picked ("Jen se dívám"): "jedna z nás tří", or the tree's start when alone. */
export const oneOfRoots = (sex: Sex, lang: Lang, n: number) => {
  const num = NUM[lang][n] ?? n;
  const f = sex === 'F';
  return n <= 1
    ? { cs: 'výchozí osoba rodokmenu', sk: 'východisková osoba rodokmeňa', en: 'where the tree starts' }[lang]
    : { cs: `${f ? 'jedna' : 'jeden'} z nás ${num}`, sk: `${f ? 'jedna' : 'jeden'} z nás ${num}`, en: `one of us ${num}` }[lang];
};

/** "Jan, Eva a Petr" / "Jan, Eva and Petr". */
export const joinNames = (names: string[], lang: Lang) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${lang === 'en' ? 'and' : 'a'} ${names[names.length - 1]}`;

/** Who "Jen se dívám" looks as: "tří sourozenců" / "the three siblings", or the starting person. */
export const rootsWho = (n: number, lang: Lang) => {
  const num = NUM[lang][n] ?? n;
  return n <= 1
    ? { cs: 'výchozí osoby', sk: 'východiskovej osoby', en: 'the starting person' }[lang]
    : { cs: `${num} sourozenců`, sk: `${num} súrodencov`, en: `the ${num} siblings` }[lang];
};
