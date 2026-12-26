<h1 align="center">Rodokmen Matrika</h1>

<p align="center"><b>Rodokmen z českých a slovenských matrik, rodinný web a tištěná kniha.</b><br>
Vy znáte rodinu, Claude čte matriky. Skill pro Claude Code, připravený i pro Antigravity a Codex.</p>

<p align="center">
  <a href="https://github.com/lunashirley/rodokmen-matrika/releases/latest"><img src="https://img.shields.io/github/v/release/lunashirley/rodokmen-matrika?label=verze" alt="Nejnovější verze"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/lunashirley/rodokmen-matrika?label=licence" alt="Licence MIT"></a>
  <img src="https://img.shields.io/badge/Claude_Code-skill-4A0404" alt="Skill pro Claude Code">
  <a href="#jak-začít"><img src="https://img.shields.io/badge/Antigravity_%C2%B7_Codex-zat%C3%ADm_nevyzkou%C5%A1eno-6b6b6b" alt="Antigravity a Codex: zatím nevyzkoušeno"></a>
</p>

<p align="center">
  <a href="#jak-začít"><b>Jak začít</b></a> ·
  <a href="#každý-údaj-vede-k-zápisu-v-matrice">Zápisy</a> ·
  <a href="#web-pro-rodinu">Web</a> ·
  <a href="#předci-z-čech-moravy-a-slezska">Česko</a> ·
  <a href="#předci-ze-slovenska">Slovensko</a> ·
  <a href="#staré-fotky">Fotky</a> ·
  <a href="#kniha-k-tisku">Kniha</a> ·
  <a href="#soukromí">Soukromí</a> ·
  <a href="docs/co-je-jinak.md">Co je jinak</a> ·
  <a href="CHANGELOG.md">Změny</a>
</p>

<p align="center">
  <img src="docs/matrika/banner.jpg" width="880" alt="Vějíř předků na rodinném webu, stránka osoby na telefonu a otevřená tištěná kniha na kapitole rodu Novákových">
</p>

Vyprávíte Claudovi, co o rodině víte. On prochází digitalizované archivy, čte kurent, latinu i maďarské zápisy ze Slovenska a ke každému předkovi
uloží výřez původního zápisu s přepisem a překladem. Z toho pak postaví web, kterým si rodina může procházet, a knihu,
kterou vytisknete třeba babičce. Genealogii ani programování umět nemusíte.

Vychází ze skillu [**Rodokmen** Jindřicha Šaršona](https://github.com/sarsonj/rodokmen-skill), [víc o původu](#původ).

*Na snímcích a videích je vymyšlená rodina Novákových. Je součástí skillu, můžete si ji sami pustit.*

*In English: a Claude Code skill that builds a family tree from Czech and Slovak parish registers and turns it into a private
family website and a printed family book. It speaks Czech (and Slovak in conversation) and knows the archives of both countries,
including Hungarian-language records from before 1918. Setup for Google Antigravity
and OpenAI Codex is included but not yet tested in either app. A fork of
[sarsonj/rodokmen-skill](https://github.com/sarsonj/rodokmen-skill) (MIT).*

## Každý údaj vede k zápisu v matrice

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/matrika/still-zapis.webp">
    <source type="image/avif" srcset="docs/matrika/film-zapis.avif">
    <img src="docs/matrika/film-zapis.webp" width="880" alt="Video: klik na otce, dědečka, číslo domu a kmotry v překladu křestního zápisu ukáže stejné místo na snímku matriky">
  </picture>
</p>

Kliknete na slovo v překladu a web ukáže, kde přesně stojí v matrice. Kousek rukopisu vidíte i v seznamu zápisů, ještě
než zápis otevřete. U každého předka je vidět, co je doložené, co
pravděpodobné a co se v rodině jen vypráví. Za doloženého platí předek, až když Claude zápis sám přečte a najde dva
nezávislé znaky, že je to opravdu váš člověk (rodiče, dům, manželka, přesné datum).

## Web pro rodinu

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/matrika/still-web.webp">
    <source type="image/avif" srcset="docs/matrika/film-web.avif">
    <img src="docs/matrika/film-web.webp" width="880" alt="Video: návštěvník si vybere, že je Petr, ve vějíři předků klikne na pradědečka Jana Nováka, uvidí kousek jeho křestního zápisu a nakonec najde Dvořákovy, i když do hledání napíše dvrak">
  </picture>
</p>

Každý si nejdřív vybere, kdo je, a web mu pak píše „tvůj pradědeček“. Najde tu vějíř předků, příběhy rodů, vzpomínky
a stránku každého člověka i obce, česky, slovensky a anglicky. Příjmení najde i s překlepem, a když se vrátí za týden, web mu řekne,
co od té doby přibylo.

U lidí, které ještě někdo pamatuje, se web sám zeptá na vzpomínku. Tlačítkem **Doplnit** ji příbuzní pošlou, stejně jako
opravu nebo fotku, a Claude ji zapracuje.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/matrika/still-mapa.webp">
    <source type="image/avif" srcset="docs/matrika/film-mapa.avif">
    <img src="docs/matrika/film-mapa.webp" width="880" alt="Video: mapa obcí se přehrává od roku 1650 do roku 2000 a ukazuje, kde předkové v které době žili, a pak se přiblíží k obloukům mezi obcemi, kam se ženili a vdávali">
  </picture>
</p>

Mapa přehraje 350 let rodiny: kdo kde žil, odkud přišla nevěsta a kdy se rod přestěhoval.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/matrika/still-dum.webp">
    <source type="image/avif" srcset="docs/matrika/film-dum.avif">
    <img src="docs/matrika/film-dum.webp" width="880" alt="Video: posuvník přejíždí mezi mapou z 19. století a dnešním leteckým snímkem místa, kde stála kovárna Nováků">
  </picture>
</p>

U domů posunete čáru mezi mapou z 19. století a dnešním leteckým snímkem.

| Příběhy rodů | Doby a události |
|---|---|
| ![Příběhy rodů s výřezy starých map](docs/matrika/pribehy.webp) | ![Doby, kterými rodina prošla](docs/matrika/doby.webp) |

<p align="center">
  <img src="docs/matrika/mobil.webp" width="250" alt="Stránka pradědečka Jana Nováka na telefonu, nahoře kousek jeho křestního zápisu">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/matrika/mobil-strom.webp" width="250" alt="Strom předků na telefonu jako žebřík">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/matrika/mobil-mapa.webp" width="250" alt="Mapa obcí na telefonu">
</p>

## Předci z Čech, Moravy a Slezska

Matriky jsou zdarma online u osmi archivů a každý má jiný portál i jiná pravidla. Claude je zná všechny:

- **Od obce k archivu.** Podle obce najde faru, archiv a správnou knihu. Narození bývají online starší než 100 let, sňatky
  a úmrtí než 75 let.
- **Šetrně ke každému archivu.** Východní a západní Čechy čte rovnou svými nástroji. Praha, střední, jižní a severní Čechy, Morava
  a Slezsko chtějí prohlížeč, a tam se vás nejdřív zeptá.
- **Kurent, latina a němčina.** Každý zápis přepíše a přeloží. Nejisté čtení označí otazníkem, místo aby si ho domyslel.
- **Kde matriky končí.** Gruntovní knihy, soupis poddaných z roku 1651 a berní rula z roku 1654. U selských rodů se tak dá dojít
  zhruba k roku 1650.
- **Když předek zmizí.** Vídeň, vojna, vystěhování do Ameriky nebo nemanželské dítě: na každou z těch situací má postup, kde
  hledat dál.
- **Mladší zápisy.** Řekne, na který matriční úřad napsat a kdo má na výpis nárok.

## Předci ze Slovenska

Do roku 1918 to byly Uhry: zápisy jsou latinsky a maďarsky, platí jiný zákon a archivy snímky matrik na web nedávají.
Claude proto postupuje jinak než v Česku:

- **Od obce k faře.** Zjistí, která fara vaši ves zapisovala, jak se ves jmenovala maďarsky a které roky se dochovaly. Matriky
  zhruba do roku 1895 pak čte na FamilySearch (účet je zdarma, přihlásíte se sami).
- **Mezera mezi matrikami a pamětí rodiny.** Sčítání lidu 1930 ukáže celou domácnost s daty narození, hroby na slovenských
  hřbitovech doplní zbytek.
- **Kde matriky končí.** Soupisy hospodářů z let 1715, 1720, 1767 a 1828, zdarma online.
- **Rodina, která se stěhovala.** Pastýř nebo čeledín měnil vsi podle svého pána. Claude zjistí, komu ves patřila, najde
  jeho další vsi a projde jejich fary.
- **Žádost na úřad.** Řekne, kdo má ze zákona na výpis nárok, a připraví ji slovensky.

Mluvte na něj klidně slovensky. Slovensky umí i web pro rodinu a tištěná kniha.

## Staré fotky

| Před | Po |
|---|---|
| ![Matka se synem na poškrábané ferotypii z 19. století](docs/matrika/foto-pred.webp) | ![Stejná fotografie po obnově: většina škrábanců zmizela, pihy, knoflíky i vzor šálu zůstaly](docs/matrika/foto-po.webp) |

Řeknete „obnov tu fotku“ a Claude ji srovná, zbaví prachu a škrábanců a oživí vybledlý tón. Bez generativní AI, takže
nikomu nepřikreslí tvář, kterou neměl. Škrábanec pozná podle toho, že nemá hnědý nádech staré fotky, a doplní ho
z nejbližšího okolí. Očí a úst se čištění nedotkne, proto matce čárka u oka zůstala. Výsledek nejdřív uvidíte vedle
originálu a uloží se, až když ho schválíte.

*Skutečná fotka, skutečný výsledek nástroje: [Matka a dítě](https://commons.wikimedia.org/wiki/File:Mother_and_child,_ca._1856-1900._%284732550440%29.jpg),
Fylkesarkivet i Sogn og Fjordane, bez známých autorských omezení. Obě strany mají stejný výřez.*

## Kniha k tisku

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/matrika/still-kniha.webp">
    <source type="image/avif" srcset="docs/matrika/film-kniha.avif">
    <img src="docs/matrika/film-kniha.webp" width="880" alt="Video: listování knihou Odkud pocházíme od obálky přes prarodiče, vějíř předků a kapitoly rodů po mapu kraje a otázky pro rodinu">
  </picture>
</p>

Pro příbuzné, kteří web neotevřou, a jako dárek. Vypráví o rodičích a prarodičích, kapitolu rodu otevírá stará mapa
jeho obce a poslední část patří čtenáři: otázky pro rodinu a stránky na jeho vlastní příběh. Otázky Claude skládá
z dat, takže sedí na konkrétní lidi:

> *V srpnu 1968 přijela vojska Varšavské smlouvy. Babička Anna Šimková tehdy měla 38 let. Kde byla 21. srpna
> a co si z toho dne pamatovala?*

Pro každého čtenáře může být kniha jiná, třeba pro vás a pro vašeho otce. Před tiskem vypíše, co jí chybí, například
které fotky. Sestaví se u vás v počítači a nikam se nenahrává. Vzniknou dvě PDF: jedno ke čtení a na domácí tiskárnu,
druhé se spadávkou, které můžete rovnou poslat do tiskárny (třeba [Expresta](https://www.expresta.cz/krouzkova-vazba-kovova)
tiskne a váže už od jednoho kusu). Co tam zadat, vám Claude řekne.

## Jak začít

1. Nainstalujte skill v Claude Code a restartujte ho:
   ```
   /plugin marketplace add lunashirley/rodokmen-matrika
   /plugin install rodokmen@rodokmen-matrika
   ```
2. Napište „chci začít rodokmen“, nebo `/rodokmen`.
3. Řekněte si nejdřív o ukázku. Claude založí rodinu Novákových a pustí její web, takže za pár minut uvidíte, kam to
   vede. Pak začnete se svou rodinou.

<details>
<summary><b>Ruční instalace a aktualizace</b></summary>

**Ručně:** stáhněte repozitář (**Code → Download ZIP**) a složku `skills/rodokmen` zkopírujte do `~/.claude/skills/`
(Windows `C:\Users\<jméno>\.claude\skills\`). Máte-li nainstalovaný i původní skill, jeden z nich vypněte.

**Aktualizace:** u pluginu `claude plugin marketplace update rodokmen-matrika` a
`claude plugin update rodokmen@rodokmen-matrika`, ručně stáhněte novou verzi a složku nahraďte. Pak Claude Code
restartujte. Claude na začátku práce sám řekne, když vyjde nová verze, a rozpracovaný projekt nabídne aktualizovat;
data i vlastní úpravy zůstanou.

</details>

<details>
<summary><b>Antigravity a aplikace ChatGPT (zatím nevyzkoušené)</b></summary>

Skill je psaný pro Claude Code a tam funguje nejlépe. Podle dokumentace ho umí načíst i Google Antigravity a OpenAI
Codex, který je také v počítačové aplikaci ChatGPT. **Přímo v těchto programech ho ale zatím nikdo nevyzkoušel.**
Zkusíte-li to, napište prosím do [issues](https://github.com/lunashirley/rodokmen-matrika/issues), jak to dopadlo.

1. Stáhněte repozitář (**Code → Download ZIP**) a složku `skills/rodokmen` zkopírujte do `~/.agents/skills/`
   (Windows `C:\Users\<jméno>\.agents\skills\`). Pak program restartujte. Nenajde-li skill starší
   verze Antigravity, aktualizujte ji, nebo složku dejte do `~/.gemini/config/skills/`.
2. Napište „chci začít rodokmen“. Až projekt vznikne, otevřete v programu jeho složku a potvrďte, že jí věříte.
   V Codexu navíc schvalte hlídač sítě: příkaz `/hooks`, v aplikaci Settings → Hooks.

Bez druhého kroku hlídač neběží a archiv by vás mohl kvůli rychlým dotazům zablokovat. Skill si to proto na začátku
každé konverzace ověří a s vypnutým hlídačem na archivy nejde.

Co čekat:
- Hlídač sítě je otestovaný jen podle dokumentace obou programů, ne v nich samotných.
- Matriky ZA Opava a Prahy (AHMP) čte Claude přes Claude in Chrome. Jinde musíte snímky obrazovky posílat vy.
- Jak ostatní modely čtou staré písmo, nikdo nezměřil. První zápisy pečlivě zkontrolujte.
- Gemini CLI podporované není, Google v něm v červnu 2026 zrušil přihlášení osobním účtem. Nestačí ani obyčejný chat
  v prohlížeči: skill potřebuje soubory a programy ve vašem počítači.

</details>

**Aktuální verze: 1.12.1 (26. 12. 2026).** Opravy z původního skillu jsou převzaté po verzi 0.12.5 včetně. Změny
po verzích jsou v [CHANGELOG.md](CHANGELOG.md).

## Jak to probíhá
| Fáze | Co děláte vy | Co dělá Claude |
|---|---|---|
| 0. Příprava | potvrdíte instalaci programů | založí projekt |
| 1. Rozhovor | vyprávíte, dodáte dokumenty a fotky, zeptáte se příbuzných | zapisuje, čte dokumenty, chystá arch otázek pro příbuzné |
| 2. Matriky | rozhodujete sporná místa | hledá od nejmladších k nejstarším, čte zápisy, dělá výřezy, přepisy a překlady |
| 3. Příběhy a souvislosti | doplníte historky, schválíte texty | píše příběhy rodů, hledá domy, kontext obcí a řemesel |
| 4. Web | díváte se a říkáte, co upravit | staví web a ukazuje náhled u vás v počítači |
| 5. Zveřejnění | založíte účet (Cloudflare zdarma), schválíte obsah | nasadí web za rodinnou otázkou |
| 6. Kniha (volitelně) | řeknete, pro koho je | sestaví PDF k tisku u vás v počítači |

Počítejte s několika večery a s placeným tarifem Claude (oddíl [Co budete potřebovat](#co-budete-potřebovat)).
Mladší matriky online nejsou, údaje se žádají na matričním úřadě; Claude řekne, kdy je to potřeba.

## Co budete potřebovat
- **Claude Code** (aplikace pro Mac a Windows nebo příkazová řádka) a placené předplatné Claude. Rodokmen spotřebuje
  dost kreditů: tarif Pro nejspíš stačí jen na vyzkoušení, na celý rodokmen počítejte aspoň s nejnižším tarifem Max.
  Po dokončení můžete předplatné snížit, web i data vám zůstanou.
- **macOS nebo Windows** (Windows 11 s Pythonem z python.org a Git Bashem). Linux by měl fungovat, vyzkoušený není.
- **Python 3, Node.js 22.12 nebo novější, ImageMagick a git.** Nemusíte je instalovat předem: Claude zkontroluje,
  co chybí, a pomůže (na Macu přes [Homebrew](https://brew.sh), na Windows přes winget).
- **Prohlížeč pro Clauda** pro archivy, které stahovací nástroje nepouštějí: doplněk Playwright pro SOA Praha,
  SOA Třeboň, SOA Litoměřice, Národní archiv a MZA Brno, [Claude in Chrome](https://claude.com/chrome) pro ZA Opava a Prahu (AHMP). Instalace Playwrightu: `/plugin install playwright@claude-plugins-official`, pak restart.
- **Pro knihu:** Chrome nebo Edge a `pdftotext` (na Windows je součástí Git for Windows). Na mapy v knize
  a reliéf pod mapou webu Python balíky `numpy` a `Pillow`; Claude je nainstaluje, až je budete chtít.
- Volitelně účet na [Cloudflare](https://www.cloudflare.com) (zdarma), pokud chcete web zveřejnit.
- **Model:** staré písmo čte nejlépe **Claude Opus 5.6**, na pomocníky stačí **Sonnet 5.6**. Pomocníci hledají a čtou
  jako první, hlavní model každý jejich nález ověří na snímku. Se slabším modelem počítejte s víc chybami ve čtení.

Nastavovat nic nemusíte. Co změnit jde (třeba velikost mezipaměti snímků), je v [docs/nastaveni.md](docs/nastaveni.md);
stačí o to říct Claudovi.

## Soukromí
Projekt obsahuje osobní údaje vaší rodiny a ukládá se na vašem počítači. Claude ho ale při práci čte a to, co čte,
se posílá ke zpracování společnosti Anthropic, i údaje o žijících příbuzných. V jiném programu (Codex, Antigravity) je
dostane jeho provozovatel. Web je za rodinnou otázkou a není indexovaný
vyhledávači; bez nastavené otázky ho nástroj nenasadí. Je to ochrana proti náhodným návštěvníkům, ne trezor: kdo zná
odpověď, vidí všechno, co na web dáte. Žijící příbuzní (`ZIJICI`) mají v datech jen jméno, rok narození a vazby, jiná pole `kontrola.py`
odmítne; co dalšího na web půjde, rozhodujete vy. Kniha je soukromý dárek a na web nepatří. Zálohujete-li projekt
na GitHub, použijte **soukromý** repozitář.

## Omezení
- **Je to pomůcka, ne genealog.** AI se plete: špatně přečte jméno nebo splete dva Jany ze stejné vsi. Proto je
  u každého údaje zdroj a sporná místa rozhodujete vy. Kdo potřebuje rodokmen, na který se dá spolehnout, ať se obrátí
  na [Českou](https://www.genealogie.cz) nebo [Moravskou](https://www.mghs.cz) genealogickou a heraldickou společnost.
- Schránka Doplnit a odkaz pro rodinu fungují jen na Cloudflare. Netlify, běžný hosting a vlastní server zvládnou web
  s rodinnou otázkou.
- Staré mapy jsou jen pro Česko (CENIA); u obcí mimo Česko kniha otevře rod bez mapy.
- Na macOS Chrome v sandboxu Claude Code nenastartuje; krok s PDF knihy se pak spouští mimo sandbox
  (`reference/kniha.md`).

## Komunitní sdílení (volitelné)
Spousta lidí čte tytéž matriky. Claude se proto před otevřením knihy podívá do dvou otevřených projektů:
[Mapa matrik](https://github.com/ondrnovy/mapa-matrik) (kde v knize začíná který rok nebo ves, bez jmen) a
[index matrik](https://github.com/pe-pan/matriky-index) (zápisy, které už někdo přečetl). Ušetří to hledání, kredity
i servery archivů. Po prvním kole se vás **jednou** zeptá, jestli může na oplátku sdílet, co sám přečetl:
orientační body a přepisy zápisů starších 100 let (narození) a 75 let (sňatky, úmrtí), s odkazem na snímek. Výřezy,
fotky, údaje od rodiny ani závěry rodokmenu se nesdílí. Účet nepotřebujete (posílá se přes sběrnou schránku Mapy
matrik, máte-li GitHub, tak i pod vaším účtem); když řeknete ne, už se neptá. Podrobnosti: [skills/rodokmen/reference/sdileni.md](skills/rodokmen/reference/sdileni.md).

## Bezpečnost
Skill je text (návod pro Clauda) a skripty v Pythonu a JavaScriptu. Všechno si můžete před instalací prohlédnout tady.
- **Žádný automaticky spouštěný kód.** Plugin nemá hooky ani MCP servery. Skripty spouští Claude, když je potřebuje,
  a Claude Code se vás na ně zeptá. Výjimkou je volitelný **hlídač sítě** (`tools/hlidac_site.py`, hook
  v `.claude/settings.json` projektu): Claude se na něj zeptá při zakládání projektu. Zamítne příkaz nebo čtení
  stránky, které by šly na web archivu mimo brzdu; sám nic nestahuje ani neposílá. Pro Antigravity a Codex se do projektu
  zapíše vždy (`.agents/hooks.json`, `.codex/hooks.json`), spustí ho až váš souhlas v programu.
- **Brzda proti zablokování archivem.** Nástroje mají společný limit pro každý web (`tools/slusne.py`) a po varování
  archivu se zastaví. Projekt má zakázané přímé `curl` a `wget`, stahuje se jen přes brzdu.
- **Kam skripty sahají:** do složky projektu. Mimo ni jen dočasné soubory systému (i mezipaměť dlaždic reliéfu),
  stav brzdy a mezipaměť stažených snímků v `~/.cache` (na Windows v `%LOCALAPPDATA%`), npm při instalaci webu
  a přihlášení nástroje pro nasazení. Mimo projekt nic nemažou ani nepřepisují, kromě nejstarších snímků ve vlastní
  mezipaměti nad limitem.
- **Doporučení:** nechte v Claude Code zapnuté schvalování příkazů, aspoň dokud si nezvyknete, co Claude dělá.
  Skilly a pluginy instalujte jen od lidí, kterým věříte.

<details>
<summary><b>Na které servery skripty chodí</b></summary>

- archivní portály, které to nezakazují (ARON, Porta fontium, v MZA jen hledání knih), indexy (Geneteka, PM Genealogie),
  noviny (ANNO, Kramerius), slovenské hřbitovy (cintoriny.sk, pohrebiska.sk, pohrebiskasr.sk) a OpenStreetMap (Nominatim, souřadnice obcí);
- nově mapové služby: CENIA `gis.cenia.cz` (staré mapy), ČÚZK `ags.cuzk.gov.cz` (letecké snímky), AWS
  `s3.amazonaws.com` (reliéf), Overpass `overpass-api.de` a `overpass.kumi.systems` (řeky a města do knihy);
- `api.github.com` (je nová verze skillu?), při instalaci webu registr npm;
- Cloudflare (a `cloudflare-dns.com` pro kontrolu adresy) nebo Netlify, jen když web sami zveřejníte. Příspěvky
  z Doplnit leží v úložišti vašeho účtu na Cloudflare.

Nikam jinam nic neposílají, ani vaše data, ani poznámky.

</details>

## Původ
Matrika je fork skillu [**Rodokmen** od Jindřicha Šaršona](https://github.com/sarsonj/rodokmen-skill) (licence MIT). On
vymyslel postup, nástroje pro archivy a první verzi webu; bez jeho práce by tahle verze nevznikla. Výzkumné postupy
a základ tištěné knihy pocházejí z forku [rodokmen v2](https://github.com/borisbosiak/rodokmen-skill) (borisbosiak, MIT).
Kdo co napsal, je v [NOTICE](NOTICE).

Fork vyrostl na jednom velkém rodokmenu (230 předků, 92 sezení). Přidal web postavený kolem lidí, příběhů a míst,
knihu, přísnější pravidla pro doložení předka, větší šetrnost k archivům a další prameny. Srovnání obou skillů, přehled
pramenů, dat a nástrojů a to, co jde převzít samostatně, je v [docs/co-je-jinak.md](docs/co-je-jinak.md).

## Co je v repozitáři
| Cesta | Co tam je |
|---|---|
| `skills/rodokmen/SKILL.md` | hlavní návod pro Clauda: fáze práce, pravidla kvality, šetrnost k archivům |
| `skills/rodokmen/reference/` | podrobné návody: čtení matrik, archivy, metodika, data, rodina, velký projekt, příběhy, web, kniha, soukromí |
| `skills/rodokmen/tools/` | nástroje v Pythonu: archivy přes brzdu, výřezy, zápis a kontrola dat, mapa mezer, export webu, GEDCOM, kniha |
| `skills/rodokmen/template/web/` | rodinný web (Astro), brána, nasazení; `RUNBOOK.md` pro Clauda |
| `skills/rodokmen/template/ukazka/` | vymyšlená rodina Novákových, na které jde všechno hned vyzkoušet |
| `tests/` | testy nástrojů, exportu a knihy |

Váš rodokmen žije ve vlastní složce projektu (`data/`, `vyrezy/`, `web/`, `kniha/`), ne v tomto repozitáři.

## Zpětná vazba
Tohle je hobby projekt a rozvíjím ho ve volném čase. Na issues a PR odpovídám, když se k nim dostanu, někdy i za pár
týdnů. Kdo chce cokoli převzít do svého forku, klidně (MIT), jen prosím s uvedením zdroje.

Chyby a nápady k této verzi: [issues tohoto repozitáře](https://github.com/lunashirley/rodokmen-matrika/issues).
Issues jsou veřejné, nepište do nich údaje o žijících lidech. Obecné poznatky o archivech a čtení matrik ocení
i autor původního skillu ([jeho issues](https://github.com/sarsonj/rodokmen-skill/issues)).

## Licence
[MIT](LICENSE): smíte skill volně používat, upravovat a šířit dál, jen zachovejte uvedení autorů. Původní skill
napsal Jindřich Šaršon; jeho README s historií projektu je
[v původním repozitáři](https://github.com/sarsonj/rodokmen-skill/blob/main/README.md).
