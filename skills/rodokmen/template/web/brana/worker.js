// Family login gate for Cloudflare (a Worker in front of the static site in dist/). The answer is checked here on
// the server, the cookie is a signed token the browser cannot read (HttpOnly), and nothing secret is in the repo or
// in dist/. Cloudflare secrets (`npx wrangler secret put …`, RUNBOOK "Rodinné přihlášení"):
//   RODINA_OTAZKA  the family question shown on the login page
//   RODINA_OTISK   SHA-256 of "rodokmen:" + the normalised answer (scripts/brana-otisk.mjs prints it); several
//                  accepted answers = several fingerprints separated by commas
//   RODINA_KLIC    a long random string that signs the cookie; changing it logs everyone out
//   RODINA_VSTUP   optional: the code of the family link /vstup/<code> (scripts/brana-odkaz.mjs makes one)
// wrangler.jsonc has run_worker_first: true, so every file of the site passes through here. Without the first three
// secrets the gate stays shut (503), it never opens by default.
// Old addresses from the first site are redirected (dist/presmerovani.json, made by the build) only after the login: the
// new address can name an ancestor.
// Answers are counted per network (POKUSY in wrangler.jsonc); without that binding the gate only slows wrong ones down.
// Behind the gate: the "Doplnit" form (/doplnit/, the (+) in the header) posts here; submissions go to the KV namespace
// DOPLNENI. The worker never reads a submission back: next to each one it writes a small "cek:<id>" key whose metadata
// holds only who sent it, about whom and how many files, and /doplnit/cekaji.json lists those (titles of what still
// waits to be sorted). The owner downloads submissions with `npm run doplneni` (scripts/doplneni.mjs), which also clears
// "cek:" keys once they are sorted.

import { COVER, STYLE } from './dvere.js';
import { LIMITS, ROBOTS, answerHash, fingerprints, hex, network, normalise, safeBack, sniff, OPEN_FILES } from './spolecne.js';

const COOKIE = 'rodokmen';
const YEAR = 60 * 60 * 24 * 365;
const MB = 1024 * 1024;
const ROBOTS_TXT = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'CCBot',
  'Google-Extended', 'PerplexityBot', 'Bytespider', 'Applebot-Extended', 'meta-externalagent', 'Amazonbot', '*']
  .map((ua) => `User-agent: ${ua}\nDisallow: /\n`).join('\n');
// Chat apps fetch a shared link to draw a preview. They get the site name only and no cookie.
const PREVIEW_BOT = /WhatsApp|facebookexternalhit|Facebot|meta-external|TelegramBot|Twitterbot|Slackbot|Discordbot|SkypeUriPreview|Viber|LinkedInBot|Iframely|Embedly|redditbot|Googlebot|bingbot|Applebot/i;

async function sign(env, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.RODINA_KLIC), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)));
}

/** Compares two strings in time that does not depend on where they differ. */
function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const randomId = (bytes) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes))))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** A new login: "<device id>.<signature>". The id lets the Doplnit limit count per device; only RODINA_KLIC signs it. */
async function newCookie(env) {
  const id = randomId(12);
  const value = `${id}.${await sign(env, `rodokmen-v2:${id}`)}`;
  return `${COOKIE}=${value}; Max-Age=${YEAR}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

function cookie(request, name) {
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

/** The logged-in device's id, "v1" for a cookie from before 29 Nov 2026, or null. */
async function visitor(request, env) {
  const c = cookie(request, COOKIE);
  if (!c) return null;
  const dot = c.indexOf('.');
  if (dot > 0) {
    const id = c.slice(0, dot);
    return /^[A-Za-z0-9_-]{16}$/.test(id) && same(c.slice(dot + 1), await sign(env, `rodokmen-v2:${id}`)) ? id : null;
  }
  // The old cookie signed the single fingerprint; it stays valid while that answer is still accepted.
  let ok = false;
  for (const h of fingerprints(env)) ok = same(c, await sign(env, `rodokmen-v1:${h}`)) || ok;
  return ok ? 'v1' : null;
}

async function rightAnswer(env, answer) {
  if (!normalise(answer)) return false;
  const h = await answerHash(answer);
  let ok = false;
  for (const x of fingerprints(env)) ok = same(h, x) || ok;
  return ok;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const slowDown = () => new Promise((r) => setTimeout(r, 600));

/** Too many answers from one network. A failing counter lets the answer through: the question still guards the door. */
async function tooMany(request, env) {
  if (!env.POKUSY) return false;
  const key = network(request.headers.get('cf-connecting-ip') || 'unknown');
  return !(await env.POKUSY.limit({ key }).catch(() => ({ success: true }))).success;
}

/** Where each language's home is, and its name in the switch. Which ones the family uses: `langs` in the redirect table.
 *  ?jazyk=cs: at the bare / a Slovak or English browser would get its own language again. */
const LANG = { cs: ['Česky', '/?jazyk=cs'], sk: ['Slovensky', '/sk/'], en: ['English', '/en/'] };
const TEXT = {
  cs: { title: 'Příběh naší rodiny', lead: 'Rodinný web, jen pro rodinu.', enter: 'Vstoupit', wrong: 'To není ono, zkuste to znovu.', many: 'Moc pokusů najednou. Zkuste to znovu za minutu.',
    help: 'Nevíte? Zeptejte se toho, kdo vám odkaz poslal.', langs: 'Jazyk', back: 'Zpět', notSent: 'Neodesláno', nothingSaved: 'Nic se neuložilo.',
    off: 'Posílání doplnění zatím není zapnuté.', missing: 'Chybí text.',
    too_long: 'Text je moc dlouhý. Nejvýš 10 000 znaků.',
    too_many: 'Najednou jde poslat nejvýš 5 souborů.',
    too_big: 'Soubory jsou moc velké. Každý může mít nejvýš 10 MB, všechny dohromady 25 MB.',
    bad_type: 'Tenhle druh souboru neumíme přijmout. Pošli JPG, PNG, HEIC nebo PDF.',
    too_often: 'Teď toho přišlo moc najednou. Zkus to prosím znovu za hodinu.' },
  sk: { title: 'Príbeh našej rodiny', lead: 'Rodinný web, len pre rodinu.', enter: 'Vstúpiť', wrong: 'To nie je ono, skúste to znova.', many: 'Priveľa pokusov naraz. Skúste to znova o minútu.',
    help: 'Neviete? Opýtajte sa toho, kto vám odkaz poslal.', langs: 'Jazyk', back: 'Späť', notSent: 'Neodoslané', nothingSaved: 'Nič sa neuložilo.',
    off: 'Posielanie doplnení zatiaľ nie je zapnuté.', missing: 'Chýba text.',
    too_long: 'Text je príliš dlhý. Najviac 10 000 znakov.',
    too_many: 'Naraz sa dá poslať najviac 5 súborov.',
    too_big: 'Súbory sú príliš veľké. Každý môže mať najviac 10 MB, všetky spolu 25 MB.',
    bad_type: 'Tento druh súboru nevieme prijať. Pošli JPG, PNG, HEIC alebo PDF.',
    too_often: 'Teraz toho prišlo priveľa naraz. Skús to, prosím, znova o hodinu.' },
  en: { title: 'Příběh naší rodiny', lead: 'A family website, for the family only.', enter: 'Enter', wrong: 'That is not it, please try again.', many: 'Too many tries at once. Please try again in a minute.',
    help: 'Not sure? Ask whoever sent you the link.', langs: 'Language', back: 'Back', notSent: 'Not sent', nothingSaved: 'Nothing was saved.',
    off: 'Sending additions is not switched on yet.', missing: 'The text is missing.',
    too_long: 'The text is too long. 10,000 characters at most.',
    too_many: 'You can send 5 files at most at a time.',
    too_big: 'The files are too large. 10 MB each at most, 25 MB all together.',
    bad_type: 'We cannot take this kind of file. Please send JPG, PNG, HEIC or PDF.',
    too_often: 'A lot has come in at once. Please try again in an hour.' },
};

function page(lang, title, body, status) {
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="${ROBOTS}"><meta name="theme-color" content="#4A0404"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': ROBOTS } });
}

/** `problem`: null, 'wrong' or 'many' (a key of TEXT). */
function loginPage(env, lang, back, problem = null) {
  const t = TEXT[lang];
  const langs = siteLangs().map((l) => (l === lang ? `<span aria-current="true">${LANG[l][0]}</span>` : `<a href="${LANG[l][1]}" lang="${l}" hreflang="${l}">${LANG[l][0]}</a>`)).join('');
  return page(lang, t.title, `<main class="door"><header class="cover"><h1>${esc(t.title)}</h1>${COVER}</header>
<div class="in"><p class="lead">${esc(t.lead)}</p><form method="post" action="/prihlaseni"><input type="hidden" name="zpet" value="${esc(back)}">
<label class="q" for="a">${esc(env.RODINA_OTAZKA)}</label><input id="a" name="odpoved" autocomplete="off" autocapitalize="off" spellcheck="false" required autofocus${problem ? ' aria-invalid="true" aria-describedby="err"' : ''}>
<button type="submit">${esc(t.enter)}</button><p class="err" id="err" role="alert">${problem ? esc(t[problem]) : ''}</p></form>
<p class="help">${esc(t.help)}</p><nav class="lang" aria-label="${esc(t.langs)}">${langs}</nav></div></main>`, problem === 'many' ? 429 : 401);
}

/** A Doplnit submission that was refused: the reason, "nothing was saved" and a way back to the filled-in form. */
function refused(lang, reason, status, back = '/') {
  const t = TEXT[lang];
  return page(lang, t.notSent, `<main class="plain"><h1>${esc(t.notSent)}</h1><p class="err" role="alert">${esc(t[reason])}</p><p>${esc(t.nothingSaved)}</p>
<a class="b" href="${esc(back)}" onclick="history.back();return false">${esc(t.back)}</a></main>`, status);
}

/** `address` is the path, with the query when there is one. */
function langOf(address, request) {
  const [path, query] = address.split('?');
  const langs = siteLangs();
  const inPath = path.match(/^\/(sk|en)(?:\/|$)/)?.[1];
  if (inPath && langs.includes(inPath)) return inPath;
  const wants = path === '/' && !/(^|&)jazyk=/.test(query ?? '') && (request.headers.get('accept-language') || '').match(/^(sk|en)\b/i)?.[1].toLowerCase();
  return wants && langs.includes(wants) ? wants : 'cs';
}

let table = null;
/** The site's languages, from the build (integrations/redirects.mjs). A table from before they were in it: Czech and English. */
const siteLangs = () => (table?.langs ?? ['cs', 'en']).filter((l) => TEXT[l]);
async function redirectFor(env, url, path) {
  if (!table) {
    const r = await env.ASSETS.fetch(new Request(new URL('/presmerovani.json', url)));
    table = r.ok ? await r.json() : { exact: {}, prefix: [] };
  }
  const p = /\/$|\.[a-z0-9]+$/i.test(path) ? path : `${path}/`;
  if (table.exact[p]) return table.exact[p];
  for (const [from, to] of table.prefix) if (p.startsWith(from) && p.length > from.length) return to + p.slice(from.length);
  return null;
}

async function serve(request, env, upgrade) {
  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  out.headers.set('X-Robots-Tag', ROBOTS);
  const cc = out.headers.get('cache-control');
  out.headers.set('Cache-Control', cc ? cc.replace(/\bpublic\b/, 'private') : 'private, no-cache');
  if (upgrade) out.headers.append('Set-Cookie', await newCookie(env));
  return out;
}

const home = (headers) => new Response(null, { status: 303, headers: { location: '/', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', ...headers } });

/* ---------------------------------------------------------------- Doplnit */

/** "20261129-153012" in UTC: submission ids sort by time and read as folder names. */
const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);

async function contribute(request, env, url, lang, who) {
  if (!env.DOPLNENI) return refused(lang, 'off', 503);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return new Response('Forbidden', { status: 403, headers: { 'x-robots-tag': ROBOTS } });
  if (Number(request.headers.get('content-length') || 0) > LIMITS.totalBytes + MB) return refused(lang, 'too_big', 413);
  const form = await request.formData().catch(() => null);
  if (!form) return refused(lang, 'missing', 400);
  const back = safeBack(form.get('stranka'));
  const field = (k) => (typeof form.get(k) === 'string' ? form.get(k).trim() : '');
  // od = the "Kdo jsi?" viewer id picked on this device, or nothing; the name is looked up from it, never typed.
  const f = { od: VIEWER_ID.test(field('od')) ? field('od') : '', tyka_se: field('tyka_se'), text: field('text') };
  if (!f.text) return refused(lang, 'missing', 400, back);
  if (f.text.length > LIMITS.text || f.tyka_se.length > LIMITS.short) return refused(lang, 'too_long', 400, back);
  const files = form.getAll('soubory').filter((x) => typeof x === 'object' && x && x.size > 0);
  if (files.length > LIMITS.files) return refused(lang, 'too_many', 413, back);
  if (files.some((x) => x.size > LIMITS.fileBytes) || files.reduce((n, x) => n + x.size, 0) > LIMITS.totalBytes) {
    return refused(lang, 'too_big', 413, back);
  }
  const parts = [];
  for (const x of files) {
    const bytes = new Uint8Array(await x.arrayBuffer());
    const kind = sniff(bytes);
    if (!kind) return refused(lang, 'bad_type', 415, back);
    parts.push({ bytes, kind, name: String(x.name || '').split(/[\\/]/).pop().slice(0, 120) });
  }

  const now = new Date();
  const hourKey = `limit:${who}:${stamp(now).slice(0, 11)}`;
  const dayKey = `limit:den:${stamp(now).slice(0, 8)}`;
  const [nHour, nDay] = (await Promise.all([env.DOPLNENI.get(hourKey), env.DOPLNENI.get(dayKey)])).map((v) => Number(v) || 0);
  if (nHour >= LIMITS.perHour || nDay >= LIMITS.perDay) return refused(lang, 'too_often', 429, back);
  await Promise.all([
    env.DOPLNENI.put(hourKey, String(nHour + 1), { expirationTtl: 2 * 3600 }),
    env.DOPLNENI.put(dayKey, String(nDay + 1), { expirationTtl: 2 * 86400 }),
  ]);

  const id = `${stamp(now)}-${hex(crypto.getRandomValues(new Uint8Array(3)))}`;
  const soubory = [];
  for (const [i, p] of parts.entries()) {
    const key = `soubor:${id}:${i + 1}`;
    await env.DOPLNENI.put(key, p.bytes, { metadata: { typ: p.kind.type } });
    soubory.push({ klic: key, pripona: p.kind.ext, typ: p.kind.type, velikost: p.bytes.length, nazev: p.name });
  }
  // The message goes in last, so the download script never sees a message whose files are not there yet.
  await env.DOPLNENI.put(`zprava:${id}`, JSON.stringify({
    id, prislo: now.toISOString(), stranka: back, jazyk: lang, zarizeni: who, ...f, soubory,
  }));
  await env.DOPLNENI.put(`cek:${id}`, '', { metadata: waiting(id, now, f, back, soubory.length) });
  const thanks = `${lang === 'cs' ? '' : `/${lang}`}/doplnit/dekujeme/?zpet=${encodeURIComponent(back)}`;
  return new Response(null, { status: 303, headers: { location: thanks, 'cache-control': 'no-store' } });
}

const VIEWER_ID = /^[a-z0-9-]{1,80}$/;
/** The waiting-list title of a submission: who, about whom, when, how many files. Never its text or file names. */
const waiting = (id, now, f, back, files) => ({ id, prislo: now.toISOString(), od: f.od, tyka_se: f.tyka_se, stranka: back, soubory: files });

/** /doplnit/cekaji.json: the titles still waiting to be sorted, newest first, read from key metadata only. */
async function waitingList(env) {
  if (!env.DOPLNENI) return new Response('[]', { status: 503, headers: { 'content-type': 'application/json', 'x-robots-tag': ROBOTS } });
  const out = [];
  let cursor;
  do {
    const page = await env.DOPLNENI.list({ prefix: 'cek:', cursor });
    for (const k of page.keys) {
      const m = k.metadata ?? {};
      out.push({ id: String(m.id ?? k.name.slice(4)), prislo: String(m.prislo ?? ''), od: String(m.od ?? ''),
        tyka_se: String(m.tyka_se ?? ''), stranka: String(m.stranka ?? ''), soubory: Number(m.soubory) || 0 });
    }
    cursor = page.list_complete === false ? page.cursor : undefined;
  } while (cursor);
  out.sort((a, b) => (a.id < b.id ? 1 : -1));
  return new Response(JSON.stringify(out), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': ROBOTS },
  });
}

/* ---------------------------------------------------------------- the gate */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/robots.txt') return new Response(ROBOTS_TXT, { headers: { 'content-type': 'text/plain', 'x-robots-tag': ROBOTS } });
    if (path === '/presmerovani.json') return new Response('Not found', { status: 404 });
    if (OPEN_FILES.has(path) && (request.method === 'GET' || request.method === 'HEAD')) {
      const res = await env.ASSETS.fetch(request);
      // For a missing file ASSETS answers with the site's 404.html, and its "Kdo jsi?" picker names living relatives.
      if (!res.ok && res.status !== 304) return new Response('Not found', { status: 404, headers: { 'x-robots-tag': ROBOTS, 'cache-control': 'no-store' } });
      const out = new Response(res.body, res);
      out.headers.set('x-robots-tag', ROBOTS); out.headers.set('cache-control', 'public, max-age=86400');
      return out;
    }

    // Read before the login (the table also holds the languages of the login page), followed only after it.
    const to = await redirectFor(env, url, path);

    if (!env.RODINA_OTAZKA || !fingerprints(env).length || !env.RODINA_KLIC) {
      return new Response('Rodinné přihlášení ještě není nastavené (web/RUNBOOK.md, Rodinné přihlášení).', { status: 503, headers: { 'x-robots-tag': ROBOTS } });
    }
    const who = await visitor(request, env);

    if (path === '/odhlasit' || path === '/odhlasit/') {
      return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax` } });
    }
    // The family link. A wrong or old code looks exactly like any other page without a login.
    const link = path.match(/^\/vstup\/([^/]*)\/?$/);
    if (link) {
      if (PREVIEW_BOT.test(request.headers.get('user-agent') || '')) {
        return page('cs', TEXT.cs.title, `<main class="plain"><h1>${esc(TEXT.cs.title)}</h1></main>`, 200);
      }
      const code = env.RODINA_VSTUP;
      if (typeof code === 'string' && code.length >= 24 && same(link[1], code)) return home({ 'set-cookie': await newCookie(env) });
      if (who) return home({});
      await slowDown();
      return loginPage(env, langOf('/', request), '/');
    }
    if (path === '/prihlaseni' && request.method === 'POST') {
      const form = await request.formData().catch(() => null);
      const back = safeBack(form?.get('zpet'));
      if (await tooMany(request, env)) return loginPage(env, langOf(back, request), back, 'many');
      if (form && await rightAnswer(env, form.get('odpoved'))) {
        return new Response(null, { status: 303, headers: { location: back, 'cache-control': 'no-store', 'set-cookie': await newCookie(env) } });
      }
      await slowDown();
      return loginPage(env, langOf(back, request), back, 'wrong');
    }
    if (path === '/doplnit/cekaji.json') {
      if (!who) return loginPage(env, 'cs', '/doplnit/');
      return waitingList(env);
    }
    if (/^\/(?:(?:sk|en)\/)?doplnit\/$/.test(path) && request.method === 'POST') {
      if (!who) return loginPage(env, langOf(path, request), '/');
      return contribute(request, env, url, langOf(path, request), who);
    }
    if (who && to) return Response.redirect(new URL(to, url).toString(), 301);
    // A cookie from before 29 Nov 2026 gets a new one on the next page, so later answer changes do not log it out.
    if (who) return serve(request, env, who === 'v1' && /text\/html/.test(request.headers.get('accept') || ''));
    return loginPage(env, langOf(path + url.search, request), safeBack(path + url.search));
  },
};

/** For tests: forget the cached redirect table. */
export const _reset = () => { table = null; };
