import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tradeSk } from './trades.ts';

test('a plain trade is translated, with its place when the event knows it', () => {
  assert.equal(tradeSk('kovář'), 'kováč');
  assert.equal(tradeSk('rychtář a sedlák'), 'richtár a sedliak');
  assert.equal(tradeSk('kovář v Holicích', 'v obci Holice', 'Holice'), 'kováč v obci Holice');
  assert.equal(tradeSk('sedlák v Dolní Rovni', 'v obci Dolní Roveň', 'Dolní Roveň'), 'sedliak v obci Dolní Roveň');
});

test('anything more than that stays Czech, never half translated', () => {
  for (const t of ['kovář v Holicích', 'železničář, výpravčí v Chrudimi', 'kovář; 1786 se přiženil do Holic', 'sedlák v Dolní Rovni čp. 7', 'opravář hodin']) {
    assert.equal(tradeSk(t, t === 'kovář v Holicích' ? '' : 'v obci X'), null, t);
  }
  for (const t of ['kovář v Holicích a rychtář', 'dělník v Americe', 'truhlář v Lomu jako podruh', 'kovář v Holešově']) {
    assert.equal(tradeSk(t, 'v obci Holice', 'Holice'), null, t);
  }
  assert.equal(tradeSk('kovář v Lomnici', 'v obci Lom', 'Lom'), null);
});
