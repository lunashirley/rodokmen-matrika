// `npm test`: matching big events to a life by rule (lived-core.ts), on invented people.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageAt, aliveAt, livedThrough, sentence, type LifeEventRule, type LivedInput } from './lived-core.ts';

const rule = (id: string, date: string, more: Partial<LifeEventRule> = {}): LifeEventRule => ({
  id, date, card: date, ages: [6, 120], weight: 3, group: id, textM: `Bylo mu {vek}, když [${id}].`, textF: `Bylo jí {vek}, když [${id}].`, sources: [], ...more,
});
const person = (more: Partial<LivedInput> = {}): LivedInput => ({
  sex: 'M', birth: { date: { y: 1820, m: 3, d: 10, q: 'exact' } }, death: { date: { y: 1880, m: 1, d: 2, q: 'exact' } },
  presence: [{ place: 'holice', y: 1845, kind: 'marriage' }], ...more,
});

test('age at the event, about when the birth is estimated', () => {
  assert.deepEqual(ageAt({ y: 1820, m: 9, d: 10, q: 'exact' }, '1848-09-07'), { age: 27, about: false });
  assert.deepEqual(ageAt({ y: 1820, q: 'approx' }, '1848-09-07'), { age: 28, about: true });
  assert.equal(ageAt({ y: 1820, q: 'before' }, '1848-09-07'), null);
});

test('alive only with a later death or a later record of their own', () => {
  assert.ok(aliveAt(person(), '1848-09-07'));
  assert.ok(!aliveAt(person({ death: { date: { y: 1847, q: 'exact' } } }), '1848-09-07'));
  assert.ok(!aliveAt(person({ death: undefined, presence: [{ place: 'x', y: 1840, kind: 'marriage' }] }), '1848-09-07'));
  assert.ok(aliveAt(person({ death: undefined, attested: [{ y: 1850, kind: 'occupation' }] }), '1848-09-07'));
  assert.ok(!aliveAt(person({ death: { date: { y: 1845, q: 'before' } }, attested: [{ y: 1850, kind: 'occupation' }] }), '1848-09-07'));
  assert.ok(aliveAt(person({ death: undefined, attested: [{ y: 1851, kind: 'childbirth' }] }), '1848-09-07'));
  assert.ok(!aliveAt(person({ death: undefined, attested: [{ y: 1851, kind: 'record' }] }), '1848-09-07'));
});

test('local events need the village at that time; one per group; at most three, oldest first', () => {
  const rules = [
    rule('robota', '1848-09-07', { group: 'r' }),
    rule('robota-holice', '1848-07-01', { group: 'r', weight: 5, places: ['holice'] }),
    rule('vlak', '1871-01-01', { places: ['lhota'] }),
    rule('a', '1830-01-01'), rule('b', '1860-01-01'), rule('c', '1866-01-01', { weight: 1 }),
  ];
  assert.deepEqual(livedThrough(person(), rules).map((h) => h.rule.id), ['a', 'robota-holice', 'b']);
  assert.deepEqual(livedThrough(person({ living: true }), rules), []);
  assert.deepEqual(livedThrough(person({ sex: 'F' }), [rule('odvod', '1848-01-01', { sex: 'M' })]), []);
});

test('the place is where they lived, not where they belonged or lie', () => {
  const p = person({ presence: [{ place: 'holice', y: 1845, kind: 'origin' }, { place: 'holice', y: 1880, kind: 'burial' }] });
  assert.deepEqual(livedThrough(p, [rule('x', '1848-07-01', { places: ['holice'] })]), []);
});

test('sentence: age filled in, link words split out', () => {
  assert.deepEqual(sentence('Bylo mu {vek}, když v roce 1848 [skončila robota].', 21, true, 'asi'),
    { before: 'Bylo mu asi 21, když v roce 1848 ', link: 'skončila robota', after: '.' });
});
