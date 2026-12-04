// Downloads new Doplnit submissions from the private Cloudflare KV namespace (binding DOPLNENI in wrangler.jsonc)
// into ../dokumenty/<date>_doplneni/<id>/ (zprava.txt + photos) and marks them fetched on Cloudflare.
// Nothing goes on the site from here: a later session integrates them by hand. RUNBOOK "Doplnit inbox".
// A submission stays on the site's waiting list ("Čeká na zpracování", titles only) until it is marked sorted.
//   npm run doplneni                  new submissions only, then how many still wait to be sorted
//   npm run doplneni -- --zpracovano <id> …   mark these sorted (off the waiting list); "vse" = all of them
//   npm run doplneni -- --smazat      then delete from Cloudflare those already downloaded (their folder exists)
//   npm run doplneni -- --local --persist-to <dir> --kam <dir>   for testing: `wrangler dev`'s local storage, another folder
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const DOKUMENTY = opt('--kam') ?? join(WEB, '..', 'dokumenty');
const where = args.includes('--local') ? ['--local', ...(opt('--persist-to') ? ['--persist-to', opt('--persist-to')] : [])] : ['--remote'];
const ID = /^\d{8}-\d{6}-[0-9a-f]{6}$/;
const FILE_KEY = /^soubor:\d{8}-\d{6}-[0-9a-f]{6}:\d{1,2}$/;
const win = process.platform === 'win32';

function kv(cmd, { binary = false } = {}) {
  const all = ['--yes', 'wrangler@4', 'kv', 'key', ...cmd, '--binding', 'DOPLNENI', ...where];
  // Windows runs npx through cmd: one command line, arguments quoted where cmd would split them.
  const how = { cwd: WEB, maxBuffer: 64 * 1024 * 1024 };
  const r = win
    ? spawnSync(['npx', ...all.map((a) => (/[\s&|<>^]/.test(a) ? `"${a}"` : a))].join(' '), { ...how, shell: true })
    : spawnSync('npx', all, how);
  if (r.status !== 0) {
    console.error(`wrangler kv key ${cmd[0]} selhal:\n${r.stderr?.toString() ?? r.error}`);
    process.exit(1);
  }
  return binary ? r.stdout : r.stdout.toString('utf8');
}
const list = (prefix) => {
  const out = kv(['list', '--prefix', prefix]);
  return JSON.parse(out.slice(out.indexOf('['))).map((k) => k.name).filter((n) => n.startsWith(prefix));
};

// The sender is the "Kdo jsi?" viewer id; its first name comes from the export (older submissions typed a name).
const SITE = join(WEB, 'src', 'data', 'site.json');
const viewers = new Map(existsSync(SITE) ? JSON.parse(readFileSync(SITE, 'utf8')).viewers.map((v) => [v.id, v.given]) : []);
const sender = (m) => (m.od ? `${viewers.get(m.od) ?? '?'} (${m.od})` : m.jmeno || 'bez jména');

const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
const mb = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} kB` : `${(n / 1048576).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} MB`);
const when = (iso) => new Date(iso).toLocaleString('cs-CZ', { timeZone: 'Europe/Prague', dateStyle: 'medium', timeStyle: 'short' });

function letter(m, saved) {
  const rows = [
    ['Číslo', m.id], ['Přišlo', `${when(m.prislo)} (pražský čas)`], ['Stránka', m.stranka], ['Týká se', m.tyka_se],
    ['Od', sender(m)], ['Čí je', m.vztah], ['Kontakt', m.kontakt],
    ['Soubory', saved.map((s) => `${s.file} (${s.nazev || 'bez názvu'}, ${mb(s.velikost)})`).join('; ')],
    ['Zařízení', `${m.zarizeni} (stejné číslo = stejný telefon nebo počítač)`],
  ].filter(([, v]) => v);
  return `Doplnění z rodinného webu\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n---\n\n${m.text}\n`;
}

const done = new Set(list('stazeno:').map((k) => k.slice('stazeno:'.length)));
const fresh = list('zprava:').map((k) => k.slice('zprava:'.length)).filter((id) => ID.test(id) && !done.has(id));
const folder = join(DOKUMENTY, `${day}_doplneni`);
for (const id of fresh) {
  const m = JSON.parse(kv(['get', `zprava:${id}`, '--text']));
  const out = join(folder, id);
  mkdirSync(out, { recursive: true });
  const saved = [];
  for (const [i, f] of (m.soubory ?? []).entries()) {
    if (!FILE_KEY.test(f.klic)) throw new Error(`neočekávaný klíč souboru: ${f.klic}`);
    const ext = /^(jpg|png|heic|pdf)$/.test(f.pripona) ? f.pripona : 'bin';
    const file = `${ext === 'pdf' ? 'dokument' : 'foto'}-${i + 1}.${ext}`;
    const bytes = kv(['get', f.klic], { binary: true });
    if (bytes.length !== f.velikost) console.warn(`POZOR: ${id}/${file} má ${bytes.length} B, čekáno ${f.velikost} B`);
    writeFileSync(join(out, file), bytes);
    saved.push({ ...f, file });
  }
  writeFileSync(join(out, 'zprava.txt'), letter(m, saved), 'utf8');
  kv(['put', `stazeno:${id}`, day]);
  console.log(`${relative(join(WEB, '..'), out)}  ${sender(m)}: ${m.tyka_se || m.stranka}${saved.length ? `, ${saved.length} soubor(y)` : ''}`);
}
console.log(fresh.length ? `Staženo nových doplnění: ${fresh.length}.` : 'Nic nového.');

if (args.includes('--zpracovano')) {
  const asked = args.slice(args.indexOf('--zpracovano') + 1).filter((a) => !a.startsWith('--'));
  const waiting = list('cek:').map((k) => k.slice('cek:'.length));
  const ids = asked.includes('vse') ? waiting : asked.filter((id) => ID.test(id) && waiting.includes(id));
  for (const id of asked) if (id !== 'vse' && !ids.includes(id)) console.warn(`POZOR: ${id} na seznamu nečeká.`);
  for (const id of ids) kv(['delete', `cek:${id}`]);
  console.log(`Označeno jako zpracované: ${ids.length}.`);
}
const still = list('cek:').length;
console.log(still ? `Na webu čeká na zpracování: ${still} (po zařazení: npm run doplneni -- --zpracovano <číslo>).` : 'Na webu nic nečeká na zpracování.');

if (args.includes('--smazat')) {
  const local = new Set(existsSync(DOKUMENTY) ? readdirSync(DOKUMENTY).filter((d) => d.endsWith('_doplneni'))
    .flatMap((d) => readdirSync(join(DOKUMENTY, d)).filter((id) => existsSync(join(DOKUMENTY, d, id, 'zprava.txt')))) : []);
  const gone = [...done, ...fresh].filter((id) => ID.test(id) && local.has(id));
  for (const id of gone) {
    for (const key of [...list(`soubor:${id}:`), `zprava:${id}`, `stazeno:${id}`]) kv(['delete', key]);
  }
  console.log(`Smazáno z Cloudflare: ${gone.length} (kopie zůstávají v dokumenty/).`);
}
