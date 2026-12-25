[← Zpět na README](../README.md)

# Co je jinak než v původním skillu

Základ je pořád Jindřichův: fáze práce od rozhovoru po web, nástroje pro archivy a jejich brzda, výřezy s přepisem
a překladem, formát dat i stavy jistoty (`doc`, `prob`, `fam`, `mh`). Matrika z něj vyrostla na jednom velkém
rodokmenu (230 předků, 92 sezení) a změny míří hlavně na tři věci:

- **U velkého stromu se chyby sčítají.** Jeden špatně určený Jan Novák znamená celou větev cizích lidí. Část pravidel
  z původních návodů je proto podmínkou při každém zápisu a hlídá je i `kontrola.py`, další pravidla přibyla.
- **Archivy mají čím dál tvrdší limity.** Claude se proto nejdřív podívá, co už je přečtené v projektu a co přečetli
  jiní, a teprve pak otevře snímek.
- **Web je pro příbuzné, kteří genealogii nikdy nedělali.** Proto je postavený znovu kolem příběhů, míst a otázky „kdo
  je to pro mě?“. Pro ty, kdo web neotevřou, je kniha.

| Oblast | Původní skill 0.12.5 | Matrika |
|---|---|---|
| Doložený předek | `doc` = přečteno na snímku; pravidlo dvou nezávislých znaků je v metodice | dva znaky jsou podmínkou pro `doc`; hodnotí se i vazba na rodiče |
| Neúspěšné hledání | v deníku s rozsahem; doklad a orientaci rozlišuje u pomocníků | štítek u každého hledání, hlídá ho `kontrola.py`; devět kontrol, než platí „nenalezeno“ |
| Šetrnost k archivům | brzda, limity a mezipaměť snímků | navíc kontrola, co už projekt přečetl, a co přečetli jiní (Mapa matrik, index matrik) |
| Velký projekt | sezení navazují přes `STAV.md`, velká kola s pomocníky | navíc víc sezení vedle sebe: role, předávání, validační kola, mapa mezer |
| Prameny | matriky, noviny, gruntovní knihy, policejní přihlášky a další | navíc staré mapy, letecké snímky, jmenný index PM Genealogie, databáze padlých; přesnější postup pro skici, RÚIAN a hroby |
| Data | osoby, zápisy, místa, příběh | navíc vzpomínky, domy, časová osa, kontext, příjmení, žijící příbuzní |
| Web | úvodní stránka s ukázkou všeho a podstránky | pět částí, „Kdo jsi?“, Doplnit, slovenská a anglická verze, zápisy s klikacími slovy na snímku |
| Kniha | není | tištěná rodinná kniha (PDF A4) |
| Žijící lidé | pravidla v návodu, ochrana při exportu do GEDCOM | navíc je hlídá kontrola dat a stavba webu, i když u člověka chybí poznámka „Žijící“ |
| Nasazení | Cloudflare, Netlify, Apache, vlastní server | na Cloudflare brána jako Worker se schránkou Doplnit; ostatní zůstávají |

Fork se oddělil od verze 0.12.3. Verze 0.12.4 a 0.12.5 jsou do něj sloučené, kromě oprav starého webu, který tu už není.

## Co jde převzít samostatně
Fork jako celek sloučit nejde, web a jeho export jsou postavené znovu. Jednotlivé části ale na webu většinou nezávisí:

| Část | Na čem závisí |
|---|---|
| Výzkumné postupy (`matriky.md`, `metodika.md`), postupy k archivům (`portaly.md`), velký projekt (`provoz.md`), práce s rodinou (`rodina.md`) | jen text; místy odkazuje na nástroje níže |
| `precteno.py` (co už je přečtené) | čte jen data projektu; v deníku potřebuje jednotný zápis pramene |
| `mezery.py` (mapa mezer) | čte jen `data/osoby.py` |
| `sdileni.py` (Mapa matrik, index matrik) | je to PR [#185](https://github.com/sarsonj/rodokmen-skill/pull/185) do původního skillu, napsal ho ondrnovy |
| Kniha (`kniha.py`, `sazba.py`, `stara_mapa.py`, `kniha_podklady.py`, písma) | čte datové soubory původního skillu; nové soubory, třeba vzpomínky a domy, jsou navíc |
| Web | jen vcelku: šablona, `export_web.py`, `export_struktura.py` a `export_pridano.py` patří k sobě |

Převzít si můžete cokoli (MIT, s uvedením zdroje).

## Bádání: kdy je předek opravdu náš
Staví na původní metodice a na výzkumných postupech z forku rodokmen v2. Návody: `matriky.md` a `metodika.md`.
- **`doc` potřebuje dvě věci:** zápis přečtený na snímku a dva nezávislé znaky (rodiče, dům, manželka, přesné datum),
  že je to náš člověk. Pravidlo dvou znaků je z původní metodiky, tady bez něj `doc` neplatí. Kandidáti
  stejného jména jdou do tabulky i s tím, čím jsou vyloučení.
- **Hodnotí se i vazba na rodiče, ne jen osoba.** Praděd doložený zápisem, ale napojený jen pravděpodobně, je jen
  pravděpodobný. Než se jde o generaci výš, posílí se nejslabší vazba, nad kterou stojí nejvíc předků.
- **Kdy je „nenalezeno“ opravdu nenalezeno:** druhy výsledků, devět kontrol a stupně prošlé knihy. Záporný výsledek má
  v deníku štítek NENALEZENO-DOKLAD, nebo NENALEZENO-ORIENT.
- **Rejstřík a opis jsou vodítko, ne doklad**, stejně jako v původním skillu. Osobu `doc` jen podle rejstříku
  hlásí `kontrola.py` jako chybu.
- **Věk při úmrtí** nikoho sám nevylučuje. Okno pro křest se počítá nejdřív z věku při sňatku a z rodinné odchylky.
- **Obecné pořadí kroků u zaseknuté větve** a postup pro případ, kdy znáte příjmení, ale ne obec.
- **Čtení:** nejdřív mapa stránky, jméno nedoplňovat podle očekávání, krátká riziková slova (*filius / filia, vidua*)
  a jména, na kterých stojí ztotožnění, číst dvakrát.

## Archivy: co nejméně dotazů
- **Nejdřív vlastní data.** `precteno.py` před otevřením snímku bez sítě zjistí, jestli už ho projekt nemá: v zápisech,
  výřezech, přepisech, deníku a pracovních souborech.
- **Pak práce ostatních.** `sdileni.py` se podívá do Mapy matrik a indexu matrik, kde v knize začíná který rok nebo ves
  a jestli zápis už někdo nepřečetl.
- **Brzda zastaví všechno naráz.** Když archiv odmítne jeden proces, zastaví se i ty, které už čekají, a chyby spojení se
  počítají i mezi samostatnými příkazy.
- **Limity podle archivu:** ZA Opava asi 24 načtení aplikace za den, FamilySearch asi 90 snímků, rozpočet snímků
  obrazovky na sezení. Pomocník čte nejvýš 9 snímků a zapisuje důkaz čtení.
- **Který archiv:** návod zná okresy, jejichž matriky leží jinde, než by napovídal dnešní kraj (třeba Semily,
  Havlíčkův Brod, Pelhřimov a Prostějov).

## Velký projekt a práce s rodinou
- **`reference/provoz.md`:** rodokmen ve víc sezeních naráz: role sezení, kola, předávání, validační a kontextová
  kola, krátký `STAV.md`. Vznikl na skutečném projektu (92 sezení za tři týdny, 230 předků do 9. generace).
- **`mezery.py`:** kolik předků známe v každé generaci a čtvrtině stromu a kde chybí rodič. Podle toho se plánuje další
  kolo.
- **`reference/rodina.md`:** kontakt s příbuznými přes vás, arch otázek pro příbuzného, vzpomínky jako data,
  oslovení podle toho, kdo se dívá, rodinné fotky a schránka Doplnit.
- **`reference/soukromi.md`:** rozhodnutí, na která se Claude zeptá včas (kdo uvidí web, žijící lidé, fotky,
  citlivé věci) a zapíše je.

## Prameny navíc
Postupy jsou v `reference/portaly.md`, u nástrojů jde síť přes brzdu. RÚIAN, skici, hroby, Arolsen a archive.org zmiňoval
už původní návod, tady je k nim přesnější postup.

| Pramen | Co přidá | Jak |
|---|---|---|
| II. vojenské mapování 1836–1852 (CENIA) | stará mapa obce pod domy na webu, otvírák rodu v knize | `stara_mapa.py`, `kniha_podklady.py` |
| Ortofoto ČÚZK (otevřená data, CC BY 4.0) | dnešní letecký snímek ve stejném výřezu jako stará mapa domu | `dnes_domy.py` |
| RÚIAN (ČÚZK) | dnešní adresní body: zachovala se čísla domů, kam skočit na skice | postup v návodu |
| Indikační skici Moravy, ARON MZA (pozemkové knihy, josefínský a stabilní katastr) | domy, čísla popisná, majitelé | v prohlížeči |
| Gruntovní knihy a opisy místních badatelů (veřejné dokumenty a tabulky) | řada majitelů domu; opis vede k cílenému ověření na skenu | zápis druhu G, stažení přes brzdu |
| FamilySearch: veřejný strom bez přihlášení, rejstřík pod snímkem | větve s emigranty, přesné cíle do matrik | postup v návodu |
| PM Genealogie, jmenný index matrik (dobrovolníci, většinou MZA Brno) | hledání podle příjmení, vrátí signaturu a stranu | dotaz přes brzdu; zápis se vždy čte na snímku |
| Hroby: BillionGraves, hřbitovy Brna | data úmrtí, rodinné hroby | čtení stránek |
| Vojáci a padlí: vets.cz, databáze padlých VÚA, seznamy ztrát (des.genealogy.net), Arolsen, žadatelé podle zákona 255/1946 Sb. | osudy mužů z obou válek a politických vězňů | postup v návodu |
| Knihy z archive.org, Kramerius (text OCR), ANNO se zástupnými znaky | místní vlastivědné knihy, kantoři, rodáci, seznamy ztrát | brzda, lokální vykreslení |
| Reliéf (AWS Terrain Tiles) a řeky a města (OpenStreetMap) | mapa kraje v knize, reliéf pod mapou webu | `kniha_podklady.py`, `web/tools/build_relief.py` |

Přibyly i zkušenosti s Digitální badatelnou ZA Opava (denní limit, údržba, rejstříky), s výřezy přes Claude in Chrome a se
stránkami, které roboty odmítají (ty jdou jen přes uživatele, brzda je zastaví).

## Data: víc o lidech a místech, všechno volitelné
Web i kniha fungují s původními daty; každý nový soubor jen přidá části, které se jinak skryjí. Popis polí:
`reference/data.md`.

| Soubor nebo pole | Co přidá | Kde se to ukáže |
|---|---|---|
| `vzpominky.json` | vyprávění rodiny s tím, kdo ho vyprávěl a kdy | stránka osoby, Vzpomínky, kniha |
| `domy.json` | domy předků s výřezem staré mapy a řadou majitelů z gruntovní knihy | stránka obce, kapitola rodu v knize |
| `casova_osa.json` | doby a události: velké dějiny, okamžiky ze zápisů, střípky z kronik | Doby a události, kniha |
| `kontext.json` | ověřené pozadí obcí, řemesel a událostí (epidemie, války) se zdroji | úvod obce, „Co prožil“ |
| `koreny.json` | karty příjmení a krajů: nejstarší předek, význam jména jen se zdrojem | Jména |
| `pribeh_<rod>.md` | další rodové příběhy vedle hlavního | Příběhy, kniha |
| `jak_se_zilo_<slug>.md` | téma Jak se žilo: jak se žila jedna stránka života za jedné generace, na dvou rodech | Příběhy |
| `ZIJICI` | žijící příbuzní, jen s povolenými poli (nezletilí jen křestním jménem) | „Kdo jsi?“, Naše rodina dnes |
| `PARTNERI` | zemřelí příbuzní mimo přímou linii (druhý manžel, sourozenec předka) | vlastní stránka |
| `OSLOVENI` | jak se v rodině skutečně oslovují („táta“ místo „otec“) | „Kdo jsi?“, kniha |
| zápis druhu **G** | gruntovní a pozemkové knihy; opis jiného badatele je jen stopa, doklad až sken | `kontrola.py` to hlídá |

## Web: pět částí místo jedné dlouhé stránky
Původní web dával všechno na úvodní stránku (příběh, zajímavosti, mapa, rody, vějíř) a k tomu seznamy, karty
a výzkumný deník. Matrika je postavená jako kniha k prohlížení: **Domů, Strom, Příběhy, Místa a Archiv**, česky,
slovensky (`/sk/`) a anglicky (`/en/`). Výzkumný deník na web nejde, protože jmenuje i cizí lidi. Návod: `reference/web.md`.

| Část | Co tam je |
|---|---|
| **Domů** | kdo jsme a odkud, dveře do stromu, příběhů, míst a doby, výročí dne, vzpomínka dne |
| **Strom** | vějíř předků (na telefonu žebřík), karta osoby; stránka osoby se shrnutím, vzpomínkami, „co prožil“, životní cestou se zdroji a „Jak to víme“ |
| **Příběhy** | rodové příběhy, Vzpomínky, Doby a události, Jak se žilo, Zajímavosti, Jména |
| **Místa** | mapa obcí s rody a sňatky mezi nimi; stránka obce s domy na starých mapách a posuvníkem tehdy/dnes |
| **Archiv** | Co přibylo (z historie gitu), Co hledáme s přehledem pokrytí, Zápisy, Fotky |

Navíc v hlavičce: **Kdo jsi?** (návštěvník si vybere sebe a příbuzenská slova se přepočítají z jeho pohledu)
a **Doplnit** (+): příbuzný pošle vzpomínku, opravu nebo fotku do schránky, odkud ji Claude stáhne
(`npm run doplneni`) a zapracuje.

Posuvník v kartě domu přepíná mezi výřezem staré mapy a dnešním leteckým snímkem stejného místa. Ve skutečném
projektu výřezy, snímky a reliéf pod mapou obcí připraví `stara_mapa.py`, `dnes_domy.py` a
`web/tools/build_relief.py`; ukázka je má s sebou. Na telefonu má web spodní lištu se stejnými pěti částmi a vějíř se
mění na žebřík. Jak web vypadá, ukazují [videa v README](../README.md#web-pro-rodinu).

## Tištěná rodinná kniha
Kniha vypráví, data jsou až vzadu. Je pro příbuzné, kteří web neotevřou, a jako dárek. Čtyři části:

1. **Tvoji nejbližší:** rodiče a prarodiče jako lidé i s fotkami, vzpomínky, vějíř předků přes celou stranu.
2. **Rody:** každou kapitolu otevírá stará mapa domovské obce rodu (II. vojenské mapování, 1836–1852) se zlatým
   kroužkem na domě rodiny. Pak věta, jak k rodu čtenář patří („Tohle je rod tvého pradědečka Jana, tatínka tvého
   dědečka Františka“), vzpomínka rodiny, řada předků ke čtenáři, příběh rodu, dům a jeho majitelé a jeden zápis
   z matriky jako doklad.
3. **Kraj a doba:** mapa s reliéfem a řekami, kde je vidět, které vsi spojily sňatky; časová osa; místa a řemesla.
4. **Teď je řada na tobě:** nejvýš tři věci, které ještě nevíme, otázky pro rodinu podle předků čtenáře, otázky
   k zamyšlení a stránky na jeho vlastní příběh, fotky a jména potomků.

Vzadu jsou rodinné listy po pokoleních, rejstřík jmen podle české abecedy a prameny.

Jak kniha vypadá, ukazuje [video v README](../README.md#kniha-k-tisku).

Otázky Claude skládá z dat: pozná, kdo z blízkých předků zažil velké události a v kolika letech. Například:

> *V srpnu 1968 přijela vojska Varšavské smlouvy. Babička Anna Šimková tehdy měla 38 let. Kde byla 21. srpna
> a co si z toho dne pamatovala?*

Jedna rodina může mít víc knih, třeba pro děti a pro jejich otce: výběr předků i příbuzenská slova se řídí čtenářem.
Před tiskem kniha vypíše, co jí chybí.

Žijící lidé jsou v knize jen jménem. PDF Claude sestaví u vás v počítači a nikam ho nenahraje. Českou typografii
(pevné mezery, uvozovky) hlídá `sazba.py`, písma jsou Newsreader a Hanken Grotesk (SIL OFL). Návod: `reference/kniha.md`.

## Žijící lidé
Původní skill má pravidla pro žijící v návodu a chrání je při exportu do GEDCOM. Tady je hlídají i nástroje:
- Kdo se narodil v posledních 100 letech a nemá úmrtí, má na webu jen základní údaje, i když u něj chybí poznámka
  „Žijící“. `kontrola.py` ho hlásí jako chybu.
- Import z GEDCOM vezme u žijících jen jméno a rok narození. Dítě do 18 let bez `minor=True` zastaví stavbu webu.
- Žijící příbuzní mimo přímou linii mají vlastní seznam (`ZIJICI`) s povolenými poli. V knize jsou jen jménem.

## Nasazení
Výchozí je **Cloudflare**: `npm run nasadit-cloudflare` nasadí web s bránou jako Worker, sám založí úložiště pro
Doplnit a nastaví rodinnou otázku. Netlify, běžný hosting s Apache, Docker a CapRover fungují dál se starší bránou,
jen bez Doplnit a odkazu pro rodinu.

## Nové nástroje
| Nástroj (`skills/rodokmen/tools/`) | Co dělá |
|---|---|
| `precteno.py` | bez sítě zjistí, jestli projekt daný snímek nebo svazek už četl |
| `sdileni.py` | Mapa matrik a index matrik: co už přečetli jiní (autor ondrnovy) |
| `mezery.py` | mapa mezer: kolik předků známe v každé generaci a čtvrtině stromu, kde chybí rodič |
| `cintoriny.py`, `pohrebiska.py` | hroby na slovenských hřbitovech; Slovensko má i vlastní návod `reference/slovensko.md` |
| `kniha.py` | sestaví tištěnou knihu (HTML, pak PDF přes Chrome nebo Edge) |
| `kniha_podklady.py` | stáhne do knihy staré mapy obcí, reliéf a řeky |
| `sazba.py` | česká a slovenská typografie pro tisk |
| `stara_mapa.py` | stará mapa celé obce pod výřezy domů na webu |
| `dnes_domy.py` | dnešní letecký snímek ke každému výřezu domu (posuvník tehdy/dnes) |
| `export_struktura.py` | strukturovaný export dat pro nový web (data, události, místa jako pole, ne text) |
| `export_pridano.py` | kdy co přibylo a co se opravilo, z historie gitu (stránka Co přibylo) |

Upravené jsou `export_web.py`, `kontrola.py` (hlídá vzpomínky, id domů, citlivá slova v dalších příbězích,
opisy jako doklad), `novy_projekt.py` a `verze.py` (hlídá nové verze tohoto forku). Ve webu přibyly skripty
`npm run doplneni`, `brana-odkaz` (odkaz pro rodinu bez otázky) a `preklady` (stav slovenských a anglických textů).
