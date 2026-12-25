# Velký projekt: víc sezení, kola, předávání a kontroly

Malý rodokmen zvládne jedno sezení s pomocníky (SKILL.md, `pomocnici.md`). Tento návod je pro projekt, který přeroste do desítek
sezení a stovek předků. Vznikl na skutečném projektu (92 sezení za tři týdny, 230 předků do 9. generace).
Čti ho, když uživatel chce pracovat ve víc sezeních naráz, když `STAV.md` přesáhne ~300 řádků nebo když se
sezení začnou navzájem přepisovat.

## Role sezení
Sdílené soubory (`osoby.py`, JSON v `data/`, číslovaný deník) si paralelní sezení přepisovala hned druhý den.
Proto tři role:
- **Koordinátor** (jedno dlouhé sezení, s uživatelem): plánuje kola, zakládá sezení, předává rozhodnutí uživatele,
  drží v `STAV.md` „Pracovní postup“ a vlastní `pracovni/koordinace/PREDANI.md`. Do `data/` nepíše.
- **Výzkumná sezení**: každé má jeden archiv nebo pramen a jednu složku `pracovni/<kolo>/`. Nálezy (klíč, snímek,
  souřadnice, přepis, návrh osoby a stavu) zapisuje do `pracovni/<kolo>/nalezy.md`. Do `data/`, `vyrezy/`, `zdroje/`
  nepíše. Poslední řádek hotového kola je strojově čitelný: `HOTOVO <kolo>; prohlížeč volný`. Další sezení na prohlížeči
  na něj počká (nástroj Monitor), protože prohlížeč je na archiv jen jeden.
- **Integrátor** (vždy právě jeden, jediný zapisovatel dat): sám si prohlédne každý výřez, než zapíše `doc`, zapisuje
  data malými commity a po každém má čistý `kontrola.py`, přiděluje čísla deníku. Předává se přes
  `pracovni/integrace/PREDANI.md`, kde je jméno současného integrátora a seznam předchůdců, kteří už nic nemění.
- **Zámek místo integrátora** (pro menší provoz): kdo chce psát do `data/`, vezme zámek `mkdir pracovni/zamek_data`
  (když složka existuje, čeká) a po commitu ho pustí `rmdir`. Stejný zámek berou i vedlejší sezení (fotky, web).
- `pracovni/` je v `.gitignore`: nálezy na disku nejsou v gitu. Každé předání to musí říct.
- Sezení může založit jen sezení, ve kterém uživatel sám napsal pokyn. Koordinátor, který běží mimo složku projektu,
  sezení v projektu nezaloží.

Postup integrace jednoho nálezu: výřez (slepit části `magick a b -append`) → `vyrez.py` → `ramecek.py` → svazek,
zápis a přepis přes `zapis.py` → osoba v `osoby.py` → fakt s číslem domu musí mít číslo i ve shrnutí citovaného zápisu
→ nová obec s okresem v dotazu (`mista.py pridej "Obec" "Obec" "Obec, okres X"`, holý název geokodér dá jinam) →
řádky deníku, `STAV.md`, `kontrola.py`, commit konkrétních cest, `npm run data`.
Každá dávka předání vypíše i „vědomě nepoužité“ (text příběhu čekající na souhlas, hypotézy sourozenců jako cíle).

## Deník: čísla po blocích
Deník je jedna tabulka s globálními čísly. Paralelní sezení dostanou **vyhrazený blok** čísel (validace 721–729,
kontext 1020–1059). `STAV.md` vždy uvádí „Další číslo deníku (řada X): N (do M)“. Vyčerpaný blok = požádat koordinátora
o nový. Mezery nevadí, nikdy nepřečíslovávej; počet řádků není číslování.

## `STAV.md` drž krátký
Vstupní bod má nahoře „Pro koho“, očíslovaná **Pravidla** (rozhodnutí uživatele s datem a důvodem, např. pravopis
příjmení), **frontu** „Pořadí pro další sezení“ a mapu mezer. Každé kolo přidá **jednu** odrážku: co, rozsah deníku,
složka, počty, noví předci se stavem, hledáno a nenalezeno, další cíle, co není nasazené.
Když přeroste ~300 řádků, starší odrážky přesuň do `data/STAV_archiv.md` (bez mazání) – v projektu dorostl na 1068 řádků
a každé sezení ho četlo celý.

**Mapa mezer** (pokrytí po generacích a čtvrtinách stromu, např. „otcův otec g8 11/32, g9 3/64“) je objektivní
fronta; uváděj ji v každé odrážce. Vypíše ji `python3 -I tools/mezery.py`.

**PŘEDÁNÍ** na roli (koordinace, integrace, kniha, fotky): kdo ji teď drží, co je hotové (commity), co čeká v dávce,
otevřená rozhodnutí pro uživatele, otevřená práce, postup. Předává se v polovině kontextu, ne až na konci.

**Závěrečný úklid** (než uživatel sezení archivuje): přečti závěrečné zprávy, PŘEDÁNÍ, STAV a poznámky kol a napiš
`OTEVRENE.md`: (1) rozhodni dnes, (2) otázky pro příbuzné, (3) zásoba výzkumu, (4) úklid, příloha
„položka | čeká na | zdroj | datum“. Rozhodnuté řádky označ ROZHODNUTO / ODLOŽENO / ZRUŠENO / POSTAVENO s datem.

## Kola
- **Druhy:** archiv do hloubky, archiv do šířky, validace (bez sítě), kontext (obce, řemesla, události), hroby a online
  zdroje, gruntovní knihy, staré mapy a domy, noviny, cizí stromy jako vodítka, dobové prameny, „Co hledáme“
  (zavírání otázek), dávky rodinných fotek, revize webu. Číslo kola, pokračování ve stejném sezení písmenem (16b).
- **Strategii určuje uživatel** a zapiš ji do `STAV.md` jako datované rozhodnutí (nejdřív hloubka, pak šířka, pak
  „nejprázdnější linie první“). Bez ní sezení sklouzávají k validaci.
- **Nejlevnější první:** otevřené otázky seřaď podle počtu snímků; otázky na 1–3 snímky napřed. Pro každý archiv drž
  jeden seznam cílů s cenou v načteních (`pracovni/<archiv>_cile.md`), ostatní kola do něj připisují.
- **Využij volné dráhy:** když je prohlížeč volný, čeká další archivní kolo; mimo prohlížeč běží hroby, příběhy,
  online stromy. Uživatel by neměl muset pobízet.
- **Denní rozpočty archivů** (`portaly.md`): veď počítadlo načtení v poznámkách kola a skonči dobrovolně pod limitem.
  Limit je odhad: překroč ho jen na výslovné slovo uživatele. Po velkém dni naplánuj další den menší kolo.
- **Rozpočet uživatele** je taky limit: v „úsporném režimu“ dokonči krok, ulož nálezy, předej a skonči; plánovaná kola
  vypni. Plánované kolo může přijít o spuštění při restartu aplikace – ověř, že proběhlo.
- Sezení, které skončí kvůli selhání nástroje (snímky obrazovky přestaly fungovat), to řekne. Není to blokace archivu.

## Validační kolo (bez sítě)
Po každých ~10–15 výzkumných kolech, jen nad změnami od poslední validace:
- skripty: porovnání osob proti minulé validaci, data, věky, pohlaví a sudost čísel, stavy, časová osa proti osobám,
  citace deníku, domy; pak celé čtení příběhů, zajímavostí a `web.json` proti datům;
- opravdu se našlo: úmrtí přečtené na snímku, ale nezapsané; osoba povýšená na `doc`, jejíž data byla jen ze stromu
  (původ označuj **u faktu**, ne jen u osoby); příběh, hypotéza nebo dům se starým ztotožněním po novém zápisu;
  závěr odvozený z přejmenování obce; zdvojená věta;
- znovu přečti uložené výřezy se zvětšením a kontrastem (bez nových snímků) – opravilo to tři příjmení;
- zpráva: **Čisté / Opraveno (commit) / K rozhodnutí uživatele** (doporučení a levná rozhodující kontrola) /
  **Předáno dál**. Validátor jasné chyby opraví, sporné nechá uživateli. „Beze změny stavu“ je platný výsledek.
- Po každé změně stavu zkontroluj závislé texty: příběhy, hypotézy, řady majitelů domů, karty příjmení, slovenské a anglické texty.
- Jeden chybný údaj písaře zápis neruší (jinak jmenovaná matka, nepravděpodobný věk): ztotožnění nech `prob`,
  napiš jeho cenu (matce by bylo 46) a levnou rozhodující kontrolu.
- Opakovaně užitečné kontrolní skripty patří do `tools/`, ne do `pracovni/`.

## Kontextové kolo (obce, řemesla, události)
Data: `kontext.json` (obce, řemesla, velké události), `casova_osa.json`, `koreny.json` (karty příjmení), `domy.json`
(`data.md`). Každý údaj s ověřeným zdrojem (adresa); sekundární zdroje označ „ověřit před tiskem“. Úvod obce
neopakuje, co už říkají karty časové osy. Při rozporu dat má přednost primární instituce (farnost před obcí) a rozpor
jde do deníku. „Co předci prožili“ generuje web podle pravidel (`web.md`); lidem z 20. století chybí bydliště
po sňatku, takže dostanou jen celostátní události – zeptej se rodiny na pozdější bydliště. Napiš si kontrolní výpis (skript v `tools/`), který
ukáže, kde kontext chybí, s počty před a po.

## Zveřejnění ve víc sezeních
- Nasazuje jen sezení, ve kterém uživatel **sám napsal** „nasaď“. Souhlas přeposlaný jiným sezením neplatí.
- Nasazuj z čistého pracovního stromu `HEAD` (`git worktree add`), aby necommitnutá data jiných sezení neodešla.
- Po nasazení ověř živý web (velikosti souborů, brána vrací bez přihlášení 401 nebo otázku).
- „Nic nejde ven, dokud neřeknu“ potvrdí každé sezení; ruší se jen po úkolech. Veď seznam „nenasazeno“.

## Revize webu měřením
Názor nestačí. Skript projde typy stránek ve dvou šířkách (velikost a poloha nadpisu, styly textu, orámované bloky,
dotykové cíle pod 44 px), měření na zpomaleném telefonu a projitá první návštěva. Výsledek: verdikt, uživatel vybere
položky, jedna položka = jeden commit s před/po. Čtecí revize textů: nález se stupněm (vážné / střední / drobnost),
soubor:řádek, přesná citace a oprava; kontrola všech interních odkazů a označení generací proti číslům předků.
