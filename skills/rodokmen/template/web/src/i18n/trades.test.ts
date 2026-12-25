import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tradeSk } from './trades.ts';

test('a plain trade is translated, with its place when the event knows it', () => {
  assert.equal(tradeSk('kovář'), 'kováč');
  assert.equal(tradeSk('rychtář a sedlák'), 'richtár a sedliak');
  assert.equal(tradeSk('kovář v Holicích', 'v obci Holice'), 'kováč v obci Holice');
});

test('anything more than that stays Czech, never half translated', () => {
  for (const t of ['kovář v Holicích', 'železničář, výpravčí v Chrudimi', 'kovář; 1786 se přiženil do Holic', 'sedlák v Dolní Rovni čp. 7', 'opravář hodin']) {
    assert.equal(tradeSk(t, t === 'kovář v Holicích' ? '' : 'v obci X'), null, t);
  }
});
