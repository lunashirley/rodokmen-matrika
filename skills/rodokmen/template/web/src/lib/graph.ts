// Builds the family graph (src/lib/relations.ts) from the export: ancestors from people[] (father, mother,
// spouse, marriage partners), living relatives from living[] (parents, spouse). Pure, no Astro imports.
import { FamilyGraph, type GraphNode, type Sex } from './relations.ts';

interface ExportPerson { slug: string; sex: Sex; father?: string | null; mother?: string | null; spouse?: string | null;
  events?: { partner?: { slug?: string } }[] }
interface ExportLiving { slug: string; sex: Sex; parents?: { s: string }[]; spouse?: { s: string } | null }
interface ExportSite { people: Record<string, ExportPerson>; living: Record<string, ExportLiving> }

export function buildGraph(site: ExportSite): FamilyGraph {
  const nodes = new Map<string, GraphNode>();
  const add = (slug: string, sex: Sex) => {
    if (!nodes.has(slug)) nodes.set(slug, { slug, sex, parents: [], spouses: [] });
    return nodes.get(slug)!;
  };
  const marry = (a: string, b: string) => {
    const na = nodes.get(a), nb = nodes.get(b);
    if (!na || !nb || a === b) return;
    if (!na.spouses.includes(b)) na.spouses.push(b);
    if (!nb.spouses.includes(a)) nb.spouses.push(a);
  };
  for (const p of Object.values(site.people)) add(p.slug, p.sex);
  for (const l of Object.values(site.living)) add(l.slug, l.sex);
  for (const p of Object.values(site.people)) {
    const node = nodes.get(p.slug)!;
    node.parents = [p.father, p.mother].filter((s): s is string => !!s && nodes.has(s));
  }
  for (const l of Object.values(site.living)) {
    nodes.get(l.slug)!.parents = (l.parents ?? []).map((r) => r.s).filter((s) => nodes.has(s));
  }
  for (const p of Object.values(site.people)) {
    if (p.spouse) marry(p.slug, p.spouse);
    for (const e of p.events ?? []) if (e.partner?.slug) marry(p.slug, e.partner.slug);
  }
  for (const l of Object.values(site.living)) if (l.spouse?.s) marry(l.slug, l.spouse.s);
  return new FamilyGraph([...nodes.values()]);
}
