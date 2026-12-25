# Slovensko a bývalé Uhry

Čti, když má rodina kořeny na Slovensku. Čtení písma a obecná metodika platí stejně (`matriky.md`, `metodika.md`), jiné jsou
prameny, zákon, jazyk i úřední místa. Adresy ověřené 12/2026. Co je označené *(neověřeno)*, řekni uživateli s výhradou.
Píše-li uživatel slovensky, odpovídej slovensky a nabídni web i ve slovenštině (`web.md` → Jazyky webu). Data zůstávají česky, nástroje v nich čtou české obraty.

**Oddíly:** Cesta krok za krokem · Matriky · Sčítání a soupisy · Pastýři, ovčáci a čeleď · Zákon a žádosti · Uherské
civilní matriky · Slovníček · Jména a pravopis · Postavení · Pasti · Hroby, vojáci, vystěhovalci

## Cesta krok za krokem
1. **1900 až dnes: rodina, hroby, sčítání 1930.** Matriky po ~1895 online nejsou. Mezeru zaplní rodné listy, náhrobky
   a hárek sčítání 1930: celá domácnost s daty narození, rodišti a datem sňatku. Najdi v něm nejstarší osobu.
2. **Obec → fara.** `matriky.genedict.net` (pole pro název obce) ukáže fary všech vyznání, roky dochovaných matrik, archiv
   a historické názvy. Hledá i uvnitř popisů, správný řádek poznáš podle obce a okresu. Zapiš si maďarský název
   (Bytča = Nagybiccse), pod ním je ves ve všech uherských pramenech. Když genedict nestačí, hledej v místopisu Helységnévtár
   (1877, 1913).
3. **Křty, sňatky, úmrtí do ~1895:** FamilySearch, nejdřív index, pak snímky (oddíl Matriky).
4. **Pojistka mezi matrikami:** sčítání 1869 (rok a místo narození každého v domě).
5. **Před ~1780:** matka-fara, pak soupisy hospodářů 1828, urbář 1767–1774, 1720 a 1715. Dávají jména hospodářů, ne
   příbuzenství: samy o sobě generaci nespojí.

**Rodina po roce 1918 v Česku:** Slováci narození, oddaní nebo zemřelí v českých zemích jsou v českých matrikách (`matriky.md` →
Lhůty). Na Slovensko vede až jejich rodiště z oddacího nebo úmrtního zápisu.

## Matriky
Sbírka FamilySearch „Slovakia Church and Synagogue Books 1592–1935“, jen s účtem uživatele a podle pravidel v `portaly.md`
→ FamilySearch. Archivy ani úřady vlastní snímky matrik online nemají (nic takového jsme nenašli).
1. **Fara v katalogu:** `https://www.familysearch.org/search/catalog/results?q.keywords=Farský úrad <obec>` (také
   „Grécko-katolícka …“, „Evanjelická …“). Najde i fary okolí, v závorce je obec, pod kterou je katalog vede. Hledání podle místa
   (`q.place`) a maďarské názvy často nenajdou nic nebo stejnojmennou obec v ČR. Filiální ves katalog nevede: najdi
   v indexu vzácné příjmení rodu a faru přečti z výsledku.
2. **Natočené roky:** tabulka filmů v záznamu fary (`get_page_text`, nebo text řádků `tr` přes JavaScript): druhy a roky, film, **DGS**. Název záznamu přeceňuje:
   „Cirkevná matrika, 1762–1927“ má křty, sňatky i úmrtí jen do **1895** (do 1927 jen biřmování).
3. **Index je neúplný:** hlavně křty, sňatků a úmrtí málo, před rokem 1800 skoro nic. Prázdný výsledek je
   NENALEZENO-ORIENT.
   - **Celá rodina jedním dotazem:** příjmení otce + jeho křestní jméno + rodné příjmení matky, bez jména dítěte.
     `q.anyPlace` výsledky jen řadí, nefiltruje. „Místo události“ je fara, ne bydliště.
   - Jména bývají zkomolená (v × r, sz × s, i × y), ze dvou křestních je jen jedno. Zkus maďarský i slovenský pravopis.
   - Seznam členů spolku střídmosti bývá v indexu jako pohřby a ves zaměněná za stejnojmennou. Vždy dočti na snímku.
4. **Listování:** najdi rejstřík knihy („Zoznam krstov A–Z“, bývá na začátku), pak si zapiš dvojice snímek ↔ měsíc a rok
   a odhaduj (`tools/folio.py`). Rok ověř v záhlaví strany, na filmu bývá víc knih za sebou.
5. **Dvojí vyhotovení:** od roku ~1827 psaly fary i druhopis pro stolici. Strana, která chybí v jednom, bývá v druhém.
6. **Mladší faru vždy doplň matkou-farou:** mnoho far vzniklo až po ~1780, starší zápisy vsi jsou v původní faře.

**Jazyk:** do ~1840 převážně latina, ve 40. letech maďarština, po 1850 zase častěji latina, od konce 60. let maďarština,
od 1919 slovenština. Přechod se liší fara od fary. Evangelíci a. v. psali i bibličtinou (starou češtinou), řeckokatolíci
před ~1800 často cyrilicí, židovské knihy jsou až z 19. století (německy, maďarsky, hebrejsky).

## Sčítání a soupisy
| Rok | Co v něm je | Kde |
|---|---|---|
| **1930** | celá domácnost: data a místa narození, sňatek, příbuzenství, povolání, národnost | `slovakiana.sk/scitacie-harky`, postup níže |
| 1939, 1940 | totéž, online jen začerněné | tamtéž; nezačerněné na žádost v Slovenskom národnom archíve |
| **1869** | domácnost s rokem a místem narození, vírou, povoláním | FamilySearch, jen snímky |
| 1828 | jména hospodářů, půda, dobytek | `adatbazisokonline.mnl.gov.hu`, soupis 1828 |
| **1767–1774** | tereziánský urbář: kdo ve vsi vlastnil půdu, kolik měl sedláků a želiarů; ve svazku i jména poddaných | `archives.hungaricana.hu/hu/urberi/` |
| 1715, 1720 | jména poplatníků; bez šlechty, často bez želiarů a báňských obcí | `adatbazisokonline.mnl.gov.hu`, soupisy 1715 a 1720 |

- **1930 na Slovakianě, jen v prohlížeči** (skriptům snímky zakazuje robots.txt; nejdřív se zeptej
  uživatele, SKILL.md → Šetrně k archivům, mezi kroky čekej aspoň 10 s): odmítni
  cookies, hledej obec slovensky, zkontroluj okres. Číslo domu je v poli ulice za lomítkem (`-, -/68` = dům 68). Otevři nejdřív
  **„Prehľad sčítacieho obvodu“** (seznam domů a majitelů) a podle něj jdi rovnou na hárek. Hárek má **dvě strany**, na druhé
  je pokračování a dočasně nepřítomní. Přiblíž tlačítkem **+**, snímek obrazovky → `vyrez.py`. Zdroj: „Sčítanie ľudu 1930,
  Slovenský národný archív, škatuľa X, hárok Y“ s odkazem na hárek. Podle jména se tu nehledá.
- **1869 hledej přes katalog, ne přes stránku sbírky:** ta jmenuje jen archivy Bytča, Banská Bystrica a Nitra, katalog má
  i další župy („Népszámlálás, Zemplén (megye) 1869“, obce maďarsky). Tabulka filmů má víc stránek po 100 řádcích. Arch
  jsou dva snímky: obálka s číslem domu a uvnitř osoby. Obec ověř na obálce, popisky bývají špatně.
- **Maďarský archiv (1715, 1720, 1828):** hledej starým maďarským názvem obce i příjmením. Přepis z roku 1828 dělal
  stroj, jméno vždy přečti na snímku. Snímky jen v prohlížeči.
- **Hungaricana** skriptům vrací 403, čti v prohlížeči. Slovenský název obce nenajde nic, piš maďarský.

## Pastýři, ovčáci a čeleď: rodina, která se stěhuje
Pastýř, ovčák (*juhász, opilio*), panský sluha, myslivec nebo mlynář měnil vsi po pár letech, takže další dítě „zmizí“. Jejich
cestu určoval **zaměstnavatel**, a ten je dohledatelný:
1. **Tabulka stop:** každá událost domácnosti s datem, vsí, dvorem (*puszta, major*) a kmotry. Mezera mezi dvěma dětmi
   ti řekne, které roky hledat jinde.
2. **Komu ves patřila:** Fényes Elek (1851) a Vályi András (1796–99) na `arcanum.com` → Országleírások, zdarma, obce podle
   maďarského názvu. U Fényese je majitel na konci hesla: „**F. u.** h. Eszterházy“ (*földesura*, zde u Čadce). Pro
   dobu kolem 1770 ukáže urbář na Hungaricaně všechny majitele vsi.
3. **Co ještě pán vlastnil:** jeho příjmení maďarským pravopisem dej do hledání urbáře,
   `archives.hungaricana.hu/hu/urberi/search/results/?query=ORDÓDY` (v prohlížeči). Vypíše všechny vsi rodu i se stolicí a větví,
   u Ordódyů 35. Vybírej jen vsi téže osoby nebo větve. Velké rody (Eszterházy, Pálffy) mají vsí stovky: zužuj stolicí.
4. **Fary těch vsí** přes genedict seřaď podle vzdálenosti a čti v nich **jen roky z mezery**. Bez indexu to znamená
   listovat, proto začni nejkratší mezerou a nejbližší vsí.
5. **Ukazatele cestou:** kmotři stejného řemesla (pastýřské rodiny se braly mezi sebou), rodiště v soupisu 1869, knihy jiného
   vyznání.
Shoda příjmení a řemesla na dvoře téhož pána je pořád `prob`. `doc` až s rodným příjmením matky nebo jiným druhým znakem.

## Zákon a žádosti
**Matriční úřad** (zákon 154/1994 Z. z.):
- Kniha jde do štátneho archívu až **100 let od posledního zápisu**, a to u narození, sňatků i úmrtí (§ 5).
- Do té doby výpis dostane jen osoba, které se zápis týká, a **rodina**: manžel, rodiče, děti, vnuci, pravnuci,
  prapravnuci, sourozenci a jejich děti. Bez ohledu na stáří zápisu. Jiná blízká osoba, jen prokáže-li oprávněný zájem.
  Za ně může jednat zástupce s **úředně ověřenou** plnou mocí (§ 18).
- Tytéž osoby smějí do knihy **nahlédnout před matrikářem a dělat si poznámky**. Doporuč to: *doslovný výpis* s okrajovými
  poznámkami vydává úřad jen orgánům veřejné moci, takže nahlédnutí je jediná cesta k nim.
- Z knih uložených v archivu píše úřední výpis matriční úřad v sídle archivu (§ 33). Pro rodokmen stačí kopie z archivu.
- Z Česka: písemně přímo matričnímu úřadu s doklady příbuzenství, nebo přes slovenské velvyslanectví *(neověřeno: postup, poplatek a doba,
  ať se uživatel zeptá předem)*.

**Štátny archív** (zákon 395/2002 Z. z., § 12–13): osobní údaje v matrikách jsou přístupné 90 let od zápisu. Dřív jen
s ověřeným souhlasem osoby, po její smrti blízké osoby, nebo pro historický a vědecký výzkum s čestným prohlášením. Vlastní foťák
jen se souhlasem archivu a pramen se musí citovat, jinak hrozí omezení přístupu až na 10 let.

Žádosti piš slovensky a drž je v `data/archivni_dotazy.md`. Odesílá uživatel.

## Uherské civilní matriky (od 1. 10. 1895, maďarsky)
Stát zapisoval sám, církevní knihy pokračují. Ptej se na obě: civilní zápis uvádí věk, rodiště a bydliště rodičů. Online nejsou,
předlohu dostaneš z úřadu nebo od rodiny. Nadpisy církevních knih: *Kereszteltek* (pokřtění), *Házasultak* (oddaní), *Halottak anyakönyve*.

**Narození 1895–1906** je souvislý text s doplňovanými místy, v tomhle pořadí: číslo a datum zápisu (*kelt*) → kdo oznámil
(*megjelent … bejelentette*) → otec (*atya*: jméno, víra, *állása / foglalkozása* povolání, *lakóhelye* bydliště, *születéshelye*
rodiště, *életkora* věk) → matka (*anya*) totéž → místo a čas narození → pohlaví, víra a jméno dítěte → *Megjegyzés* poznámky →
podpisy. **Od 1907** tabulka: *Folyó szám* číslo · *A bejegyzés ideje* zapsáno · *A születés ideje* narozeno ·
*A gyermek utóneve, neme, vallása* dítě · *A szülők neve, állása, lakhelye, vallása, életkora* rodiče · *Utólagos bejegyzések* pozdější
záznamy.
**Oddací:** *vőlegény* ženich, *menyasszony* nevěsta, *tanúk* svědci; u obou rodiště, věk a rodiče. **Úmrtní:** *az elhalt*
zemřelý, *házastársának neve* manžel(ka), *szüleinek neve* rodiče, *a halál oka* příčina.

- Datum i hodina bývají slovy: *ezernyolczszázkilenczvenhat* = 1896. **Háromnegyed tizenkettő je 11.45**, ne 12.45
  (tři čtvrtě na dvanáct, jako česky).
- Starý pravopis: *cz* místo *c* (kilencz), *th* v *katholikus*.
- Na okraji hledej *Utólagos bejegyzés*: pozdější sňatek, legitimaci, změnu jména.

## Slovníček (maďarsky → česky)
Latina je v `matriky.md`. Tady jen to, co se v matrikách a soupisech opakuje.

| Oblast | Výrazy |
|---|---|
| rodina | *apa, atya* otec · *anya* matka · *szülők* rodiče · *fia* syn · *leánya* dcera · *férje* manžel · *neje, felesége* manželka · *testvér* sourozenec · *nagyapa, nagyanya* děd, bába · *unoka* vnuk · *após, anyós* tchán, tchyně · *vő* zeť · *meny* snacha · *mostoha-* nevlastní · *keresztapa, keresztanya* kmotr, kmotra · *ikrek* dvojčata · *árva* sirotek |
| stav | *nőtlen* svobodný · *hajadon* svobodná · *nős* ženatý · *férjes* vdaná · *özvegy (özv.)* vdovec, vdova · *elvált* rozvedený · *törvényes, törvénytelen* manželský, nemanželský · *néhai (néh.)* nebožtík · *szül.* rozená · *id., ifj.* starší, mladší |
| řemeslo | *földműves* rolník · *gazda* hospodář · *napszámos* nádeník · *béres* čeledín · *cseléd, szolga* služebný, sluha · *juhász* ovčák · *pásztor* pastýř · *kanász* pasák vepřů · *kovács* kovář · *ács* tesař · *asztalos* truhlář · *kőműves* zedník · *molnár* mlynář · *takács* tkadlec · *szabó* krejčí · *csizmadia, cipész* švec · *kádár, bodnár* bednář · *bognár, kerékgyártó* kolář · *kocsmáros* hostinský · *bába* porodní bába · *lelkész* farář · *jegyző* notář obce |
| příčina smrti | *tüdővész, gümőkór* tuberkulóza · *sorvadás* chřadnutí, často tuberkulóza · *tüdőgyulladás, tüdőlob* zápal plic · *himlő* neštovice · *kanyaró* spalničky · *vörheny* spála · *torokgyík* záškrt · *szamárköhögés* černý kašel · *hagymáz* tyfus · *vérhas* úplavice · *vízkór* vodnatelnost · *szélütés* mrtvice · *gyermekágyi láz* horečka omladnic · *görcsök* křeče · *aggkór, öregség* sešlost věkem |
| víra | *r. kath.* římskokatolík · *g. kath., görög kath.* řeckokatolík · *görögkeleti* pravoslavný · *ág. h. ev.* evangelík a. v. · *ev. ref., helv. h.* reformovaný · *izr.* izraelita |
| čas | *hó* měsíc · *nap* den · *délelőtt, délután* dopoledne, odpoledne · *január, február, március, április, május, június, július, augusztus, szeptember, október, november, december* |
| čísla | *egy* 1 · *kettő* 2 · *három* 3 · *négy* 4 · *öt* 5 · *hat* 6 · *hét* 7 · *nyolc* 8 · *kilenc* 9 · *tíz* 10 · *tizen-* 11–19 · *húsz, huszon-* 20, 21–29 · *harminc* 30 · *negyven* 40 · *ötven* 50 · *száz* 100 · *ezer* 1000; řadové *első* 1. · *második* 2. · *harmadik* 3. … |

**Staré názvy měsíců** (hlavně 1830–1850): *Boldogasszony hava* leden · *Böjtelő* únor · *Böjtmás* březen · *Szent György* duben ·
*Pünkösd* květen · *Szent Iván* červen · *Szent Jakab* červenec · *Kisasszony* srpen · *Szent Mihály* září · ***Mindszent* říjen**
(ne listopad) · *Szent András* listopad · *Karácsony* prosinec. Ověř podle pořadí měsíců na straně.

## Jména a pravopis
- **Příjmení stojí první:** *Kovács János* = Ján Kováč. *Kovács Jánosné* = manželka Jána Kováče; celé *Kovács Jánosné Horváth
  Anna* = Anna, rozená Horváthová.
- **Pravopis v indexech:** cs = č · s = š · sz = s · zs = ž · cz = c nebo č · ly = ľ · ny = ň · gy = ď · ty = ť · w = v.
  Šimko hledej i jako Simko, Sokol jako Szokol, Ďurica jako Gyurica. Koncovka *-ová* v latině a maďarštině není.
- **Do `osoby.py`** piš slovenský tvar, jak ho užívala rodina, a tvar ze zápisu nech v přepisu.

| Slovensky | Maďarsky | Latinsky | | Slovensky | Maďarsky | Latinsky |
|---|---|---|---|---|---|---|
| Ján | János | Joannes | | Vojtech | Béla, Adalbert | Adalbertus |
| Juraj, Ďuro | György | Georgius | | Vavrinec | Lőrinc | Laurentius |
| Štefan | István | Stephanus | | Ľudovít | Lajos | Ludovicus |
| Ondrej | András | Andreas | | Mikuláš | Miklós | Nicolaus |
| Jozef | József | Josephus | | Gregor | Gergely | Gregorius |
| Michal | Mihály | Michael | | Blažej | Balázs | Blasius |
| Pavol | Pál | Paulus | | Valentín | Bálint | Valentinus |
| Imrich | Imre | Emericus | | Alžbeta | Erzsébet | Elisabetha |
| Ladislav | László | Ladislaus | | Katarína | Katalin | Catharina |
| Matej | Mátyás | Matthias | | Zuzana | Zsuzsanna | Susanna |
| Matúš | Máté | Matthaeus | | Helena | Ilona | Helena |
| František | Ferenc | Franciscus | | Barbora | Borbála | Barbara |
| Tomáš | Tamás | Thomas | | Žofia | Zsófia | Sophia |
| Jakub | Jakab | Jacobus | | Margita | Margit | Margaretha |

- **Přezdívka vedle příjmení** (*alias, vulgo, aliter, dictus*, na Kysucích a Oravě běžně) drží na domě po generace
  a rozliší jmenovce. Hledej obojí. Tvar „<jméno>ovie“, „<jméno>ových“ znamená „z domu toho jména“.
- **Úřední změna příjmení** (pomaďarštění, hlavně konec 19. století): tištěný seznam *Századunk névváltoztatásai* 1800–1893
  je zdarma na `real-eod.mtak.hu/4987`. Původní tvar bývá i na okraji křestního zápisu.

## Postavení: *zsellér* není podruh
| Latinsky | Maďarsky | Slovensky | Kdo to byl |
|---|---|---|---|
| *colonus* | *telkes jobbágy* | sedliak | poddaný s usedlostí, aspoň osminou |
| *inquilinus* | *zsellér* | želiar | méně než osmina, často **vlastní dům** (v Čechách je *inquilinus* podruh) |
| *subinquilinus* | *házatlan zsellér* | podželiar | bez domu, bydlel u jiných |
| *nobilis* | *nemes* | zeman | šlechtic, i chudý jako jeho sousedé; *armalista* měl jen erbovní list |
| *libertinus* | *szabados* | slobodník | osobně volný, nešlechtic |

*Honestus, providus, laboriosus* jsou zdvořilosti, ne stav. *Vármegye, comitatus* je stolice (župa).

## Pasti
- **Čísla domů:** od ~1770–1785, spolehlivě až kolem 1850, a vsi se víckrát přečíslovaly. Shodu čísla přes generaci ověř
  řemeslem nebo jménem manželky. Kde fara čísla psala, je dům + řemeslo nejrychlejší spojka mezi generacemi.
- **Vyznání:** evangelíci jsou před tolerancí (1781) často v katolických knihách. **Řeckokatolíky** po zrušení církve
  (1950–1968) hledej u pravoslavných, starší zápisy téže rodiny v řeckokatolických knihách.
- **Stejnojmenné vsi:** podívej se na okres i stolici. Tatáž ves měla slovenský, maďarský a někdy německý název.
- **Vdova, nebo manželka?** *consors* a *vidua* písaři pletli. Rozhodne datum úmrtí muže.
- **Latinské sňatky 18. století** bývají psané větou, ne v tabulce. Hledej podtržené jméno ženicha.
- **Kniha je uherská, archiv slovenský:** maďarské lhůty (`metodika.md`) platí jen pro dnešní Maďarsko.

## Hroby, vojáci, vystěhovalci
**Hroby** jsou u let 1900–1990 často jediný pramen online. Datum **1. 1.** bývá zástupné za neznámý den. Osoba známá
jen z hrobu je `prob`, u faktu uveď zdroj „(podle hrobu, cintoriny.sk)“, web pak ukáže „Z náhrobku“.
- `tools/cintoriny.py` (cintoriny.sk, i pár českých hřbitovů): `hledat --prijmeni Kováč --obec Nitra`, ženy i přes
  `--rodne`. `hrob <hřbitov:hrob>` ukáže všechny, kdo v něm leží. Hledá od začátku slova bez diakritiky.
- `tools/pohrebiska.py` (pohrebiska.sk, pohrebiskasr.sk): jiné obce, hlavně Kysuce, Žilinsko, Turiec, Pohroní a východ.
  `hrbitovy CA` vypíše, co mají z okresu, `hledat --prijmeni Kováč --okres CA` je projde. Piš s diakritikou. Hřbitov,
  který nástroj ohlásí jako prázdný, neber jako prohledaný.
- `virtualnycintorin.sk` mívá i menší vsi, ale karty hrobů robotům zakazuje a po pár dotazech blokuje. Ať hledá uživatel.
- Košice: `gisplan.kosice.sk`.

**Vojáci**
- Padlí 1914–1918: `vhu.dynamit.sk/search?q=<jméno nebo obec>`. Zadáš-li obec, vypíše její muže s rokem narození, plukem
  a datem úmrtí. Kniha není úplná. Maďarský archiv má vlastní databázi ztrát (`adatbazisokonline.mnl.gov.hu`).
- Kmenové listy *(neověřeno, zeptej se archivu)*: mužstvo ročníků do 1910 VÚA Praha, z ročníků 1887–1900 málo; 1911–1920
  VHA Bratislava; mladší Trnava. Chtějí doklad příbuzenství.

**Vystěhovalci:** lodní seznamy Ellis Island a sčítání USA na FamilySearch. Jméno je psané, jak ho slyšel úředník, proto rozhoduje obec,
věk a ke komu jel. Do ověření `prob`. Sčítání USA 1910 uvádí rok příjezdu a počet dětí.

**Seznamy ŠtB (ÚPN):** shoda jména bez data narození nic neznamená. Do dat, na web ani do knihy nepatří.

## Odkud to je
Zákony čtené přímo na slov-lex.sk. Část postupů a tabulka jmen vycházejí z forku
[borisbosiak/rodokmen-skill](https://github.com/borisbosiak/rodokmen-skill) (MIT), který má i samostatný postup na **historii domu na
Slovensku** (katastr, parcely, staré mapy). Zkušenosti přidali uživatelé původního skillu, viz `CHANGELOG.md` 1.11.0.
