// `npm test`: an uncertain reading marks the word itself (dotted, with the tap tip), never a raised "?" (art review item 8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryQuote, plainHtml } from './plain.ts';

const mark = (w: string) => `<abbr class="unsure" tabindex="0" role="button" title="nejisté čtení" data-tip="nejisté čtení">${w}</abbr>`;

test('"word (?)" becomes the word, dotted', () => {
  assert.equal(plainHtml('syn domkáře (?) z Holic', 'cs'), `syn ${mark('domkáře')} z Holic`);
  assert.equal(plainHtml('dcera Antonína Loha…ka (?), čtvrtníka', 'cs'), `dcera Antonína ${mark('Loha…ka')}, čtvrtníka`);
  assert.equal(memoryQuote('a Jana (?) u nás', true, 'cs', 'cs'), `„a ${mark('Jana')} u nás“`);
  assert.doesNotMatch(plainHtml('Wáclawa Nowaka (?) z Holitz (?)', 'cs'), />\?</);
});

test('monogram initials: first and last capitalised word', async () => {
  const { initials } = await import('./plain.ts');
  assert.equal(initials('Jana (Johana) Nováková'), 'JN');
  assert.equal(initials('Josef Kovář'), 'JK');
  assert.equal(initials('Ondřej'), 'O');
});
