// Relationship words in Czech and English.
// CZ: real words through two "pra" (otec, dědeček, pradědeček, prapradědeček), then "3× pradědeček", the digit
// counting the "pra". EN: father … great-great-grandfather, then "3rd great-grandfather", the digit counting the
// "greats". Same digit in both languages, so a bilingual family can compare notes.
// Kept as code (not catalogue strings) because it is grammar: generations, gender, nesting.
import type { Relation, Sex } from '../lib/relations.ts';

type Lang = 'cs' | 'en';

const ordinal = (n: number) =>
  n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');

function upCs(g: number, f: boolean): string {
  if (g === 1) return f ? 'matka' : 'otec';
  const base = f ? 'babička' : 'dědeček';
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
function downEn(g: number, f: boolean): string {
  if (g === 1) return f ? 'daughter' : 'son';
  const base = f ? 'granddaughter' : 'grandson';
  if (g === 2) return base;
  if (g <= 4) return 'great-'.repeat(g - 2) + base;
  return `${ordinal(g - 2)} great-${base}`;
}

/** Short word for a chip: "prapradědeček", "sestřenice", "3rd great-grandmother". sex = sex of the target. */
export function relationWord(rel: Relation, sex: Sex, lang: Lang): string {
  const f = sex === 'F';
  const cs = lang === 'cs';
  switch (rel.t) {
    case 'self': return cs ? 'to jsi ty' : 'that is you';
    case 'up': return cs ? upCs(rel.g, f) : upEn(rel.g, f);
    case 'down': return cs ? downCs(rel.g, f) : downEn(rel.g, f);
    case 'sibling': return cs ? (f ? 'sestra' : 'bratr') : (f ? 'sister' : 'brother');
    case 'nibling':
      if (rel.g === 1) return cs ? (f ? 'neteř' : 'synovec') : (f ? 'niece' : 'nephew');
      return cs ? (f ? 'praneteř' : 'prasynovec') : (f ? 'grand-niece' : 'grand-nephew');
    case 'pibling':
      if (rel.g === 1) return cs ? (f ? 'teta' : 'strýc') : (f ? 'aunt' : 'uncle');
      return cs ? (f ? 'prateta' : 'prastrýc') : (f ? 'great-aunt' : 'great-uncle');
    case 'cousin': return cs ? (f ? 'sestřenice' : 'bratranec') : 'cousin';
    case 'distant': return cs ? (f ? 'vzdálená příbuzná' : 'vzdálený příbuzný') : 'distant relative';
    case 'spouse': return cs ? (f ? 'manželka' : 'manžel') : (f ? 'wife' : 'husband');
    case 'sibling-in-law': return cs ? (f ? 'švagrová' : 'švagr') : (f ? 'sister-in-law' : 'brother-in-law');
    case 'child-in-law': return cs ? (f ? 'snacha' : 'zeť') : (f ? 'daughter-in-law' : 'son-in-law');
    case 'parent-in-law': return cs ? (f ? 'tchyně' : 'tchán') : (f ? 'mother-in-law' : 'father-in-law');
    case 'step-parent': return cs ? (f ? 'nevlastní matka' : 'nevlastní otec') : (f ? 'stepmother' : 'stepfather');
    case 'by-marriage': return cs ? (f ? 'příbuzná sňatkem' : 'příbuzný sňatkem') : 'related by marriage';
    case 'via-partner': {
      const inner = relationWord(rel.rel, sex, lang);
      if (cs) return `${inner} ${rel.partnerSex === 'F' ? 'tvé partnerky' : 'tvého partnera'}`;
      return `your partner's ${inner}`;
    }
    case 'via-children': {
      const inner = relationWord(rel.rel, sex, lang);
      if (cs) return `${inner} ${rel.plural ? 'tvých dětí' : 'tvého dítěte'}`;
      return rel.plural ? `your children's ${inner}` : `your child's ${inner}`;
    }
    case 'other-branch': return cs ? 'z jiné větve rodu' : 'another branch';
  }
}

/** Longer form for the tooltip: adds the generation count to far ancestors ("6 generací nad tebou"). */
export function relationLong(rel: Relation, sex: Sex, lang: Lang, group = false): string {
  const word = relationWord(rel, sex, lang);
  if (rel.t !== 'up' || rel.g < 3) return word;
  const g = rel.g;
  if (lang === 'en') return `${word}, ${g} generations above ${group ? 'us' : 'you'}`;
  const gen = g < 5 ? 'generace' : 'generací';
  return `${word}, ${g} ${gen} nad ${group ? 'námi' : 'tebou'}`;
}

const CS_GEN: Record<number, string> = { 2: 'dvou', 3: 'tří', 4: 'čtyř', 5: 'pěti', 6: 'šesti', 7: 'sedmi' };
const EN_NUM: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven' };

/** Word for a root person when nobody is picked ("Jen se dívám"): "jedna z nás tří", or the tree's start when alone. */
export const oneOfRoots = (sex: Sex, lang: Lang, n: number) => {
  if (n <= 1) return lang === 'cs' ? 'výchozí osoba rodokmenu' : 'where the tree starts';
  return lang === 'cs' ? `${sex === 'F' ? 'jedna' : 'jeden'} z nás ${CS_GEN[n] ?? n}` : `one of us ${EN_NUM[n] ?? n}`;
};

/** "Jan, Eva a Petr" / "Jan, Eva and Petr". */
export const joinNames = (names: string[], lang: Lang) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${lang === 'cs' ? 'a' : 'and'} ${names[names.length - 1]}`;

/** Who "Jen se dívám" looks as: "tří sourozenců" / "the three siblings", or the starting person. */
export const rootsWho = (n: number, lang: Lang) =>
  n <= 1 ? (lang === 'cs' ? 'výchozí osoby' : 'the starting person')
    : (lang === 'cs' ? `${CS_GEN[n] ?? n} sourozenců` : `the ${EN_NUM[n] ?? n} siblings`);
