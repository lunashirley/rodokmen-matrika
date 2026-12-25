// Family relationships between any two people of the site, from parent and spouse links over the whole graph
//. Pure functions, no Astro imports, so `npm test` can run them with plain Node.
//
// Result is a structured Relation; words in Czech and English come from src/i18n/relations.ts.

import type { Lang } from '../i18n/langs.ts';

export type Sex = 'M' | 'F';

export interface GraphNode {
  slug: string;
  sex: Sex;
  parents: string[];
  spouses: string[];
}

export type Relation =
  | { t: 'self' }
  | { t: 'up'; g: number }              // ancestor, g generations above (1 = parent)
  | { t: 'down'; g: number }            // descendant, g generations below (1 = child)
  | { t: 'sibling' }
  | { t: 'nibling'; g: number }         // child (g 1) or grandchild (g 2) of a sibling
  | { t: 'pibling'; g: number }         // sibling (g 1) or uncle's level (g 2) of a parent
  | { t: 'cousin' }                     // first cousin
  | { t: 'distant' }                    // blood relative further out
  | { t: 'spouse' }
  | { t: 'sibling-in-law' }
  | { t: 'child-in-law' }
  | { t: 'parent-in-law' }
  | { t: 'step-parent' }
  | { t: 'by-marriage' }
  | { t: 'via-partner'; rel: Relation; partnerSex: Sex }
  | { t: 'via-children'; rel: Relation; plural: boolean }   // target is an ancestor of the viewer's own children
  | { t: 'other-branch' };

export class FamilyGraph {
  readonly nodes: Map<string, GraphNode>;
  private upCache = new Map<string, Map<string, number>>();

  constructor(nodes: GraphNode[]) {
    this.nodes = new Map(nodes.map((n) => [n.slug, n]));
  }

  /** Every ancestor of slug (and slug itself at 0) with the number of generations between them. */
  ancestors(slug: string): Map<string, number> {
    const hit = this.upCache.get(slug);
    if (hit) return hit;
    const out = new Map<string, number>([[slug, 0]]);
    let level = [slug];
    for (let g = 1; level.length; g++) {
      const next: string[] = [];
      for (const s of level) {
        for (const p of this.nodes.get(s)?.parents ?? []) {
          if (!out.has(p)) { out.set(p, g); next.push(p); }
        }
      }
      level = next;
    }
    this.upCache.set(slug, out);
    return out;
  }

  /** Nearest common ancestor of a and b: [ancestor, generations from a, generations from b], or null. */
  common(a: string, b: string): [string, number, number] | null {
    const ua = this.ancestors(a);
    const ub = this.ancestors(b);
    let best: [string, number, number] | null = null;
    for (const [slug, da] of ua) {
      const db = ub.get(slug);
      if (db === undefined) continue;
      if (!best || da + db < best[1] + best[2] || (da + db === best[1] + best[2] && da < best[1])) best = [slug, da, db];
    }
    return best;
  }

  /** The viewer's children descended from target: the word of the nearest one, and whether more than one is. */
  viaChildren(viewer: string, target: string): Relation | null {
    const kids = [...this.nodes.values()].filter((n) => n.parents.includes(viewer) && this.ancestors(n.slug).has(target));
    if (!kids.length) return null;
    const rel = this.blood(kids[0].slug, target);
    return rel && rel.t === 'up' ? { t: 'via-children', rel, plural: kids.length > 1 } : null;
  }

  /** Blood relationship of target as seen from viewer, or null when they share no ancestor in the data. */
  blood(viewer: string, target: string): Relation | null {
    if (viewer === target) return { t: 'self' };
    const c = this.common(viewer, target);
    if (!c) return null;
    const [, a, b] = c;
    if (b === 0) return { t: 'up', g: a };
    if (a === 0) return { t: 'down', g: b };
    if (a === 1 && b === 1) return { t: 'sibling' };
    if (a === 1) return b <= 3 ? { t: 'nibling', g: b - 1 } : { t: 'distant' };
    if (b === 1) return a <= 3 ? { t: 'pibling', g: a - 1 } : { t: 'distant' };
    if (a === 2 && b === 2) return { t: 'cousin' };
    return { t: 'distant' };
  }

  /** Relationship of target as seen from viewer: blood first, then through marriages. */
  relate(viewer: string, target: string): Relation {
    const blood = this.blood(viewer, target);
    if (blood) return blood;
    const v = this.nodes.get(viewer);
    const t = this.nodes.get(target);
    if (!v || !t) return { t: 'other-branch' };
    if (v.spouses.includes(target)) return { t: 'spouse' };
    // Target married into the family of the viewer.
    for (const s of t.spouses) {
      const r = this.blood(viewer, s);
      if (!r) continue;
      if (r.t === 'sibling') return { t: 'sibling-in-law' };
      if (r.t === 'down' && r.g === 1) return { t: 'child-in-law' };
      if (r.t === 'up' && r.g === 1) return { t: 'step-parent' };
      return { t: 'by-marriage' };
    }
    // Viewer married into the family of the target.
    for (const s of v.spouses) {
      const r = this.blood(s, target);
      if (!r) continue;
      if (r.t === 'up' && r.g === 1) return { t: 'parent-in-law' };
      if (r.t === 'sibling') return { t: 'sibling-in-law' };
      return this.viaChildren(viewer, target) ?? { t: 'via-partner', rel: r, partnerSex: this.nodes.get(s)?.sex ?? 'M' };
    }
    return this.viaChildren(viewer, target) ?? { t: 'other-branch' };
  }

  /** People on the way from viewer to target, viewer first, target last (empty if no line connects them).
   *  Up from the viewer to the nearest common ancestor, then down; through the viewer's partner if needed, or
   *  through the target's partner when the target married into the family (a stepfather). */
  path(viewer: string, target: string): string[] {
    const viaBlood = this.bloodPath(viewer, target);
    if (viaBlood.length) return viaBlood;
    const v = this.nodes.get(viewer);
    for (const s of v?.spouses ?? []) {
      const rest = this.bloodPath(s, target);
      if (rest.length) return [viewer, ...rest];
    }
    for (const s of this.nodes.get(target)?.spouses ?? []) {
      const way = this.bloodPath(viewer, s);
      if (way.length) return [...way, target];
    }
    return [];
  }

  private bloodPath(from: string, to: string): string[] {
    if (from === to) return [from];
    const c = this.common(from, to);
    if (!c) return [];
    const [top] = c;
    const up = this.chain(from, top);
    const down = this.chain(to, top).reverse();
    return [...up, ...down.slice(1)];
  }

  /** from, parent, grandparent … ancestor (follows the shortest route). */
  private chain(from: string, ancestor: string): string[] {
    const out = [from];
    let cur = from;
    let left = this.ancestors(from).get(ancestor);
    while (cur !== ancestor && left !== undefined && left > 0) {
      const next = (this.nodes.get(cur)?.parents ?? []).find((p) => this.ancestors(p).get(ancestor) === left! - 1);
      if (!next) break;
      out.push(next);
      cur = next;
      left -= 1;
    }
    return out;
  }
}

/** Same relationship for everyone in the group (e.g. the three siblings), else null. */
export function shared(graph: FamilyGraph, viewers: string[], target: string): Relation | null {
  const rels = viewers.map((v) => graph.relate(v, target));
  const first = JSON.stringify(rels[0]);
  return rels.every((r) => JSON.stringify(r) === first) ? rels[0] : null;
}

/** A word one viewer uses for one relative instead of the rule (osoby.py OSLOVENI, export relationWords):
 *  one viewer calls a stepfather "otec" and the birth father "biologický otec". Only that viewer, never the siblings. */
export interface RelationWordOverride { viewer: string; target: string; cs: string; sk?: string; en: string }
export function overrideWord(list: RelationWordOverride[], viewer: string, target: string, lang: Lang): string | null {
  if (viewer === 'nobody') return null;
  const o = list.find((x) => x.viewer === viewer && x.target === target);
  return o ? o[lang] ?? o.cs : null;
}
