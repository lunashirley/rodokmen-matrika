# Pomocníci (subagenti) – zadání, limity, ověření

Čti před každým kolem s pomocníky. Krátká pravidla zůstávají v SKILL.md → Pomocníci; víc sezení najednou: `provoz.md`.

Na velké kolo (např. „projdi 5 svazků a najdi všechny Nováky“) můžeš pustit 2–4 pomocníky paralelně, každého na
jinou větev nebo archiv (jedno kolo ≈ 15–25 nových předků). Stojí hodně kreditů – před velkým kolem řekni uživateli,
co plánuješ a proč, a nech si to schválit. **Spouštěj je na levnějším modelu** (Agent s `model: "sonnet"`):
hledání a první čtení zvládnou, ověření na snímku a zápis do dat děláš ty. Řekni to uživateli, ať ví, proč kredity
tolik neubývají.
- Přesné zadání: svazek, snímky, koho hledat, formát výsledku (klíč, snímek, souřadnice zápisu, přepis), technické
  pasti z `reference/matriky.md` a pravidla brzdy (síť jen přes `tools/slusne.py`, při hlášce „zastavený“ skončit
  a ohlásit). Ať u každého prošlého snímku napíše, co na něm skutečně přečetl (rok, první jméno), a zmíní i zjevně
  související výskyty. Rejstřík ať čte po sloupcích (`mapa_knihy.py … --sloupce`, `reference/matriky.md` → Čtení
  písma) – jeho „v rejstříku není“ bez toho neber jako výsledek.
- **Nejvýš 9 snímků (dvojstran) na pomocníka.** Pomocník s ~20 dvojstranami v půlce ztratil přístup ke snímkům
  a polovinu tiše přeskočil. Co nestihne, ať označí „nedočteno“, ne prolistuje. Důkaz čtení ať píše do
  `pracovni/pom_<větev>/prubeh.txt`, řádek na snímek: `první – poslední datum | první přečtené jméno | přečteno celé /
  duplicitní snímek / nedočteno`. Snímek bez řádku se nepočítá jako prošlý.
- Pomocník píše jen do `pracovni/pom_<větev>/`, **do `data/` nikdy**. Zapisuješ ty; výstupy nemaž, dokud nejsou vytěžené.
- **Záporný výsledek pomocníka („prošel jsem snímky 20–60, není tam“) není hotový výsledek** – chybné „není“ schová
  předka natrvalo. Přijmi ho jen s dokladem: u každého snímku první a poslední jméno a rozsah dat, čtené ve zvětšení
  (celá strana zmenšená na obrazovku nestačí); navazující úseky ať se o snímek překrývají. U úseku, na kterém něco stojí,
  chtěj výpis všech zápisů (datum, otec, matka, dítě) a porovnej počet s ročním součtem faráře („Summa“), když ho kniha má. Do zadání mu napiš strukturu
  pramene (co je v kterém sloupci, jestli je rejstřík jen zemřelých, nebo společný). V deníku rozliš úsek prošlý
  **s dokladem** a jen **orientačně** – „už prošlé, znovu nehledat“ platí jen pro první. Čtení knihy bez rejstříku
  (hledání naslepo) dej silnějšímu modelu, ne levnějšímu.
- **Čtení bez nápovědy:** názvy výřezů prozrazují jméno. Kdo má číst nezávisle, dostane obrázky z `naslepo.py`
  (`kontroly.md`).
- **Jejich čtení vždy ověř sám na snímku** (`python3 -I tools/overit.py <snímek> x0,y0,x1,y1 pracovni/over`, zlomky
  0–1, rozdělí zápis na dvě čitelné poloviny), než ho zapíšeš jako `doc`. Uživateli to vysvětli správně: je to stejný
  model, jde o princip čtyř očí – pomocník nemá kontext (dvě rodiny stejného jména ve vsi).
- **Celý rejstřík klíčové knihy:** když se k jedné knize (třeba úmrtní knize farnosti) vracíš pořád, nech pomocníky
  sepsat úplný rejstřík ze snímků, které čteš (jen ARON a Porta fontium, jeden snímek po druhém přes brzdu, po částech
  a se souhlasem uživatele; ostatní archivy to nedovolují) (`pracovni/pom_<kniha>_rejstrik/`: místo, dům, datum,
  jméno, stav, věk, poznámka). Další otázky pak hledají v rejstříku, ne ve snímcích. Vybíral-li pomocník jen část
  (třeba dospělé nad 30 let), napiš filtr na začátek souboru; počty z takového rejstříku jsou jen minimum.
- Na špatně čitelné knihy (kurent 1. poloviny 19. století, vybledlé snímky) pomocníky nepouštěj, nebo jim dej přesný
  snímek; ARON a Porta fontium zvládají dobře. Prohlížeč pomocníkům nedávej, čteš v něm jen ty
  (SKILL.md, Šetrně k archivům).
