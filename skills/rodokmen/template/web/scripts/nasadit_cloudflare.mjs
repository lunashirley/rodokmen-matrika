// Nahrání hotového webu (dist/) na Cloudflare – spouští ho `npm run nasadit-cloudflare` po exportu a buildu.
// Brána je brana/worker.js (rodinná otázka, odkaz pro rodinu, schránka Doplnit). Před nahráním doplní do
// wrangler.jsonc název webu a úložiště KV pro Doplnit (založí ho), po nahrání nastaví tajné hodnoty brány
// (otázka, otisk odpovědi, klíč) z data/web.json → „prihlaseni“. Odpověď sama se nikam neukládá. Po nahrání spustí kontrolu
// scripts/overit.mjs na adrese, kterou wrangler vypíše (https://<web>.<subdoména>.workers.dev; web = cloudflare.web
// z data/web.json, výchozí „rodokmen“).
//
// Dva projekty na jednom účtu: se stejným názvem webu by druhý přepsal první. Proto před prvním nasazením z této
// složky (bez .wrangler/adresa.txt pro tento web) zjistíme, jestli web s tím názvem na účtu už není; když ano,
// skončíme s radou. Vědomé přepsání (stejný projekt z jiného počítače): `node scripts/nasadit_cloudflare.mjs --prepsat`.
//
// Subdoména workers.dev: nový účet ji nemá. Wrangler spuštěný z Claude ji zaregistruje sám, název ale bere
// z package.json (u všech „rodokmen-web“ – obsazené). Proto ho spouštíme ze složky .wrangler/subdomena,
// kde package.json nese název z data/web.json (cloudflare.nazev); když je obsazený, zkusíme ho s číslem.
import { spawnSync } from "node:child_process";
import { npxSpawn, npxSync } from "./npx.mjs";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const argv = process.argv.slice(2).filter((a) => a !== "--prepsat");
const prepsat = process.argv.includes("--prepsat");
const PLATNY = /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/;

// Název webu (worker) z wrangler.jsonc, které vyrábí export (první řádek je komentář).
function nazevWebu() {
  const web = nactiWeb();
  if (web.cloudflare?.web) return web.cloudflare.web;
  try {
    return JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, "")).name || "rodokmen";
  } catch {
    return "rodokmen";
  }
}

function slug(t) {
  return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/, "");
}

// data/web.json (i s BOM z Windows). Nečitelný soubor nasazení zastaví: s výchozím názvem by se u nového účtu
// natrvalo založila jiná subdoména (přes API ji změnit nejde). Chybějící soubor = bez nastavení.
function nactiWeb() {
  try {
    return JSON.parse(readFileSync("../data/web.json", "utf8").replace(/^\uFEFF/, ""));
  } catch (e) {
    if (e.code === "ENOENT") return {};
    console.error(`CHYBA: data/web.json nejde přečíst (${e.message}) – oprav ho a spusť nasazení znovu.`);
    process.exit(1);
  }
}

function subdomenaZWebu() {
  const web = nactiWeb();
  return slug(web.cloudflare?.nazev) || slug(web.nazev) || "rodokmen";
}

// --volno [<název> …]: je subdoména <název>.workers.dev volná? Ptá se DNS Cloudflare (DoH), ne počítače –
// ten by si „neexistuje“ zapamatoval a novou adresu pak až 30 minut neviděl. Obsazená subdoména má záznam
// pro *.<název>.workers.dev; prázdná odpověď = nejspíš volná (jistotu dá až nasazení, to pak zkusí variantu s číslem).
if (argv[0] === "--volno") {
  const doh = process.env.RODOKMEN_DOH || "https://cloudflare-dns.com/dns-query";
  let obsazeno = false;
  for (const nazev of argv.length > 1 ? argv.slice(1) : [subdomenaZWebu()]) {   // bez názvu: ten z web.json
    if (!PLATNY.test(nazev)) {
      console.log(`${nazev}: nejde použít – jen malá písmena bez diakritiky, číslice a pomlčky (nejvýš 50 znaků)`);
      process.exit(2);
    }
    const r = await fetch(`${doh}?name=${nazevWebu()}.${nazev}.workers.dev&type=A`, { headers: { accept: "application/dns-json" } });
    const ma = ((await r.json()).Answer || []).length > 0;
    obsazeno ||= ma;
    console.log(`${nazev}: ${ma ? "obsazené" : "volné (nejspíš)"}  →  https://${nazevWebu()}.${nazev}.workers.dev`);
  }
  process.exit(obsazeno && argv.length <= 2 ? 1 : 0);
}
if (argv.length) {
  console.error(`CHYBA: neznámý přepínač ${argv[0]} (umím --volno <název> a --prepsat).`);
  process.exit(2);
}

if (!existsSync("wrangler.jsonc") || !existsSync("brana/worker.js")) {
  console.error("CHYBA: chybí wrangler.jsonc nebo brana/worker.js – aktualizuj projekt (novy_projekt.py) a spusť znovu.");
  process.exit(1);
}
const prihlaseni = nactiWeb().prihlaseni || {};
const odpovedi = (Array.isArray(prihlaseni.odpoved) ? prihlaseni.odpoved : [prihlaseni.odpoved])
  .map((x) => String(x ?? "").trim()).filter(Boolean);
if (!prihlaseni.otazka || !odpovedi.length) {
  console.error('CHYBA: v data/web.json chybí "prihlaseni": {"otazka": "…", "odpoved": "…"} (víc odpovědí jako seznam).',
    "Web na Cloudflare je vždy za rodinnou otázkou.");
  process.exit(1);
}
// název webu a úložiště pro Doplnit do wrangler.jsonc (komentáře v souboru zůstanou)
{
  let w = readFileSync("wrangler.jsonc", "utf8");
  w = w.replace(/("name"\s*:\s*")[^"]*(")/, `$1${nazevWebu()}$2`);
  if (w.includes("DOPLN_ID_KV")) {
    const uloziste = `doplneni-${nazevWebu()}`;   // na účtu může být víc rodokmenů
    const r = npxSync(["-y", "wrangler@4", "kv", "namespace", "create", uloziste], { encoding: "utf8" });
    const id = ((r.stdout || "") + (r.stderr || "")).match(/\b[0-9a-f]{32}\b/);
    if (r.status !== 0 && /10014|already exists/i.test((r.stdout || "") + (r.stderr || ""))) {
      console.error(`CHYBA: úložiště „${uloziste}“ už na účtu Cloudflare je. Patří-li tomuto projektu (třeba z jiného počítače),`,
        "najdi jeho id (`npx -y wrangler@4 kv namespace list`) a dej ho do web/wrangler.jsonc místo DOPLN_ID_KV.",
        'Patří-li jinému rodokmenu, dej tomuto projektu v data/web.json jiný název: "cloudflare": {"web": "…"}.');
      process.exit(1);
    }
    if (r.status !== 0 || !id) {
      console.error((r.stdout || "") + (r.stderr || ""), "\nCHYBA: úložiště pro Doplnit (KV) se nepodařilo založit.",
        "Přihlášení: `npx -y wrangler@4 login`, pak znovu.");
      process.exit(1);
    }
    w = w.replace("DOPLN_ID_KV", id[0]);
    console.log(`Založeno úložiště pro Doplnit (KV ${id[0]}).`,
      "Běžel-li web s Doplnit už dřív, starší příspěvky jsou v jiném úložišti (`npx -y wrangler@4 kv namespace list`): vrať jeho id do web/wrangler.jsonc.");
  }
  writeFileSync("wrangler.jsonc", w);
}

const zaklad = subdomenaZWebu();
const navrhy = [zaklad, ...[0, 1, 2].map(() => `${zaklad}-${Math.floor(1000 + Math.random() * 9000)}`)];


function nasad(subdomena) {
  const slozka = resolve(".wrangler", "subdomena");
  mkdirSync(slozka, { recursive: true });
  writeFileSync(resolve(slozka, "package.json"), JSON.stringify({ name: subdomena, private: true }) + "\n");
  return new Promise((hotovo) => {
    let text = "";
    // relativní cesta: bez mezer i v záložní cestě přes shell (projekt v „C:\Users\Jan Novák\…“)
    const p = npxSpawn(["-y", "wrangler@4", "deploy", "--config", join("..", "..", "wrangler.jsonc")],
      { cwd: slozka, stdio: ["inherit", "pipe", "pipe"] });
    p.stdout.on("data", (d) => { process.stdout.write(d); text += d; });
    p.stderr.on("data", (d) => { process.stderr.write(d); text += d; });
    p.on("close", (kod) => hotovo({ kod, text }));
  });
}

// Není na účtu už web se stejným názvem z jiného projektu?
const webNazev = nazevWebu();
let minule = "";
try {
  minule = readFileSync(resolve(".wrangler", "adresa.txt"), "utf8").trim();
} catch {}
if (!prepsat && !minule.startsWith(`https://${webNazev}.`)) {
  const r = npxSync(["-y", "wrangler@4", "deployments", "list", "--name", webNazev, "--json"], { encoding: "utf8" });
  if (r.status === 0) {
    console.error(`\nNa účtu Cloudflare už web „${webNazev}“ je – nejspíš z jiného projektu rodokmenu. Nahráním bych ho přepsal.`,
      `\nDej tomuto projektu jiný název webu: v data/web.json "cloudflare": {"web": "${webNazev}-…"} (malá písmena,`,
      "pomlčky) a spusť nasazení znovu. Je-li to opravdu tentýž projekt (třeba z jiného počítače):",
      "`node scripts/nasadit_cloudflare.mjs --prepsat`.");
    process.exit(1);
  }
  // 10007 = takový web na účtu není; jiná chyba (nepřihlášen, nový účet) – nasazení ji ohlásí samo
}

let vystup;
for (const subdomena of navrhy) {
  vystup = await nasad(subdomena);
  if (vystup.kod === 0 || !/Could not automatically register/i.test(vystup.text)) break;
  console.log(`\nSubdoména „${subdomena}.workers.dev“ je obsazená, zkouším jinou…\n`);
}

if (vystup.kod !== 0) {
  if (/verify your email/i.test(vystup.text)) {
    console.error("\nCloudflare chce před prvním nasazením ověřený e-mail účtu. Ať uživatel otevře dash.cloudflare.com,",
      "v pruhu nahoře nebo v Profilu (My Profile) klikne na ověření e-mailu a potvrdí odkaz v poště.",
      "Pak spusť nasazení znovu – subdoména už zůstane.");
  } else if (/not (logged in|authenticated)|wrangler login/i.test(vystup.text)) {
    console.error("\nNejsi přihlášený ke Cloudflare: `npx -y wrangler@4 login` (souhlas v prohlížeči do 2 minut), pak znovu.");
  } else if (/workers\/onboarding/.test(vystup.text)) {
    console.error("\nSubdoménu workers.dev se nepodařilo založit. Zvol ji jednou ručně na odkazu výše (Workers → onboarding)",
      "a spusť nasazení znovu – nebo dej do data/web.json jiný cloudflare.nazev.");
  // wrangler vypisuje i tabulku vazeb („env.POKUSY … Rate Limit“), ta chybou není
  } else if (/rate.?limit/i.test(vystup.text.replace(/^.*env\.\w+.*$/gm, ""))) {
    console.error("\nCloudflare možná odmítl počítadlo pokusů o přihlášení. Smaž ve web/wrangler.jsonc blok „ratelimits“ a spusť nasazení znovu:",
      "brána bude fungovat, jen špatné odpovědi nebude počítat.");
  }
  process.exit(vystup.kod ?? 1);
}

const adresa = (vystup.text.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/i) || [])[0];
if (!adresa) {
  console.log("Nahráno. Adresu webu jsem ve výstupu nenašel – zkontroluj ji: node scripts/overit.mjs --url <adresa>");
  process.exit(0);
}
writeFileSync(resolve(".wrangler", "adresa.txt"), adresa + "\n");   // pro pozdější `npm run overit`

// Tajné hodnoty brány. Bez nich brána odpovídá 503 (web zůstane zavřený), proto až po nahrání.
// Klíč (RODINA_KLIC) jen poprvé: nový klíč odhlásí všechny.
const { answerHash } = await import("../brana/spolecne.js");
const tajne = { RODINA_OTAZKA: String(prihlaseni.otazka), RODINA_OTISK: (await Promise.all(odpovedi.map(answerHash))).join(",") };
const seznam = npxSync(["-y", "wrangler@4", "secret", "list", "--name", webNazev, "--format", "json"], { encoding: "utf8" });
const mame = new Set((() => { try { return JSON.parse(seznam.stdout).map((x) => x.name); } catch { return []; } })());
if (!mame.has("RODINA_KLIC")) {
  tajne.RODINA_KLIC = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
for (const [jmeno, hodnota] of Object.entries(tajne)) {
  const r = npxSync(["-y", "wrangler@4", "secret", "put", jmeno, "--name", webNazev], { input: hodnota, encoding: "utf8" });
  if (r.status !== 0) {
    console.error((r.stderr || "") + `\nCHYBA: tajnou hodnotu ${jmeno} se nepodařilo nastavit. Web zůstává zavřený (503); spusť nasazení znovu.`);
    process.exit(1);
  }
}
console.log("Brána nastavená (otázka, otisk odpovědi" + (tajne.RODINA_KLIC ? ", nový klíč)." : ")."));
console.log(`\nWeb je nahraný: ${adresa}`);
const r = spawnSync("node", ["scripts/overit.mjs", "--url", adresa], { stdio: "inherit" });
process.exit(r.status ?? 1);
