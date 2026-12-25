import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enabledLangs } from '../i18n/langs.ts';
import { units } from './preklady-core.mjs';

test('without "jazyky" the site stays Czech and English', () => {
  assert.deepEqual(enabledLangs(undefined), ['cs', 'en']);
  assert.deepEqual(enabledLangs(['sk', 'de']), ['cs', 'sk']);
});

test('Slovak translations are looked up in the .sk. files', () => {
  const list = units({ site: { zajimavosti: [{ id: 'a', title: 'T', text: 'x' }] }, doby: null, stories: { pribeh: '' } }, 'sk');
  assert.deepEqual(list.map((u) => u.file), ['pribeh.sk.md', 'zajimavosti.sk.json']);
});

test('the home page, family lines, timeline events and Jak se žilo have units too', () => {
  const site = { config: { nazev: 'Rodokmen', uvod: { nadpis: 'Kováři' } }, lines: { a: { k: 8, name: 'Novákové' } },
    timeline: { events: [{ d: '1855-08', nadpis: 'Cholera v Holicích', text: 'x' }] } };
  const ids = units({ site, doby: null, stories: { jak_se_zilo_mouka: '---' } }, 'sk').map((u) => `${u.id} ${u.file}`);
  assert.deepEqual(ids, ['story:jak_se_zilo_mouka jak_se_zilo_mouka.sk.md', 'home:nazev web.sk.json', 'home:uvod web.sk.json',
    'line:8 web.sk.json', 'event:1855-08-cholera-v-holicich casova_osa.sk.json']);
});
