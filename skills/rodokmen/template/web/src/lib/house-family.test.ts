import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyPlural, houseFamily } from './house-family.ts';

test('Czech family plurals of the surnames on our houses', () => {
  const cases: [string, string][] = [['Hora', 'Horovi'], ['Procházka', 'Procházkovi'], ['Horáček', 'Horáčkovi'],
    ['Sedlák', 'Sedlákovi'], ['Bureš', 'Burešovi'], ['Dvorský', 'Dvorští'], ['Němec', 'Němcovi'], ['Kubík', 'Kubíkovi']];
  for (const [s, plural] of cases) assert.equal(familyPlural(s), plural);
});

test('the most frequent men’s surname wins, the first named breaks ties', () => {
  assert.equal(houseFamily(['Václav Hora', 'Jan Hora', 'Marie Horová']), 'Horovi');
  assert.equal(houseFamily(['Jakub (Kuba) Horáček', 'Jan Horáček']), 'Horáčkovi');
  assert.equal(houseFamily(['Jana Malá', 'Hubert Kubík', 'Pavel Kubík']), 'Kubíkovi');
  assert.equal(houseFamily(['Pavel Bureš', 'Marie Burešová', 'Josef Procházka', 'Johanna Procházková']), 'Burešovi');
  assert.equal(houseFamily(['Tomáš Dvorský', 'Marie Dvorská', 'Jan Sedlák']), 'Dvorští');
});

test('only women: their surname as written; nobody: null', () => {
  assert.equal(houseFamily(['Anna Sedláková']), 'Sedláková');
  assert.equal(houseFamily([]), null);
});
