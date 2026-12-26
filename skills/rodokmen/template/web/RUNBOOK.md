# Web: provozní příručka

Rodinný web skillu rodokmen (vzhled „Matrika“). Všechno, co ukazuje, pochází z `../data/` přes `npm run data`;
texty rozhraní jsou v `src/i18n/`, nastavení webu v `../data/web.json`.

**Soukromé.** V datech jsou žijící příbuzní. Na internet jde web jen za rodinným přihlášením (viz „Rodinné přihlášení“)
a jen když to majitel řekne. Případný git remote musí být soukromý repozitář.

Komentáře v kódu webu jsou anglicky, příručky a hlášky česky.

## Spuštění

Ze složky `web/`:

```bash
npm install          # jednou, nebo po změně package.json
npm run data         # obnoví export (zapíše src/data/site.json, src/generated/, public/img|zdroje)
npm run dev          # http://127.0.0.1:4340, po uložení se sám obnoví
```

V Claude Code: `web` v `.claude/launch.json` spustí vývojový server na portu 4340, `web-nahled` ukáže poslední
sestavený web (`dist/`) na portu 4341 (jen tam funguje hledání, viz níže).

`npm run build` sestaví statický web do `dist/`, `npm run preview` ho ukáže na stejném portu, `npm run nahled` udělá
data, sestavení i náhled najednou. Sestavení na konci zapíše index hledání (`dist/pagefind/`, pár sekund); `npm run dev`
index nemá, proto tam hledání odkáže na sestavený web. `npm test` kontroluje výpočet příbuznosti, přihlašovací bránu
a to, že karta ve Stromu ukazuje totéž co stránka osoby (stejný portrét, fotky, oživené fotky, vzpomínky). Poslední
kontrola čte `dist/`, takže nejdřív sestav: `npm run data && npm run build && npm test`. Stačí Node, žádné další balíky.

## Co kde je

| Co | Kde |
|---|---|
| Stránky (tenké, jedna na jazyk) | `src/pages/` (česky) a `src/pages/[lang]/` (slovensky a anglicky, stejné části adresy; které jazyky se sestaví, říká `jazyky` v `../data/web.json`) |
| Obsah stránek společný všem jazykům | `src/views/` |
| Rám: hlavička, lišta, výběr osoby | `src/layouts/Base.astro`, `src/components/` |
| Texty rozhraní | `src/i18n/cs.ts` a `src/i18n/en.ts` (stejné klíče) |
| Barvy, písmo, rozestupy, pohyb | `src/styles/tokens.css` (komponenty berou tokeny, nikdy přímé barvy) |
| Chování rámu (výběr osoby, nápověda, přechody) | `src/scripts/shell.ts` |
| Stránky osob (`/osoba/<slug>/`) | `src/views/PersonView.astro` (předkové), `LivingView.astro` (žijící: jen jméno, rok narození, rodina), části v `src/components/person/`, chování (okno se zápisem, fotky) v `src/scripts/person.ts` |
| Strom (`/strom/`, `?osoba=<slug>`) | `src/views/StromView.astro` (kreslí se při sestavení, bez JavaScriptu), chování `src/scripts/strom.ts`, geometrie, popisky a značky společné oběma `src/lib/fan-core.ts`, data stránky `src/lib/fan-data.ts`, styly `src/styles/strom.css` |
| Karta pod vějířem | `src/components/strom/PersonCard.astro`, pro každou osobu jednou jako část stránky `/strom/karta/<slug>/`, načte se po přesunutí vějíře; používá části stránky osoby ze `src/components/person/` (PersonHead, PersonSummary, LifeList, FamilyBlock, PhotoPrints) |
| Místa (`/mista/`, `?obec=<slug>`) | `src/views/MistaView.astro` (kreslí se při sestavení), chování `src/scripts/mista.ts`, projekce a značky společné oběma `src/lib/map-core.ts`, data stránky a umístění obcí (`GEO`: oblast, posun popisku) `src/lib/map-data.ts`, styly `src/styles/mista.css` |
| Reliéf pod mapou | `public/mista/relief.webp` a `src/lib/relief.json`, vyrábí je `tools/build_relief.py` (viz „Když něco nejde“) |
| Stránky obcí (`/misto/<slug>/`) | `src/views/MistoView.astro`; domy a výřezy jejich map jsou v exportu v `houses.domy` |
| Časová osa Doby (`/pribehy/doby/`, `?rok=1866`) | `src/views/DobyView.astro`, chování `src/scripts/doby.ts`, životy a věk `src/lib/time-core.ts` (společné), data `src/lib/time-data.ts`, styly `src/styles/doby.css` |
| Stránky dob (`/doba/<id>/`) a jejich seznam | `src/views/DobaView.astro`; doby a jejich hranice `src/lib/eras-core.ts`, texty a události `src/lib/eras.ts` (z `doby.json` a exportu časové osy), karta události `src/components/doby/EventCard.astro` |
| Kdo je komu kým | `src/lib/relations.ts` a `graph.ts` (z vazeb na rodiče a partnery), slova v `src/i18n/relations.ts`; texty podle návštěvníka skládá `src/lib/people.ts` a vyměňuje `ftApplyViewer` v `Base.astro` |
| Vzpomínky rodiny (nahoře na stránce osoby, i u žijících, a seznam v Příbězích) | text v `../data/vzpominky.json` (každá vzpomínka zvlášť: o kom je, kdo ji vyprávěl, kdy, slova, kolo, ze kterého je); překlady `preklady/vzpominky.sk.json` a `.en.json`; vykresluje `src/components/person/Memories.astro`. Nová vzpomínka patří sem, ne do poznámky osoby v `osoby.py`; soubor kontroluje `tools/kontrola.py` |
| Fotky oživené AI (jen na stránkách osob, ve „Fotky a dokumenty“) | seznam `src/data/animace.json`, pravidla viz „Oživené fotky“ níže |
| Řádky života, zmínky, běžná řeč | `src/lib/events.ts`, `mentions.ts`, `dates.ts`, `plain.ts`, `places.ts` (sem přidej tvar obce „v …“) |
| Všechny vnitřní odkazy | `src/lib/links.ts` |
| Domů (`/`) | `src/views/HomeView.astro`, výběr obsahu `src/lib/home-data.ts` (nejstarší předek, výročí, nejnovější zápisy, zajímavost, otevřená otázka), výročí pro dnešní datum `src/scripts/home.ts`, styly `src/styles/home.css` |
| Příběhy, Zajímavosti, Jména | `src/views/PribehyView.astro`, `ZajimavostiView.astro` (`/pribehy/zajimavosti/#<id>`), `JmenaView.astro` (`/pribehy/jmena/#<id>`); karty a jejich třídění `src/lib/facts.ts`, `src/components/pribehy/FactCard.astro`; podnabídka `src/components/SubNav.astro`; styly `src/styles/pribehy.css` |
| Rodové příběhy (`/pribeh/<slug rodu>/`, `?osoba=`) | `src/views/PribehView.astro`; převod Markdownu na kapitoly (malý vlastní, bez balíku) `src/lib/stories.ts`, klíč na adresu `src/lib/story-keys.ts`; dobové obrázky ke kapitolám tamtéž v `STORY_IMAGES`; postranní lišta a `?osoba=` v `src/scripts/pribeh.ts` |
| Archiv (`/archiv/`, `zapisy/`, `fotky/`, `hledame/`, `co-pribylo/`; starý `jak-to-vime/` vede na Zápisy) | `src/views/ArchivView.astro`, `ZapisyView.astro`, `FotkyView.astro`, `HledameView.astro`, `NovinkyView.astro` (dny skládá `src/lib/novinky.ts`); data (seznam zápisů, pás let, fotky, přehled pokrytí) `src/lib/archive.ts`; přehled pokrytí `src/components/archiv/Coverage.astro`; filtry `src/scripts/filter.ts`, pás let `src/scripts/zapisy.ts`; styly `src/styles/archiv.css` |
| Jeden zápis (`/zapis/<klic>/`) | `src/views/ZapisView.astro`; obsah zápisu `src/components/person/RecordBody.astro` (i uvnitř `<template>` okna, `RecordTemplate.astro`). Stránky bez šablony (Domů, seznam zápisů) si ho po kliknutí načtou z této stránky. Snímek je `ScanViewer.astro` a `src/scripts/scan-viewer.ts`; zápis s označenými poli má i klikací slova (`src/lib/spots.ts`), viz „Označená pole“ |
| Hledání | tlačítko v `src/components/SiteHeader.astro`, formulář `src/components/SearchBox.astro`, okno v `Base.astro`, stránka `/hledat/` (`src/views/HledatView.astro`), chování `src/scripts/search.ts`; index zapisuje po každém sestavení `integrations/pagefind.mjs`. Stránka se do indexu hlásí přes `data-pagefind-body` a svůj druh uvádí v `data-pagefind-meta="typ:person\|story\|place\|record"` (skupiny výsledků) |
| Slovenské a anglické verze dlouhých textů | `preklady/` (příběhy `pribeh*.sk.md`, `zajimavosti.sk.json`, `jmena.sk.json`, `doby.sk.json`, `vzpominky.sk.json`, `kontext.sk.json`; anglické stejně s `.en.`); čte je `src/lib/translations.ts`, stavy a počty `src/lib/preklady-core.mjs`; poznámka na přeložených stránkách `src/components/TrNote.astro`. Viz „Překlady“ |
| Brána rodinného přihlášení (Cloudflare) | `brana/worker.js`, společné funkce `brana/spolecne.js` (Cloudflare dovolí z hlavního souboru vyvézt jen obsluhu požadavků), testy `brana/worker.test.mjs`, nastavení `wrangler.jsonc`; převod starých adres zapisuje `integrations/redirects.mjs` do `dist/presmerovani.json`. Viz „Rodinné přihlášení“ |
| Doplnit (vzpomínka, fotka nebo oprava od rodiny) | (+) v `src/components/SiteHeader.astro` otevře `/doplnit/`: `src/views/DoplnitView.astro` (formulář a co čeká), chování `src/scripts/doplnit.ts`, poděkování `src/views/DekujemeView.astro` (`/doplnit/dekujeme/`); brána ukládá do Cloudflare KV, stahuje `scripts/doplneni.mjs`. Viz „Schránka Doplnit“ |
| Export (mimo git, zapisuje `npm run data`) | `src/data/site.json`, `src/generated/*.md`, `public/img/`, `public/zdroje/` |
| Data a obrázky dob (v gitu; ručně nebo vlastním skriptem) | `src/data/doby.json`, `public/doby/`, `public/domy/`, `public/osa/` |
| Písma | npm balíky `@fontsource-variable/literata` a `/source-sans-3` (jen soubory s tloušťkou), zapojené v `astro.config.mjs` (z vlastního webu, žádná cizí adresa); v `src/fonts/` jsou česky zmenšené soubory Latin Extended-A a řez „Literata Title“ pro nadpisy stránek (token `--font-title`). Vyrábí je `python3 -I web/tools/fonts_cz.py` (fontTools), po aktualizaci balíku s písmem spusť znovu |
| Čisté snímky pro prohlížeč zápisů | `public/img/z/<klic>.jpg` (mimo git), kopíruje je `npm run data` ze `../zdroje/` (nebo `../vyrezy/`); rozměry v `src/generated/scans.json`, označená pole v `src/generated/pole_zapisu.json` (`scripts/scans.mjs`); v `public/zdroje/` je červený rámeček vypálený do obrázku |
| Malé kopie fotek | `public/img/s/<klic>-480.webp` a `-960.webp` (mimo git), pro nové a změněné fotky je dělá `npm run data` (`scripts/thumbs.mjs`, ImageMagick); seznam `src/generated/thumbs.json`, používají se přes `lib/thumbs.ts` / `printSrc` v náhledech, medailonech a galerii; prohlížeč fotek otevírá plný JPG. Bez nich web ukazuje plné JPG |

### Oživené fotky
- `src/data/animace.json`: klíč fotky, soubor klipu, na kterých stránkách osob se ukáže, nástroj, rok, den přidání `added`
  pro Co přibylo (soubor není v exportu s daty z gitu, proto se píše ručně), případně poznámka a `cover`: snímek klipu
  v `public/animace/`, který se na náhledu a v Co přibylo ukáže místo fotky (velký náhled se vždy otevře na fotce).
- Klipy jsou v `public/animace/`, H.264 kolem 300 KB:
  `ffmpeg -i in.mp4 -an -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart out.mp4`.
  Originály a popisky patří do `dokumenty/<datum>_animace/`.
- **V klipu nesmí být žádný text** (závěrečná karta, titulek ani jiný vypálený text). Že jde o AI, říká jen stránka
  kolem videa: náhled má značku přehrání a „Oživená fotka (AI)“, velký náhled se otevře na originálu s přepínačem
  „Původní fotka / Oživená (AI)“ (klip se opakuje, dokud ho návštěvník nepřepne nebo nezavře) a popisek AI (klíče `clip.*`).
- Kód: `PhotoPrints.astro` (vlastnost `clips`, nastavuje ji jen `PersonView`), `clipPlayer` v `src/scripts/person.ts`,
  styly v `components.css`. Karta ve Stromu ani fotky v Archivu klipy neukazují.

## Odkud jsou data

`npm run data` spustí `../tools/export_web.py`, který zapisuje rovnou do této složky, a pak ověří, že `site.json` má
`schemaVersion` 2 nebo vyšší. Stránky čtou jen strukturovaná pole exportu (popis v `tools/export_struktura.py`), nikdy
nerozebírají texty faktů. `npm run data -- --jen-kopie` export přeskočí a jen kontroluje (když ho kolo bádání právě udělalo).

**Zápisy z gruntovních a pozemkových knih** jsou zápisy jako z matriky, s `"druh": "G"` v `data/zaznamy.json` a navíc
`"folio"` (list, „fol. 97“) a `"cteno"`: `"sken"` (čteno na snímku archivu), nebo `"opis"` (známé jen z přepisu jiného
badatele, třeba z webu místního historika). Mají stejný výřez, rámeček i přepis a jsou na `/zapis/<klic>/`, v dokladech
osoby a v Zápisech (filtr „Gruntovní kniha“, plochý proužek v pásu let), nikdy v Dobách ani v „Dnes před N lety“. Fakt,
který cituje „G 594 fol. 97“, odkazuje na zápis s tímto listem. `tools/kontrola.py` odmítne osobu ve stavu „doc“, která
cituje jen zápisy `opis`.

**Označená pole** (klik na slova, snímek na ně přejede) jsou v `../data/pole_zapisu.json`: která slova překladu a přepisu
patří ke kterému místu snímku. Zápis, který v souboru není, má stejný prohlížeč jen s lupou; zápis bez snímku nemá žádný.
Jak zápis označit: `reference/web.md` ve skillu → Klikací slova u zápisů, tvar vstupu `tools/pole_zapisu.py --help`.
Po opravě zápisu v `data/prepisy.json` nebo novém ořezu snímku řekne `npm test` i `tools/kontrola.py`, které značky už
nesedí; dokud zápis neoznačíš znovu, změněná slova nejsou klikací (po změně tvaru snímku žádná).

**Data „Přidáno“ a Co přibylo (`/archiv/co-pribylo/`) jsou z gitu, ručně se nic nevede.** Export (`tools/export_pridano.py`,
volá ho `export_web.py`) přečte historii pěti datových souborů: každá osoba, zápis, fotka, dům a karta časové osy dostane
`added`, den commitu, ve kterém se poprvé objevila (ještě necommitnuté: den exportu), a opravy jmen nebo stavu doložení
jdou do `changes`. Bez gitu se web sestaví bez dat a export vypíše řádek `POZOR`. Poznámku ke dni můžeš přidat do
`data/novinky.json`: `{"2026-11-13": {"cs": "…", "en": "…"}}`.

**Tehdy a dnes v kartách domů** (stránky obcí). `python3 -I tools/dnes_domy.py` (z kořene projektu) vezme každý dům
v `data/domy.json`, který má výřez mapy a vlícovací body (`mapa.georef`), přes brzdu stáhne jeden letecký snímek ČÚZK
(otevřená data, CC BY 4.0, uvedeno „ČÚZK, rok“), srovná ho s výřezem a zapíše `public/domy/dnes/<vyrez>.jpg`
a `src/data/dnes_domy.json`. Stahuje jen to, co chybí; `--znovu` stáhne vše (nový snímek ČÚZK: uprav i `ZDROJ` v nástroji),
`<id domu>` jen jeden (po změně výřezu nebo bodů). Dům bez záznamu má jen obyčejný obrázek. Testy jsou v repozitáři
skillu (`tests/export/test_dnes_domy.py`).

**Mapa obce, tehdy a dnes** (`/misto/<slug>/mapa/`, odkaz z části o domech u obce, která má dům na mapě).
`src/views/MapaView.astro` a `src/scripts/mapa.ts`, Leaflet 1.9.4 (npm, pevná verze). Domy a vlícovací body jsou stejné
jako u posuvníku; popisek rodiny dává `src/lib/house-family.ts` (s testy). Jen tady si prohlížeč návštěvníka něco stahuje
odjinud: dlaždice map ČÚZK (`ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM` a `ZTM_WM`, otevřená data, CC BY 4.0).
ČÚZK adresy dlaždic v roce 2023 změnil a zase je změní: když mapa zešedne, najdi na `ags.cuzk.gov.cz` novou službu ve
Web Mercatoru a uprav `CUZK`/`BASES` v `src/scripts/mapa.ts`. Výřezy domů se ukazují i bez dlaždic.

Pod výřezy na straně „tehdy“ leží II. vojenské mapování (na Moravě a ve Slezsku 1836–1840), pro každou obec jeden uložený
obrázek `public/mapa/stara/<slug>.webp`, v `src/data/stara_mapa.json` se třemi rohy a umístěný jako výřezy. Zdroj: WMS
CENIA `gis.cenia.cz/mapcache/II_vojenske_mapovani` (bez podmínek; text zdroje `mapa.attr_old` v `src/i18n/` podle přání
UJEP). Návštěvníci z CENIA nic nestahují. Nová obec nebo posunutý výřez domu: z kořene projektu
`python3 -I tools/stara_mapa.py` (jen chybějící a změněné obce; `--znovu` všechny, slug obce jen jednu) a pak web sestav.
Služba umí jen S-JTSK, souřadnice proto nástroj převádí sám (ověřeno na adresním bodu RÚIAN v testu skillu
`tests/export/test_stara_mapa.py`). Mapa je hrubá: v měřítku obce se čte dobře, u domu je rozmazaná a přebírají to
výřezy. Místy jsou vidět spoje listů originálu. Ostřejší podklad (císařské otisky) potřebuje souhlas ČÚZK.

Volby návštěvníka jsou v localStorage prohlížeče: `ft-viewer` (kdo si vybral „Kdo jsi?“) a `ft-nudge` (nápověda při první
návštěvě už byla; ukáže se 1,5 s po načtení první stránky nebo při prvním posunu). Jazyk je v adrese (`/sk/…`, `/en/…`). Vzhled je
jen jeden, denní.

## Překlady

Texty rozhraní překládá `src/i18n/sk.ts` a `src/i18n/en.ts`, příbuzenská slova `src/i18n/relations.ts`. Dlouhé texty (rodové
příběhy, zajímavosti, vzpomínky, Jména, pozadí obcí, texty dob a popisky obrázků) mají slovenské verze v `preklady/*.sk.*`
a anglické v `preklady/*.en.*`, psané jako návrh, který si majitel přečte.

- Každý kus má `"stav": "draft"` (příběhy `stav: draft` v hlavičce). Když ho majitel přečte a schválí, změň ho na `"ok"`.
  Přeložená stránka ukazuje „Pracovný preklad, zatiaľ neskontrolovaný.“ (anglicky „Draft translation, not checked yet.“), dokud
  je na ní něco ve stavu draft, a poznámku „zatím jen česky“ tam, kde překlad chybí (ten text má `lang="cs"`).
- `"zdroj"` je otisk češtiny, ze které překlad vznikl. Když bádání češtinu změní, sestavení i `npm run preklady` text
  uvedou jako „out of date“; uprav překlad a otisk obnov: `npm run preklady -- --razitko <id>` (id jsou ve výpisu,
  třeba `fact:nejstarsi-predek-1720`).
- Nový český text (zajímavost, příjmení, doba, příběh) je „untranslated“, dokud do příslušného souboru nepřidáš záznam;
  `npm run preklady -- --razitko` pak dá otisk všem záznamům, které ho ještě nemají.
- Každé sestavení vypíše jeden řádek: `English texts: N checked, N draft, N out of date, N untranslated`.

## Hosting
Kde web běží, říká `data/web.json` → `"hosting"`. **cloudflare** (výchozí): brána popsaná níže (`brana/worker.js`) s rodinnou
otázkou, rodinným odkazem a schránkou Doplnit; `npm run nasadit-cloudflare` založí úložiště KV a nastaví tajné hodnoty
z `web.json` → `prihlaseni`. **netlify**, **server** (Docker/CapRover) a **apache**: starší brána s cookie, kterou vyrábí
`tools/export_web.py` (`public/prihlaseni.html`, `netlify/edge-functions/brana.js`, `nginx.conf`, `apache.htaccess`);
příkazy `npm run nasadit`, `npm run deploy-caprover`, `npm run pripravit-apache`, pak `npm run overit -- --url …`. Mimo
Cloudflare není schránka Doplnit ani rodinný odkaz, tlačítko (+) je proto skryté.

## Rodinné přihlášení

Na webu jsou žijící příbuzní, proto je na Cloudflare za rodinným přihlášením. `brana/worker.js` běží před každým souborem
(`run_worker_first` ve `wrangler.jsonc`): bez správné cookie ukáže každá adresa přihlašovací stránku (česky, pod `/sk/`
slovensky a pod `/en/` anglicky). Dovnitř vedou dvě cesty, obě dají stejnou podepsanou cookie (prohlížeč ji nepřečte, platí rok): rodinná otázka,
nebo rodinný odkaz. `/odhlasit/` odhlásí, odkaz je v patičce (`components/SiteFooter.astro`). Staré adresy prvního webu se
přesměrují až po přihlášení (nová adresa může prozradit jméno předka).

Bez cookie vydá brána jen `OPEN_FILES` (`brana/spolecne.js`): písmo nadpisu a obrázek přihlašovací stránky v `public/dvere/`,
ikonu webu, ikony na plochu a `site.webmanifest`, které telefony stahují bez cookie. Nový soubor, který přihlašovací
stránka potřebuje, přidej do tohoto seznamu (`worker.test.mjs` kontroluje, že stránka nic jiného nenačítá).

Nic tajného není v repozitáři ani v `dist/`. Tajné hodnoty Cloudflare se nastavují z `web/` (první spuštění `wrangler`
požádá o přihlášení ke Cloudflare v prohlížeči; co je nastavené, ukáže `npx wrangler@4 secret list`):

| Hodnota | Co to je | Jak |
|---|---|---|
| `RODINA_OTAZKA` | otázka na přihlašovací stránce | `npx wrangler@4 secret put RODINA_OTAZKA`, napiš otázku |
| `RODINA_OTISK` | otisky přijímaných odpovědí oddělené čárkou | `npm run brana-otisk`, napiš každou odpověď (není vidět), prázdný řádek skončí; vypsaný řádek vlož do `npx wrangler@4 secret put RODINA_OTISK` |
| `RODINA_KLIC` | podepisuje cookie | `npx wrangler@4 secret put RODINA_KLIC`, vlož dlouhý náhodný text (udělá ho správce hesel) |
| `RODINA_VSTUP` | kód rodinného odkazu (nepovinný) | viz „Rodinný odkaz“ |

U odpovědí nezáleží na velikosti písmen, háčcích, čárkách a mezerách („Alík“ i „alik “ je totéž). S více odpověďmi se
dostane dovnitř každá větev rodiny (třeba maminčina a tatínkova strana znají téhož člověka pod jiným jménem). Bez prvních
tří hodnot zůstane brána zavřená (503), neotevře se.

**Koho to odhlásí.** Nový `RODINA_KLIC` odhlásí všechny: použij ho, když se dovnitř dostal někdo, kdo tam nemá být. Změna
otázky, odpovědí nebo odkazu neodhlásí nikoho.

### Rodinný odkaz

Soukromá adresa, která přihlásí jedním klepnutím, pro příbuzné, kterým by otázka dělala potíže (třeba přes WhatsApp):
`https://rodokmen.VAS-UCET.workers.dev/vstup/<kód>`. Otevře úvodní stránku, která nabídne „Kdo jsi?“.

- **Vytvořit nebo vyměnit:** `npm run brana-odkaz` vypíše nový náhodný kód a celý odkaz (nic neukládá). Pak
  `npx wrangler@4 secret put RODINA_VSTUP` a vlož kód. Od té chvíle odkaz funguje.
- **Poslat:** pošli vypsaný odkaz. Náhled ve WhatsAppu ukáže jen název webu a nikoho nepřihlásí.
- **Zavřít:** udělej oba kroky znovu (nový kód starý odkaz hned zavře), nebo `npx wrangler@4 secret delete RODINA_VSTUP`,
  a odkaz nebude žádný. Kdo už je přihlášený, zůstane; odhlásí ho až nový `RODINA_KLIC`.
- Špatný nebo starý kód ukáže obyčejnou přihlašovací stránku bez vysvětlení. Kódy kratší než 24 znaků neplatí.

Kdo má odkaz, dostane se dovnitř stejně jako ten, kdo zná odpověď. Posílej ho jen v rodině.

### Nasazení a kontrola

**O nasazení rozhoduje majitel, nikdy se neděje samo.** Na jeho slovo: `npm run nasadit-cloudflare` (export, sestavení,
nahrání, tajné hodnoty, kontrola); adresa je `https://rodokmen.VAS-UCET.workers.dev`. Zkontroluj ji v anonymním okně:
každá stránka musí nejdřív ukázat otázku. Bránu na počítači zkouší `npm test` (správné a špatné odpovědi, víc odpovědí,
rodinný odkaz správný, špatný i vyměněný, podvržená cookie, cizí přesměrování, staré adresy, chybějící hodnoty, Doplnit).

Skutečnou bránu si na počítači vyzkoušíš takto: sestav web, do `web/.dev.vars` (mimo git) napiš vymyšlené čtyři tajné
hodnoty (`JMENO=hodnota` na řádek, otisk z `npm run brana-otisk`) a spusť `npx wrangler@4 dev --port 4342`.

**Hádání odpovědi.** Rodinná otázka je slabý zámek: kdo odpověď zná nebo uhodne, dostane se dovnitř. Vyber odpověď, kterou
si cizí člověk nikde nenajde. Brána z jedné sítě pustí asi 10 odpovědí za minutu
(`ratelimits` ve `wrangler.jsonc`, vazba `POKUSY`), pak chce chvíli počkat. Cloudflare počítá přibližně a v každém svém
datovém centru zvlášť, takže to hádání jen zdrží. Pravidla WAF na adresu `workers.dev` neplatí, jen na vlastní doménu.

## Schránka Doplnit

(+) v hlavičce vedle „Kdo jsi?“ otevře `/doplnit/` (anglicky „Add“). Ze stránky osoby nebo obce začne rovnou o ní (`?o=`),
jinde „O kom nebo o čem“ nabídne všechny osoby a obce, nebo volný text. Odesílatel je ten, kdo je na zařízení vybraný
v „Kdo jsi?“, nebo nikdo; jméno, vztah ani kontakt nikdo nepíše. Formulář má krátkou nápovědu, co napsat (kdo, kdy a kde,
odkud to víš, co je na fotce), text a až 5 fotek nebo dokumentů (JPG, PNG, HEIC, PDF; každý do 10 MB, dohromady 25 MB).
Brána ho přijme jen z přihlášeného zařízení a uloží do úložiště Cloudflare KV `doplneni-<název webu>` (vazba `DOPLNENI`
ve `wrangler.jsonc`). Odesílatel uvidí poděkování.

„Čeká na zpracování“ pod formulářem ukazuje, co ještě není zpracované, **jen nadpisy**: o kom, od koho, kolik souborů
a který den. Každé doplnění má malý klíč `cek:<id>`, v jehož metadatech je jen tohle; `/doplnit/cekaji.json` (jen po
přihlášení) tyto klíče vypíše a zprávy ani soubory nečte. Kód: stránka `src/views/DoplnitView.astro`, chování
`src/scripts/doplnit.ts`, brána `brana/worker.js`, testy `brana/worker.test.mjs`.

Limity jsou v `brana/spolecne.js` (`LIMITS`): druh souboru se pozná podle obsahu, ne podle názvu; 5 doplnění ze zařízení
za hodinu, 50 denně za celou rodinu (Cloudflare zdarma dovolí 1000 zápisů a 1000 výpisů denně).

**Vybrat schránku** (z `web/`, přihlášený ke Cloudflare jako výše), nejlíp na začátku sezení:

```bash
npm run doplneni
```

Nová doplnění se uloží do `../dokumenty/<dnes>_doplneni/<id>/`: `zprava.txt` (kdo, o kom, ze které stránky, kdy, text)
a k ní `foto-1.jpg`, `dokument-2.pdf` a podobně. Na Cloudflare se označí jako stažená, takže příště příkaz řekne „Nic
nového.“ Na konci vypíše, kolik jich na webu ještě čeká. Zpracované doplnění (zapracované, nebo zamítnuté) odeber ze seznamu:
`npm run doplneni -- --zpracovano <id>` (víc id, nebo `vse`). `npm run doplneni -- --smazat` smaže z Cloudflare i ta, která
už jsou v `dokumenty/` (kopie na počítači zůstanou). Každé volání Cloudflare trvá pár sekund.

Samo se na web nedostane nic. Zapracuje to až další sezení podle běžných pravidel: vzpomínky doslova do
`../data/vzpominky.json` (kdo je vyprávěl, kdy, odkud), opravy nejdřív ověřené v zápisech, fotky do `dokumenty/` a před
zveřejněním zrestaurované.

## Když něco nejde

| Co se děje | Co s tím |
|---|---|
| `site.json not found` nebo `schemaVersion … needs 2` | Spusť `npm run data`. Když selže sám export, přečti jeho hlášku; kód exportu je v `tools/`. |
| `UI catalogues src/i18n/cs.ts and en.ts do not match` | Hláška říká, který klíč. Přidej ho do souboru, kde chybí, nebo doplň chybějící tvar množného čísla (čeština potřebuje one, few, many, other). |
| `Python 3.9+ not found` | Nainstaluj Python z python.org (`python` musí jít spustit v terminálu). |
| Port 4340 je obsazený | Běží jiný vývojový server: zastav ho, nebo spusť tento přes `npm run dev -- --port 4341`. |
| Při vývoji chybí obrázky | `public/img` je prázdné: spusť `npm run data` (výřezy tam kopíruje export). |
| Písmo vypadá jako Georgia nebo Arial | Spusť `npm install` (balíky s písmy jsou v `node_modules`). |
| Popisky vějíře se po změně písma překrývají nebo uřezávají | Šířku popisků počítá tabulka pro Source Sans 3 v `src/lib/fan-core.ts` (při sestavení písma nejsou). Změř ji znovu v prohlížeči (postup je v komentáři) a vlož nová čísla. |
| Nová obec nemá na mapě popisek nebo je ve špatné oblasti | Přidej její řádek do `GEO` v `src/lib/map-data.ts` (oblast B, D nebo X, posun popisku). Když leží mimo reliéf, rozšiř hranice v `tools/build_relief.py` a z kořene projektu ho spusť znovu: `python3 -I tools/slusne.py web/tools/build_relief.py` (potřebuje numpy a Pillow, dlaždice zůstávají v dočasné složce). |
| `doby.json eras (…) differ from ERA_STARTS` | V `doby.json` přibyla nebo se přejmenovala doba: doplň její id a začátek do `ERA_STARTS` v `src/lib/eras-core.ts`. |
| Karta pod vějířem píše, že se nenačetla | Chybí část stránky `/strom/karta/<slug>/`: spusť znovu `npm run build`, při vývoji restartuj `npm run dev`. |
| Hledání píše, že funguje jen v sestaveném webu | Běží `npm run dev`. Spusť `npm run build` a otevři náhled `web-nahled` (port 4341), nebo `npm run nahled`. |
| Sestavení skončí s `Pagefind could not start` | Spusť `npm install` (balík `pagefind` si nese vlastní program pro Windows). |
| Nový druh stránky chybí ve výsledcích hledání | Dej jejímu hlavnímu prvku `data-pagefind-body` a `data-pagefind-meta="typ:…"` (viz řádek Hledání výše); části, které se hledat nemají, dostanou `data-pagefind-ignore`. |
| Sestavení hlásí u překladů „N out of date“ | Bádání změnilo češtinu. Uprav překlad v `preklady/`, pak `npm run preklady -- --razitko <id>` (viz „Překlady“). Mezitím se nic nerozbije, stránka ukazuje starý překlad jako návrh. |
| Co přibylo píše „Zatím tu nic není“ nebo zmizela data „přidáno“ | Export nepřečetl historii gitu (proč, říká jeho řádek `POZOR: data „Co přibylo“`). Spusť `npm run data` uvnitř repozitáře s nainstalovaným Gitem. |
| Slovenská nebo anglická stránka ukazuje češtinu | Text ještě nemá záznam v `preklady/` (`npm run preklady` ho uvádí jako untranslated). |
| Nasazený web píše „Rodinné přihlášení ještě není nastavené“ | Chybí jedna ze tří tajných hodnot, nebo v `RODINA_OTISK` není platný otisk: `npx wrangler@4 secret list` a nastav ji (viz „Rodinné přihlášení“). |
| Doplnit píše „Posílání doplnění zatím není zapnuté“ | Ve `wrangler.jsonc` chybí vazba `DOPLNENI`, nebo někdo smazal úložiště: `npx wrangler@4 kv namespace list`, vrať jeho id a nasaď. |
| „Čeká na zpracování“ píše, že se seznam nenačetl | V `npm run dev` a `npm run preview` je to normální (nemají bránu, viz „Nasazení a kontrola“). Na nasazeném webu chybí vazba `DOPLNENI`, nebo je vyčerpaných 1000 výpisů KV zdarma na den (druhý den to zase jde). |
| `npm run doplneni` selže | Přihlas se znovu: `npx wrangler@4 login`. Příkaz potřebuje záznam `kv_namespaces` ve `wrangler.jsonc`. |
| `wrangler dev` skončí s „Incorrect type for map entry“ | Z `brana/worker.js` se vyváží něco, co není funkce; přesuň to do `brana/spolecne.js`. |
| Přechody mezi stránkami nejsou animované | Ve Firefoxu a na kartě v pozadí je to normální; animuje je Chrome a Safari od verze 18. Omezený pohyb v nastavení systému je schválně zkrátí na prolnutí. |
