// `npm test`: the prerender rules never touch logout, the family link, the Doplnit form or files (lib/speculation.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speculationRules } from './speculation.ts';

type Rule = { href_matches?: string; not?: Rule; or?: Rule[]; and?: Rule[]; selector_matches?: string };
const BASE = 'https://rodina.example/osoba/x/';
const matches = (r: Rule, url: string): boolean => {
  if (r.and) return r.and.every((x) => matches(x, url));
  if (r.or) return r.or.some((x) => matches(x, url));
  if (r.not) return !matches(r.not, url);
  if (r.href_matches) return new URLPattern(r.href_matches, BASE).test(new URL(url, BASE).href);
  return false;   // selector_matches: a plain link has none of the excluded attributes
};
const rules = JSON.parse(speculationRules());

test('prerenders pages, with or without a query', () => {
  for (const u of ['/', '/strom/', '/strom/?osoba=jan-novak-1861', '/osoba/josef-novak-1902/', '/en/mista/', '/zapis/n-1902-12/']) {
    assert.ok(matches(rules.prerender[0].where, u), u);
  }
});

test('never prerenders pages that act on load, or files', () => {
  for (const u of ['/odhlasit/', '/odhlasit', '/vstup/abc123', '/doplnit/', '/doplnit/?o=%2Fosoba%2Fx%2F', '/en/doplnit/',
    '/doby/foto.jpg', '/animace/a.mp4', '/zdroje/scan.webp']) {
    assert.ok(!matches(rules.prerender[0].where, u), u);
    assert.ok(!matches(rules.prefetch[0].where, u), u);
  }
});
