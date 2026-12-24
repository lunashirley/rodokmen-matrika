# Portály archivů a jak z nich dostat snímky

Matriky jsou online u osmi státních archivů – podle toho, **kde předci žili**. Rozhodují kraje z let
1960–2000, ne dnešní: okresy **Semily a Havlíčkův Brod → Zámrsk, Pelhřimov → Třeboň, Prostějov → MZA Brno, Vsetín → ZA Opava**.
Když obec v portálu není, ověř nejdřív okres, pak teprve piš „není online“.

| Archiv | Oblast | Portál s matrikami | Vyzkoušeno se skillem |
|---|---|---|---|
| SOA Zámrsk | východní Čechy (Hradecký a Pardubický kraj) | ARON – aron.vychodoceskearchivy.cz | **ano – hotové nástroje** |
| SOA Praha | střední Čechy | eBadatelna – ebadatelna.soapraha.cz | **jen v prohlížeči** – archiv nástroj od 2. 11. 2026 zakazuje (postup níže; i urbáře a gruntovní knihy) |
| SOA Plzeň | západní Čechy | Porta fontium – portafontium.eu | **ano – nástroj `portafontium.py`** |
| SOA Třeboň | jižní Čechy | digi.ceskearchivy.cz | **jen v prohlížeči** – archiv nástroj od 2. 11. 2026 odmítá (postup níže) |
| SOA Litoměřice | severní Čechy | Digitální badatelna – digi.soalitomerice.cz | **jen v prohlížeči** – archiv nástroje zakazuje (postup níže) |
| AHMP | hl. m. Praha | Archivní katalog digi.ahmp.cz/pragapublica (starý katalog.ahmp.cz skončil 30. 11. 2026) | **jen v prohlížeči** (Claude in Chrome, postup jako ZA Opava) |
| MZA Brno | jižní Morava, Vysočina z části (Zlínský kraj: okresy Zlín, Kroměříž, Uherské Hradiště; **okres Vsetín patří pod ZA Opava**) | Acta Publica – www.mza.cz/actapublica | **jen v prohlížeči** – snímek obrazovky přiblíženého zápisu (postup níže) |
| ZA Opava | severní Morava a Slezsko, Olomoucko a Litovelsko | Digitální badatelna – digi.archives.cz/da/ | **jen v prohlížeči, Claude in Chrome** – snímek obrazovky přiblíženého zápisu, celý snímek z mezipaměti prohlížeče (postup níže; CAPTCHU řeší uživatel) |
| Národní archiv | židovské matriky (HBMa), soupisy; pražské policejní přihlášky 1850–1914 | HBMa: VadeMeCum NA – vademecum.nacr.cz (Digitální badatelna → Matriky židovských náboženských obcí; stará adresa badatelna.eu už nepatří archivu); digi.nacr.cz/prihlasky2 | **jen v prohlížeči** – archiv nástroje zakazuje (postup níže) |

**Čti jen oddíl archivu, se kterým pracuješ** (`grep -n '^## ' reference/portaly.md`, pak rozsah řádků), a oddíl
„Claude in Chrome – snímky obrazovky a výřezy“, pracuješ-li v prohlížeči. Celý soubor má přes 70 KB.

Adresy u nevyzkoušených portálů ověř při prvním použití (portály se mění). Pro pohraničí a mimo ČR viz `metodika.md`
(Matricula pro Rakousko/Německo, Geneteka pro Polsko, FamilySearch pro Slovensko) a níže.

**Claude in Chrome – výstup JavaScriptu** (platí pro všechny portály):
- Výstup, který obsahuje adresu s parametry (`?`, `&`, `=`) nebo dlouhý hex, rozšíření zahodí jako
  „[BLOCKED: Cookie/query string data]“. Vracej jen cestu (`location.pathname`, `new URL(a.href).pathname`) a hodnoty
  parametrů zvlášť, případně znaky `?&=` nahraď mezerami; celou adresu slož až v shellu.
- Výstup se ořízne asi na 1000 znaků (u seznamů asi 30 řádků) – delší seznamy vypisuj po částech (`.slice(0, 25)`, …).
- Snímky obrazovky na těžkých stránkách padají na timeout; text čti přes `get_page_text` / `read_page` nebo
  `innerText`.

## ARON (SOA Zámrsk) – hotové nástroje
- **Hledání svazků:** `python3 -I tools/aron_search.py "Holice"` → řádky `apu_id | signatura, roky | druh, obce`.
  Popis obsahuje druh knihy (NAROZENÝCH / ODDANÝCH / ZEMŘELÝCH, index) a všechny obce farnosti.
- **Informace o svazku:** `python3 -I tools/aron_img.py <apu_id> info` → název a počet snímků.
- **Stažení snímku:** `python3 -I tools/aron_img.py <apu_id> <snímek> 0 pracovni/holice_n_57.jpg`
  (0 = plné rozlišení – vždy na čtení a výřez; 1 = poloviční jen na rychlou orientaci, např. hledání stránky podle záhlaví).
  Jen část stránky v plném rozlišení: `… <snímek> 0 pracovni/detail.jpg 0.0,0.4,1.0,0.7`.
  Nástroj stáhne celý sken jedním požadavkem (jako tlačítko „stáhnout“ v ARONu) a zmenšení i výřez dělá z disku;
  další výřezy téže stránky už na archiv nejdou. Dlaždice (desítky pomalých požadavků) jen jako záloha; bez výslovně
  zadané úrovně a bez výřezu se pak stahuje poloviční rozlišení (plné by bylo asi 4× víc požadavků, např. 391 místo 108 dlaždic).
- **Odkaz na snímek** (pole `odkaz` v `zaznamy.json`): `python3 -I tools/aron_img.py <apu_id> link <snímek>`.
  Odkazy z dřívějších verzí (id souboru PUBLISHED) otevřou knihu na jiném snímku – najde je
  `aron_img.py odkazy`, opraví `aron_img.py odkazy --opravit` (v `data/`, pak znovu `npm run data`).
- **Svazek do dat:** `python3 -I tools/aron_img.py <apu_id> svazek` (klíč = prvních 8 znaků apu_id → pole `svazek` v zápisu).
- V ARON jsou i další fondy (sčítání lidu, některé gruntovní knihy, kroniky) – `aron_search.py "Obec" "název fondu"`.
- Stejnojmenných obcí bývá víc (Vinice u Hořic × Vinice u Velké Jesenice). Výsledky jsou seřazené podle farnosti;
  zúžit jde víc slovy oddělenými čárkou, která musí být v popisu všechna: `aron_search.py "Vinice,Hořice"`
  (nebo hledej sousední obec či farní obec).
- U starých far hledej nejdřív **souhrnné indexy** (popis „index NAROZENÝCH…“ přes mnoho let), často sahají do 17. století.
- Obec nenalezena? Zkus název **bez přívlastku** („Lhota“ místo „Horní Lhota“) a starý název. Starší matriky
  (před ~1784) bývají ve faře sousedního města; indexy fary mají oddíly po vesnicích
  („Copulati Gross Lhota“).
- Ber ohled na server: stahuj jen to, co čteš; žádné hromadné stahování celých svazků.

## SOA Třeboň (digi.ceskearchivy.cz) – jen v prohlížeči
- **Od 2. 11. 2026 archiv nástroj odmítá** (HTTP 403 podle User-Agentu „rodokmen“), `trebon.py` je odstraněn a brzda
  skripty na digi.ceskearchivy.cz zastaví. Neobcházej to (jiný User-Agent, vlastní skript). Matriky čti v prohlížeči
  (nejlépe Playwright) stejně jako u MZA: přiblížit zápis, uložit snímek obrazovky, `vyrez.py`. Tempo aspoň 10 s mezi
  stránkami, výslovným krokem čekání (SKILL.md, Šetrně k archivům), jen stránky, které čteš, žádní pomocníci; záložku
  NÁHLEDY (asi 15 miniatur naráz) otevírej jen výjimečně. Bez prohlížeče ať pošle snímky
  obrazovky uživatel.
- **Čti vždy v přiblížení**, z úvodního pohledu (~25 %) se rukopis čte chybně a „v knize nic není“ z něj neplatí. Snímek
  rovnou přiblížený: `https://digi.ceskearchivy.cz/<kniha>/<snímek>/<x>/<y>/<zoom>/0` (x, y = střed pohledu v px, celý
  snímek asi 4550 × 3350; levá strana `…/1300/1000/45/0`, další řady `y` ≈ 2200). Strana 45–55 %, jeden zápis 80–100 %.
  Počkej asi 4 s na doostření. Tuto adresu dej i do `odkaz`.
- **Tempo: nejvýš jeden snímek (2 pohledy) za ~20 s.** Po osmi pohledech po 4 s přišlo „Příliš mnoho požadavků, varování
  1 z 5“ – co s ním, je v SKILL.md → Šetrně k archivům.
- **Podmínky archivu (listopad 2026):** při otevření knihy vyskočí „Podmínky použití“ (totéž v Nápovědě, kap. 2,
  `https://digi.ceskearchivy.cz/help/2`), které upřesňují podmínky využití AI. Správce skillu je vykládá tak, že
  omezují **stahování snímků** (skripty, dlaždice, `fetch`, export za uživatele), ne čtení v prohlížeči a snímek
  obrazovky přiblíženého zápisu tempem člověka. Je to výklad, ne svolení archivu: řekni ho uživateli a nech rozhodnout
  jeho. Okno s podmínkami („Rozumím a přijímám“) odklikne uživatel sám, ne ty. Když nesouhlasí, použij jinou cestu
  (FamilySearch níže, nebo snímky přečte či vestavěným exportem pro registrované pošle uživatel); nikdy neskonči bez ní.
- **Jiná cesta: FamilySearch.** Katalog má knihy SOA Třeboň po farách („Czech Republic, <okres>, <fara>, church records“,
  autor „State Regional Archive. Třeboň“), snímky po přihlášení. Svazky s posledním zápisem po ~1925 jsou zamčené
  a dobrovolnické rejstříky DigiArchivu tam nejsou.
- Fara malé obce: stránka obce v DigiArchivu ji uvádí v „Historické údaje“ (farní úřad).
- Obec: `https://digi.ceskearchivy.cz/<Obec>` (bez diakritiky a mezer, např. `RatiborskeHory`) → stránka místa, vlevo
  „Matriční knihy“ (stránka je v rámci `ram_obsah`) → seznam knih s roky a obcemi; kliknutí otevře knihu v nové záložce.
  **Zkontroluj název a okres**: u stejnojmenných obcí portál vybere jinou (Buk → Bukovka), u měst i okres nebo synagogu.
  Malé osady portál nezná (Malá Chyška) – hledej farní nebo sousední obec a osadu v popisu knih.
- Snímek: `https://digi.ceskearchivy.cz/<kniha>/<snímek>` (zároveň trvalý odkaz). Knihy mívají dobrovolnický jmenný
  rejstřík (stránka místa → „Rejstříky“) – obrovská úspora; ne každá kniha ho má.
- **Každé zobrazení snímku stáhne všechny dlaždice znovu** – i šipka zpět na snímek, který byl právě na obrazovce
  (rám se načte znovu s novým tokenem, mezipaměť prohlížeče nepomůže). Na snímku proto vyřiď všechno najednou: přibliž
  a přečti všechny zápisy, které můžeš potřebovat, než přejdeš dál.
- Prohlížeč je Zoomify v rámci `ram_obsah`. Postup: snímek okna (scale css) → odečti rohy zápisu → úryvek níže
  (browser_evaluate) schová panely Navigátor a Náhledy, přiblíží zápis a vrátí odkaz `/<kniha>/<snímek>/<x>/<y>/<zoom>/0`
  přímo na zápis (do `odkaz`) → snímek okna v rozlišení zařízení do `pracovni/trebon_<kniha>_<snímek>.png` → `vyrez.py`
  (ořízni lištu nahoře a dole):
  ```js
  async () => {
    const [x0, y0, x1, y1] = [185, 688, 590, 795];   // rohy zápisu na snímku okna (CSS px)
    const f = document.querySelector('iframe[name=ram_obsah]'), d = f.contentDocument, vp = f.contentWindow.Z.Viewport;
    if (!d.getElementById('rodokmen-skryj')) d.head.insertAdjacentHTML('beforeend',
      '<style id="rodokmen-skryj">#navigat_b,#thumbs_b{display:none!important}</style>');
    const r = f.getBoundingClientRect(), z = vp.getZoom(), c = vp.calculateCurrentCenterCoordinates();
    const W = vp.getViewW(), H = vp.getViewH();
    const obr = (x, y) => ({x: (x - r.left - W / 2) / z + c.x, y: (y - r.top - H / 2) / z + c.y});
    const a = obr(x0, y0), b = obr(x1, y1);
    vp.zoomAndPanToView((a.x + b.x) / 2, (a.y + b.y) / 2, Math.min(W / (b.x - a.x), H / (b.y - a.y)));
    await new Promise(ok => setTimeout(ok, 6000));
    return location.href;
  }
  ```
  Souřadnice ber vždy z aktuálního snímku okna (po načtení stránky nebo `vp.reset()`), ne ze staršího. V Claude in
  Chrome má snímek obrazovky jiné měřítko než CSS px – souřadnice z něj vynásob `innerWidth / šířka snímku`.
- Svazek do `svazky.json` přes `zapis.py` (Ostatní portály, krok 4, klíč `trebon_<kniha>`).
- Některé fary mají knihy po vesnicích, které nejsou v seznamu knih místa (Vacov → Žár) – hledej podle titulků knih fary.
- **Civilní matriky (1920–1945) lidí bez vyznání** jsou v knihách okresních úřadů (např. Tábor, kniha 12304) a mají
  dobrovolnický rejstřík. Dobrá cesta, když farní matrika mlčí. U obce se neukážou (patří okresu) – hledej u okresního města.

## SOA Plzeň (Porta fontium, portafontium.eu) – `tools/portafontium.py`, bez prohlížeče
- **Obec → knihy:** `portafontium.py obec "<obec>"` → všechny knihy s obcí v popisu, seskupené podle fary a seřazené podle
  let (kniha | obce | roky a druhy: `*` N, `oo` O, `+` Z, `i` index | popis). Je z něj vidět i přechod obce mezi farami
  (Bučí: Dolní Bělá do 1795, Krašovice od 1787) a civilní matriky okresních úřadů. Portál hledá i historické a podobné
  názvy – stejnojmenné obce jiných far (Bučí × Buč u Komárova) vyřaď podle sloupce obcí. Nic nenalezeno? Zkus jiný tvar
  (Stajanovice × Stojanovice, německý název) nebo sousední obec.
- `portafontium.py fara <fara>` → všechny knihy fary ve stejném tvaru. `<fara>` je název („Dolní Bělá“, „Mýto“ –
  diakritiku nástroj odstraní) nebo část adresy fary (`dolni-bela`); stejnojmenné fary mají příponu okresu
  (`plana-ps`, `radnice-ro`) – správnou adresu ukáže `obec`.
- `portafontium.py info <kniha>` (`dolni-bela-17`) → signatura, druh, text desky a **obsah** – u knih psaných po vesnicích
  vypíše, na kterých foliích je která obec („Ves X z let 1862–1901 = fol. 121–200“).
- `portafontium.py snimek <kniha> <snímek> pracovni/x.jpg [nahled] [x0,y0,x1,y1]` → celá stránka v plném rozlišení jedním
  požadavkem (IIIF), `nahled` = 1/4. Číslo snímku = pořadí náhledu v prohlížeči; soubory nesou číslo folia
  (`dolni-bela-17_0951` = fol. 95), takže u knih se souvislou foliací je **snímek ≈ folio**.
  Odkaz z cizího rodokmenu (MyHeritage) s `…_0450` v adrese je proto folio 45, ne snímek – stáhni i sousední snímek.
- `link <kniha> <snímek>` → trvalý odkaz, `svazek <kniha>` → `svazky.json` (klíč `pf_<kniha>`).
- **Tempo:** portál žádá 10 s mezi dotazy (robots.txt „Crawl-delay: 10“) – brzda to drží sama, i u snímků.
- Bez prohlížečového User-Agentu portál vrací 403 (nástroj ho posílá). Jmenné hledání portál nemá – indexy jsou jen uvnitř knih
  (`*i`, `ooi`, `+i` v seznamu knih fary).
- **Gruntovní knihy a urbáře** (záložka Úřední knihy, adresa `…/amtsbuch/<archiv>/<fond>/<kniha>`, i okresní archivy kraje –
  Klatovy, Domažlice, Tachov…): `info`, `snimek`, `link` a `svazek` berou i takovou knihu – celou adresu nebo
  `soap-kt/am-kolinec/k05` (klíč `pf_soap-kt_am-kolinec_k05`). Knihu najdi v prohlížeči: Vyhledávání → Úřední knihy
  (Místo = obec, Typ knihy = pozemková kniha). Nikdy je nečti ze snímku okna prohlížeče – stáhni snímek nástrojem
  a čti po pruzích (`matriky.md` → Když se zápis nedaří přečíst).

## SOA Praha (eBadatelna, ebadatelna.soapraha.cz) – jen v prohlížeči
- **Od listopadu 2026 archiv omezuje i automatizovaný provoz** (oznámení na úvodní stránce: „automatizované bezpečnostní
  opatření a limity“). Čtení v prohlížeči tempem člověka dál funguje (ověřeno 13. 11. 2026 v Playwrightu). Narazíš-li
  na stránku s omezením, „Forbidden“ nebo snímek, který se nenačte, skonči: `python3 -I tools/slusne.py zastav
  ebadatelna.soapraha.cz "omezení v prohlížeči"` a čtení předej uživateli.
- **Od 2. 11. 2026 archiv nástroj zakazuje** (robots.txt „User-agent: rodokmen – Disallow: /“, HTTP 403),
  `ebadatelna.py` stahovat nesmí (fungují `link`, `a-link` a `snimek` ze snímků uložených z prohlížeče) a brzda
  skripty na soapraha.cz zastaví. Neobcházej to (jiný User-Agent, vlastní skript, fetch). Matriky čti v prohlížeči
  (nejlépe Playwright).
  Tempo aspoň 10 s mezi stránkami, výslovným krokem čekání (SKILL.md, Šetrně k archivům), jen stránky, které čteš,
  žádní pomocníci. Bez prohlížeče
  ať pošle snímky obrazovky uživatel.
- Hledání: Matriky → pole „lokalita“ vyplň obcí bez posledního písmene (`browser_type`) a poslední písmeno napiš
  se `slowly` (teprve to ukáže našeptávač; psaní po písmenech do prázdného pole se připojí k textu „lokalita“). Vyber
  celý název (`.ui-menu-item`, „Obec - obec X - okres Y“), Vyhledat. Seznam knih jedním `browser_evaluate`:
  `[...document.querySelectorAll('table tr')].map(r => [...r.cells].map(c => c.innerText.trim()).join(' | ') + ' | ' + (r.querySelector('a')?.getAttribute('href') ?? ''))`
  (kniha | původce | okres | lokality | roky N, O, Z, indexy | snímků | `/pages/MatrikaPage/matrikaId/<id>`).
- Popis knihy: `https://ebadatelna.soapraha.cz/pages/MatrikaPage/matrikaId/<id>` (archiválie
  `…/pages/ArchivaliePage/archivalieId/<id>`) – `document.body.innerText`. „Obecný popis matriky“ uvádí u knih psaných
  po vsích **rozvržení stran** („1–48 Ves A, 49–82 Ves B …“, každá ves může mít vlastní stránkování) – neodhaduj snímek
  podle roku, ale podle stran vsi; je-li rejstřík, začni jím.
  Archiv popis ořezává asi na 250 znaků (konec rozvržení chybí) – úplný seznam vsí je v poli Lokality, zbytek viz
  `matriky.md` (Knihy řazené po vsích).
- Snímek: `https://ebadatelna.soapraha.cz/d/<matrikaId>/<snímek>` (archiválie `/a/<archivalieId>/<snímek>`, zároveň
  trvalý odkaz, do `odkaz`; šipky „<“ a „>“ v prohlížeči na tuto adresu taky přejdou). Prohlížeč načte celý snímek
  v plném rozlišení. **Ulož ho jednou do mezipaměti a dál pracuj z disku** – archiv už nedostane žádný další dotaz.
  Při listování ulož každý zobrazený snímek hned (uložení archiv nic nestojí) a před dalším krokem se podívej, jestli
  další snímek už nemáš – pak ho čti z disku a v prohlížeči přejdi rovnou na adresu toho, který ještě nemáš:
  1. Už ho máš? `python3 -I tools/cache.py najdi <adresa snímku> --nahled pracovni/nahled.jpg` – vypíše cestu
     a udělá náhled (1600 px), pak prohlížeč neotevírej.
  2. Jinak otevři adresu, počkej na načtení (pár s) a ulož ho (`browser_evaluate` s `filename: "pracovni/ebad.json"`):
     ```js
     () => {
       const im = document.getElementById('scanImage');
       if (!im || !im.complete || !im.naturalWidth) return 'snímek se ještě načítá – zkus to za chvíli';
       const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
       c.getContext('2d').drawImage(im, 0, 0);
       return JSON.stringify({w: c.width, h: c.height, adresa: location.origin + new URL(im.src).pathname.split(';')[0],
                              data: c.toDataURL('image/jpeg', 0.92)});
     }
     ```
     a `python3 -I tools/cache.py uloz pracovni/ebad.json --nahled pracovni/nahled.jpg` (uloží snímek, udělá náhled
     1600 px ke čtení stránky a soubor .json smaže).
  3. Jiný náhled nebo výřez z uloženého snímku bez sítě: `python3 -I tools/ebadatelna.py snimek <matrikaId> <snímek>
     pracovni/x.jpg [nahled] [x0,y0,x1,y1]` (archiválie `a-snimek`), dál `vyrez.py` jako u jiných archivů.
  Bez Playwrightu (Claude in Chrome neumí výsledek uložit do souboru) ať snímek uloží uživatel (snímek obrazovky).
- **Rejstříky hledej i vedle knihy:** bývají samostatně pod sousedními `matrikaId` (projdi popisy ±5) a rozdělené na víc
  částí (B 1784–1819, B 1820–1880); projdi všechny, než napíšeš „není“.
- Starší snímky bývají z mikrofilmu nebo silně vybledlé – výřez dělej s `--kontrast` (`vyrez.py`, `overit.py`;
  viz `matriky.md`, Čtení písma) a poznamenej to v přepisu.
- Svazek do `svazky.json` přes `zapis.py` (Ostatní portály, krok 4, klíč `ebad_<matrikaId>`, archiválie `ebad_a_<id>`).
  Denní údržba portálu kolem 4:44 (asi 2 minuty); večer a v noci bývá nedostupná (zhruba 22:45–0:45 a kolem 2:00).

## AHMP Praha – jen v prohlížeči (Claude in Chrome)
**Starý katalog katalog.ahmp.cz archiv 30. 11. 2026 ukončil** (oznámení na www.ahmp.cz, novinka z 25. 8. 2026).
Starý tvar odkazu `permalink?xid=<XID>&scan=<N>` (i `katalog.ahmp.cz/…`) archiv od 12. 12. 2026 hlásí oknem
„POUŽÍVÁTE ZASTARALÝ ZPŮSOB ODKAZOVÁNÍ!“ – **nedávej ho do dat ani ho neotvírej**; nový tvar a převod starých odkazů níže.

**Nový Archivní katalog `https://digi.ahmp.cz/pragapublica/`** – stejný software jako ZA Opava (platí tamní postup
a pasti: `vysledekDetail` přímou adresou, `showZoomifySeparate`, tlačítko „Uložit obrázek“ nefunguje). Nástroje
nepouští (robots.txt „Disallow: /“, ochrana proti robotům). Úvodní stránka má stejné upozornění na automatizované
prohlížení jako ZA Opava – platí tamní odstavec **Podmínky archivu** (vysvětli uživateli, nech rozhodnout jeho;
jinak čte uživatel sám a posílá snímky obrazovky). Pracuj v **Claude in Chrome** tempem člověka, jen snímky, které
čteš, žádné dávky ani pomocníci; ověření v Chromu uživatele obvykle proběhne bez CAPTCHY (24. 11. 2026).
Hledání: dlaždice **Matriky** (nebo „Sbírka matrik“ na úvodní stránce) a obec
v poli „Místo / Lokalita“; ID snímků a entitu zjistíš jako u ZA Opava. Čti ze **snímku obrazovky přiblíženého
zápisu**; celý snímek složí `cache.py z-chromu` (dlaždice z `digi-images.ahmp.cz` drží Chrome jen **1 hodinu** –
skládej hned po projití stránky). Správnou farnost najdeš podle seznamů na https://www.ahmp.cz/index.html?mid=75
(vnitřní Praha podle čísla popisného, vnější obvody podle obce); odkazy v nich vedou přímo na svazky.
- **Odkazy AHMP (nový tvar, ověřeno 12. 12. 2026):** na knihu `https://digi.ahmp.cz/pragapublica/permalink/<UUID knihy>`
  (UUID knihy = dosavadní `xid`; velikost písmen nech, jak ji dává archiv – u knihy zapsané malými písmeny se
  velká písmena nepřijala), na snímek `https://digi.ahmp.cz/pragapublica/permalink/<UUID knihy>/<UUID snímku>`
  (UUID snímku malými písmeny). **UUID snímku se z čísla neodvodí.** Zjistíš ho z DOM stránky knihy: otevři knihu
  novým odkazem (`permalink/<UUID knihy>`, případně `entityDetail/<UUID knihy>?actualDetailTab=attachmentsImg` až po
  načtení `permalink/…` v téže relaci, nebo klikni na ikonu „Obrazové přílohy“ `#attachmentsImg`); v prohlížečce je
  rozbalovací seznam čísel snímků `select[name=imageNumber]` s hodnotami `<pořadí> <uuid snímku>` pro **všechny snímky
  knihy najednou** (stejné UUID je v odkazu `showZoomifySeparate?imageNumberSeparate=<pořadí>&myEntityUuid=<kniha>&myImageUuid=<uuid>`).
  Jedno načtení stránky knihy tedy stačí na celý svazek. Tlačítko s řetízkem dává jen odkaz
  na celou knihu. Staré odkazy v datech převede `python3 -I tools/ahmp_odkaz.py mapa.json data/zaznamy.json … [--zapis]`
  podle mapy `{xid: {pořadí: uuid}}`; chybí-li kniha či snímek v mapě, odkaz zůstane a nástroj ho vypíše.
- Pražské matriky 1890–1940 většinou **nemají rejstříky** a farností je mnoho – bez přesného data a farnosti
  (z úmrtí/sňatku nebo od rodiny) je hledání velmi drahé.

## SOA Litoměřice (severní Čechy) – jen v prohlížeči
- **Archiv nástroje nepouští** (robots.txt „Disallow: /“ u badatelny i u obrázků; na webu píše, že chyby způsobují automaty),
  brzda proto skripty zastaví. Čteš v prohlížeči se souhlasem uživatele, nebo čte on (SKILL.md, Šetrně k archivům). Tempo
  aspoň 10 s mezi stránkami, jen snímky, které čteš, žádní pomocníci, žádný `fetch` ani skládání adres obrázků.
- Stejný software jako ZA Opava (Digitální badatelna), platí i tamní pasti (`vysledekDetail` přímou adresou ukáže jiný
  svazek, výstup JavaScriptu bez parametrů v Claude in Chrome).
- `https://digi.soalitomerice.cz/digitalnibadatelna/` má na vstupu automatické ověření (asi 15 s „počítání“, projde samo).
- **Hledání:** ikona Matriky a obec do pole **„Místo / Lokalita“** (hlavní fulltext vrací všech ~18 000 matrik), Enter.
  Výsledky všechny najednou (počet na stránku přepni jedním výběrem, neprocházej stránky). Svazek otevři kliknutím
  ve výsledcích a **na detailu ověř signaturu**. Popis knihy uvádí „Územní rozsah“ (obce knihy) – čti ho první.
  Knihy bývají **rozdělené po obcích** s vlastním stránkováním a rejstříkem na konci.
- **Čtení:** v záložce snímků otevři snímek, přibliž zápis a ulož snímek obrazovky (oddíl „Claude in Chrome – snímky
  obrazovky a výřezy“), dál `vyrez.py`. Přiblížení přes `Z.Viewport` jako u ZA Opava tu není vyzkoušené.
- **Blokace** přijde už po 25–100 rychlých krocích (listování výsledky, Zpět). Ohlásí ji stránka „!“ s **HTTP 200** (asi
  116 bajtů) – kontroluj obsah, ne stavový kód. 35 minut nic, další pokusy ji prodlužují. Obrázky po sérii snímků bez
  pauzy blokuje na 2 až 8 hodin.

## ZA Opava (severní Morava, Slezsko, Olomoucko, Litovelsko) – jen v prohlížeči, Claude in Chrome
- Pozor na hranici: obce na Litovelsku a Olomoucku patří pod **ZA Opava**, ne pod MZA Brno.
- **Bez prohlížeče to nejde.** Badatelna `https://digi.archives.cz/da/` (stará adresa matriky.archives.cz jen přesměruje)
  má ochranu proti robotům (Radware) a nepouští nástroje ani k obrázkům (robots.txt „Disallow: /“, images.archives.cz
  vrací skriptům 403/404) – vlastní skripty, curl ani WebFetch, brzda je zastaví. Pracuj jako člověk, jeden
  snímek po druhém, jen snímky, které čteš.
  **Podmínky archivu:** úvodní stránka badatelny uvádí, že aplikace není určena k automatizovanému prohlížení
  a vytěžování dat softwarovými nástroji. Správce skillu to vykládá tak, že jde o hromadné a automatické
  procházení a stahování (skripty, roboti, dávky), ne o čtení jednotlivých snímků, které uživatel vede a jeho
  asistent v jeho vlastním prohlížeči otevírá na jeho pokyn a jeho tempem. Je to výklad, ne svolení archivu:
  řekni ho uživateli i se zněním oznámení a nech rozhodnout jeho. Když nesouhlasí on, nebo to nechceš dělat ty,
  použij jinou cestu (FamilySearch, nebo čte uživatel sám – viz níže); nikdy neskonči bez ní.
  **Prohlížeč: Claude in Chrome** (uživatel ho připojí příkazem `/chrome`) – v uživatelově Chromu ověření obvykle
  proběhne bez CAPTCHY (24. 11. 2026). **Playwright ne:** od listopadu 2026 ho Radware pozná a po CAPTCHA se
  ověření („Verifying your browser…“) točí donekonečna. **Vestavěný prohlížeč aplikace Claude** archiv odmítne hned
  („Anomaly detected“).
  Ověření projde jen v kartě v popředí. Okno aspoň 1400×900, v užším se nezobrazí filtry ani snímek. **CAPTCHU**
  (když přijde, pak zhruba po hodině) **vyřeší uživatel** v okně prohlížeče, ty nikdy.
- **Bez asistovaného prohlížení** (uživatel nechce, Claude in Chrome nemá, nebo to odmítneš): matriky ZA Opava
  jsou i na FamilySearch (níže „Totéž na FamilySearch“), nebo čte uživatel sám – řekni mu svazek (signaturu)
  a číslo snímku, on snímek otevře, přiblíží zápis a pošle snímek obrazovky; ty z něj čteš a zapisuješ jako jindy
  (`vyrez.py` ze snímku obrazovky).
- Hledej obec a vyfiltruj Matriky (ikona, potom znovu lupa). Hledání vrací i civilní matriky (u obce stovky svazků) –
  filtr „Datum od – do“ (podle začátku svazku, např. 1680–1873) nechá jen církevní. Knihy bývají řazené po obcích
  a na konci mají rejstřík. Vedle farních knih bývají i **druhopisy** („T“ v signatuře, viz `matriky.md`).
  Když pole Signatura „zamrzne“ a vrací pořád předchozí knihu, napiš obec do hlavního fulltextového pole (Enter)
  nebo ji vyber v poli „Územní rozsah“ z našeptávače.
- **Detail svazku nikdy neotvírej přímou adresou `vysledekDetail/<id>`.** Badatelna drží výsledky hledání v relaci
  a taková adresa ukáže N-tý (bez `page` první) výsledek posledního hledání nebo snímky naposledy otevřeného
  svazku – ne svazek z adresy. Svazek otevři trvalým odkazem `https://digi.archives.cz/da/permalink?xid=<id>`
  (id je konec cesty odkazu ve výsledcích, `vysledekDetail/<id>`) – ten ukáže svazek podle id bez ohledu na poslední
  hledání, ale jen v prohlížeči, který už prošel ověřením. Jinak klikni ve výsledcích (ikona snímků v řádku, nebo
  mozaika výsledků a dvojklik na náhled). **Vždy na stránce ověř signaturu a název knihy**, než z ní cokoli čteš.
- **Seznam svazků a ID snímků si hned ulož** do `pracovni/<svazek>/` – relace po pár hodinách vyprší a výsledky
  hledání platí jen v ní. Na detailu svazku: entita `document.querySelector('[entityuuid]').getAttribute('entityuuid')`
  (u svazků uložených v jiném archivu nemá tvar UUID – nehledej ji regexem), ID snímků jsou hodnoty
  `select.getScanSelect option` (tvar „N%20uuid“). Snímek pak otevřeš kdykoli bez hledání (jediná přímá adresa,
  která na relaci nezávisí):
  `/da/showZoomifySeparate?imageNumberSeparate=N&myEntityUuid=<entita>&myImageUuid=<uuid>`.
- **Čtení: snímek obrazovky přiblíženého zápisu** (výchozí, funguje na všech systémech). Na stránce
  `showZoomifySeparate` přibliž zápis `Z.Viewport.zoomAndPanToView(x, y, 0.5)` (souřadnice originálu, rozměr
  v `Z.imageW`/`Z.imageH`; 1 = plné rozlišení na těžko čitelné místo), počkej 2–3 s, myš odsuň mimo zápis
  (`hover` na okraj okna – jinak je kurzor v obraze) a ulož oblast zápisu: `computer` → `zoom` s `region` a
  `save_to_disk` (ostřejší než celý snímek obrazovky). Soubor z výsledku zkopíruj do `pracovni/` a dál `vyrez.py`
  jako u jiných archivů – přiblížený zápis je zároveň výřez pro web. Dlaždice nestahuj ani neskládej vlastním
  `fetch`/`new Image()` – to jsou dotazy navíc, které prohlížeč sám nedělá.
- **Celý snímek (volitelně, z mezipaměti prohlížeče)** – na rejstřík nebo když se ke stránce budeš vracet. Funkční
  stažení badatelna nemá (tlačítko „Uložit obrázek“ u detailu svazku nic neudělá – chyba skriptu archivu
  `sendInput is not defined`; obraz z plátna prohlížeče vzít nejde, dlaždice nemají CORS). Dlaždice, které si
  prohlížeč snímků načte, ale Chrome drží 10 hodin na disku a `cache.py` z nich snímek složí bez jediného dotazu
  na archiv (ověřeno 24. 11. 2026 na macOS; na Windows má Chrome jiný formát mezipaměti, zatím neověřeno):
  1. Už ho máš? `python3 -I tools/cache.py najdi "<adresa showZoomifySeparate…>" --nahled pracovni/nahled.jpg`.
  2. Otevři snímek **jeho adresou** `showZoomifySeparate…` a projdi stránku po pohledech (`javascript_tool`;
     2,5 s na pohled jako člověk, při polovičním rozlišení 4–6 pohledů):
     ```js
     await new Promise(r => setTimeout(r, 3000));
     const z = 0.5;   // 1 = plné rozlišení (4× víc dlaždic), jen na těžko čitelné místo
     const [W, H, vw, vh] = [Z.imageW, Z.imageH, Z.viewerW, Z.viewerH];
     const sx = vw / z, sy = vh / z, nx = Math.ceil(W / sx), ny = Math.ceil(H / sy);
     const stred = (n, i, s, D) => n === 1 ? D / 2 : Math.min(D - s / 2, s / 2 + i * s);
     for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
       Z.Viewport.zoomAndPanToView(stred(nx, i, sx, W), stred(ny, j, sy, H), z);
       await new Promise(r => setTimeout(r, 2500));
     }
     [Z.imagePath, W + 'x' + H, nx * ny + ' pohledů']
     ```
  3. `python3 -I tools/cache.py z-chromu "<adresa showZoomifySeparate…>" <Z.imagePath> <W>x<H> pracovni/x.jpg
     --nahled pracovni/nahled.jpg` (s `--plne` pro plné rozlišení, když jsi v kroku 2 procházel se `z = 1`). Uloží
     snímek do mezipaměti a do `pracovni/x.jpg`; dál `vyrez.py`. Hlásí-li chybějící dlaždice, zopakuj krok 2; když
     nepřibudou (jiný prohlížeč, Windows), zůstaň u snímků obrazovky.
  Jen snímky, které čteš, žádné dávky celých svazků ani pomocníci na tomto archivu.
- **POZOR na blokování**: rychlé dotazy → CAPTCHA, „operace vyhodnoceny jako
  nestandardní“ nebo „Access blocked“ na 30 minut. Pauza aspoň 10 s mezi stránkami (krok čekání), stránky výsledků neprocházej
  za sebou a nepouštěj smyčky na pozadí ani dávky celých svazků. **Žádný `fetch`** (na `showZoomify`, permalinky
  ani nic jiného) – ochrana proti robotům ho zachytí, u permalinků hned napoprvé; čísla a adresy snímků zjišťuj
  jen běžnou navigací, po jednom.
  - **Denní limit:** oficiální archiv neuvádí. Počítá **všechna načtení aplikace** (snímek, stránka svazku, ověření)
    za klouzavých 24 h; limit přišel už po 16 snímcích a ~8 stránkách, po velkém dni dřív. **Plánuj kolo na ~24 načtení
    dohromady** a veď si počítadlo v poznámkách kola (Šetření denním limitem níže). Po limitu „Server Exception“ v okně
    snímku, „Přístup zablokován!“ i na úvodní stránce. Po prvním odmítnutí ten den
    skonči (`python3 -I tools/slusne.py zastav digi.archives.cz "denní limit" --den`) – druhé odmítnutí blokaci prodlouží.
    Hlášení uživatelů bývají i nižší (20–40 snímků za 2–3 dny) – počítej s rezervou.
  - **„Server Exception“ hned po CAPTCHA** (přesměrování přes `/da/human/verify`) limit není: otevři znovu
    `https://digi.archives.cz/da/` nebo adresu snímku; když to nepomůže, jednou zavři kartu a otevři novou – ověření
    pak obvykle projde samo. Teprve potom ber chybu jako limit.
- **Totéž na FamilySearch:** matriky ZA Opava (sbírka „Czech Republic, Church Books, 1552–1981“, signatury
  `217000010-…`) a pozemkové a gruntovní knihy Opavy a Olomouce („Land Records, 1450–1889“) jsou na FamilySearch
  v plném rozlišení a bez CAPTCHY – dobrá náhrada, když Opava blokuje nebo došel denní limit (postup v oddílu
  FamilySearch níže). Svazek páruj přes „vol. NNNN“ v katalogu FS = inventární číslo ZA Opava (popisky let ve FS bývají
  chybné). **Čísla snímků se liší knihu od knihy** (0, ±1, někde +7 až +8, jinde jiné pořadí listů): před čtením
  z FS porovnej stránku s archivem (folio nebo pagina, rok, aspoň dvě jména), nikdy nepočítej s odhadnutým posunem.
  Do `odkaz` dej snímek, ze kterého jsi opravdu četl.
- **Šetření denním limitem** (limit počítá všechna načtení aplikace, ne jen snímky, a zřejmě za klouzavých 24 h –
  po velkém dni je další den menší): veď si v poznámkách kola počítadlo načtení a plánuj kolo na ~24 načtení.
  Záložku snímků svazku otevři rovnou `/da/entityDetail/<id>?actualDetailTab=attachmentsImg` (id = `xid` z trvalého
  odkazu, 32 hex znaků bez pomlček, nebo UUID) – jedno načtení místo permalinku a kliknutí. Seznam snímků
  (`select.getScanSelect option`) ulož hned při prvním otevření do `localStorage` a další snímky otevírej přímo
  `showZoomifySeparate`. Pomocnou funkci ulož jako text do `localStorage` a volej `eval(localStorage.getItem(…))` –
  funkce ve `window` po přechodu na další snímek zmizí. Uuid snímku Claude in Chrome ve výstupu maskuje („BLOCKED:
  Base64“): adresu skládej v JS a rovnou na ni přejdi.
- **Filtr „Místo / Lokalita“ zůstává vyplněný z minulého hledání** (i v novém sezení) a tiše zužuje fulltext. Před
  hledáním ho zkontroluj; obec hledej přes Místo / Lokalita s prázdným fulltextem.
- **Údržba ≠ blokace:** statická stránka „Aplikace DIGITÁLNÍ BADATELNA je dočasně mimo provoz. Probíhá aktualizace
  dat.“ – brzdu nezastavuj, za ~25 min to jde. Ověření „Probíhá ověření přístupu… Ověřuji…“ trvá 40–60 s a projde samo.
- `Z.Viewport.setView` občas výřez nepřesune; spolehlivý je `zoomAndPanToView(x, y, zoom)` + 3 s čekání. Zoom nad 1,0
  víc nepřiblíží. Kurent gruntovních knih je čitelný při 0,55 a výřezem nástroje `zoom`.
- **Rejstříky:** sloupec „fol.“ nemusí odpovídat razítku snímku ani stránkování (ručně psaná strana vpravo nahoře,
  každá obec vlastní stránkování, rejstřík oddaných někde čísluje strany, ne folia). Před skokem ověř na 1–2 snímcích,
  které číslo rejstřík myslí; u nejistého „fol.“ začni rokem. Rejstříky oddaných bývají jen podle ženicha a jen do
  určitého roku – dál listovat. Rejstříky novějších knih bývají „dosud uloženy na matričním úřadě“ (jen popis, bez snímků).
  Rejstřík bývá čitelnější než zápis (jiná ruka, tlustší pero) – u skenů s vypadlými tenkými tahy to pomůže; filtry
  v prohlížeči chybějící data nevrátí, takový zápis zapiš s „(?)“.

## Claude in Chrome – snímky obrazovky a výřezy (všechny archivy v prohlížeči)
- **„renderer frozen“ / timeout snímku:** statická stránka nevyrobí nový snímek kompozitoru (okno v pozadí). Po každém
  načtení stránky vlož „tep“ – malý `div` (3×3 px, `position:fixed`) a smyčku `requestAnimationFrame`, která mu střídá
  `opacity` 1 / 0,99. Pak `screenshot` i `zoom` se `save_to_disk` fungují celé kolo. Stránka, která se při změně
  snímku načte celá znovu, potřebuje tep znovu (nečekej ve stejném volání – spadne na „navigated“).
- `zoom` se `save_to_disk` uloží obrázek s delší stranou ~1568 px (užší oblast se zvětší, širší zmenší): dvě poloviny
  zápisu před `magick … +append` srovnej na stejnou výšku (`-resize x<výška>`). `scale` < 1 zmenší i uložený soubor –
  pro výřezy ho nezadávej. Hlavičku sloupců a zápis slep `magick a.png b.png -append`.
- **Souřadnice:** snímek obrazovky není v CSS pixelech okna (při zoomu 125 % je 1512 px snímku 2048 px okna; přepočet
  `x_css = x_snímku × innerWidth / šířka snímku`) a velikost okna se během sezení mění (1456 → 1512 px). Souřadnice
  pro `zoom` ber vždy z posledního snímku obrazovky.
- Kurzor myši se do výřezu vyfotí: před `zoom` `hover` mimo obraz (lišta). Dvě akce `zoom` se `save_to_disk` za sebou
  v jednom `browser_batch` padají na timeout – volej je po jedné.
- Odkaz na PDF ve vestavěném prohlížeči otevře uživateli dialog ke stažení – adresu PDF tam neotevírej.
- **Kontext:** každý snímek obrazovky zůstane v konverzaci; ~17 dvojstran přiblížených po stránkách zaplní velkou část
  okna. Listuj v malém měřítku (`scale` ≤ 0,5, bez `save_to_disk`), čtený zápis ukládej `zoom` se `save_to_disk` bez
  `scale` a dál pracuj se souborem. Kolo plánuj na nejvýš ~12 dvojstran za sezení.

## MZA Brno (jižní Morava, Acta Publica) – jen v prohlížeči
- Portál `https://www.mza.cz/actapublica/`, bez přihlášení. **Od 2. 11. 2026 MZA blokuje stahovací skripty** (ověření
  Altcha, adresy dlaždic s tokenem) a výjimky nedělá. Skriptem jen hledání knih (níže, brzda 1 dotaz za 4 s, jiné
  adresy MZA brzda zastaví). Snímky jen v jejich prohlížeči: přiblížit zápis a uložit snímek obrazovky. Žádné
  stahování, `fetch` ani skládání dlaždic, žádní pomocníci. **Prohlížeč: Playwright** (uloží snímek do souboru).
  **Vestavěný prohlížeč Claude desktop pro MZA nepoužívej** – podle hlášení uživatelů dostává na snímky 403 i po dni
  pauzy, zatímco běžný prohlížeč projde. Bez Playwrightu ať uživatel otevře snímek ve svém prohlížeči a pošle snímky
  obrazovky sám (celá dvoustrana na orientaci, pak přiblížený zápis – kolečko myši, macOS Cmd+Shift+4,
  Windows Win+Shift+S) a ulož je do `pracovni/`.
- Kniha: `python3 -I tools/slusne.py curl -s "https://www.mza.cz/actapublica/matrika/hledani?typ=obec&search_by_obec=<obec>&page=<n>"`
  → HTML tabulka (číslo knihy, původce, roky N/O/Z, počet snímků, odkaz `matrika/detail/<id>`; číslo knihy ≠ id).
  Výsledky po 20 – projdi i další stránky, než řekneš, že tam obec není. U velkých far jsou samostatné svazky rejstříků (N/O/Z) – začni jimi. Fary založené
  kolem 1784 mají starší zápisy v mateřské faře. Ověření na detailu knihy proběhne samo za pár sekund.
- Detail knihy má „Části matriky“ s rozsahy snímků (narození 1–43, index narozených 43–93, u knih pro víc obcí po obcích).
  Snímek s hledaným rokem odhadni (snímky ÷ roky). Rejstříky uvádějí stranu, ne snímek: přečti čísla stran na 1–2 snímcích
  a dopočítej (vztah bývá lineární, kniha od knihy jiný).
- **Listuj v otevřené stránce** (`viewer.goToPage(n-1)`, šipky) – návrat na už zobrazený snímek jde z mezipaměti
  prohlížeče a MZA nic nestojí. Stránku neobnovuj a adresu snímku znovu neotvírej: nové načtení dostane nový token
  a stáhne všechny dlaždice znovu.
- Prohlížeč je OpenSeadragon v proměnné `viewer`: `viewer.goToPage(n-1)`, `viewer.viewport.goHome(true)` a snímek okna
  (scale css) – rok a měsíc v záhlaví. U nalezeného zápisu odečti z aktuálního snímku okna rohy zápisu a přibliž ho
  úryvkem (browser_evaluate); pak ulož snímek prvního prvku `.openseadragon-container` v rozlišení zařízení do
  `pracovni/mza_<kniha>_<snímek>.png` (klíč svazku ve `svazky.json` je `mza_<kniha>`, podle něj snímek najde `precteno.py`; Playwright ukládá jen do složky projektu) a dál `vyrez.py` jako u jiných portálů:
  ```js
  async () => {
    const [x0, y0, x1, y1] = [145, 435, 595, 500];   // rohy zápisu na snímku okna (CSS px)
    const vp = viewer.viewport, e = viewer.container.getBoundingClientRect();
    const P = (x, y) => vp.pointFromPixel(new OpenSeadragon.Point(x - e.left, y - e.top));
    const a = P(x0, y0), b = P(x1, y1);
    vp.fitBounds(new OpenSeadragon.Rect(a.x, a.y, b.x - a.x, b.y - a.y), true);
    await new Promise(ok => setTimeout(ok, 5000));
    return location.href;
  }
  ```
- Nezobrazuj celou stránku v plném rozlišení (velké okno) – stovky dlaždic naráz a MZA vrací 503. Tempo u MZA aspoň
  **15 s** mezi snímky, výslovným krokem čekání (SKILL.md, Šetrně k archivům), jen stránky, které opravdu čteš. Když
  ověření nepustí nebo MZA hlásí chybu, skonči a řekni to uživateli.
- **Limit: počítej jen s 10–15 snímky denně.** Limit je na IP adresu – sdílí ho všichni ve stejné síti a platí i pro
  běžný prohlížeč uživatele; každé přiblížení se počítá (stahuje nové dlaždice). Než začneš, vyber s uživatelem snímky,
  které opravdu potřebuješ (rejstřík, odhad snímku podle let), a do limitu se vejdi. Nejdřív zkus jmenný index PM Genealogie (níže).
- **Blokace snímků (403/429):** stránka i ověření projdou, ale snímek zůstane bílý a dlaždice vrací 403 nebo 429.
  **Není to pomalé načítání – okamžitě přestaň**, nezkoušej znovu a řekni to uživateli. MZA počítá za delší dobu:
  blokace může přijít hned na první snímek i po dni klidu. Pauza aspoň celý den, pak zkus nejvýš jeden snímek.
  **Jinou síť, VPN ani mobilní data po blokaci nikdy** – stopka platí pro archiv, ne pro připojení.
- Dlaždice vracející **410** není blokace – vypršel token v adrese; stačí znovu otevřít stejnou adresu snímku (`?image=…jp2`).
- Trvalý odkaz = adresa v prohlížeči `…/matrika/detail/<id>?image=<soubor>.jp2` (soubor končí číslem snímku × 10:
  snímek 16 → `…-00160.jp2`). Svazek do `svazky.json` přes `zapis.py` (Ostatní portály, krok 4).
- Doména actapublica.eu MZA nepatří (MZA to potvrdila) – nepoužívej ji, jen www.mza.cz/actapublica. Když MZA nejde
  otevřít vůbec od začátku (ještě žádný snímek, typicky přes VPN), ať uživatel zkusí VPN vypnout – po blokaci ne (výše).
- **Sčítací operáty (1857–1921) nejsou v Acta Publica**, ale v samostatném portálu
  `https://www.mza.cz/scitacioperaty/digisada/search` – jen v prohlížeči (brzda jiné adresy MZA nepustí), stejná pravidla
  jako u matrik: žádné stahování ani skládání dlaždic. Hledej obec (pole „Město/obec nebo část obce/osada“); sada =
  jedna obec a jeden rok (u obce bývá jen některý rok, např. jen 1921), s rozsahem čísel popisných. Detail
  `…/digisada/detail/<id>` má stejný prohlížeč `viewer` jako matriky (postup výše). Snímek 1 je soupis s metadaty
  (rozpis čísel, poznámky typu „čp. 134 má 2 archy“), pak archy po domech. 1857 uvádí jen rok narození, 1869 a 1880
  místo i datum; sloupec dat narození bývá psaný svisle – při čtení přiblížený výřez otoč o 90°.
- Hledání obce v prohlížeči: `matrika/hledani_obec?search_by_obec=<text>`.
- Úvodní snímek knihy nemusí být deska ani titul: u navazujících svazků bývá rovnou fol. 1 se zápisy (přenesené
  součty na fol. 2 to prozradí). Když hledaný měsíc „chybí“ mezi dvěma knihami, podívej se na sn. 1 druhé knihy.
  Odhad „snímek ≈ rok − X“ ověř na 1–2 snímcích podle roku v záhlaví.
- Index uvnitř knihy bývá na konci po písmenech – stačí 1–2 sondy od konce. Rejstříky oddaných v knihách po obcích
  uvádějí stranu v části obce **nevěsty**. Zápis s nečitelným příjmením v rejstříku chybí: když rejstřík mlčí a věk
  dává rok, listuj 1–2 snímky přímo v knize (podle kmotrů a otce).
- Přiblížení je spolehlivější v souřadnicích snímku (`viewer.viewport.fitBounds(new OpenSeadragon.Rect(x0, y0, w, h), true)`,
  šířka snímku = 1) než přepočtem z pixelů okna; obdélník volit v poměru kontejneru (~2,5 : 1).
- **ARON MZA** (`www.mza.cz/aron`): od 2024 digitalizované pozemkové knihy (fond C 17, strom po panstvích; chybí
  biskupská panství a některá další) a josefínský i stabilní katastr po obcích. Filtr jde dát do adresy:
  `arch-desc?p=1&s=10&q=<obec>&f=[{"source":"DIGITAL","value":["Ano"]}]` (URL-kódovaně). Josefínský „Seznam domů
  podle čp.“ má na dům jednu stranu – zvětšit tlačítkem + (kolečko nereaguje), asi 2 stránky na dům.
- **Indikační skici Moravy (fond D 9)** mají vlastní prohlížeč `https://www.mza.cz/indikacniskici/` (hledání podle
  katastru, detail přímo `…/skica/detail/MOR<id>`). OpenSeadragon je v `window.dragon`:
  `dragon.viewport.fitBounds(new OpenSeadragon.Rect(x, y, w, h), true)` skočí na místo za jedno zobrazení; čitelné při
  šířce záběru ~0,06–0,085 šířky skici. Na obec stačí 4–5 zobrazení. Červené číslo v budově = čp., černé = stavební
  parcela; „N° <čp> hg“ u zahrad čtení čp. potvrzuje. Měřítko moravských skic ~2,7 px/m, natočení 0–3°.

## Pražské policejní přihlášky 1850–1914 (Národní archiv) – jen v prohlížeči
- Karty pražských rodin: hlava rodiny, manželka s rokem a místem narození, děti s roky, adresy, někdy místo sňatku.
  Výborné, když rodina žila v Praze a nevíš farnost (pražské matriky nemají rejstříky).
- **Archiv nástroje nepouští** (robots.txt „Disallow: /“, i vademecum.nacr.cz), brzda skripty zastaví. Čteš v prohlížeči
  se souhlasem uživatele, nebo hledá on (SKILL.md, Šetrně k archivům).
- `https://digi.nacr.cz/prihlasky2/`: příjmení, jméno a roky narození; hledej co nejúžeji. Kartu otevři, přibliž a ulož
  snímek obrazovky. Trvalý odkaz: `…/prihlasky2/index.php?action=link&ref=czarch:CZ-100000010:874&karton=K&folium=F`.
- **Nepokrývá Smíchov, Vinohrady, Žižkov, Karlín a další předměstí před 1922** (byla to samostatná města). Náboženství karty neuvádějí.

## Matricula (Rakousko, Bavorsko, Polsko…; data.matricula-online.eu) – čte uživatel
- **Matricula zakazuje nástrojům snímky a Claudovi celý web** (robots.txt), proto ji neotvírej ani v prohlížeči. Dej uživateli
  kartu (SKILL.md, Šetrně k archivům) a čti z obrázků, které pošle. Knihy jsou zdarma a bez přihlášení.
- Seznam knih: `https://data.matricula-online.eu/de/oesterreich/<diecéze>/<farnost>/`; snímek `…/<id>/?pg=<snímek>` je
  zároveň trvalý odkaz do pole `odkaz`. Rejstřík pozná uživatel v seznamu stránek podle popisku („04-Index Taufe_0001“).
- Vojenské matriky (např. Štýrský Hradec) tam nejsou – jsou v Kriegsarchivu ve Vídni (offline).

## Polsko – Geneteka (geneteka.genealodzy.pl)
- Zdarma dobrovolnické indexy křtů, sňatků a úmrtí po farnostech; hledej ve webovém rozhraní (vojvodství → farnost →
  příjmení). Index je vodítko – skeny často online nejsou (farní nebo diecézní archiv), pak zápis žádej tam.
- **Farní příslušnost se měnila**: obec mohla patřit k sousední faře (Lipowa → Radziechowy do 1896) – hledej i tam.
- Nestahuj hromadně: PTG uvádí „linkujemy, nie pobieramy danych“ (odkazujeme, nestahujeme) a po desítkách rychlých dotazů
  server vrací nefiltrovaná data. Výsledky si ověř.
- **Tempo: jeden dotaz za 2 minuty** (robots.txt „Crawl-delay: 120“), i v prohlížeči. Brzda čeká sama, příkaz proto pouštěj
  na pozadí nebo s časovým limitem aspoň 5 minut.
- Jednotlivý dotaz jde i bez prohlížeče (`slusne.py curl`): `https://geneteka.genealodzy.pl/api/getAct.php?draw=1&start=0&length=10&bdm=B&rid=B&w=12sl&search_lastname=<příjmení>&search_name=&search_lastname2=&search_name2=&from_date=1850&to_date=1900&exac=1`
  (`bdm`/`rid` B křty, S sňatky, D úmrtí; `w` vojvodství, např. 12sl slezské, 08op opolské) → JSON. Past: `recordsTotal` > 0
  a prázdné `data` – zkus jen jedno příjmení bez křestního jména a užší roky. Stránkování opakuje řádky.
- Skeny některých polských far jsou i na Matricule (výše) nebo FamilySearch (níže).

## PM Genealogie – jmenný index matrik (pmgenealogie.cz)
Dobrovolnický index narozených, zemřelých a oddaných, zdarma a bez přihlášení. V prosinci 2026 asi 1,13 milionu záznamů
(narození 564 tisíc, úmrtí 316 tisíc, sňatky 254 tisíc) z asi 1 080 knih: dvě třetiny MZA, dál SOA Praha (161),
SOA Zámrsk (v indexu „SOA HK“, 122) a ZA Opava („ZAO“, 48); jižní, severní a západní Čechy skoro nic. Záznam uvádí rok, jména (u narození i rodiče), obec, **signaturu, stranu nebo folio** a archiv,
takže vede rovnou ke knize a straně. U MZA (10–15 snímků denně) se vyplatí zeptat se nejdřív tady.
- **Je kniha v indexu?** `https://pmgenealogie.cz/seznammatrik` (původce = farnost, signatura, roky, druh, archiv).
  Index pokrývá jen vybrané knihy. Když tam kniha není, prázdný výsledek neříká nic.
- **Dotaz** (nebo stejný formulář v prohlížeči); `Birth` = narození, `Death` = úmrtí, `Marriage` = sňatky:
  ```bash
  python3 -I tools/slusne.py curl -sS -G 'https://pmgenealogie.cz/Birth' --data-urlencode 'SearchString=Novotn_' \
    --data-urlencode 'SearchString3=Babice' --data-urlencode 'SearchString4=1790' --data-urlencode 'SearchString5=1800' \
    -o pracovni/pmg.html
  ```
  `SearchString` příjmení, `SearchString2` křestní jméno, `3` lokalita, `4` a `5` od roku a do roku, `6` signatura,
  u narození `8` otec a `7` matka. `IsChecked=true` hledá i obdoby křestních jmen (Jan/Johann).
- **Příjmení:** na diakritice nezáleží, `%` zastoupí cokoli, `_` jedno písmeno (`Dolež_l`). Když nic nenajdeš, zkus
  `%Novák%`, jinak vypadnou příjmení s otazníkem nebo dovětkem. Ženy vede někdo jako Novák, jiný jako Nováková.
  U křestních jmen `%` nefunguje.
- **Zásah je vodítko, ne doklad.** Index píší lidé a příjmení v něm bývá převedené na dnešní tvar. Zápis přečti na
  snímku, do té doby `prob`. Do deníku piš „index PM Genealogie, dotaz …“; prázdný výsledek je vždy jen
  **NENALEZENO-ORIENT**.
- **Šetrně:** soukromý web jednoho člověka, podmínky dalšího užití neuvádí. Jen jednotlivé dotazy na konkrétní rodinu
  a obec, žádné stahování celých knih ani procházení všech stran výsledků. Záznamy z něj neposílej do indexu matrik;
  tam patří jen to, co jsi sám přečetl na snímku.

## FamilySearch (přes uživatelův přihlášený prohlížeč)
- Přihlášení je potřeba i na hledání v indexech. **České matriky:** sbírka „Czech Republic, Church
  Books“ (`/search/collection/1804263`) je zindexovaná jen zčásti, mimo jiné z oblastí ZA Opava, SOA Litoměřice, Třeboň
  a Zámrsk (dva badatelé, 12/2026). **U těchto archivů ji zkus dřív, než začneš listovat:** příjmení v dobovém pravopisu,
  jméno otce, obec fary, roky. Prázdný výsledek je jen NENALEZENO-ORIENT. Slovensko hlavně křty.
- Seznam okresů ve sbírce projdi celý: některá fara tam stojí zvlášť vedle svého okresu a má v něm jiné svazky.
- Smíš ho navrhnout; pracuj jen v kartě, kterou uživatel otevřel a kde se sám přihlásil, a **jen na běžných stránkách**:
  vyplň hledání a čti výsledky (`get_page_text`). Vnitřní rozhraní webu nevolej (žádný `fetch`): podmínky zakazují hromadné
  stahování i obcházení omezení přístupu.
- Užitečné na indexy matrik a hroby (BillionGraves, Find a Grave). Výsledek je vodítko – ověř v matrice.
- Neměň uživateli otevřené karty (po hledání vrať původní adresu). Stránky za Cloudflare neobcházej – ať je uživatel
  otevře sám a pošle snímek obrazovky.
- **Snímky filmu (DGS)** otevírej v prohlížeči stránek a na konkrétní snímek skoč jeho číslem. Po sérii rychlých načtení
  přijde blokace na desítky minut – otevírej jen konkrétní snímky, knihy neprocházej.
- **Limit je denní, ne jen za sekundu.** Ochrana proti robotům počítá všechny požadavky za den, i hledání a metadata.
  Jinému badateli FamilySearch zablokoval účet zhruba po 100 snímcích za den: počítej s nejvýš **~90 snímky denně**,
  30–60 s mezi snímky a jedním dotazem do indexu za ~15 s. Nelistuj snímek po snímku
  (70 kliknutí na další/předchozí stačilo na blokaci). Velkou dávku jen tehdy, když není levnější
  cesta, a předem to řekni uživateli. Při 401, 403, 429, stránce „Pardon Our Interruption“ nebo CAPTCHA pro ten den
  skonči (SKILL.md → brzda). **CAPTCHA může přijít mnohem dřív** (už po ~18 načteních, hlavně na hledání v katalogu):
  svazky a filmy si najdi jednou a ulož, další snímky otevírej přímou adresou, katalog prohledávej co nejméně.
- **Čísla obrázků FamilySearch nejsou čísla snímků archivu** (posun 0, ±1 i víc, kniha od knihy). Do deníku je piš
  jako `FS obr. N = <signatura> sk. M` (sk. jen ověřené podle folia), ať je `precteno.py` nepočítá jako snímky archivu.
- **Najdi správný snímek bez listování:** otevři 2–5 vzorových snímků, spočítej vztah číslo snímku → rok či strana
  (třeba „levá strana = 2 × snímek − 24“) a otevři jen vypočítaný úsek. Pod snímkem bývá tabulka „Image Index“
  (jména, věky, rodiče, rok celé strany), což je rychlé vodítko.
- **Zvláštnosti hledání v indexu:** rozsah let někdy ignoruje; ukáže nejvýš 1000 výsledků, zužte proto dotaz
  filtrem (pohlaví, místo, rodiče); pohřby a sňatky s odhadnutým rokem narození a bez místa při filtru místa zmizí, hledej
  je zvlášť. Hledání v ručním písmu (full-text) nejdřív vyzkoušej na pár vzácných jménech, než mu uvěříš.
- **Slovensko** (sbírka „Slovakia Church and Synagogue Books 1592–1935“; bez účtu FamilySearch to nejde):
  1. **Fara:** katalog `https://www.familysearch.org/search/catalog/results?q.keywords=Farský úrad <obec>` (také
     „Grécko-katolícka …“, „Evanjelická …“). Najde i fary celého okolí – v závorce za farou je obec, pod kterou je
     katalog vede. Hledání podle místa (`q.place`) a maďarské názvy obcí často nenajdou nic nebo stejnojmennou obec v ČR.
  2. **Natočené roky:** v záznamu fary přečti tabulku filmů (`browser_evaluate`, jen text, bez odkazů):
     `[...document.querySelectorAll('tr')].map(r => [...r.cells].map(c => c.innerText.trim()).join(' | '))`
     → Poznámka (druhy a roky) | Film | **DGS**. Název záznamu přeceňuje: „Cirkevná matrika, 1762–1927“ má křty,
     sňatky i úmrtí jen do **1895** (do 1927 jen biřmování). Po ~1895 vedl stát civilní matriky – mladší zápisy jsou
     ve státním archivu nebo na matričním úřadě (na Slovensku státní matriky 100 let od posledního zápisu; církevní knihy v archivu po 90 letech od zápisu), ne online.
  3. **Index je neúplný** (hlavně křty) a jména zkomolená, u dvou křestních jmen bývá jen jedno; `q.anyPlace`
     výsledky nefiltruje, jen řadí. Hledej přes rodiče a bez křestního jména, jinak listuj snímky filmu (DGS výše;
     nejdřív rejstřík „Zoznam krstov A–Z“, bývá na začátku knihy).
  4. **1900–1940:** doklady od rodiny (rodné listy dětí uvádějí i prarodiče), náhrobky a evidence hrobů (Košice:
     gisplan.kosice.sk; cintoriny.sk jen část obcí). Rusíni vedení po 1950 jako pravoslavní mají starší zápisy
     v řeckokatolických knihách.
- **Snímek do projektu:** přibliž zápis a ulož snímek obrazovky, nebo ať uživatel stáhne celý snímek tlačítkem Download
  (ty ho nestahuj). Soubor přijde do `~/Downloads` jako `<id snímku>.jpg`, chvíli může mít příponu `.tmp`. Přesuň **jen
  soubor s očekávaným názvem**, nikdy „nejnovější soubor ve Stažených“ (je tam i cizí). Dál `vyrez.py`. Dřív uložený snímek
  najde `python3 -I tools/cache.py najdi <adresa /ark:/61903/3:1:…> --nahled pracovni/nahled.jpg`.
- **Veřejný strom bez přihlášení:** `ancestors.familysearch.org/en/<PID>/` ukáže rodiče, sňatek a připojené indexy
  matrik; odkazy na rodiče `a[href*="/tree/person/"]` → PID. Hledání (`/en/search`) bere jen příjmení a vrací 5–11
  osob (místo a roky jen řadí) – hledej pravopisné varianty z matrik po jedné a pak jdi po vazbách. Pokrývá hlavně
  větve s emigranty. Stav `mh`: dá přesné cíle do matrik, ne doklad. Interní JSON rozhraní stránky nevolej.
- **Vestavěný prohlížeč aplikace Claude** funguje také, když se v něm uživatel jednou přihlásí. Vypršené přihlášení se
  nehlásí chybou – ověř, že na stránce není „SIGN IN“.
- **Jediný snímek s omezeným přístupem neobcházej:** ať ho uživatel stáhne tlačítkem Download, nebo ho přečti z obrazovky
  a výřez doplň později. Každé jiné 401, 403 nebo 429 při platném přihlášení je blokace: pro ten den skonči (výše).
- **Index:** příjmení bývají silně zkomolená (Novák/Nowak/Nowacsek). Hledej přes rodiče (`q.motherSurname`,
  `q.fatherGivenName`) bez příjmení dítěte, nebo se zástupným znakem (`q.surname=Nov*`), s rozsahem let a bez místa.
- **Katalog přeceňuje roky a plete stejnojmenné obce:** nejdřív projdi film po desítkách snímků (karty „ITEM“) a na úvodním
  listu zkontroluj okres. Knihy po ~1910 online nejsou („Snímek s omezeným přístupem“).
- **Sčítání lidu z území ZA Opava** (zbytek Moravy: sčítací operáty MZA, výše; katalog „<Obec>, census, 1857–1946“) po obcích 1857–1921, neindexované,
  volně ke čtení: domácnosti s čísly domů, povoláním a dětmi. Číslo domu je na obálce domu nebo vpravo nahoře na
  seznamu osob; udělej si mapu „snímek → čp.“ a čti jen potřebné domy.

## Hroby a hřbitovy
- Kde jsou předci pohřbeni, víš z rozhovoru s rodinou (Fáze 1). Fotky náhrobků (jména, data, rodná příjmení) jsou
  cenný pramen hlavně pro 20. století, kde matriky ještě nejsou přístupné.
- Evidence hrobových míst: správa hřbitova (kdo je v hrobě uložen, kdo platí nájem – často žijící potomek);
  řada měst má online vyhledávání hrobů. Mezinárodně BillionGraves a Find a Grave.
- **BillionGraves** jde bez přihlášení, když se čtou jeho stránky (`get_page_text`); skriptům i volání API z konzole
  vrací 403. Seznam hřbitova `/cemetery/<jméno>/<id>/search` ukáže jen prvních ~2200 záznamů – větší hřbitov hledej
  příjmením v adrese `…/search?FamilyName=<předpona>&page=1`. Celá ČR: `/search/results?family_names=X&country=Czechia&exact=true&PageSize=100&PageNumber=1`.
  Plná fotka zdarma jen u novějších záznamů. **Find a Grave** dává výzvu Cloudflare hned – jen to, co otevře uživatel.
- **Brno:** `gis.brno.cz/mapa/hrbitovy/` (Hledat → Pohřbený, příjmení od 3 znaků, roky; výsledek až po tlačítku Hledat,
  „Nic nenalezeno“ = nula). Hrobové mapy obcí (gisonline.cz a podobné, WebGL) se ve skrytém panelu nevykreslí.
- **Válečné pomníky:** vets.cz (stránky obcí `/vpm/mista/okres/<id>-<okres>/` → `/vpm/mista/obec/<id>-<obec>/`, nápisy
  pomníků v textu). Chybí-li muž ze seznamu padlých na pomníku své obce, je to otázka pro rodinu (vrátil se?).
- **Padlí v 1. světové válce, VÚA:** `vuapraha.cz/databaze-vha/` – formulář volá `POST /wp-json/mo/v1/archive-database/html`
  s JSON `{page,name,surname,place,date,database}` (`fallen-first`, `legio`, `fallen-second`, `abroad-second`), 10 řádků
  na stranu, místo = místo narození; detail `/padli-1-svetova/<id>`. Databáze je neúplná.
- **Seznamy ztrát přepsané dobrovolníky:** `des.genealogy.net/ou1wk/search` – všechny parametry v URL, `?` je zástupný
  znak. Dobré pro muže narozené ~1865–1900.

## Noviny a ročenky – `tools/anno.py`, `tools/anno_snap.py`, `tools/kramerius.py`
**Kdy se vyplatí:** státní a vrchnostenští úředníci, soudci, učitelé, faráři, důstojníci, vojenští lékaři, notáři,
poštmistři, starostové, podnikatelé – noviny otiskovaly jmenování, přeložení, vyznamenání, penze, konkurzy, oznámení
sňatků a parte (zhruba od 1860). Z toho plyne, **kde člověk kdy žil** → kde hledat křty dětí, sňatek, úmrtí.
A když osoba „chybí“ v očekávaných matrikách (stěhovala se se službou). **Spíš ne:** sedláci a řemeslníci na vsi.
- ANNO (rakouské noviny 1700–1950, i Prager Zeitung, Wiener Zeitung): `python3 -I tools/anno.py '"Johann Nowak"' 1860 1915 [stran] [--snip]`
  – jména **německy** („Johann Nowak“, „Wenzel Dworschak“). Výřez místa: `tools/anno_snap.py <docId> "<dotaz>" pracovni/x.jpg`.
  ALEX a annoshow jsou za Cloudflare – neobcházet.
- Kramerius NK ČR (české noviny, ročenky, adresáře): `python3 -I tools/kramerius.py 'text_ocr:"Jan Novák" AND datum_begin:[1900 TO 1910]'`.
  Ukáže i neveřejná díla (autorská ochrana, zhruba po roce 1925) a označí je `NEVEŘEJNÉ`: úryvek je stopa, kterou nezahazuj,
  ale celý text strany server nevydá, vrátí 403 (brzda ho za blokaci nepovažuje a web nezastaví). Uživatel takové dílo
  otevře v ndk.cz se čtenářským účtem nebo v knihovně. Jen veřejná díla: `--verejna`.
  Text (`streams/TEXT_OCR`) stahuj jen u výsledků s `public`.
- Vojenské schematismy: fulltext na archive.org (např. `militrschematis13kriegoog` = 1850).
- **Knihy z archive.org:** místo stránek po jedné stáhni jedno PDF přes brzdu a vykresli lokálně (PyMuPDF
  `page.get_pixmap(dpi=300, clip=…)`; na Windows není `pdftoppm`, `pdftotext` ano). OCR slouží jen k nalezení stránky –
  čísla domů a letopočty čti z vykreslené stránky (OCR i tisk komolí: 1882 místo 1782).
- **ANNO fulltext:** zástupný znak `*` chytí OCR varianty jmen (`Dvo*ák`) – bez něj se ztratí až polovina výskytů
  seznamů ztrát. `anno_snap.py` bere první úryvek stránky; u více shod si vyber výřez podle textu sám.
- **Kramerius:** NK (API v5) a krajské knihovny (API v7) dají vedle obrázku i `TEXT_OCR` a ALTO (u některých stránek
  ALTO chybí). U neveřejných děl jen krátké úryvky kolem slova – stačí na ano/ne, ne na čtení, a neobcházej to.
  Místní vlastivědné knihy (kantoři, kroniky obcí) jsou dobrý zdroj pro učitele a rodáky.
- **Obecní a školní kroniky** řeknou, co matriky ne: živnosti, povodně, války, stěhování, kdo bydlel v kterém domě. Bývají ve
  státním okresním archivu ve fondu „Archiv obce <ves>“, škola a národní výbor mají vlastní fond. Naskenované je mají
  ZA Opava (ověřeno), podle uživatelů i Třeboň, Praha, Plzeň, Litoměřice, Zámrsk a zčásti MZA; platí pravidla daného
  archivu výše. Zkus i web obce. Mladší než asi 70 let archivy často neukážou. Do rodinného webu piš vlastními slovy.
- **Vojáci 1. světové války – seznamy ztrát** (ANNO, plný text): `python3 -I tools/anno.py '"Příjmení Jméno"' 1914 1919 3 --snip --ztraty`
  (jen `vll` Verlustliste, `vlv` abecední rejstřík s číslem seznamu, `nvv` Nachrichten über Verwundete; jiné listy
  `ANNO_TITLE=ptb,wrz`). Záznam: hodnost, pluk, setnina, **domovská obec, ročník**, raněn/zajat/padl – např.
  „Hromadko Wenzel, Inft., IR. Nr. 98, 4. Marschkomp., Rokosnitz, 1881, Schuß …“. Pořadí je „Příjmení Jméno“, německy
  (Wenzel, Johann) a zkus i bez háčků; shodu potvrď obcí a ročníkem. Běžná příjmení mají tisíce výskytů – hledej
  vzácným příjmením nebo domovskou obcí v německém tvaru. Krajské noviny otiskovaly seznamy padlých okresu.
  Padlí na frontě v domovské matrice zemřelých často nejsou. Neúplná databáze padlých VÚA je veřejná (výše,
  Padlí v 1. světové válce), celá kartotéka jen v Digitální badatelně MO po registraci.
- **Rizika:** jména se opakují a fulltext šumí („Winter“ = i zima, „Novák“ = nový obyvatel). Ztotožni jen při shodě víc údajů (bydliště,
  funkce navazující na matriku, časová posloupnost). Zdroj je „J“ (jiný pramen) – vodítko a příběh, ne náhrada matriky.
- Výstřižky jsou skvělé na web: ulož do `dokumenty/noviny/`, přes `vyrez.py` a do `dokumenty.json`.
- Pořadí: nejdřív matriky; noviny, když chybí stopa kvůli stěhování, nebo když jde o úředníka/vojáka a chceme příběh.

## Ostatní portály – obecný postup
Nástroje pro ně hotové nejsou. Postupuj takto a výsledek zapiš do `STAV.md`, ať to příště víš:
1. Otevři portál v prohlížeči (Claude in Chrome / Playwright, pokud jsou k dispozici; jinak požádej uživatele).
   Najdi fond „Sbírka matrik“ / „Matriky“ a svazek podle obce a let.
2. **Snímek:** většina prohlížečů má tlačítko ke stažení obrázku – ulož do `pracovni/`. Když ne, podívej se v síťovém
   provozu, odkud se načítají dlaždice/obrázky (IIIF, DeepZoom, Zoomify), a stáhni celý obrázek touto cestou – jednotlivě,
   jen snímky, které čteš, a jen když to archiv nezakazuje (`<portál>/robots.txt`, podmínky užití). Krajní možnost: požádej uživatele, ať snímek uloží a dá do `pracovni/`.
3. **Trvalý odkaz** na snímek (tlačítko „trvalý odkaz“/permalink, jinak URL svazku + číslo snímku; u AHMP viz odstavec „Odkazy AHMP“ výše) dej do `odkaz` v zápisu.
4. Svazek zapiš přes nástroj: objekt `{"archiv": "SOA Třeboň", "portal": "digi.ceskearchivy.cz",
   "svazek": "N Volary 1784–1820, sign. …", "popis": "obce…", "url": "<odkaz na svazek>"}` napiš do `pracovni/svazek.json`
   a spusť `python3 -I tools/zapis.py svazky <klíč> pracovni/svazek.json` (ručně ani skriptem `svazky.json` neupravuj).
5. Dál stejně jako u ARON: `vyrez.py`, `ramecek.py`, přepis, osoby, deník.
6. Když se postup osvědčí, napiš pro portál vlastní malý nástroj podle `portafontium.py` (bez prohlížeče, jen když to archiv nezakazuje)
   a postup zapiš do `STAV.md`. Poznatek zapiš i do `poznamky_pro_skill.md` (pro správce skillu).

## Starší prameny (17.–18. století)
- **Soupis poddaných podle víry 1651** – celé rodiny s věkem, po krajích; edice Národního archivu jako PDF
  (nacr.cz, hledej „Soupis poddaných podle víry“ + kraj). Fulltext v PDF, příjmení často bez diakritiky / s jinou ortografií
  (Šaršoun → „Šaroun“, dlouhé ſ jako f). Ves je v rámci panství; poznamenej si stránku edice.
- **Berní rula 1654** – jen hospodáři s půdou; edice a rejstříky v knihovnách (Kramerius/DNNT).
- **Gruntovní (pozemkové) knihy** – převody domů z otce na syna; online jen část: SOA Plzeň téměř vše (`portafontium.py`, viz výše), SOA Praha část,
  **SOA Třeboň** pozemkové knihy velkostatků (jen v prohlížeči: stránka obce → „Pozemkové knihy“; kniha je vidět jen
  u obce, ke které je přiřazená – hledej i u sídla panství), **ZA Opava** urbáře a pozemkové knihy v Digitální
  badatelně (snímky na stejném serveru jako matriky). Část knih z Třeboně a Opavy je i na FamilySearch („Czech Republic,
  Land Records, 1450–1889“). Ostatní archivy spíš badatelna. Fond „Velkostatek <panství>“.
  Gruntovnice končí kolem 1850 (vyvázání z roboty), převody po 1850 jsou v hypotečních (pozemkových) knihách.
  Zápis z gruntovní knihy je v datech druh **G** (`data.md`).
- **Opisy místních badatelů** (gruntovnice, popisy duší, sčítání po obcích): často je publikují jako veřejné dokumenty
  nebo tabulky Google. Celý dokument stáhni jedním dotazem přes brzdu jako text
  (`…/document/d/<id>/export?format=txt`), tabulku jako `…/spreadsheets/d/<id>/export?format=xlsx` (všechny listy,
  `openpyxl` je vypíše; `format=csv` dá jen první list, další přes `gid` z `…/htmlview`). Opisy uvádějí folio a číslo
  skenu, takže ověření na skenu je cílené (jeden sken na převod). **Opis jiného badatele je stopa, ne doklad**: `doc`
  až po přečtení na skenu (`zaznamy.json` → `cteno`). Autora uveď podle stránky „O mně“, ne podle patičky šablony webu.
  Než napíšeš „svazek končí rokem X / zápisy nejsou online“, projdi strukturu celého svazku: farní knihy s více obcemi
  mají oddíly po obcích a doplňky (jeden snímek z doplňku vedl k chybnému závěru, který přežil čtyři kola).
- **Další písemnosti vrchnosti** (týž fond, do 1850; původ přistěhovalce nebo vojáka, chybějící rodiče): soupisy
  poddaných, svatební smlouvy, sirotčí a pozůstalostní spisy, výhostní listy, protokoly vojáků. Panství zjisti
  z matriky („poddaný panství X“), pak karta fondu v katalogu → inventář. Fond bývá i v jiném archivu než matriky; bez
  skenů ho zapiš do `archivni_dotazy.md`. Na vrchnostenský soud ukazují i výzvy dědicům v novinách (Prager Zeitung).
- **Zemské desky** (Národní archiv; Morava MZA Brno) – jen svobodníci, šlechta a majitelé deskových statků, poddaní v nich
  nejsou. Část starších zápisů vyšla jako edice na sources.cms.flu.cas.cz, originály v badatelně.
- **Mlynáři: www.vodnimlyny.cz** – karta mlýna má historii, někdy i jména mlynářů, prameny a fotky. Jen konkrétní mlýn
  předka, databázi neprocházej (web si vyhrazuje práva proti vytěžování). Hledání podle obce, vrátí JSON s odkazy na karty:
  `python3 -I tools/slusne.py curl -s -H 'X-Requested-With: XMLHttpRequest' -d _do=filter-form-submit --data-urlencode
  'city=<Obec>' -d send=Filtrovat https://www.vodnimlyny.cz/mlyny/objekty/`; kartu stáhni stejně přes `slusne.py curl`.
  „Nenalezeno“ nic nedokazuje a údaj je jen stopa, ověř ho v matrice. Fotky jsou cizí – na web je bez svolení nedávej.
- **Mapy stabilního katastru (1824–43)** – kde stál dům s číslem popisným: ags.cuzk.gov.cz/archiv (Archiv ČÚZK; stará adresa archivnimapy.cuzk.cz už nefunguje).
  Na **císařských otiscích** chybí u části listů barvy a čísla domů. Lepší jsou **indikační skici**: mají čísla domů
  a u pozemků jméno majitele („N. 13“ = patří k domu čp. 13). Dům bez pozemků mimo ves = domkář bez polí.
  Jméno majitele samotného domu bývá jen v písemném operátu (archiv, ne online). Výřezy map patří na web k rodině.
  - **Postup (jen v prohlížeči, služby jsou za tokenem – ten si stránka bere sama, nevypisuj ho):** na ags.cuzk.gov.cz/archiv
    najdi katastrální území, klikni do mapy na obec → „Indikační skici“ (nebo „Císařské povinné otisky“) → ID rastru
    (např. `HRA235018400`). Skica pak jde otevřít přímo: `https://ags.cuzk.gov.cz/archiv/openmap.html?typ=skicic&idrastru=<ID>`
    (list otisku `typ=cioc`); načítá se asi 20 s. ID rastru dá i tlačítko `#btn_skicic` v okně obce. Osada často nemá
    vlastní katastr (Polom → k. ú. Lhota u Dobrušky) – hledej podle sousední obce.
  - **Ostrý výřez vsi (lepší než snímek obrazovky):** stránka si skicu kreslí voláním `…/archiv_nespojene_skici/ImageServer/exportImage`
    (u otisku obdobná služba) s `bbox` v S-JTSK a `size` v pixelech. V prohlížeči (javascript) vezmi poslední takovou adresu
    z `performance.getEntriesByType('resource')`, přepočítej `bbox` na výřez vsi (bod obrázku px, py → x = x0 + (x1−x0)·px/W,
    y = y1 − (y1−y0)·py/H podle původního `bbox` a `size`), `size` nastav na šířku 2000–4000 px ve stejném poměru stran
    (server pustí nejvýš 15000 × 4100) a obrázek stáhni přes `fetch` ve stránce. Token v adrese nech být a nevypisuj ho.
    Uložení: `URL.createObjectURL(blob)` → odkaz `<a download="skica_obec.jpg">` a klik (prohlížeč ho uloží do stažených
    souborů, Playwright do své výstupní složky), pak přesuň do `dokumenty/`. Kolem 1,4 m na pixel jsou čitelná jména
    držitelů i čísla parcel. Jen výřezy vsí pro rodinu, žádné hromadné stahování listů.
  - **Morava:** odkaz vede do prohlížeče MZA (fond D 9, často dva listy: původní z 30. let a reambulace ze 70. let 19. stol.).
    MZA stahovací skripty zakazuje – jen přiblížit a snímek obrazovky (jako u matrik MZA). Listy Moravy nejsou georeferencované.
  - **Čtení:** v budově je **červeně číslo popisné** a **černě číslo stavební parcely** (pozemkové parcely mají čísla
    červená); záměna přečte celou ves obráceně. Při pochybnosti ověř na pár domech: vrstva pozemkového katastru
    (archiv_spojene_pk) s adresními body RÚIAN ukáže, na které parcele stojí dnešní čp. „N° 35 Příjmení“ u pozemku
    = patří k domu čp. 35.
    Žlutá stavba dřevěná, růžová zděná. Popisky bývají vzhůru nohama (výřez otoč o 180°). U měst bývá intravilán prázdný.
    Na web dej výřez se zakroužkovaným domem (u rodiny mívají staré mapy velký úspěch).
  - **Jméno majitele na skice není nutně majitel v roce skice** – bývá to „držitel někdy v letech před vyhotovením“
    (syn, který grunt držel rok, nebo majitel zemřelý před měřením). Datuj podle gruntovní knihy. „N° …“ u polí je
    katastrální číslo (přečíslování kolem 1805), ne dnešní číslo popisné.
  - **RÚIAN jako klíč (levné, bez archivu):** veřejná služba `ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/MapServer`
    (vrstva 1 adresní místa, 5 parcely, 7 k. ú.; `query?where=adresa LIKE '%Obec%' AND cislodomovni IN (…)&outSR=4326`).
    Dnešní adresní body ukážou, zda se čísla domů zachovala (stejné pořadí sousedů) a kam na skice skočit; číslo
    stavební parcely pod bodem je tam, kde se nepřečíslovalo, totéž černé číslo jako na skice. Ze dvou nalezených domů
    jde spočítat převod GPS → pixely skici (podobnost; české skici ~4,1 px/m, natočení ~2°) a jít rovnou na odhad:
    7 domů za ~30 zobrazení místo stovek. Afinní převod přes celou ves má chybu desítek metrů, posun na adresní bod
    domu ji odstraní. Opisy gruntovnic často uvádějí stavební parcelu „dle SK“ a GPS dnešního stavení.
  - **Skrytý vestavěný prohlížeč** nevykreslí mapu ArcGIS (velikost 0): nastav `resize_window` 1024×768 a stránku
    načti znovu; obrázek skici si vyžádej přes vrstvu stránky (`layer.internalFetchImage(extent, w, h,
    {requestAsImageElement:true})`, bez `await`), vlož jako překryvný `<img>` a udělej snímek – první často vyprší.
  - **Prolínačka tehdy/dnes na webu:** ortofoto a mapy ČÚZK jsou otevřená data (CC BY 4.0, uvést „ČÚZK, rok“;
    dlaždice `ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}`). Archivní mapy mezi
    otevřená data nepatří – na web jen výřezy skic, které projekt má (`domy.json`, nástroj `stara_mapa.py`).
- **Dnešní adresa domu** podle čísla popisného: RÚIAN (ČÚZK, vrstva AdresniMisto). Pozor, staré centrum mívá od 19. století
  stejná čp., ale předměstí a vesnice čísla přečíslovávaly. Hodí se na „procházku po stopách předků“.
  Stavbu podle obce a čísla popisného najde i nahlizenidokn.cuzk.gov.cz (ověření adresy z dokladu); vlastník je za
  CAPTCHou a je to údaj o žijícím člověku – nezjišťuj ho.

## Oběti 2. světové války
- **Arolsen Archives** (collections.arolsen-archives.org): dokumenty o vězních, nuceně nasazených a vysídlených. Vyhledávání
  v prohlížeči, vstupní prohlášení musí odsouhlasit uživatel.
- **Mauthausen – Raum der Namen** (raumdernamen.mauthausen-memorial.org): vězni zemřelí v Mauthausenu, s datem a místem
  narození i úmrtí. Takové údaje jsou citlivé – na web jen se souhlasem rodiny (`soukromi.md`).
- Arolsen bez účtu jde i adresou `/en/search?s=<Příjmení>%20<rok>`; hledání je rozmazané (vrací podobná jména), 25 řádků
  na stranu.
- **Seznam žadatelů o osvědčení podle zákona 255/1946 Sb.** (VÚA, PDF ~50 MB: příjmení, jméno, datum narození, č. j.)
  rychle ukáže, zda má politický vězeň nebo odbojář spis ve VHA (`pdftotext -layout`, kódování cp1250).
- pamatnik-terezin.cz vrací vestavěnému prohlížeči 403 – jen přes uživatele.
- Weby s kontrolou proti robotům (výzva „Validating your request“, výpočet „proof of work“, DataDome 403) jdou jen
  v prohlížeči, který otevře uživatel; brzda je zastaví a obcházet se nemají.

## Příjmení dnes a DNA
- **Rozšíření příjmení dnes**: kdejsme.cz (počty nositelů po okresech). Rychle ukáže, jestli je příjmení vzácné a kde
  jsou jeho „hnízda“. Při hledání vzdálených příbuzných vyškrtni vlastní rodinu.
- **DNA** (jen když o to uživatel stojí, a jeho rozhodnutí): autosomální test (MyHeritage, Ancestry) najde bratrance
  do ~5. kolene. **Y-DNA** (FamilyTreeDNA, Y-37 až Big Y) se dědí po meči beze změny. Ověří, jestli dvě linie stejného
  příjmení mají společného předka, a u nemanželského dítěte může shoda s jiným příjmením ukázat otce. Kontakt se žijícími
  příbuznými vždy jen přes uživatele.
Všechno, co jde jen v badatelně, zapisuj do `data/archivni_dotazy.md` (archiv, fond, inventární číslo, co hledat).
