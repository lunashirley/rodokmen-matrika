// `npm test`: resolved vs open questions on Co hledáme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isResolved, resolution } from './issues.ts';

test('only answers starting with "Vyřešeno" are resolved', () => {
  assert.equal(isResolved({ text: 'Vyřešeno 13. 11. 2026: Anna.' }), true);
  assert.equal(isResolved({ text: 'Otevřené: nevíme.' }), false);
  assert.equal(isResolved({ text: 'Hypotéza: spíš ne.' }), false);
  assert.equal(isResolved({ text: 'Skoro vyřešeno: čp. 120.' }), false);
});

test('resolution splits the date off the answer', () => {
  assert.deepEqual(resolution('Vyřešeno 7. 11. 2026: ano, téměř jistě.'), { date: '7. 11. 2026', sort: 20261107, answer: 'Ano, téměř jistě.' });
  assert.deepEqual(resolution('Vyřešeno: Nováková.'), { date: undefined, sort: 0, answer: 'Nováková.' });
  assert.ok(resolution('Vyřešeno 14. 11. 2026: x').sort > resolution('Vyřešeno 13. 11. 2026: x').sort);
});
