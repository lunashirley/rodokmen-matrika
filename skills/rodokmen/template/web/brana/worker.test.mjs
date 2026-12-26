// The login gate (brana/worker.js) against a fake Cloudflare: env.ASSETS serves a few files from memory, the
// secrets are made up here. Run with `npm test` (plain node --test, no packages).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { _reset } from './worker.js';
import { LIMITS, OPEN_FILES, ROBOTS, answerHash, fingerprints, network, normalise, safeBack, sniff } from './spolecne.js';

const FILES = {
  '/': '<h1>Domů</h1>',
  '/osoba/petr-novak-1976/': '<h1>Petr</h1>',
  '/dvere/pohlednice.webp': 'RIFF-webp',
  '/dvere/rodokmen.json': '{"secret":1}',
  '/site.webmanifest': '{"name":"x"}',
  '/presmerovani.json': JSON.stringify({ exact: { '/dnes/': '/strom/', '/rodina/a-b/': '/osoba/a/' }, prefix: [['/dnes/', '/osoba/'], ['/zdroj/', '/zapis/']] }),
};
// Cloudflare answers a missing file with the built 404.html ("not_found_handling": "404-page"), picker included.
const NOT_FOUND = '<h1>404</h1><dialog id="picker"><button data-viewer="petr-novak-1980" data-name="Petr">Petr</button></dialog>';
const ASSETS = {
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path in FILES && req.headers.get('if-none-match') === '"same"') return new Response(null, { status: 304, headers: { etag: '"same"' } });
    return path in FILES
      ? new Response(FILES[path], { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=0, must-revalidate' } })
      : new Response(NOT_FOUND, { status: 404, headers: { 'content-type': 'text/html' } });
  },
};
const env = async () => ({ ASSETS, RODINA_OTAZKA: 'Jak se jmenoval pes u dědečka?', RODINA_OTISK: await answerHash('Alík'), RODINA_KLIC: 'k'.repeat(40) });
const get = (path, headers = {}) => new Request(`https://rodokmen.example${path}`, { headers });
const post = (answer, zpet = '/') => new Request('https://rodokmen.example/prihlaseni', {
  method: 'POST', body: new URLSearchParams({ odpoved: answer, zpet }),
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
});
const loginCookie = async (e) => (await worker.fetch(post('alik'), e)).headers.get('set-cookie').split(';')[0];

test('answers are compared without diacritics, case or spaces', () => {
  assert.equal(normalise(' Alík! '), 'alik');
});

test('without the cookie every page is the login page (401), with the question and no site content', async () => {
  _reset();
  const res = await worker.fetch(get('/osoba/petr-novak-1976/'), await env());
  assert.equal(res.status, 401);
  const html = await res.text();
  assert.match(html, /Jak se jmenoval pes u dědečka\?/);
  assert.doesNotMatch(html, /Petr/);
  assert.match(html, /name="zpet" value="\/osoba\/petr-novak-1976\/"/);
  assert.equal(res.headers.get('x-robots-tag'), ROBOTS);
});

test('English pages get the English login page', async () => {
  _reset();
  const html = await (await worker.fetch(get('/en/strom/'), await env())).text();
  assert.match(html, /<html lang="en">/);
  assert.match(html, />Enter</);
});

/** The table as a build with web.json "jazyky": ["cs","sk","en"] writes it. */
const withSlovak = async () => {
  const table = JSON.stringify({ ...JSON.parse(FILES['/presmerovani.json']), langs: ['cs', 'sk', 'en'] });
  return { ...(await env()), ASSETS: { fetch: (r) => (new URL(r.url).pathname === '/presmerovani.json' ? Promise.resolve(new Response(table)) : ASSETS.fetch(r)) } };
};

test('Slovak login only when the site has a Slovak version', async () => {
  _reset();
  const off = await (await worker.fetch(get('/sk/strom/'), await env())).text();
  assert.match(off, /<html lang="cs">/);
  assert.doesNotMatch(off, /Slovensky/);
  _reset();
  const on = await (await worker.fetch(get('/sk/strom/'), await withSlovak())).text();
  assert.match(on, /<html lang="sk">/);
  assert.match(on, />Vstúpiť</);
  assert.match(on, /<a href="\/\?jazyk=cs" lang="cs"[^>]*>Česky<\/a><span aria-current="true">Slovensky<\/span><a href="\/en\/"/);
  assert.match(await (await worker.fetch(get('/', { 'accept-language': 'sk-SK,sk;q=0.9' }), await withSlovak())).text(), /<html lang="sk">/);
  assert.match(await (await worker.fetch(get('/?jazyk=cs', { 'accept-language': 'sk-SK' }), await withSlovak())).text(), /<html lang="cs">/);
  _reset();
});

test('a wrong answer stays on the login page with a message', async () => {
  _reset();
  const res = await worker.fetch(post('pes'), await env());
  assert.equal(res.status, 401);
  assert.match(await res.text(), /To není ono/);
  assert.equal(res.headers.get('set-cookie'), null);
});

test('the right answer sets an HttpOnly cookie and goes back to the page asked for', async () => {
  _reset();
  const res = await worker.fetch(post('  ALÍK ', '/osoba/petr-novak-1976/'), await env());
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/osoba/petr-novak-1976/');
  const c = res.headers.get('set-cookie');
  assert.match(c, /^rodokmen=[A-Za-z0-9_-]{16}\.[0-9a-f]{64}; /);
  assert.match(c, /HttpOnly/);
  assert.match(c, /Secure/);
  assert.doesNotMatch(c, /alik/i);
});

test('with the cookie the site is served, marked noindex and private', async () => {
  _reset();
  const e = await env();
  const res = await worker.fetch(get('/osoba/petr-novak-1976/', { cookie: await loginCookie(e) }), e);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '<h1>Petr</h1>');
  assert.equal(res.headers.get('x-robots-tag'), ROBOTS);
  assert.match(res.headers.get('cache-control'), /^private/);
});

test('a forged or old cookie does not open the gate; a new key logs everyone out', async () => {
  _reset();
  const e = await env();
  const c = await loginCookie(e);
  assert.equal((await worker.fetch(get('/', { cookie: 'rodokmen=' + '0'.repeat(64) }), e)).status, 401);
  assert.equal((await worker.fetch(get('/', { cookie: c }), { ...e, RODINA_KLIC: 'n'.repeat(40) })).status, 401);
});

test('after login it never sends anyone to another site', async () => {
  for (const bad of ['//evil.example/', '/\\evil.example', 'https://evil.example/', '']) assert.equal(safeBack(bad), '/');
  assert.equal(safeBack('/strom/?osoba=jan-novak-1886'), '/strom/?osoba=jan-novak-1886');
  _reset();
  const res = await worker.fetch(post('alik', '//evil.example/'), await env());
  assert.equal(res.headers.get('location'), '/');
});

test('without the login an old address gives away nothing about where it leads', async () => {
  _reset();
  const e = await withSlovak();
  for (const p of ['/rodina/a-b/', '/dnes/petr-novak-1976/', '/dnes']) {
    const res = await worker.fetch(get(p), e);
    assert.equal(res.status, 401, p);
    assert.equal(res.headers.get('location'), null);
    assert.doesNotMatch(await res.text(), /\/osoba\/|\/strom\//);
  }
  _reset();
  assert.match(await (await worker.fetch(get('/sk/strom/'), e)).text(), /<html lang="sk">/);
  _reset();
});

test('answers are counted per network: over the limit even the right one waits', async () => {
  _reset();
  const seen = {};
  const POKUSY = { limit: async ({ key }) => ({ success: (seen[key] = (seen[key] ?? 0) + 1) <= 2 }) };
  const e = { ...(await env()), POKUSY };
  const from = (ip, answer) => { const r = post(answer); r.headers.set('cf-connecting-ip', ip); return worker.fetch(r, e); };
  assert.equal((await from('192.0.2.1', 'pes')).status, 401);
  assert.equal((await from('192.0.2.1', 'pes')).status, 401);
  const over = await from('192.0.2.1', 'alik');
  assert.equal(over.status, 429);
  assert.equal(over.headers.get('set-cookie'), null);
  assert.match(await over.text(), /Moc pokusů/);
  assert.equal((await from('192.0.2.2', 'alik')).status, 303);
  const broken = { ...e, POKUSY: { limit: async () => { throw new Error('down'); } } };
  assert.equal((await worker.fetch(post('alik'), broken)).status, 303);
});

test('one IPv6 connection is one network however its address is written', () => {
  assert.equal(network('192.0.2.1'), '192.0.2.1');
  assert.equal(network('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2');
  assert.equal(network('2001:db8:1:2::9'), '2001:db8:1:2');
  assert.equal(network('2001:db8::1'), '2001:db8:0:0');
  assert.equal(network('2001:db8::2:3'), network('2001:db8::1'));
});

test('old addresses redirect after the login; the table itself is not served', async () => {
  _reset();
  const e = await env();
  const c = { cookie: await loginCookie(e) };
  const r1 = await worker.fetch(get('/dnes/petr-novak-1976/', c), e);
  assert.equal(r1.status, 301);
  assert.equal(r1.headers.get('location'), 'https://rodokmen.example/osoba/petr-novak-1976/');
  assert.equal((await worker.fetch(get('/dnes', c), e)).headers.get('location'), 'https://rodokmen.example/strom/');
  assert.equal((await worker.fetch(get('/rodina/a-b/', c), e)).headers.get('location'), 'https://rodokmen.example/osoba/a/');
  assert.equal((await worker.fetch(get('/presmerovani.json'), e)).status, 404);
});

test('without the secrets the gate stays shut', async () => {
  _reset();
  const res = await worker.fetch(get('/'), { ASSETS });
  assert.equal(res.status, 503);
});

test('logging out clears the cookie', async () => {
  _reset();
  const res = await worker.fetch(get('/odhlasit/'), await env());
  assert.equal(res.status, 303);
  assert.match(res.headers.get('set-cookie'), /^rodokmen=; Max-Age=0/);
});

test('robots.txt is readable without login and shuts out every crawler, AI crawlers by name', async () => {
  _reset();
  const res = await worker.fetch(get('/robots.txt'), await env());
  assert.equal(res.status, 200);
  const txt = await res.text();
  for (const ua of ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended', '*']) assert.ok(txt.includes(`User-agent: ${ua}\nDisallow: /`), ua);
  assert.equal(res.headers.get('x-robots-tag'), ROBOTS);
  assert.match(ROBOTS, /noindex/); assert.match(ROBOTS, /noai/);
});

/* ---------------------------------------------------------------- several answers */
const multiEnv = async () => ({ ...(await env()), RODINA_OTISK: `${await answerHash('Alík')}, ${await answerHash('Jana')}\n${await answerHash('Johana')}` });

test('the question accepts every answer listed in RODINA_OTISK, with the same normalisation', async () => {
  _reset();
  const e = await multiEnv();
  assert.equal(fingerprints(e).length, 3);
  for (const a of ['alik', ' JANA ', 'Jóhana']) assert.equal((await worker.fetch(post(a), e)).status, 303, a);
  for (const a of ['Janka', 'Novák', '', ' ']) assert.equal((await worker.fetch(post(a), e)).status, 401, a);
});

test('a RODINA_OTISK with no valid fingerprint keeps the gate shut', async () => {
  _reset();
  assert.equal((await worker.fetch(get('/'), { ...(await env()), RODINA_OTISK: 'alik' })).status, 503);
});

const hmac = async (key, text) => {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
};

test('a cookie from before 29 Nov stays valid while its answer is accepted, and is swapped for a new one', async () => {
  _reset();
  const single = await env();
  const old = `rodokmen=${await hmac(single.RODINA_KLIC, `rodokmen-v1:${single.RODINA_OTISK}`)}`;
  const res = await worker.fetch(get('/', { cookie: old, accept: 'text/html' }), await multiEnv());
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie'), /^rodokmen=[A-Za-z0-9_-]{16}\./);
  const without = { ...single, RODINA_OTISK: await answerHash('Johana') };
  assert.equal((await worker.fetch(get('/', { cookie: old }), without)).status, 401);
});

/* ---------------------------------------------------------------- family link */
const CODE = 'Kx7Qm2Vb9Rt4Lp8Wz3Nc6Hs1';
const linkEnv = async () => ({ ...(await env()), RODINA_VSTUP: CODE });

test('the family link logs in with one tap and goes to the home page', async () => {
  _reset();
  const e = await linkEnv();
  const res = await worker.fetch(get(`/vstup/${CODE}`), e);
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/');
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
  const c = res.headers.get('set-cookie');
  assert.match(c, /^rodokmen=[A-Za-z0-9_-]{16}\.[0-9a-f]{64}; Max-Age=31536000; Path=\/; HttpOnly; Secure; SameSite=Lax$/);
  assert.equal((await worker.fetch(get(`/vstup/${CODE}/`), e)).status, 303);
  assert.equal((await worker.fetch(get('/osoba/petr-novak-1976/', { cookie: c.split(';')[0] }), e)).status, 200);
});

test('a wrong family link shows the normal login page, with no hint and without the code', async () => {
  _reset();
  const e = await linkEnv();
  for (const bad of [`${CODE}x`, CODE.slice(0, -1), CODE.toLowerCase(), '', 'x'.repeat(24)]) {
    const res = await worker.fetch(get(`/vstup/${bad}`), e);
    assert.equal(res.status, 401, bad);
    assert.equal(res.headers.get('set-cookie'), null);
    const html = await res.text();
    assert.match(html, /Jak se jmenoval pes u dědečka\?/);
    assert.match(html, /name="zpet" value="\/"/);
    assert.doesNotMatch(html, /To není ono|vstup/);
  }
});

test('a new code shuts the old link; people already in stay in; a new key logs them out', async () => {
  _reset();
  const e = await linkEnv();
  const c = (await worker.fetch(get(`/vstup/${CODE}`), e)).headers.get('set-cookie').split(';')[0];
  const rotated = { ...e, RODINA_VSTUP: 'Zz9Yy8Xx7Ww6Vv5Uu4Tt3Ss2' };
  assert.equal((await worker.fetch(get(`/vstup/${CODE}`), rotated)).status, 401);
  assert.equal((await worker.fetch(get('/', { cookie: c }), rotated)).status, 200);
  const res = await worker.fetch(get(`/vstup/${CODE}`, { cookie: c }), rotated);
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('set-cookie'), null);
  assert.equal((await worker.fetch(get('/', { cookie: c }), { ...e, RODINA_KLIC: 'n'.repeat(40) })).status, 401);
});

test('without RODINA_VSTUP, or with a short one, there is no family link', async () => {
  _reset();
  assert.equal((await worker.fetch(get(`/vstup/${CODE}`), await env())).status, 401);
  assert.equal((await worker.fetch(get('/vstup/kratky'), { ...(await env()), RODINA_VSTUP: 'kratky' })).status, 401);
});

test('chat apps drawing a link preview get the site name only, no cookie', async () => {
  _reset();
  const res = await worker.fetch(get(`/vstup/${CODE}`, { 'user-agent': 'WhatsApp/2.23.20.0 A' }), await linkEnv());
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('set-cookie'), null);
  assert.doesNotMatch(await res.text(), /form|Domů/);
});

/* ---------------------------------------------------------------- Doplnit */
function fakeKV() {
  const store = new Map();
  const calls = [];
  return {
    store, calls,
    async get(key) { calls.push(['get', key]); return store.has(key) ? store.get(key).value : null; },
    async put(key, value, opts) { calls.push(['put', key]); store.set(key, { value, opts }); },
    async list({ prefix = '' } = {}) {
      calls.push(['list', prefix]);
      return { list_complete: true, keys: [...store.keys()].filter((n) => n.startsWith(prefix)).map((name) => ({ name, metadata: store.get(name).opts?.metadata })) };
    },
    async delete(key) { calls.push(['delete', key]); store.delete(key); },
  };
}
const kvEnv = async () => ({ ...(await env()), DOPLNENI: fakeKV() });
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const HEIC = new Uint8Array([0, 0, 0, 0x18, ...new TextEncoder().encode('ftypheic'), 0, 0, 0, 0]);
const PDF = new TextEncoder().encode('%PDF-1.7\n');
const fields = (extra = {}) => ({ stranka: '/osoba/petr-novak-1976/', tyka_se: 'Petr Novák', od: 'jana-novakova-1953', text: 'Strýc hrál na harmoniku.', ...extra });
function contribution(cookie, { lang = 'cs', files = [], ...extra } = {}, headers = {}) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields(extra))) fd.append(k, v);
  for (const f of files) fd.append('soubory', f);
  return new Request(`https://rodokmen.example${lang === 'cs' ? '' : `/${lang}`}/doplnit/`, { method: 'POST', body: fd, headers: { ...(cookie ? { cookie } : {}), ...headers } });
}
const stored = (kv) => [...kv.store.keys()].filter((k) => !k.startsWith('limit:'));

test('Doplnit is refused without a valid login cookie, and nothing is stored', async () => {
  _reset();
  const e = await kvEnv();
  for (const c of [null, 'rodokmen=' + '0'.repeat(64), 'rodokmen=AAAAAAAAAAAAAAAA.' + '0'.repeat(64)]) {
    const res = await worker.fetch(contribution(c), e);
    assert.equal(res.status, 401);
    assert.match(await res.text(), /Jak se jmenoval pes/);
  }
  assert.deepEqual(e.DOPLNENI.calls, []);
});

test('a submission is stored privately with its photos and goes to the thank-you page', async () => {
  _reset();
  const e = await kvEnv();
  const c = await loginCookie(e);
  const res = await worker.fetch(contribution(c, { files: [new File([JPEG], 'IMG_1.jpg', { type: 'image/jpeg' }), new File([HEIC], 'IMG_2.HEIC', { type: '' }), new File([PDF], 'list.pdf')], jmeno: 'Jana', kontakt: '777 123 456' }), e);
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/doplnit/dekujeme/?zpet=%2Fosoba%2Fpetr-novak-1976%2F');
  const keys = stored(e.DOPLNENI);
  const msgKey = keys.find((k) => k.startsWith('zprava:'));
  assert.match(msgKey, /^zprava:\d{8}-\d{6}-[0-9a-f]{6}$/);
  assert.equal(keys.length, 5);
  assert.equal(keys.at(-2), msgKey, 'the message is written after its files');
  assert.equal(keys.at(-1), `cek:${msgKey.slice(7)}`, 'then its waiting-list title');
  const msg = JSON.parse(e.DOPLNENI.store.get(msgKey).value);
  assert.equal(msg.od, 'jana-novakova-1953');
  assert.equal(msg.tyka_se, 'Petr Novák');
  assert.equal(msg.stranka, '/osoba/petr-novak-1976/');
  assert.equal(msg.jmeno, undefined, 'typed name, relation and contact are no longer taken');
  assert.equal(msg.kontakt, undefined);
  assert.match(msg.zarizeni, /^[A-Za-z0-9_-]{16}$/);
  assert.deepEqual(msg.soubory.map((f) => [f.pripona, f.nazev]), [['jpg', 'IMG_1.jpg'], ['heic', 'IMG_2.HEIC'], ['pdf', 'list.pdf']]);
  assert.deepEqual([...e.DOPLNENI.store.get(msg.soubory[0].klic).value], [...JPEG]);
  const en = await worker.fetch(contribution(c, { lang: 'en' }), e);
  assert.equal(en.headers.get('location'), '/en/doplnit/dekujeme/?zpet=%2Fosoba%2Fpetr-novak-1976%2F');
  const sk = await worker.fetch(contribution(c, { lang: 'sk' }), { ...e, ASSETS: (await withSlovak()).ASSETS });
  assert.equal(sk.status, 303, 'a Slovak form is accepted');
});

test('Doplnit takes only JPG, PNG, HEIC and PDF, judged by content, not by name', async () => {
  _reset();
  assert.equal(sniff(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])).ext, 'png');
  const e = await kvEnv();
  const c = await loginCookie(e);
  for (const f of [new File(['MZ fake exe'], 'fotka.jpg', { type: 'image/jpeg' }), new File(['<svg/>'], 'a.svg'), new File([new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d])], 'video.mp4')]) {
    const res = await worker.fetch(contribution(c, { files: [f] }), e);
    assert.equal(res.status, 415, f.name);
    assert.match(await res.text(), /JPG, PNG, HEIC nebo PDF/);
  }
  assert.deepEqual(stored(e.DOPLNENI), []);
});

test('Doplnit caps file size and count, text length, and needs a text', async () => {
  _reset();
  const e = await kvEnv();
  const c = await loginCookie(e);
  const big = new Uint8Array(LIMITS.fileBytes + 1); big.set(JPEG);
  assert.equal((await worker.fetch(contribution(c, { files: [new File([big], 'velka.jpg')] }), e)).status, 413);
  const six = Array.from({ length: LIMITS.files + 1 }, (_, i) => new File([JPEG], `${i}.jpg`));
  assert.equal((await worker.fetch(contribution(c, { files: six }), e)).status, 413);
  assert.equal((await worker.fetch(contribution(c, { text: 'x'.repeat(LIMITS.text + 1) }), e)).status, 400);
  assert.equal((await worker.fetch(contribution(c, { text: '' }), e)).status, 400);
  const tooLong = await worker.fetch(new Request('https://rodokmen.example/doplnit/', { method: 'POST', body: 'x', headers: { cookie: c, 'content-length': String(LIMITS.totalBytes + 2 * 1024 * 1024) } }), e);
  assert.equal(tooLong.status, 413);
  assert.deepEqual(stored(e.DOPLNENI), []);
});

test('Doplnit allows a few submissions per device per hour', async () => {
  _reset();
  const e = await kvEnv();
  const c = await loginCookie(e);
  for (let i = 0; i < LIMITS.perHour; i++) assert.equal((await worker.fetch(contribution(c), e)).status, 303);
  const res = await worker.fetch(contribution(c), e);
  assert.equal(res.status, 429);
  assert.match(await res.text(), /za hodinu/);
  assert.equal((await worker.fetch(contribution(await loginCookie(e)), e)).status, 303, 'another device is not blocked');
});

test('Doplnit refuses posts from other sites and says so when storage is missing', async () => {
  _reset();
  const e = await kvEnv();
  const c = await loginCookie(e);
  assert.equal((await worker.fetch(contribution(c, {}, { origin: 'https://evil.example' }), e)).status, 403);
  assert.equal((await worker.fetch(contribution(c, {}, { origin: 'https://rodokmen.example' }), e)).status, 303);
  const off = await worker.fetch(contribution(c), await env());
  assert.equal(off.status, 503);
});

test('submissions are never readable through the site: the worker only writes them', async () => {
  _reset();
  const e = await kvEnv();
  const c = await loginCookie(e);
  await worker.fetch(contribution(c, { files: [new File([JPEG], 'a.jpg')] }), e);
  const [msgKey] = stored(e.DOPLNENI).filter((k) => k.startsWith('zprava:'));
  const id = msgKey.slice('zprava:'.length);
  for (const p of ['/doplnit/', `/doplnit/${id}`, `/${msgKey}`, `/soubor:${id}:1`, `/doplneni/${id}/`, '/en/doplnit/', `/doplnit/?id=${id}`]) {
    const res = await worker.fetch(get(p, { cookie: c }), e);
    assert.equal(res.status, 404, p);
    assert.doesNotMatch(await res.text(), /harmoniku|Jana/);
  }
  assert.deepEqual(e.DOPLNENI.calls.filter(([op, k]) => op !== 'put' && !k?.startsWith('limit:')), []);
});

const waitingList = async (e, cookie) => worker.fetch(get('/doplnit/cekaji.json', cookie ? { cookie } : {}), e);

test('the waiting list needs the login: without it, the login page and no titles', async () => {
  _reset();
  const e = await kvEnv();
  const c = await loginCookie(e);
  await worker.fetch(contribution(c), e);
  for (const bad of [null, 'rodokmen=AAAAAAAAAAAAAAAA.' + '0'.repeat(64)]) {
    const res = await waitingList(e, bad);
    assert.equal(res.status, 401);
    const html = await res.text();
    assert.match(html, /Jak se jmenoval pes/);
    assert.doesNotMatch(html, /Petr|jana-novakova/);
  }
});

test('the waiting list shows titles only: who, about whom, when, how many files; never the text or files', async () => {
  _reset();
  const e = await kvEnv();
  const c = await loginCookie(e);
  await worker.fetch(contribution(c, { files: [new File([JPEG], 'tajna-fotka.jpg'), new File([PDF], 'rodny-list.pdf')] }), e);
  await worker.fetch(contribution(c, { od: '', tyka_se: 'Holice', stranka: '/misto/holice/', text: 'Oprava čísla domu.' }), e);
  await worker.fetch(contribution(c, { od: '../../evil', text: 'x' }), e);
  const before = e.DOPLNENI.calls.length;
  const res = await waitingList(e, c);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control'), /private/);
  assert.equal(res.headers.get('x-robots-tag'), ROBOTS);
  const body = await res.text();
  const list = JSON.parse(body);
  assert.equal(list.length, 3);
  for (const row of list) assert.deepEqual(Object.keys(row).sort(), ['id', 'od', 'prislo', 'soubory', 'stranka', 'tyka_se']);
  const petr = list.find((r) => r.tyka_se === 'Petr Novák' && r.soubory === 2);
  assert.equal(petr.od, 'jana-novakova-1953');
  assert.equal(list.find((r) => r.tyka_se === 'Holice').od, '');
  assert.ok(list.every((r) => r.od !== '../../evil'), 'a made-up sender id is dropped');
  assert.doesNotMatch(body, /harmoniku|Oprava čísla|tajna-fotka|rodny-list|zprava:|soubor:|zarizeni/);
  assert.deepEqual(e.DOPLNENI.calls.slice(before), [['list', 'cek:']], 'the list reads only the cek: keys, never a message or a file');
});

test('a sorted submission leaves the waiting list', async () => {
  _reset();
  const e = await kvEnv();
  const c = await loginCookie(e);
  await worker.fetch(contribution(c), e);
  const [cek] = [...e.DOPLNENI.store.keys()].filter((k) => k.startsWith('cek:'));
  await e.DOPLNENI.delete(cek);   // what `npm run doplneni -- --zpracovano <id>` does
  assert.deepEqual(JSON.parse(await (await waitingList(e, c)).text()), []);
});

test('the login page loads only the open files, which are served without the cookie; nothing else is', async () => {
  _reset();
  const e = await env();
  const html = await (await worker.fetch(get('/'), e)).text();
  const assets = [...html.matchAll(/(?:src="|url\(|rel="(?:icon|apple-touch-icon)" href=")(\/[^")]+)/g)].map((m) => m[1]);
  assert.ok(assets.includes('/dvere/pohlednice.webp') && assets.includes('/dvere/titul.woff2'), 'postcard and title font on the login page');
  for (const a of assets) assert.ok(OPEN_FILES.has(a), `${a} is not an open file`);
  for (const p of ['/dvere/pohlednice.webp', '/site.webmanifest']) {
    const res = await worker.fetch(get(p), e);
    assert.equal(res.status, 200, p);
    assert.equal(res.headers.get('x-robots-tag'), ROBOTS);
  }
  for (const p of ['/dvere/rodokmen.json', '/dvere/', '/dvere/pohlednice.webp/../../osoba/petr-novak-1976/']) {
    const res = await worker.fetch(get(p), e);
    assert.equal(res.status, 401, p);
    assert.doesNotMatch(await res.text(), /secret|Petr/);
  }
  const posted = await worker.fetch(new Request('https://rodokmen.example/dvere/pohlednice.webp', { method: 'POST' }), e);
  assert.equal(posted.status, 401);
});

test('an open file missing from the site says only "Not found" before login, never the built 404 page', async () => {
  _reset();
  const e = await env();
  const missing = [...OPEN_FILES].filter((p) => !(p in FILES));
  assert.ok(missing.length > 0);
  for (const p of missing) {
    const res = await worker.fetch(get(p), e);
    assert.equal(res.status, 404, p);
    assert.equal(await res.text(), 'Not found', p);
    assert.equal(res.headers.get('x-robots-tag'), ROBOTS);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  }
  assert.equal((await worker.fetch(get('/dvere/pohlednice.webp', { 'if-none-match': '"same"' }), e)).status, 304, 'an unchanged file is still 304');
  const inside = await worker.fetch(get('/neni/', { cookie: await loginCookie(e) }), e);
  assert.match(await inside.text(), /id="picker"/, 'the family still gets the full 404 page');
});
