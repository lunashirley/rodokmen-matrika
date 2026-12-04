// "Kdo jsi?" picker: every living relative from site.viewers, by first name, grouped by
// family branch so brothers, sisters and cousins sit together.
//
// Branch = the couple a viewer descends from:
//   kind "a" (in the ancestor tree, anchor depth 0 at Kekulé k): their parents, 2k and 2k + 1
//            (k 1 joins the siblings under 2 + 3; k 3 joins her sister under 6 + 7);
//   kind "l": their anchors are that couple already;
//   partners (no anchors, partnerOf): their partner's branch.
// Branches and people keep the export's order. Names are never declined, so groups carry no
// heading; a hairline separates them.
import type { Viewer } from './site';

export interface PickerEntry {
  id: string;
  name: string;      // first word of the given name: "Jana Marie" -> "Jana"
  knownAs?: string;
  initial: string;
  sex: 'M' | 'F';
}

const firstName = (v: Viewer) => v.given.trim().split(/\s+/)[0] || v.id;

export function viewerGroups(viewers: Viewer[]): PickerEntry[][] {
  const byId = new Map(viewers.map((v) => [v.id, v]));
  const branch = (v: Viewer, seen = new Set<string>()): string => {
    if (v.partnerOf && byId.has(v.partnerOf) && !seen.has(v.id)) return branch(byId.get(v.partnerOf)!, seen.add(v.id));
    if (v.kind === 'a' && v.anchors.length === 1 && v.anchors[0].depth === 0) {
      const k = v.anchors[0].k;
      return `${2 * k}+${2 * k + 1}`;
    }
    return v.anchors.map((a) => a.k).sort((a, b) => a - b).join('+') || `self:${v.id}`;
  };
  const groups = new Map<string, PickerEntry[]>();
  for (const v of viewers) {
    const key = branch(v);
    const name = firstName(v);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push({ id: v.id, name, knownAs: v.knownAs, initial: name.charAt(0).toUpperCase(), sex: v.sex });
  }
  return [...groups.values()];
}
