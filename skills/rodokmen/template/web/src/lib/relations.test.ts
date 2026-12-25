// `npm test`: relationship engine and words. Plain Node test runner, no extra packages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FamilyGraph, overrideWord, shared, type GraphNode } from './relations.ts';
import { relationWord, relationLong } from '../i18n/relations.ts';

// A small invented family: grandparents G1 + G2; their children A (m) and B (f); A + wife W have C;
// B has D; C has E. X is married to C and has no parents in the data.
const n = (slug: string, sex: 'M' | 'F', parents: string[] = [], spouses: string[] = []): GraphNode => ({ slug, sex, parents, spouses });
const g = new FamilyGraph([
  n('g1', 'M', [], ['g2']), n('g2', 'F', [], ['g1']),
  n('a', 'M', ['g1', 'g2'], ['w']), n('w', 'F', [], ['a']), n('b', 'F', ['g1', 'g2']),
  n('c', 'M', ['a', 'w'], ['x']), n('x', 'F', [], ['c']), n('d', 'F', ['b']), n('e', 'F', ['c', 'x']),
]);
const word = (v: string, t: string, lang: 'cs' | 'sk' | 'en' = 'cs') => relationWord(g.relate(v, t), g.nodes.get(t)!.sex, lang);

test('ancestors and descendants', () => {
  assert.equal(word('c', 'a'), 'otec');
  assert.equal(word('c', 'g2'), 'babička');
  assert.equal(word('e', 'g1'), 'pradědeček');
  assert.equal(word('g1', 'e'), 'pravnučka');
  assert.equal(word('e', 'g1', 'en'), 'great-grandfather');
});

test('side relatives', () => {
  assert.equal(word('a', 'b'), 'sestra');
  assert.equal(word('c', 'b'), 'teta');
  assert.equal(word('b', 'c'), 'synovec');
  assert.equal(word('c', 'd'), 'sestřenice');
  assert.equal(word('d', 'c', 'en'), 'cousin');
  assert.equal(word('e', 'b'), 'prateta');
});

test('marriage', () => {
  assert.equal(word('c', 'x'), 'manželka');
  assert.equal(word('b', 'w'), 'švagrová');
  assert.equal(word('a', 'x'), 'snacha');
  assert.equal(word('x', 'a'), 'tchán');
  // x has a child (e) descended from g1, so the word runs through the child, not the partner
  assert.equal(word('x', 'g1'), 'pradědeček tvého dítěte');
  assert.equal(word('x', 'g1', 'en'), "your child's great-grandfather");
  assert.equal(word('d', 'x'), 'příbuzná sňatkem');
});

test('through children: the viewer is not descended from the target, her children are', () => {
  // y has two children (k1, k2) by a son of g1, as a mother has with her husband's line; y herself is not in the family
  const h = new FamilyGraph([
    n('g1', 'M', [], ['g2']), n('g2', 'F', [], ['g1']), n('a', 'M', ['g1', 'g2'], ['w']), n('w', 'F', [], ['a']),
    n('c', 'M', ['a', 'w'], ['y']), n('y', 'F', [], ['c']), n('k1', 'F', ['c', 'y']), n('k2', 'M', ['c', 'y']),
    n('z', 'F', [], ['q']), n('q', 'M', [], ['z']),
  ]);
  const w = (v: string, t: string, lang: 'cs' | 'en' = 'cs') => relationWord(h.relate(v, t), h.nodes.get(t)!.sex, lang);
  assert.equal(w('y', 'g1'), 'pradědeček tvých dětí');
  assert.equal(w('y', 'g2'), 'prababička tvých dětí');
  assert.equal(w('y', 'g1', 'en'), "your children's great-grandfather");
  assert.equal(w('y', 'a'), 'tchán');                        // parent-in-law still wins
  assert.equal(w('y', 'c'), 'manžel');                      // spouse still wins
  assert.equal(w('z', 'g1'), 'z jiné větve rodu');          // no children, no partner in the family
});

test('paths go up to the nearest common ancestor and down again', () => {
  assert.deepEqual(g.path('e', 'g1'), ['e', 'c', 'a', 'g1']);
  assert.deepEqual(g.path('c', 'd'), ['c', 'a', 'g1', 'b', 'd']);
  assert.deepEqual(g.path('x', 'a'), ['x', 'c', 'a']);
  // x married into the family: the way to her runs to her husband c, then across (as to a stepfather)
  assert.deepEqual(g.path('d', 'x'), ['d', 'b', 'g1', 'a', 'c', 'x']);
});

test('far generations use the counted form in both languages', () => {
  const rel = { t: 'up', g: 6 } as const;
  assert.equal(relationWord(rel, 'M', 'cs'), '4× pradědeček');
  assert.equal(relationWord(rel, 'F', 'en'), '4th great-grandmother');
  assert.equal(relationLong(rel, 'M', 'cs'), '4× pradědeček, 6 generací nad tebou');
  assert.equal(relationWord({ t: 'up', g: 5 }, 'M', 'en'), '3rd great-grandfather');
});

test('shared relation of a group is null when they disagree', () => {
  assert.deepEqual(shared(g, ['c', 'd'], 'g1'), { t: 'up', g: 2 });
  assert.equal(shared(g, ['a', 'b'], 'c'), null);
});

test('a per-viewer word replaces the rule for that viewer only', () => {
  const list = [{ viewer: 'ema', target: 'karel', cs: 'otec', en: 'father' }];
  assert.equal(overrideWord(list, 'ema', 'karel', 'cs'), 'otec');
  assert.equal(overrideWord(list, 'ema', 'karel', 'en'), 'father');
  assert.equal(overrideWord(list, 'petr', 'karel', 'cs'), null);
  assert.equal(overrideWord(list, 'nobody', 'karel', 'cs'), null);
  assert.equal(overrideWord(list, 'ema', 'someone-else', 'cs'), null);
});


test('Slovak has its own words, not Czech or English ones', () => {
  const sk = (v: string, t: string) => word(v, t, 'sk');
  assert.equal(sk('c', 'g1'), 'starý otec');
  assert.equal(sk('e', 'g2'), 'prastará mama');
  assert.equal(relationWord({ t: 'up', g: 6 } as never, 'F', 'sk'), '4× prastará mama');
  assert.equal(sk('b', 'c'), 'synovec');
  assert.equal(sk('c', 'd'), 'sesternica');
  assert.equal(sk('x', 'a'), 'svokor');
  assert.equal(sk('x', 'g1'), 'prastarý otec tvojho dieťaťa');
  assert.equal(relationLong({ t: 'up', g: 5 } as never, 'M', 'sk'), '3× prastarý otec, 5 generácií nad tebou');
});
