// Family pages show what we know, not how the research was run (web review 2026-11-15). Research notes in the data
// carry round and log numbers ("kolo 43", "deník 603 až 607"), Kekulé numbers after names ("Jan Novák (8)"),
// shelf references and file names. familyText() strips those from text shown on family pages: photo captions,
// relatives' cards, open questions, the "probable" popover. The data keeps them; era pages are not cleaned, because
// there "(43)" after a name is an age.

const RESEARCH_PAREN = /\s*\((?=[^()]*\b(?:kolo|deník|ISSUES|Zdroj [A-Z]|BillionGraves|sn\.|fol\.|pag\.|kniha \d|[^(),]{2,30}, \d{4}-\d\d-\d\d|viz \d))[^()]*\)/g;
const KEKULE = /(?<=\p{L}\.?)\s\((\d{1,3})(?:\s(?:a|×)\s\d{1,3})?\)/gu;

export function familyText(s: string | null | undefined): string {
  if (!s) return '';
  return s
    .replace(RESEARCH_PAREN, '')
    .replace(KEKULE, '')
    .replace(/[;,]?\s*\b(?:kolo|deník) \d+(?:\s*(?:až|–|-)\s*\d+)?/g, '')
    .replace(/[;,]\s*(?:prob|doc|fam|mh)\b/g, '')
    .replace(/\bISSUES\b/g, 'otevřené otázky')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;:!?)])/g, '$1')
    .trim();
}
