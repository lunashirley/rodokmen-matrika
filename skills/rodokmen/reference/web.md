# Rodinný web – stavba, nastavení, zveřejnění

Web je statický (Astro, vyhledávání Pagefind), česky a volitelně slovensky (`/sk/`) a anglicky (`/en/`). Data bere z `data/` přes
`tools/export_web.py` (`npm run data`). Pět částí: **Domů** (kdo jsme, odkud, dveře do stromu, příběhů, míst a doby,
výročí dne, vzpomínka dne), **Strom** (vějíř předků, na telefonu žebřík; karta osoby pod vějířem), **Příběhy** (rodové
příběhy, Vzpomínky, Doby a události, Jak se žilo, Zajímavosti, Jména), **Místa** (mapa obcí s rody a sňatky, stránka obce s domy
na starých mapách a posuvníkem tehdy/dnes) a **Archiv** (Co přibylo, Co hledáme s přehledem pokrytí, Zápisy, Fotky).
Zápis: snímek s lupou, vedle překlad a přepis; u označených zápisů klik na slova ukáže jejich místo na snímku.
Stránka osoby: shrnutí, vzpomínky, co prožila, životní cesta se zdroji, fotky, rodina, „Jak to víme“ se zápisy.
**Kdo jsi?** (výběr v hlavičce): návštěvník si vybere sebe a příbuzenská slova se přepočítají z jeho pohledu
(`OSLOVENI` v `data.md`). **Doplnit** (+): rodina pošle vzpomínku, opravu nebo fotky (jen na Cloudflare, `rodina.md`).
Volitelná data (vzpomínky, domy, časová osa, kořeny, kontext) web ukáže, jakmile jsou; bez nich se části skryjí.
Vzhled, pravidla a co kde je: `web/RUNBOOK.md`.

## Příkazy (ve složce `web/`)
| příkaz | co dělá |
|---|---|
| `npm install` | jednou na začátku (stáhne knihovny, ~1 minuta) |
| `npm run data` | převede data do webu (vždy po změně dat; `scripts/data.mjs` si sám najde funkční Python 3) |
| `npm run build` | sestaví web do `dist/` |
| `npm run nahled` | data + build + náhled na http://localhost:4340 (Ctrl+C ukončí; hledání funguje jen tady) |
| `npm run dev` | vývojový režim při úpravách vzhledu (http://127.0.0.1:4340) |
| `npm test` | testy webu (vztahy, karty, brána, Doplnit); po `npm run data && npm run build` |
| `npm run doplneni` | stáhne nové příspěvky ze schránky Doplnit do `dokumenty/<datum>_doplneni/` (`-- --zpracovano <id>` po zapracování) |
| `npm run brana-odkaz` | vytvoří odkaz pro rodinu, který přihlásí bez otázky (jen Cloudflare; postup v `web/RUNBOOK.md`) |
| `npm run preklady` | přehled slovenských a anglických textů (koncept / schváleno / zastaralé) |
| `npm run nasadit-cloudflare` | data + build + nahrání na Cloudflare (výchozí) + kontrola |
| `npm run nasadit` | data + build + nahrání na Netlify + kontrola |
| `npm run pripravit-apache` | data + build + brána `dist/.htaccess` pro běžný hosting s Apache (nahrání přes FTP dělá uživatel) |
| `npm run overit` | kontrola nasazeného webu bez přihlášení (rodinná otázka × ochrana týmu Netlify / stránka Cloudflare); jinde `-- --url https://…` |

Náhled spouštěj na pozadí a uživateli pošli odkaz. Vzhled si ověř sám (snímek obrazovky přes prohlížeč, je-li k dispozici).

## `data/web.json`
```json
{
 "nazev": "Rodokmen Novákových",
 "popis": "Popis pro vyhledávače a sdílení (web je ale noindex).",
 "zapati": "Dohledáno v digitalizovaných matrikách SOA Zámrsk (portál ARON)",
 "kontakt": {"jmeno": "Petrovi", "email": "petr@example.cz"},
 "prihlaseni": {"uvod": "Tenhle web je jen pro rodinu.", "otazka": "Jak se jmenoval pes u babičky v Holicích?", "odpoved": ["Alík", "Alíček"]},
 "hosting": "cloudflare",
 "jazyky": ["cs", "sk", "en"],
 "cloudflare": {"nazev": "novakovi", "web": "rodokmen"},
 "sourozenci": {"nadpis": "Petr, Eva a Jan", "text": "…", "osoby": [1, "eva", "jan"]},
 "obrazek_uvod": "holice_1905",
 "obrazek_uvod_tady": [0.14, 0.56, 0.8, 0.88],
 "mapa": {"kraje": {"B": "Východní Čechy", "D": "Vysočina", "B_v": "ve východních Čechách"},
          "obce": {"holice": {"kraj": "B", "popisek": [14, 4]}, "pardubice": {"kraj": "B", "popisek": [-13, -5], "kratce": "Pardubice"}}},
 "uvod": {"nadpis": "Lákavý nadpis", "odstavce": ["2–3 věty, které chytí"], "foto": "klic_obrazku_ve_vyrezech", "foto_popis": "…"},
 "pribeh": {"menu": "Příběh Nováků", "rod": 8, "tlacitko": "Přečíst příběh Nováků"},
 "zajimavosti_na_uvodu": [{"nadpis": "Nejstarší předek", "text": "Kovář Jan, asi 1825."}]
}
```
- `kontakt.jmeno` je ve 3. pádě („Napište Petrovi na …“).
- **Přihlášení:** otázka, na kterou zná odpověď jen rodina (ne snadno dohledatelná na sociálních sítích).
  Odpověď se porovnává bez diakritiky a velkých písmen a musí obsahovat písmena nebo číslice z latinky (azbuka
  a samotné symboly nejdou). Na serveru i v cookie prohlížeče je jen její otisk (SHA-256),
  samotná odpověď se nikam neukládá. Krátkou nebo běžnou odpověď (jméno, obec) ale jde z otisku uhádnout zkoušením,
  proto ať ji uživatel nepoužívá jako heslo jinde. Bez odpovědi nasazení (`npm run nasadit-cloudflare`, `nasadit`, `deploy-caprover`)
  skončí chybou; otevřený web jen výslovně přes `"otevreny": true` v `prihlaseni`.
  Je to lehká ochrana proti náhodným návštěvníkům, ne bankovní zabezpečení – citlivé věci na web nepatří.
- `uvod`: `nadpis` a `odstavce` ukáže úvodní stránka pod názvem webu. `uvod.foto` = klíč obrázku ve `vyrezy/` (ulož přes
  `vyrez.py`), na úvodu jen tehdy, když není `obrazek_uvod`; `foto_popis` je jeho popisek.
- **Jazyky webu** (`jazyky`): čeština je vždy, `sk` a `en` přidej, když je v rodině kdo čte. Zeptej se při prvním nastavení
  webu; bez `jazyky` je web česky a anglicky. Popisky, příbuzenská slova a data přeloží web sám. Dlouhé texty
  (příběhy, zajímavosti, vzpomínky, jména, doby, pozadí obcí) přelož do `web/preklady/` jako `*.sk.md` a `*.sk.json`, stejně
  jako anglické `*.en.*` (web/RUNBOOK.md → Překlady); co přeložené není, ukáže se česky s poznámkou. Slovenský překlad piš
  přirozeně slovensky, jména osob nech, jak jsou v datech. Uprav-li se čeština, uprav i překlad.
- `odpoved` může být seznam (víc správných odpovědí, třeba pro různé větve rodiny).
- `hosting`: `cloudflare` (výchozí), `netlify`, `server` (Docker/CapRover) nebo `apache`. Schránka Doplnit a odkaz pro
  rodinu potřebují bránu Cloudflare; jinde se tlačítko Doplnit skryje.
- `sourozenci`: když je rodokmen pro víc sourozenců (výchozí osoba 1 a její sourozenci ze `ZIJICI`), web mluví za ně
  („jedna z nás tří“). Bez něj je kořenem jen výchozí osoba.
- `obrazek_uvod`: klíč obrázku v `web/src/data/doby.json` → `obrazky` (stará pohlednice nebo fotka obce, soubor ve
  `web/public/doby/`, s autorem a licencí). Bez něj je úvod bez obrázku. Stejný obrázek zmenšený na 798 × 498 px jako
  `web/public/dvere/pohlednice.webp` leží na obálce přihlašovací stránky; bez něj je na ní jen vějíř předků. Obrázek vidí
  každý ještě před přihlášením, proto jen obec nebo řemeslo, nikdy rodinu.
- `obrazek_uvod_tady`: červený rámeček „Tady“ na tom obrázku, kde je místo rodiny: `[x0, y0, x1, y1]` jako zlomky
  šířky a výšky (levý horní a pravý dolní roh). Bez něj se rámeček nekreslí.
- `mapa`: dva kraje pro přepínač na mapě (B = hlavní, D = druhý; ostatní obce „Další místa“), u obcí kraj, posun popisku
  v pixelech a krátký název. Bez `mapa` je jedna mapa všech obcí a úvod neříká kraj. Reliéf pod mapou: jednou
  `python3 -I tools/slusne.py web/tools/build_relief.py` (potřebuje `numpy` a `Pillow`; meze v souboru nastav kolem obcí,
  rozšíří se samy). Když reliéf chybí nebo nestačí, `npm run data` to napíše.
- **Doby** (`web/src/data/doby.json`): obecná sada dob českých zemí. Doplň texty o svých obcích, obrázky (Wikimedia
  Commons s licencí) a případně vlastní doby; začátek doby je `od` (den zlomu) nebo první rok v `roky`.
- `pribeh`: `menu` a `tlacitko` pojmenuj podle hlavního rodu („Příběh Novákových“), `rod` = číslo rodu (8–15).
  Bez vyplněného `uvod` ukáže úvodní stránka aspoň název a `lead` příběhu. Viz `pribehy.md`.
- Šablona `web.json` je prázdná – název nastav hned, jak znáš příjmení výchozí osoby (`kontrola.py` hlásí zbytky ukázky).
- `citlive_schvaleno`: seznam úryvků textu, které uživatel na webu schválil (např. `["oběsil se ve stodole"]`) –
  `kontrola.py` je pak nehlásí jako `CITLIVÉ`. Úryvek musí obsahovat hlášené slovo; když se text změní, hlásí se znovu.
- `mapa_bez_obce_schvaleno`: čísla doložených předků, u kterých obec v zápisu nejde určit (nečitelná, zaniklá) –
  `kontrola.py` je pak nehlásí mezi předky bez obce na mapě, např. `[370, 586]`.
- `mapa_fary`: mapa ukazuje obce, kde osoba sama žila, a farnosti jejího křtu a sňatku („fara …“). S `false` farnosti
  vynechá. Rodné obce matky a nevěsty ani „okres …“ se nepočítají nikdy.

## Klikací slova u zápisů (volitelné)
Lupu má každý zápis sám. Aby šlo kliknout na slova překladu nebo přepisu a snímek na ně přejel, označ, kde na snímku
stojí. Začni předky, které rodina zná nejlíp (čísla 4–31), dál pokračuj, jen když to rodina používá. Potřebuje `Pillow` (`instalace.md`).
1. `python3 -I tools/pole_zapisu.py mrizka <klic> [x0,y0,x1,y1]` nakreslí snímek (nebo jeho část) s mřížkou v pixelech do
   `pracovni/pole_zapisu/`. Prohlédni si ho a odečti rámečky.
2. Napiš `pracovni/pole.json`, pole v pořadí, v jakém se mají procházet šipkami (může v něm být víc zápisů):
   `{"<klic>": [{"id": "otec", "label": "Otec", "boxes": [[830, 590, 1110, 800]], "cs": ["kováře Václava Nováka"], "orig": ["Václav Novák, kovář"]}]}`.
   Slova opiš přesně z `prepisy.json`, i s „(?)“. Opakují-li se v textu, napiš před ně okolí: `"matka ‖Marie"`.
3. `python3 -I tools/pole_zapisu.py zapis pracovni/pole.json` vše zkontroluje a uloží; při jediné chybě neuloží nic. Kontrolní
   obrázky s rámečky **si vždy prohlédni**, nástroj nepozná rámeček kolem cizího slova.
- Stačí 5–8 polí: datum, dům, jméno, rodiče, kmotři nebo svědci. Pole, u kterého si místem nejsi jistý, vynech.
- Čteš přitom zápis znovu zblízka: najdeš-li chybu v přepisu, oprav nejdřív ji (`matriky.md` → Sporná čtení).
- Po opravě přepisu změněná slova přestanou být klikací; `kontrola.py` řekne, který zápis označit znovu.

## Zveřejnění na Cloudflare (výchozí, zdarma)
Nasazování i přenos jsou zdarma bez limitu; brána běží před každým souborem a to se počítá do 100 000 požadavků denně
(stránka webu je asi 20–40 požadavků → tisíce zobrazení denně; po vyčerpání vrací web do půlnoci UTC chybu 429).
1. **Účet:** nemá-li uživatel účet Cloudflare, ať si ho **nejdřív** založí na dash.cloudflare.com (zdarma, stačí e-mail)
   a potvrdí e-mail z pošty – registrace se do dvou minut přihlášení nevejde. Až je v dashboardu přihlášený, pokračuj.
2. **Přihlášení:** spusť sám na pozadí `cd web && npx -y wrangler@4 login` – otevře prohlížeč. Řekni uživateli:
   „Otevře se stránka Cloudflare – klikni na **Allow**, máš na to asi 2 minuty.“ Ověření: `npx -y wrangler@4 whoami`.
   - **„Application authorization failed / Authentication error, please login“:** prohlížeč není u Cloudflare přihlášený
     (typicky hned po registraci, nebo jiné okno/anonymní okno). „Retry authorization“ nepomůže, když login mezitím
     vypršel. Ať se uživatel v tom prohlížeči přihlásí na dash.cloudflare.com, pak spusť `wrangler login` znovu
     (nový odkaz). Odkaz bez otevření prohlížeče: `npx -y wrangler@4 login --browser=false`.
   - „Timed out waiting for authorization code“ = vypršely 2 minuty, spusť login znovu.
3. **Adresa webu:** web poběží na `https://rodokmen.<název>.workers.dev` (`rodokmen` = název webu na účtu, `<název>` =
   subdoména účtu). Vymysli 2–3 názvy podle rodu (malá písmena
   bez diakritiky, pomlčky: `novakovi`, `novakovi-holice`, `rod-novaku`), ověř je
   `cd web && node scripts/nasadit_cloudflare.mjs --volno novakovi novakovi-holice rod-novaku` (ptá se DNS Cloudflare,
   adresu tím „nevyplašíš“) a uživateli nabídni jen volné. Vybraný zapiš do `data/web.json` jako
   `"cloudflare": {"nazev": "novakovi"}`. Název je subdoména celého účtu Cloudflare (založí se při prvním nasazení,
   změnit jde jen v administraci); kdyby byl přece obsazený, nasazení zkusí variantu s číslem a řekne ji.
   **Má-li uživatel účet Cloudflare už dřív**, použije se jeho stávající subdoména a název z `web.json` se nepoužije –
   adresu pak řekne až nasazení. Subdoména je na účtu jen jedna a přes API ji změnit nejde (jen v administraci).
   **Druhý rodokmen na stejném účtu** potřebuje jiný název webu, jinak by první web přepsal: zeptej se na něj (např.
   `rodokmen-dvorakovi`), zapiš `"cloudflare": {"web": "rodokmen-dvorakovi"}` a ukaž celou adresu
   `https://rodokmen-dvorakovi.<subdoména>.workers.dev`. Nasazení to samo hlídá: když web s tím názvem na účtu už je
   a z téhle složky se ještě nenasazoval, skončí s radou (tentýž projekt z jiného počítače: `node scripts/nasadit_cloudflare.mjs --prepsat`).
4. **Nasazení:** `cd web && npm run nasadit-cloudflare` (spusť sám). Vypíše adresu a sám spustí kontrolu
   `scripts/overit.mjs`. U nové adresy kontrola počká, až se rozšíří (pár minut); když ji počítač ještě nezná, řekne to
   a skončí bez chyby – pak ověř později `npm run overit`. Do té doby adresu v prohlížeči neotvírej: počítač nebo
   router by si zapamatoval, že neexistuje, a až 30 minut by ji neviděl (jinde, třeba v telefonu na mobilních datech,
   web už jede). Řekni to uživateli, ať se nelekne.
5. Ověř i sám v anonymním okně: rodinná otázka, po správné odpovědi web.
   Brána je `web/brana/worker.js` (otázka, odkaz pro rodinu, schránka Doplnit; testy `npm test`). Nasazení samo doplní
   do `web/wrangler.jsonc` název webu a založí úložiště pro Doplnit (KV), po nahrání nastaví tajné hodnoty brány
   (otázku, otisky odpovědí, klíč; odpověď sama se nikam neukládá). Bez nich brána odpovídá 503 a web zůstane zavřený.
   Brána musí běžet před každým souborem (`run_worker_first`), jinak by šly stránky a fotky stáhnout bez přihlášení.
   Otevřený web bez otázky na Cloudflare není. Nový klíč (`npx -y wrangler@4 secret put RODINA_KLIC`) odhlásí všechny.
Další aktualizace = jen `npm run nasadit-cloudflare`.

**Pasti:**
- „You need to verify your email address to use Workers“ (403) u nového účtu: Cloudflare chce ověřený e-mail – ověření
  v dashboardu (pruh nahoře / My Profile), potvrdit odkaz v poště, nasadit znovu (subdoména už zůstane založená).
- Safari s blokátorem obsahu ukáže místo ověřovací stránky Cloudflare prázdnou stránku 403 – zkus jiný prohlížeč
  (kontrola to pozná).
- Nepoužívej `wrangler pages project create/deploy` ani „Import a repository“ v administraci – založí jiný typ projektu,
  případně sám přepíše `astro.config`/`package.json`. Nasazuj jen přes `npm run nasadit-cloudflare`.
- V cloudovém prostředí (claude.ai), kde se přihlášení přes prohlížeč nevrátí do terminálu, použij Netlify (`login --request`).

## Zveřejnění na Netlify (druhá možnost)
Na Netlify, vlastním serveru i hostingu s Apache chrání web starší brána (otisk odpovědi v cookie, přihlašovací stránka
`prihlaseni.html` z exportu). Schránka Doplnit a odkaz pro rodinu tam nejsou: nastav `"hosting"` ve `web.json`.
Pro uživatele, kteří už web na Netlify mají. Bezplatný účet vystačí jen na asi 20 nasazení měsíčně (viz kredity níže).
1. Uživatel si založí účet na netlify.com (stačí přihlášení přes Google/GitHub) – udělá sám.
2. Přihlášení CLI (otevře prohlížeč) – dej uživateli: `! cd web && npx -y netlify-cli@latest login`.
   Když `!` nejde (cloudové prostředí): `npx -y netlify-cli@latest login --request "Rodokmen"` vypíše odkaz a číslo
   lístku – uživatel odkaz otevře a schválí, pak `npx -y netlify-cli@latest login --check <lístek>`.
3. Založení webu a propojení složky (interaktivní, jednou) – dej uživateli:
   `! cd web && npx -y netlify-cli@latest sites:create` (zvolí tým a název → adresa `https://<název>.netlify.app`),
   případně `npx netlify-cli link`, pokud web už existuje. Je-li uživatel už přihlášený, jde web založit i bez dotazů
   (můžeš spustit sám): `cd web && npx -y netlify-cli@latest sites:create --name <název> --account-slug <tým>`.
   **Windows:** když `!` běží ve Windows PowerShellu 5.1 (`&&` tam nefunguje a `npx` blokuje Execution Policy), ať uživatel
   otevře PowerShell 7 nebo Příkazový řádek, přejde do složky `web` a spustí `npx -y netlify-cli@latest login` (a `sites:create`).
   **Nový web bývá „Private“ (ochrana týmu)** – rodina by místo rodinné otázky viděla přihlášení k Netlify a majitel to
   nepozná (je přihlášený). Řekni to uživateli předem; kontrola po nasazení (krok 4) ji pozná. Vypni ji se souhlasem uživatele:
   `npx -y netlify-cli@latest api updateSite --data '{"site_id":"<siteId z web/.netlify/state.json>","body":{"sso_login":false}}'`
   (v administraci: Project configuration → Access & security → Visitor access → Project visibility → Edit visibility → Public).
4. Nasazení: `cd web && npm run nasadit` (můžeš spustit sám; vypíše adresu webu). Na konci se sama spustí kontrola
   `scripts/overit.mjs` (ručně `npm run overit`): otevře web bez přihlášení a pozná rodinnou otázku, ochranu týmu Netlify
   (vypíše, jak ji vypnout) i web bez brány. Skončí-li chybou, oprav to a spusť `npm run overit` znovu.
5. Ověř i sám: otevři adresu **v anonymním okně** → rodinná otázka, po správné odpovědi web.
   Přihlášení zajišťuje Netlify Edge Function `web/netlify/edge-functions/brana.js` (generuje ji export).
Další aktualizace = jen `npm run nasadit`. Vlastní doménu lze nastavit v administraci Netlify.

**Kredity Netlify (bezplatný účet):** 300 kreditů měsíčně, nepřevádějí se. Každé nasazení stojí 15 (nepovedené nic),
1 GB přenosu 20 → asi 20 nasazení měsíčně, nebo méně, když rodina stahuje velké výřezy ze `zdroje/`. Po vyčerpání
Netlify nasazování pozastaví a `npm run nasadit` skončí „Forbidden“ – to jsou vyčerpané kredity, ne chyba webu
(stav kreditů je v administraci Netlify). Proto nasazuj na pokyn uživatele nebo jednou na konci sezení, mezitím jen
náhled. Řekni to uživateli hned při prvním zveřejnění.

**Pozor:** „Netlify Drop“ (přetažení složky v prohlížeči) neumí Edge Functions → web by byl bez přihlášení. Nepoužívat.

## Náhled v Claude desktop
Projekt má `.claude/launch.json` – náhled webu v Claude desktop spustí `npm --prefix web run dev` (port 4340). Data se
předtím musí vyexportovat (`cd web && npm run data`). Když náhled nenaběhne (třeba na Windows, kde je `npm` jako `npm.cmd`),
zkus v `launch.json` `"runtimeExecutable": "node"` a `"runtimeArgs": ["web/node_modules/astro/bin/astro.mjs", "dev", "--root", "web"]`
(Astro 7 má spouštěč `astro.mjs`, ne `astro.js`). Server běží jen na tomto počítači – nepřidávej `--host`.

## Vlastní server (pokročilé)
- **Běžný hosting s Apache** (webhosting přes FTP/SFTP, NAS Synology Web Station): `cd web && npm run pripravit-apache`
  sestaví web a do `dist/` přidá bránu `.htaccess` (rodinná otázka jako na Cloudflare). Uživatel nahraje **celý obsah
  `dist/` i se skrytým `.htaccess`** do kořene domény nebo subdomény (ne do podsložky); v některých FTP programech je
  potřeba zapnout zobrazení skrytých souborů. Brána potřebuje `mod_rewrite` a povolený `.htaccess` – bez nich hosting
  vrátí chybu 500, web otevřený nebude. **Po každém nahrání** spusť `npm run overit -- --url https://…`: když hosting
  `.htaccess` ignoruje, je web otevřený všem a kontrola to ohlásí. Jiný server bez Apache (statický hosting bez
  `.htaccess`, nginx bez Dockeru) bránu nemá – web se žijícími tam nenahrávej; nabídni Cloudflare, Netlify nebo Docker.
- Docker: `web/Dockerfile` (build Astro → nginx s `nginx.conf` z `nginx.sablona.conf`). Před buildem image vždy `npm run data`.
  Bez Node.js na počítači: `python3 -I tools/export_web.py --nasazeni`, pak `docker build` ve `web/` (Astro se sestaví v image);
  zápisy pak mají jen výřez bez lupy a klikacích slov.
- Přestavba nechává na disku starý image bez tagu (stovky MB). Po `docker build` smaž jen starý image tohoto webu:
  ```
  OLD=$(docker images -q rodokmen-web:latest); docker build -t rodokmen-web .
  docker rm -f rodokmen-web; docker run -d --name rodokmen-web --restart unless-stopped -p 8080:80 rodokmen-web
  [ -n "$OLD" ] && [ "$OLD" != "$(docker images -q rodokmen-web:latest)" ] && docker image rm "$OLD"
  ```
  `docker system/image/builder prune` nepoužívej – platí pro celý server a smaže i věci jiných projektů.
- Web počítá s během v kořeni domény (odkazy, cookie přihlášení i hledání od `/`) – za reverse proxy mu dej
  subdoménu (`rodokmen.server.cz`), ne podadresář (`server.cz/rodokmen/`).
- **Jen přes https** (reverse proxy s Let's Encrypt, DSM, CapRover to umí): přihlašovací stránka počítá otisk odpovědi
  v prohlížeči a ten to přes obyčejné http (mimo localhost) nedovolí – přihlášení by nefungovalo.
- CapRover: `npm run deploy-caprover` (vyžaduje nainstalovaný a přihlášený `caprover` CLI).

## Úpravy vzhledu
Barvy, písma a rozměry jsou jen v `web/src/styles/tokens.css` (komponenty berou tokeny, nikdy přímé barvy); osm barev
rodů `--line-1..8` patří rodům 8–15 (strana otce otce, otce matky…). Stránky jsou `web/src/views/` (soubory v `pages/` je
jen obalují), texty rozhraní `web/src/i18n/cs.ts` a `en.ts` (stejné klíče). Zásady, které držel původní projekt: písmo
nejméně 14 px všude (i ve vějíři a na mapě), dotykové cíle 44 px, řádky textu do ~65 znaků, rámeček jen u toho, na co
se klepe, jedna barva (`--evidence`) vyhrazená pro doklady, s omezeným pohybem bez animací. Upravuj jen na přání
uživatele, po úpravě `npm test` a kontrola na mobilu i počítači. Co kde je: `web/RUNBOOK.md`.

## Vějíř jako plakát
`python3 -I tools/fan_chart.py vystupy/` → SVG a HTML (a PNG, je-li nainstalovaný Google Chrome, na Windows i Microsoft Edge) k tisku.

## Aktualizace staršího projektu
Znovu spusť `python3 -I SKILL_DIR/tools/novy_projekt.py <složka projektu>`. Data (`data/`, výřezy) zůstanou. Projekt má
v `.skill_sablona/` kopii šablony `web/` a `tools/`, ze které vznikl (commitovat s projektem), a skript podle ní rozhodne
o každém souboru a vypíše seznam:
- **Přepsáno**: soubor projekt neupravoval, nahradila ho nová verze.
- **Ponecháno**: vlastní úprava, šablona se nezměnila.
- **Sloučeno**: změnila se úprava i šablona, každá jinde; `git merge-file` je spojil. Ověř, že soubor dává smysl.
- **Ke kontrole**: úprava i šablona změnily stejná místa, chybí `git`, soubor přidal projekt i nová šablona, nebo ho
  projekt smazal a šablona změnila. Soubor zůstal, jak byl; nová verze je v `pracovni/zaloha_<datum>/nova_sablona/`
  (u konfliktu sloučení, kdy je `git`, vedle i návrh se značkami `<<<<<<<` jako `.konflikt`). Převezmi změny šablony
  ručně a pak spusť `python3 -I SKILL_DIR/tools/novy_projekt.py <složka projektu> --vyreseno web/src/…` (volbu lze
  opakovat). Jako základ uloží přesně ten návrh, který je v záloze (zapamatovaný v `.skill_sablona/cekajici.json`),
  takže pozdější změny šablony přijdou při další aktualizaci; soubor v projektu nezmění. Bez záznamu uloží aktuální
  verzi šablony a řekne to. Do té doby se soubor hlásí při každé aktualizaci. Do ke kontrole patří i složka na místě
  souboru (nebo naopak) a na Windows a macOS cesty, které se liší jen velikostí písmen; ty skript nezmění.
- **Smazáno v projektu**: soubor projekt smazal a šablona ho nezměnila, zůstane smazaný.
- **Smazané stránky, které šablona už nemá**: stránku ve `web/src/pages/`, kterou projekt neupravil, skript smazal, jinak by ji Astro
  dál stavělo. Upravenou stránku nechá a hlásí ji v dalším bodu.
- **Šablona už nemá**: soubor zůstal (kromě neupravených stránek skript nic nemaže) a hlásí se při každé aktualizaci. Zkontroluj, jestli ho web
  ještě potřebuje; případně ho smaž ručně a spusť `--vyreseno` s jeho cestou.
- **Přepsáno, původní verze v záloze**: projekt ze starší verze bez `.skill_sablona/`. Upravené soubory nahradila nová
  verze a původní jsou v `pracovni/zaloha_<datum>/puvodni/`; vlastní úpravy z nich převezmi (porovnej soubory). Stránky, které šablona už nemá,
  tady skript nepozná: od verze 1.12.0 je to složka `web/src/pages/en/` (nahradila ji `[lang]/`), bez vlastních úprav ji smaž ručně.

Odkaz (symlink, junction) ve `web/`, `tools/`, `.skill_sablona/` nebo `pracovni/`, který vede mimo projekt, a odkaz
nebo složku na místě zálohy skript odmítne s hláškou POZOR a soubory za nimi přeskočí (bez zálohy nic nepřepíše).

`web/package-lock.json` (mění ho `npm install`) se neslučuje: změnila-li ho šablona, vezme se nový a starý jde do zálohy.

**Po aktualizaci projdi výpis s uživatelem** (skript řeší jen mechanické případy):
1. **Ke kontrole:** porovnej, co změnila šablona (`.skill_sablona/<soubor>` proti `nova_sablona/<soubor>` v záloze)
   a co projekt (`.skill_sablona/<soubor>` proti souboru v projektu). Uživateli řekni jednou dvěma větami, co je nového
   a co je jeho úprava, navrhni sloučení a po souhlasu ho udělej a spusť `--vyreseno`.
2. **Přepsáno, původní verze v záloze:** porovnej `puvodni/<soubor>` s novou verzí. Jsou-li v ní vlastní úpravy
   (ne jen starší stav šablony), nabídni jejich převzetí do nové verze.
3. **Sloučeno:** prohlédni výsledek (`git diff`), jestli dává smysl.
4. Ve `web/` `npm install`, `npm run data` a `npm run build`, pak `python3 -I tools/kontrola.py`.
Starou šablonu přihlášení `export_web.py` odmítne s výzvou k aktualizaci.
