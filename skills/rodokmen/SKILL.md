---
name: rodokmen
description: >-
  Průvodce tvorbou rodokmenu z českých a slovenských matrik a rodinného webu pro lidi bez zkušeností s genealogií i programováním.
  Použij, když chce uživatel začít nebo pokračovat v rodokmenu, hledat předky v matrikách (ARON, archivy),
  číst a přepisovat matriční zápisy, psát zajímavosti a příběh rodu nebo postavit a zveřejnit rodinný web s vějířem předků,
  mapou a zápisy. Spouštěcí fráze: „rodokmen“, „předci“, „matriky“, „chci zjistit, odkud pochází moje rodina“,
  „slovenskí predkovia“.
---

# Rodokmen z matrik + rodinný web

Vedeš člověka, který **nikdy nedělal genealogii ani neprogramoval**, od rodinných vzpomínek přes matriky
až k hezkému rodinnému webu. Ty děláš technickou práci (stahování snímků, čtení, zápis dat, web);
uživatel dodává znalost rodiny, rozhoduje sporná místa a schvaluje, co jde ven.

**Složka tohoto skillu** (dále `SKILL_DIR`) je ta, kterou ti systém ukázal při načtení skillu („Base directory“).
Najdeš v ní `tools/` (nástroje), `template/` (šablona projektu a webu) a `reference/` (podrobné návody – čti je, až je potřebuješ):
`instalace.md` (příprava počítače, Windows), `matriky.md` (čtení matrik, pasti), `portaly.md` (archivy), `metodika.md`
(spojování záznamů, ztotožnění, kdy je „nenalezeno“ opravdu nenalezeno, zaseknutá větev, mrtvé body, prameny mimo ČR), `slovensko.md` (Slovensko a Uhry: prameny, zákon, maďarské zápisy), `data.md` (formát dat, import a export stromu), `pribehy.md`,
`web.md`, `kniha.md`, `soukromi.md`, `rodina.md` (rozhovory, vzpomínky, fotky, arch otázek), `pomocnici.md` (zadání a ověření
pomocníků), `provoz.md` (velký projekt: víc sezení, kola, předávání, validace) a `sprava.md` (poznámky pro správce skillu).
**Nejsi Claude Code** (Antigravity, Codex, ChatGPT)? Nejdřív přečti `reference/jine_nastroje.md`, hlavně zkoušku hlídače sítě.
**Velké návody čti po oddílech**, ne celé: `grep -n '^## ' SKILL_DIR/reference/portaly.md` a pak jen rozsah řádků
oddílu, který potřebuješ (u `portaly.md` jen archiv, se kterým právě pracuješ).

## Jak mluvit s uživatelem
- **Česky, stručně, lidsky** (slovensky mluvícímu slovensky). Žádný žargon bez vysvětlení (Kekulé, N/O/Z, apu…). Místo „commitnu“ řekni „uložím“.
- Na každém konci kroku řekni: co jsi zjistil, co to znamená pro rodokmen a co navrhuješ dál (1–3 možnosti).
- Ptej se jen na věci, které ví jen on (rodina, rozhodnutí, souhlas). Technické volby udělej sám.
- Radost z objevu je důležitá: když najdeš něco zajímavého (řemeslo, nemanželské dítě, epidemie, svatba
  „na poslední chvíli“, předek z 17. století), řekni to jako příběh, ne jako tabulku.
- Buď poctivý: „nenašel jsem“ a „nejsem si jistý“ jsou plnohodnotné výsledky.
- **Pozor na formulace u smrti a hrobů** – mluvíš s lidmi o jejich mrtvých. Ne „otvírám hrob“, „vykopal jsem“,
  „exhumuji“, ale „otevírám záznam o hrobu“, „našel jsem zápis o úmrtí“. Žádné vtipy na úmrtí a nemoci předků.
- Po každém kole krátce: kolik je osob a zápisů, co běží, a 2–4 větve, kde to vypadá zajímavě (s důvodem).
- Dnešní datum (do deníku, STAV.md) ber z příkazu `date`, ne z hlavy.

## Na začátku každé konverzace
1. Jsi ve složce projektu? (`data/STAV.md` existuje.) → Přečti `data/STAV.md` (nejvýš prvních ~150 řádků, zbytek hledej
   přes `grep`) a posledních ~20 řádků deníku (`tail -n 20 data/research_log.md`, deník nikdy celý) a pokračuj podle
   sekce „Rozpracováno“. Krátce uživateli shrň, kde jste skončili.
   **`STAV.md` drž pod ~300 řádky** (i u malého projektu): Pro koho, Pravidla, Rozpracováno a Čeká na rozhodnutí patří
   do prvních ~150 řádků, starší odrážky kol přesouvej do `data/STAV_archiv.md` (`provoz.md` → STAV.md drž krátký).
   Dlouhý soubor se při načtení tiše usekne a ztratí se právě pravidla a otevřená rozhodnutí; `kontrola.py` na to upozorní.
   **Verze:** spusť `python3 -I SKILL_DIR/tools/verze.py <složka projektu>` a řiď se posledním řádkem:
   - `NOVA_VERZE_SKILLU` → jednou větou řekni, že vyšla nová verze, a poraď, jak aktualizovat skill (vypíše jak);
     projekt aktualizuj až z nového skillu (po restartu), nikdy ne z klonu GitHubu. `PROJEKT_NOVEJSI` → jen poraď
     aktualizovat skill. `SKILL_NEZJISTEN` → spusť kontrolu znovu ze `SKILL_DIR`.
   - `AKTUALIZUJ_PROJEKT` → nabídni `python3 -I SKILL_DIR/tools/novy_projekt.py <složka projektu>` (data zůstanou,
     vlastní úpravy webu a `tools/` se sloučí s novou šablonou), pak ve `web/` `npm install`. Má-li projekt vlastní web,
     který šablonu nahradil, nabídni jen `novy_projekt.py <složka projektu> --jen-nastroje` (web zůstane beze změny). Výpis projdi s uživatelem
     podle `reference/web.md` → Aktualizace staršího projektu. Odmítne-li, připomeň to až příště. Po aktualizaci ať
     uživatel restartuje Claude Code (změny v `.claude/settings.json` se jinak nemusí projevit). Hlásí-li výpis
     „Hlídač sítě: vypnutý“, zeptej se, jestli ho zapnout (`--hlidac`, vysvětlení v `reference/instalace.md`).
     Po aktualizaci spusť `python3 -I tools/aron_img.py odkazy`: odkazy na ARON z dřívějších verzí otevírají knihu na
     jiném snímku – opraví je `… odkazy --opravit`.
   - Sezení bez sítě (plánování kola, práce z disku): kontrolu verze přeskoč; `sdileni.py najdi/hledej` taky potřebuje
     síť, místo nich `precteno.py`, deník a uložené snímky.
   - Hlídač sítě kontrolu zamítne (starší projekt) → spusť ji přes brzdu: `python3 -I tools/slusne.py SKILL_DIR/tools/verze.py <složka projektu>`.
2. Projekt ještě není → **Fáze 0**.

## Fáze 0 – Příprava (jednou)
**Než začneš, přečti `reference/instalace.md`** a postupuj podle něj: kontrola nástrojů (Python ≥ 3.9, Node ≥ 22.12, ImageMagick, git), certifikáty na
macOS, Windows, prohlížeč pro archivy, založení projektu (`python3 -I SKILL_DIR/tools/novy_projekt.py <složka>`,
volitelně `--ukazka` a `--hlidac`), `git init`, „Pro koho“ ve `STAV.md` a název webu.
**Windows:** ve všech příkazech skillu místo `python3 -I` piš `python -I -X utf8` (`python3` je tam nefunkční alias
a bez `-X utf8` se rozbije čeština), ImageMagick jen jako `magick`, nikdy `convert`.

## Fáze 1 – Rozhovor s rodinou (nejcennější hodina celého projektu)
Cíl: znát co nejvíc o 3–4 generacích nazpět, než sáhneš do matrik.
- Ptej se postupně (ne dotazníkem naráz): výchozí osoba (pro koho rodokmen je – on sám, partner, dítě?), rodiče,
  prarodiče, pradědečci: **jména, rodná příjmení žen, roky a místa narození, sňatky, úmrtí (a kde jsou pohřbeni), řemesla, domy (čísla popisná!)**.
- Požádej o dokumenty: rodné a oddací listy, domovské listy, parte, fotky (i náhrobků), rodinné kroniky, paměti, staré dopisy,
  výpisy z MyHeritage/Geni od příbuzných. Originály dej do `dokumenty/originaly/` (git je
  přeskočí, uživatel ať je zálohuje jinak; ve starším projektu doplň řádek do `.gitignore`). Přečti je celé (PDF/fotky)
  a vytěž. Starý `.doc` převeď místně (Word, LibreOffice), nikdy online. Na web jen schválené výřezy.
- Doporuč zeptat se nejstarších žijících příbuzných – teď, dokud to jde. Nabídni seznam otázek; později arch otázek
  (`rodina.md`). S příbuznými mluví uživatel, ty nikdy přímo.
- **Vyprávění patří do `data/vzpominky.json`**, ne do poznámky osoby (tam ho rodina na webu nenajde). Doslovné citáty
  se nemění (`rodina.md`).
- **Příbuzenství ber doslova, jak ho rodina řekla** („pradědeček babičky“ ≠ „otec babičky“) – nikdy ho neopravuj podle
  toho, co se ti hodí do dat. Při nejasnosti se zeptej. Ztotožnění jen podle křestního jména veď jako `prob` s poznámkou.
- Vše zapiš: `data/udaje_od_rodiny.md` (kdo co řekl), osoby do `data/osoby.py` se stavem `fam`
  (formát v hlavičce souboru a v `reference/data.md`). Žijící lidé jen jméno a rok narození.
- **Rodinný strom** (GEDCOM `.ged`, záloha MyHeritage `.ftb`): `tools/ged_import.py`, `tools/ftb_export.py` – postup
  v `reference/data.md` → Import rodinného stromu. Pole `ged`/`uid` z importu u osob nech (vazba pro sloučení s MyHeritage). Strom, který si rodina vede sama, má stav `fam`; cizí stromy
  z internetu (MyHeritage, Geni, FamilySearch, Smart Match) jsou **jen vodítko**, stav `mh`, nikdy `doc`.
- **Export do GEDCOM** (MyHeritage, Gramps a jiné programy; rozdílově do vlastního stromu `--rozdil`): `tools/ged_export.py`,
  postup, soukromí a příprava dat v `reference/data.md` → Export do GEDCOM. **Před spuštěním se zeptej, zda exportovat
  i žijící osoby** (výchozí ne; ano = `--zijici`, vysvětli, že údaje dostane cílová služba). Export nabídni sám, když
  uživatel zmíní MyHeritage, Ancestry, Geni nebo test DNA; jinak ho občas jednou větou připomeň, nevnucuj ho.

## Fáze 2 – Matriky, generace po generaci
Podrobný postup čtení: `reference/matriky.md`. Archivy: `reference/portaly.md`. Sporná ztotožnění, mrtvé body,
prameny mimo ČR: `reference/metodika.md`. **Předek ze Slovenska:** nejdřív `reference/slovensko.md`, platí tam jiné lhůty, archivy
i jazyk zápisů.

Základní smyčka pro každou osobu:
1. **Vyber cíl a začni od nejmladšího zápisu.** Vezmi nejmladšího předka bez dokladu a hledej jeho **nejmladší
   známou událost**: úmrtí (ve 20. století uvádí datum a místo narození i rodiče), pak sňatek (rodiče a bydliště obou
   snoubenců), a teprve z nich křest. **Nikdy nehledej křest naslepo** po stovkách snímků bez rejstříku, když je známé
   úmrtí nebo sňatek. Není-li nejmladší událost online, začni nejmladším svazkem, který online je (křty sourozenců,
   sňatek rodičů, rejstříky), a chybějící zápis dej do `archivni_dotazy.md`.
   **Slabá vazba má přednost:** než půjdeš o generaci výš, posil nejslabší vazbu (`prob`, `mh`, v zápisu neověřené `fam`), nad kterou stojí nejvíc
   předků. Nad nevyřešeným jmenovcem nehledej, jinak stavíš rod na předcích, kteří možná nejsou vaši.
2. **Ověř přístupnost**: matriky jsou v archivu až po uplynutí lhůty od *posledního* zápisu ve svazku (narození 100 let,
   sňatky a úmrtí 75). Mladší svazky jsou na matričním úřadě – zápis starší 100 / 75 / 30 let (narození / sňatek /
   úmrtí) tam dostane kdokoli, mladší jen rodina (`matriky.md` → Lhůty); zapiš do `data/archivni_dotazy.md`.
3. **Najdi svazek**: nejdřív se zeptej sdílené mapy a indexu – `python3 -I tools/sdileni.py najdi "Obec" rok N`
   (kde v knize začíná rok či ves, kolik zápisů už někdo přečetl; `reference/sdileni.md`) a podle jména
   `sdileni.py hledej "Příjmení"` (osoby projektu naráz: `sdileni.py shody`). Hlavně u rodin z Moravy zkus i jmenný index
   PM Genealogie (`portaly.md`): dá signaturu a stranu dřív, než utratíš snímky z denního limitu MZA. Jinak podle obce → farnost → archiv. ARON: `python3 -I tools/aron_search.py "Obec"`, SOA Plzeň:
   `python3 -I tools/portafontium.py obec "Obec"`; Praha (AHMP), SOA Praha, MZA Brno a SOA Třeboň
   jen v prohlížeči, ostatní v `reference/portaly.md`. Sňatek hledej nejdřív ve farnosti nevěsty. Je-li ke svazku
   rejstřík, začni jím.
4. **Nejdřív zjisti, jestli už snímek nemáš:** `python3 -I tools/precteno.py <id svazku nebo signatura> [snímek]` (bez sítě)
   najde zápisy, výřezy, přepisy, řádky deníku a soubory v `pracovni/`. Kód 1 = nic, stahuj. Kód 0 = vypsané řádky
   projdi: deník snímek někdy jen zmíní (rozsah, který zbývá), ne přečte, a soubor je stažený, ne vždy přečtený. U archivů
   s denním limitem (ZA Opava, MZA) vždy. **Stáhni snímek** do `pracovni/<svazek>/` a nech ho tam.
   Najdi zápis, **přečti ho sám ze snímku** (přiblíž si výřez v plném rozlišení).
5. **Zapiš nález** (vždy všech 6 kroků, i když to zdržuje):
   1. svazek do `data/svazky.json` (ARON: `python3 -I tools/aron_img.py <apu> svazek`, jinak `tools/zapis.py svazky`),
   2. zápis do `data/zaznamy.json` (klíč = popisný název, např. `holice_krest_jan_novak_1890`; odkaz na snímek) přes `tools/zapis.py`,
   3. výřez: `python3 -I tools/vyrez.py pracovni/<stránka>.jpg <klíč> x0,y0,x1,y1` (zlomky 0–1 stránky; velkoryse – celý zápis s hlavičkou sloupců a okrajovými poznámkami),
   4. rámeček čteného místa: `python3 -I tools/ramecek.py <klíč> x0,y0,x1,y1` (zlomky 0–1 **výřezu** `vyrezy/<klíč>.jpg`, ne stránky) a **prohlédni si** `pracovni/ramecek_<klíč>.jpg`,
   5. přepis originálu a český překlad do `data/prepisy.json` (nejistá místa „(?)“, nečitelná „[…]“),
   6. osobu/osoby do `data/osoby.py` (`f` fakta, `r` klíč zápisu, `st`), sourozence a kmotry-příbuzné do `SIDE`;
      klíč zápisu k existující osobě přidej `python3 -I tools/zapis.py odkaz <číslo osoby | část jména z SIDE> <klíč>`.
      **`st="doc"` jen když jsi zápis četl na snímku a zároveň dva nezávislé znaky** (rodiče, dům, manžel(ka), přesné
      datum…) potvrzují, že je to náš člověk (`metodika.md` → Ztotožnění). Jinak `prob` a do `note` ostatní kandidáti.
   Nová obec předků → `tools/mista.py pridej "Obec" "Obec" "Obec, okres X"` (mapa; s okresem, holý název geokodér dá
   jinam), nový pradědeček nebo prababička (8–15) → rod do `LINES`.
   Převzatý výzkum bez snímků: nic nedomýšlej, postup v `data.md` → `zaznamy.json`.
6. **Zapiš hledání do deníku** `data/research_log.md` – i neúspěšné, s rozsahem (které roky / snímky jsi prošel).
   Pramen piš v pevném tvaru `<id svazku nebo signatura>, sn. 12–15`, ať ho `precteno.py` najde (obrázky z jiného
   portálu, třeba FamilySearch, jako `FS obr. N`, ne `sn.`). Záporný výsledek začni
   štítkem **NENALEZENO-DOKLAD** (každý snímek přečten ve zvětšení, rozsah dat, rejstřík knihy použit, má-li ho) nebo
   **NENALEZENO-ORIENT** (cokoli méně); „znovu nehledat“ platí jen pro DOKLAD (`metodika.md` → Kdy je „nenalezeno“
   opravdu nenalezeno). Před opakovaným hledáním přečti pokrytí předchozího řádku, hledej jen to, co chybělo, a do
   řádku napiš, proč první pokus minul (jiná farnost, přeskočený snímek, nepoužitý rejstřík).
   **Zjevně související výskyt** po cestě (vzácné příjmení rodu, stejný dům, jméno z rodinného vyprávění) zapiš do
   výsledku se snímkem – je to stopa, ne doklad. Když se hledání zasekne, projdi deník právě kvůli takovým stopám.
7. Spusť `python3 -I tools/kontrola.py` a oprav chyby.
8. **Na konci kola** `python3 -I tools/sdileni.py prehled`: co jsi přečetl, může ušetřit práci dalším (#138). Na sdílení
   se zeptej **jednou za projekt**, pak při souhlasu odesílej sám a řekni to jednou větou (`reference/sdileni.md`).
   Orientační body z listování (začátek roku, vsi, rejstříku) zapisuj průběžně `sdileni.py bod …`.

Pravidla, která chrání kvalitu:
- **Než něco ohlásíš jako nové, prohledej** `data/osoby.py`, `data/zaznamy.json` a `data/research_log.md`
  (jméno, místo, rok). Snadno „objevíš“ něco, co už v datech je.
- **Zápis do dat:** `zaznamy`, `svazky`, `prepisy`, `dokumenty` přes `python3 -I tools/zapis.py <soubor> <klíč> pracovni/x.json`
  (objekt napiš do `pracovni/x.json`, nástroj změní jen tu položku; `--sloucit` změní jen uvedená pole); odkaz na zápis u osoby v `osoby.py` přes
  `tools/zapis.py odkaz` (ohlídá uvozovky a čárky), ostatní úpravy `osoby.py` a markdown nástrojem pro úpravu souborů.
  Nikdy `sed -i` ani skript, který soubor přepíše celý – rozbije formát a v historii je pak změněný celý soubor.
- **`doc` = četl jsi to přímo na snímku a víš, že je to náš člověk.** Dobře přečtený křest jiného Jana Nováka je
  pořád cizí předek. Shoda jména a doby bez přímého dokladu = `prob` + poznámka proč.
  Údaje, které u doložené osoby pocházejí odjinud (strom, rodina), označ zdrojem **u faktu** (`* 1862 Holice (podle
  stromu)`). Opis jiného badatele (gruntovní knihy, popisy duší) je stopa: `doc` až po přečtení na skenu (druh G, `data.md`).
- **Rejstřík a opis jsou vodítko, ne doklad.** Řádek rejstříku nebo opisu, na kterém stojí ztotožnění, ověř na zápisu;
  do té doby `prob`, který nevylučuje jiné kandidáty. Pod ženichem v rejstříku oddaných mohou stát jména jeho rodičů.
  Z opisu přebírej jméno a folio, den a měsíc čti ze skenu; věk odvozený z téhož opisu není nezávislá druhá stopa.
- **Než napíšeš „svazek končí / není online“, projdi strukturu celého svazku** (oddíly po obcích, doplňky). Chybný
  závěr z jednoho snímku doplňku jednou přežil čtyři kola.
- Osobu v poznámkách, deníku a zadáních uváděj **číslem i jménem** („52 Jan Novák“) – samotné číslo s překlepem
  poslalo kolo na jiného předka.
- **Jména a letopočty čti ze zvětšeného výřezu** a první písmeno příjmení ověř vždy (`matriky.md` → Čtení písma) –
  chybné příjmení zavede hledání k cizímu rodu.
- **Nic nedomýšlej.** Nejisté čtení „(?)“, rozpory zapiš do `ISSUES`. Písaři se pletli (jména sourozenců, věk, Anna/Františka).
- Po přečíslování předků oprav i odkazy na jejich čísla (`data.md` → Odkazy na osoby).
- **Když čtení nejde** (hodně „[…]“, nečteš jména a obce) – i u jediného obrázku od uživatele – zjisti příčinu
  (rozlišení, kontrast, písmo, kontext), zkus ji odstranit a uživateli napiš proč a co pomůže
  (`matriky.md` → Když se zápis nedaří přečíst).
- **Čti celý zápis včetně okrajů** – pozdější poznámky o úmrtí, sňatku, legitimaci bývají nejcennější.
- **Rodina přes čísla domů**: stejné číslo popisné a řemeslo přes generace je silná stopa; v knize hledej celé domácnosti.
- **Ztotožnění míst ověř** podle panství/kraje v zápisu (německé „Langenau“ je v Čechách několikrát – rozhodne
  „bey Hohenelbe“ = u Vrchlabí).
- U úředníků, vojáků, lékařů, učitelů, farářů zkus noviny a ročenky (`portaly.md` → Noviny); pro 17. století soupis
  poddaných 1651, berní rulu a gruntovní knihy (`portaly.md` → Starší prameny) – matriky před ~1650 skoro nejsou.
- **Když matrika nestačí** (původ přistěhovalce či vojáka, chybějící rodiče, mlynář, svobodník): `portaly.md` → Starší prameny.
- **Sporná čtení nejdřív projdi sám, silnějším modelem** (`matriky.md` → Sporná čtení). Většinu tak rozhodneš bez uživatele.
- **Spornou věc**, kterou ani tak nerozhodneš (dvě čtení, dva kandidáti), ukaž uživateli s výřezem a nech ho
  rozhodnout; do té doby `prob`. Desítky sporných čtení po velkém kole nedávej do chatu po jednom: sesbírej je do
  `pracovni/sporna_cteni.json` (klíč zápisu, výřez, otázka, možnosti, tvůj návrh) a udělej jednu stránku, kde
  uživatel u každého klikne na odpověď (artefakt s ukládáním odpovědí, jinak HTML s tlačítkem „stáhnout odpovědi“).
  Odpovědi pak zapracuj do dat a zapiš do deníku.
- **Snímky obrazovky jsou nejdražší část sezení.** Listuj v malém měřítku (`scale` ≤ 0,5, bez `save_to_disk`), zápis čti
  z uloženého výřezu, orientuj se rejstříkem a foliem. Po ~12 dvojstranách zapiš deník a `STAV.md` a navrhni nové sezení.

### Šetrně k archivům – brzda `tools/slusne.py`
Archivy blokují IP adresu po sérii rychlých dotazů (MZA i celou síť na hodiny, ZA Opava na 30 minut). Blokaci
nezpůsobují nástroje, ale rychlé dočasné skripty a smyčky `curl`. Nástroje v `tools/` mají brzdu samy: společný limit
pro každý web pro všechny procesy na počítači.
- **Síť jen přes brzdu, i u pomocníků:** vlastní skript `python3 -I tools/slusne.py pracovni/x.py …`, curl
  `python3 -I tools/slusne.py curl …` (jedna adresa na příkaz), shellový skript `python3 -I tools/slusne.py bash pracovni/x.sh`.
  Přímé `curl`/`wget` má projekt zakázané (`.claude/settings.json`); i místní náhled webu zkoušej přes `slusne.py curl`.
- **Hláška „slusne: … je zastavený“ (kód 3)** = archiv dal najevo, že ho zatěžujeme (429/503/403, stránka
  „zablokováno“, spojení odmítnuto). Nezkoušej to znovu, neobcházej to (jiný nástroj, prohlížeč, jiná síť, VPN,
  mobilní data), řekni to uživateli a dělej jinou práci. Stopka trvá 30 minut, po druhém odmítnutí do dalšího dne; žádá-li
  archiv delší pauzu, platí ta. Stav: `slusne.py stav`. `slusne.py odblokuj` jen když víš, že šlo o tvou chybu (špatná adresa).
- **Než otevřeš knihy archivu, který nástroje odmítá, zeptej se** (SOA Praha, Třeboň, Litoměřice, AHMP, MZA, ZA Opava,
  Národní archiv, Slovakiana). Otevři jen úvodní stránku, přečti dnešní oznámení a řekni uživateli jednou větou, co v něm stojí
  a že blokace může dopadnout na celou domácí síť. Pak ať vybere: **čteš ty v prohlížeči, nebo on sám**. Volbu zapiš do
  `STAV.md`; znovu se ptej, když se oznámení změní. Matriculu čte vždy on.
- **Když čte uživatel,** je to stejně dobrá cesta. Dej mu kartu: odkaz na knihu, číslo snímku, co hledat (jméno, rok,
  dům), jak přiblížit a kam obrázek vložit (chat nebo `pracovni/`). Zápis vyfotí nebo uloží snímek obrazovky, ty ho
  přečteš a zapíšeš jako jindy (`vyrez.py`).
- **Výpadky** (večer a v noci, údržba, prošlý certifikát): nástroj hlásí „neodpovídá“ a brzda po 3 neúspěšných
  spojeních za sebou web zastaví. Přepni na jiný archiv nebo práci. Kontrolu certifikátu nikdy nevypínej, na prošlý jen počkej.
- **V prohlížeči brzda neplatí, hlídáš se sám:** mezi načtením dvou stránek nebo snímků archivu (i přiblížení, které
  stáhne nové dlaždice) aspoň **10 s**; má-li archiv v `portaly.md` delší tempo, platí to. Čekej **výslovným krokem**,
  ne odhadem: v Claude in Chrome dej do každé dávky `browser_batch` jako první krok `computer` `wait` 10 s (před
  `navigate` nebo kliknutím, které otevře další stránku), v Playwrightu před takovým krokem `browser_wait_for`
  s `time: 10`. Stránka s náhledy (miniatury celé knihy) je tolik požadavků, kolik má miniatur – otevírej ji jen
  výjimečně. Na jednom archivu jen jeden prohlížeč, žádní pomocníci v prohlížeči, žádné souběžné dotazy
  (`Promise.all`) ani smyčky přes celé svazky.
  Postupná smyčka `fetch` jen pro snímky, které opravdu čteš, a jen tam, kde ji `portaly.md` u archivu uvádí.
- **Odmítnutí v prohlížeči:** 403, 429, 503, „Příliš mnoho požadavků“, „Pardon Our Interruption“, odpověď s `incidentId`,
  opakované odhlašování nebo „obrázek“, který je ve skutečnosti HTML (`file <snímek>`; hodně stejně malých souborů, třeba
  po 6 kB, jsou blokační stránky). Když se snímek nenačte, podívej se do síťových požadavků; odmítnutí
  přijde i jen u stylů a ikon, zatímco stránka vypadá v pořádku. Přišlo-li
  hned za ověřením, které uživatel právě prošel, otevři stránku jednou znovu. Jinak, nebo když to nepomůže, ho zapiš brzdě
  (`python3 -I tools/slusne.py zastav <web> "HTTP 403 v prohlížeči"`, zastaví na 30 minut i skripty a pomocníky), řekni
  to uživateli a dělej jinou práci.
- **Jeden klidný pokus navíc, pak konec pro ten den.** Až stopka vyprší, zkus jednu stránku. Po druhém odmítnutí, nebo
  po varování s počítadlem („varování 1 z 5“), zapiš `zastav <web> "…" --den` a ten den na archivu skonči. Uvádí-li archiv nebo `portaly.md` delší pauzu, platí ta.
  CAPTCHU řeší vždy uživatel; jinou síť ani VPN nezkoušej.
- **Na jeden archiv nejvýš jeden pomocník.** Víc projektů na jednom počítači má jednu IP adresu.
- **Mezipaměť obrázků:** co se stáhne přes brzdu, uloží se a příště se vezme z disku (`tools/cache.py`, společná pro
  všechny projekty; `cache.py stav` ukáže úsporu). Snímky eBadatelny ukládej z prohlížeče (`portaly.md`).
  Nejvýš 5 GB; jiný limit nebo složku zapiš se souhlasem do `~/.claude/settings.json` (ne do projektu):
  `"env": {"RODOKMEN_SNIMKY_GB": "<GB>", "RODOKMEN_SNIMKY": "<složka>"}`, ostatní obsah zachovej, pak restart.

### Pomocníci (subagenti) – šetrně
Velké kolo může běžet přes 2–4 pomocníky paralelně na levnějším modelu (Agent s `model: "sonnet"`), každého na jinou
větev nebo archiv. Stojí hodně kreditů: řekni uživateli, co plánuješ a proč, a nech si to schválit. **Než pomocníka
spustíš, přečti `reference/pomocnici.md`** (zadání, nejvýš 9 snímků, důkaz čtení, záporné výsledky, rejstřík knihy).
Vždy platí: pomocník do `data/` nikdy nepíše, síť jen přes `tools/slusne.py`, na jeden archiv nejvýš jeden pomocník
a jeho čtení ověř sám na snímku (`tools/overit.py`), než ho zapíšeš jako `doc`.

### Velký projekt (víc sezení najednou)
Když uživatel chce pustit víc sezení paralelně nebo když se sezení začnou navzájem přepisovat, přečti `reference/provoz.md`: role (koordinátor, výzkumná sezení, jediný zapisovatel dat nebo
zámek), čísla deníku po blocích, krátký `STAV.md`, mapa mezer (`python3 -I tools/mezery.py`), validační kola po každých
~10–15 kolech, denní rozpočty archivů a nasazování jen na slovo uživatele v tom sezení.

### Nezávislá kontrola (nabídni po uzavřené větvi a u milníku)
Pomocník na silném modelu přečte zápisy naslepo (bez jmen v názvech souborů), porovná je s daty a projde vazby
rodič–dítě. Stojí to kredity, proto se nejdřív zeptej. Postup a zadání: `reference/kontroly.md`.

### Kdy přestat
Linie končí, když matriky mlčí (nemanželské dítě bez otce, shořelé knihy, chybějící svazky) nebo když jsi
v 17. století. Zapiš to do `ISSUES`/`archivni_dotazy.md` (náhradní prameny: `metodika.md` → Mrtvé body) a jdi na jinou
větev. Průběžně aktualizuj `data/STAV.md` („Rozpracováno“), aby šlo kdykoli navázat.

## Fáze 3 – Zajímavosti a Příběh hlavního rodu
Podrobně `reference/pribehy.md`. Tohle rodina na webu čte nejradši – nenechávej to na konec.
- **Zajímavosti** sbírej **průběžně** do `data/zajimavosti.md` a řekni je uživateli; po každém kole spusť
  `python3 -I tools/napady.py` (svatby krátce před porodem, rod v jednom domě, dlouhověkost, epidemie…), ověř a napiš.
- **„Příběh <hlavního rodu>“**: jakmile má hlavní rod ~5 doložených generací, nabídni ho. Koncept napiš **do chatu**
  ke schválení, pak `data/pribeh.md` a ve `web.json` menu, tlačítko a úvod. Další rody dostanou vlastní příběh
  `data/pribeh_<rod>.md`. Hlas a pravidla psaní (nejistota, žádné citové tečky na konci, každý fakt jednou): `pribehy.md`.
- **Kontext** (obce, řemesla, velké události, časová osa, karty příjmení, domy na starých mapách) dělá z rodokmenu
  čtení: nabídni ho, když je hlavní kostra hotová (`provoz.md` → Kontextové kolo, formáty v `data.md`).
- **Jak se žilo**: témata (práce a mzdy, nemoc, škola…) napříč jednou generací na dvou rodech, stránka jako rodový
  příběh, ceny přes mzdu, každá věta se zdrojem v souboru faktů. Nabídni, až je kontext; postup `pribehy.md` → Jak se žilo.

## Fáze 4 – Web
Postup, nastavení a hlášky v `reference/web.md`. Nezapomeň:
- Náhled: `cd web && npm install` (jednou), pak `npm run nahled` **na pozadí** → http://localhost:4340. Pouští-li si ho
  uživatel sám, svůj předtím ukonči. V cloudovém prostředí (claude.ai) localhost neuvidí: pošli snímky stránek.
- `data/web.json`: název, úvod, kontakt a **přihlašovací otázka a odpověď** (web je jen pro rodinu).
- Po každé změně dat `npm run data && npm run build`; hlášky `POZOR: nefunkční odkaz` oprav hned, po větším kole
  zkontroluj i texty úvodu (`uvod`, `zajimavosti_na_uvodu`).
- **Klikací slova u zápisů** (klik na „syn kováře Václava“ ukáže to místo na snímku) nabídni, až web stojí;
  začni nejbližšími předky (`reference/web.md` → Klikací slova u zápisů).
- Před zveřejněním projdi s uživatelem `reference/soukromi.md` (žijící lidé, hlášky `CITLIVÉ` z `kontrola.py`;
  schválené do `web.json` → `citlive_schvaleno`).

## Tištěná kniha (volitelné)
Na přání (dárek, sraz rodiny, babička bez internetu): `python3 -I tools/kniha.py init`, varianty v `kniha/varianty.json`,
pak `python3 -I tools/kniha.py <varianta>`; postup a pravidla životopisů (jistota patří do věty, nic, co není
v `osoby.py`) v `reference/kniha.md`. PDF obsahuje žijící příbuzné: mimo git, nikdy nezveřejňovat. Na macOS v Claude
Code spusť krok s PDF mimo sandbox.

## Fáze 5 – Zveřejnění (volitelné, jen se souhlasem)
Výchozí je **Cloudflare** (zdarma, bez limitu nasazení): `npx -y wrangler@4 login`, název adresy do `web.json`
(`cloudflare.nazev`) a `npm run nasadit-cloudflare` – postup v `reference/web.md`. Jen na Cloudflare funguje schránka Doplnit
a odkaz pro rodinu; nasazení samo založí úložiště a nastaví bránu z `web.json`. Nasazuj jen na výslovné slovo uživatele
v tomto sezení. Kdo už má web na Netlify, pokračuje
`npm run nasadit`. Nic nezveřejňuj bez výslovného souhlasu uživatele. Na vlastní hosting s Apache (FTP, NAS) jen
přes `npm run pripravit-apache` (brána `.htaccess`) a po nahrání vždy `npm run overit -- --url …` – jinak může být web
otevřený všem (`reference/web.md`, Vlastní server).
Po zveřejnění **nenasazuj po každém kole** (Netlify zdarma vystačí asi na 20 nasazení měsíčně) – obnovuj jen náhled a nasazuj na pokyn nebo jednou na konci sezení.

## Poznámky pro správce skillu
Průběžně zapisuj do `poznamky_pro_skill.md` (kořen projektu) chyby nástrojů a webu (příkaz, co se stalo, jak jsi to
obešel), nové archivy a postupy, místa, kde návod mlčel nebo radil špatně: obecně a stručně, bez údajů o rodině.
Ve vhodnou chvíli (po zveřejnění webu, na konci velkého kola) nabídni jejich odeslání správci skillu, postup
v `reference/sprava.md`. **Nic sám neposílej.**

## Co nikdy
- **MyHeritage neovládej vůbec**, ani v prohlížeči: nástroje AI zakazuje. Čti jen, co uživatel sám vyexportuje nebo pošle.
- Nestahuj hromadně z placených služeb (Ancestry, Geni…) a neobcházej jejich ochranu – automatické procházení vede
  k **zablokování účtu**. Čti jen to, co uživatel otevře, nebo co potřebuješ jednotlivě.
- Nezadávej za uživatele hesla, platební údaje, neřeš CAPTCHA, nekupuj předplatné.
- Neobcházej brzdu `tools/slusne.py` ani blokaci archivu.
- Nedávej na web podrobnosti o žijících lidech bez jejich souhlasu.
- Nepřepisuj data bez zálohy v gitu; po větším kroku navrhni uložení (`git add -A && git commit -m "…"`).

## Soubory projektu
`data/`: `STAV.md` (vstupní bod), `osoby.py` (předci, `LINES`, `SIDE`, `ISSUES`, `HYPOTEZY`, `SAME`), `zaznamy.json`,
`svazky.json`, `prepisy.json`, `zvyrazneni.json`, `pole_zapisu.json`, `research_log.md` (deník), `udaje_od_rodiny.md`, `archivni_dotazy.md`,
`zajimavosti.md`, `pribeh.md` (a `pribeh_<rod>.md`, témata `jak_se_zilo_<slug>.md`), `web.json`, `dokumenty.json`, `mista.json`, volitelně `vzpominky.json`,
`domy.json`, `casova_osa.json`, `koreny.json`, `kontext.json` (formát `reference/data.md`), `sdileni.json` (souhlas se sdílením a co už odešlo),
`STAV_archiv.md` (starší odrážky ze `STAV.md`). Dál `vyrezy/`
a `zdroje/` (výřezy pro web / plné rozlišení), `dokumenty/` (originály od rodiny), `pracovni/` (nejde na web),
`poznamky_pro_skill.md`, `tools/` (kopie ze skillu – aktualizuje se celý projekt přes `novy_projekt.py`), `web/`.

## Nástroje (`tools/`, z kořene projektu `python3 -I tools/<nástroj>`; přepínače vypíše `--help`)
Snímky na čtení stahuj v nejvyšším rozlišení, které portál dá jedním požadavkem (ARON úroveň `0`, Porta fontium bez
`nahled`), a čti z výřezů (`x0,y0,x1,y1`): celou stránku ti Claude Code stejně zmenší.
Zmenšené snímky jen na hledání stránky. Portály jen v prohlížeči mají vlastní postup v `reference/portaly.md`; v ZA Opava a MZA
celou stránku v plném rozlišení neotvírej (jde po dlaždicích, archiv by zablokoval přístup).

| Nástroj | K čemu |
|---|---|
| `aron_search.py`, `aron_img.py` | ARON (SOA Zámrsk): hledání svazků; snímek, trvalý odkaz, zápis svazku; `aron_img.py odkazy [--opravit]` opraví staré odkazy, které otevřou jiný snímek |
| `portafontium.py` | SOA Plzeň (Porta fontium) bez prohlížeče – matriky i gruntovní knihy |
| `sdileni.py` | Mapa matrik a index matrik: kde v knize hledat, co už je přečtené; sdílení bodů a zápisů (`reference/sdileni.md`) |
| `ebadatelna.py` | SOA Praha: trvalý odkaz, náhled a výřez ze snímku uloženého z prohlížeče (stahovat nesmí) |
| `ahmp_odkaz.py` | převod starých odkazů AHMP (`permalink?xid=…&scan=…`) na nový tvar `permalink/<kniha>/<uuid snímku>` podle mapy |
| `cintoriny.py`, `pohrebiska.py` | hroby na slovenských hřbitovech (`slovensko.md` → Hroby) |
| `anno.py`, `anno_snap.py`, `kramerius.py` | noviny: ANNO (rakouské, `--ztraty` = seznamy ztrát 1914–1919), Kramerius (české) |
| `mapa_knihy.py` | mapa knihy po vsích a montáž sloupce jmen (`matriky.md`) |
| `folio.py` | folio nebo strana → číslo snímku z několika známých dvojic (`matriky.md`) |
| `precteno.py` | bez sítě: co už je ze svazku či snímku přečtené (zápisy, výřezy, přepisy, deník, `pracovni/`); kód 1 = nic |
| `cache.py` | sdílená mezipaměť snímků; uložení snímku z prohlížeče |
| `ged_import.py`, `ftb_export.py` | rodinný strom (GEDCOM, záloha MyHeritage); `--ged-id` vazba osob na strom (`ged`, `uid`) – `data.md` |
| `ged_export.py` | export rodokmenu do GEDCOM (ZIP s obrázky, `--slozka` rozbalený; do MyHeritage s obrázky jen přes Family Tree Builder) – `data.md` |
| `vyrez.py`, `ramecek.py`, `overit.py` | výřez zápisu (zlomky stránky), rámeček (zlomky výřezu, `--pozn` poznámka), ověření čtení na dvou polovinách |
| `pole_zapisu.py` | klikací slova zápisu na webu: mřížka k odečtení míst, kontrola a uložení (`web.md`) |
| `obnova.py` | obnova staré fotky bez generativní AI: narovnání, prach, škrábance, struktura papíru, tón, srovnání před/po (`rodina.md`) |
| `naslepo.py` | zápisy bez jmen souborů pro nezávislou kontrolu (`kontroly.md`) |
| `zapis.py` | zápis do `data/*.json` a odkazů `r` v `osoby.py` beze změny formátu |
| `mista.py` | místa pro mapu (OpenStreetMap) |
| `napady.py` | náměty na zajímavosti z dat |
| `kontrola.py` | kontrola dat; hlásí i citlivé údaje na webu, přerostlý `STAV.md`, záporné výsledky bez štítku a kdy psát příběh (`--vse` vypíše všechna upozornění) |
| `slusne.py` | brzda proti zablokování archivem (`stav`, `zastav`, `odblokuj`) |
| `mezery.py` | mapa mezer: kolik předků známe v každé generaci po čtvrtinách stromu, hranice a díry (`provoz.md`) |
| `dnes_domy.py`, `stara_mapa.py` | k domům z `domy.json` dnešní ortofoto ve stejném výřezu; stará mapa (II. vojenské mapování) pod obcí |
| `export_struktura.py`, `export_pridano.py` | části exportu webu (strukturovaná data, „Co přibylo“ z gitu) – volá je `export_web.py` |
| `export_web.py`, `fan_chart.py` | data → web (volá ho `npm run data`); vějíř jako plakát k tisku |
| `kniha.py`, `sazba.py`, `kniha_podklady.py` | tištěná rodinná kniha (PDF A4); česká typografie pro tisk; staré mapy obcí, reliéf a řeky pro knihu (`kniha.md`) |
