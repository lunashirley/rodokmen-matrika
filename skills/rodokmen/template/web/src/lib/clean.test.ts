// `npm test`: research codes stay off family pages (lib/clean.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyText } from './clean.ts';

test('drops Kekulé numbers after names, keeps years and house numbers', () => {
  assert.equal(familyText('Jan Novák (8) v uniformě.'), 'Jan Novák v uniformě.');
  assert.equal(familyText('Kdy se vzali Josef Kos a Johanna Malá (34 × 35)?'), 'Kdy se vzali Josef Kos a Johanna Malá?');
  assert.equal(familyText('Jan (8) bydlel 1922 v č. 175 (dům).'), 'Jan bydlel 1922 v č. 175 (dům).');
  assert.equal(familyText('narozen 1920 (?) v Holicích'), 'narozen 1920 (?) v Holicích');
});

test('drops research parentheses: rounds, log numbers, sources, shelf marks', () => {
  assert.equal(familyText('Je na fotce s matkou (maminka, 2026-11-13). Sčítání lidu 1921 (kolo 12): nar. 1909.'),
    'Je na fotce s matkou. Sčítání lidu 1921: nar. 1909.');
  assert.equal(familyText('hrob v Holicích (BillionGraves, kolo 43) a seznam (deník 603 až 607).'), 'hrob v Holicích a seznam.');
  assert.equal(familyText('jméno viz ISSUES'), 'jméno viz otevřené otázky');
  assert.equal(familyText('od rodiny; kolo 41, prob'), 'od rodiny');
});

test('empty input', () => {
  assert.equal(familyText(undefined), '');
});
