# web: runbook

The family site of the rodokmen skill ("Matrika" design). Everything it shows comes from `../data/` through
`npm run data`; site texts are in `src/i18n/`, site settings in `../data/web.json`.

**Private.** The data includes living relatives. It goes online only behind the family login (see "Family login"),
and only when the owner says so. Never add a git remote.

## Run it

From `web/` (Windows, Git Bash or PowerShell):

```bash
npm install          # once, or after package.json changes
npm run data         # refresh the export (writes src/data/site.json, src/generated/, public/img|zdroje)
npm run dev          # http://127.0.0.1:4340, reloads on save
```

In Claude Code: `.claude/launch.json` config `web` starts the dev server on port 4340, config `web-nahled`
serves the last build (`dist/`) on port 4341 (search only works there, see below).

`npm run build` writes the static site to `dist/`; `npm run preview` serves `dist/` on the same port;
`npm run nahled` does data, build and preview in one go. The build ends by writing the search index
(`dist/pagefind/`, a few seconds); `npm run dev` has no index, so its search box says to use the built site. `npm test` checks the relationship engine, the login gate and that every Strom card shows what the person page shows
(same portrait, photos, AI clips, memories). That last check reads `dist/`, so build first:
`npm run data && npm run build && npm test`. Plain Node, no extra packages.

## Where things live

| What | Where |
|---|---|
| Pages (thin, one per language) | `src/pages/` (Czech) and `src/pages/en/` (English, same path segments) |
| Page bodies shared by both languages | `src/views/` |
| Frame: head, header, tab bar, picker | `src/layouts/Base.astro`, `src/components/` |
| UI text | `src/i18n/cs.ts` and `src/i18n/en.ts` (identical keys) |
| Colours, type, spacing, motion | `src/styles/tokens.css` (components use tokens, never raw colours) |
| Shell behaviour (picker, nudge, transitions) | `src/scripts/shell.ts` |
| Person pages (`/osoba/<slug>/`) | `src/views/PersonView.astro` (ancestors), `LivingView.astro` (living: name, birth year, family only), parts in `src/components/person/`, behaviour (record drawer, photos) in `src/scripts/person.ts` |
| Strom (`/strom/`, `?osoba=<slug>`) | `src/views/StromView.astro` (drawn at build time, no JS needed), behaviour in `src/scripts/strom.ts`, geometry, labels and markup shared by both in `src/lib/fan-core.ts`, the page's data slice in `src/lib/fan-data.ts`, styles `src/styles/strom.css` |
| Card under the fan | `src/components/strom/PersonCard.astro`, built once per person as a partial page `/strom/karta/<slug>/` and fetched on re-root; it reuses the person page parts in `src/components/person/` (PersonHead, PersonSummary, LifeList, FamilyBlock, PhotoPrints) |
| Místa (`/mista/`, `?obec=<slug>`) | `src/views/MistaView.astro` (drawn at build time), behaviour in `src/scripts/mista.ts`, projection and markup shared by both in `src/lib/map-core.ts`, the page's data slice and each village's layout (`GEO`: region, label offset) in `src/lib/map-data.ts`, styles `src/styles/mista.css` |
| Relief picture under the map | `public/mista/relief.webp` + `src/lib/relief.json`, made by `tools/build_relief.py` (see below) |
| Village pages (`/misto/<slug>/`) | `src/views/MistoView.astro`; houses and their cadastral crops come from the export's `houses.domy` |
| Doby timeline (`/pribehy/doby/`, `?rok=1866`) | `src/views/DobyView.astro`, behaviour `src/scripts/doby.ts`, lives and ages `src/lib/time-core.ts` (shared), data `src/lib/time-data.ts`, styles `src/styles/doby.css` |
| Era pages (`/doba/<id>/`) and the era set | `src/views/DobaView.astro`; eras and their boundaries `src/lib/eras-core.ts`, texts and events `src/lib/eras.ts` (from `doby.json` and the timeline export), event card `src/components/doby/EventCard.astro` |
| Who is what to whom | `src/lib/relations.ts` + `graph.ts` (from parent and spouse links), words in `src/i18n/relations.ts`; per-viewer texts are built in `src/lib/people.ts` and swapped in by `ftApplyViewer` in `Base.astro` |
| Family memories ("Vzpomínky", high on the person page; also living pages, and a list on the Příběhy hub) | Text in `../data/vzpominky.json` (one entry per memory: who it is about, who told it, when, words, source round); English drafts in `preklady/vzpominky.en.json`; rendered by `src/components/person/Memories.astro`. A new memory goes there, not into the person's note in `osoby.py`; `tools/kontrola.py` checks the file |
| AI-animated photos (person pages only, in "Fotky a dokumenty") | List in `src/data/animace.json` (photo key, clip file, which person pages show it, tool, year, `added` day for Co přibylo, optional note, optional `cover`: a frame of the clip in `public/animace/` shown on the print and in Co přibylo instead of the photo, the lightbox still opens on the photo; the file is not in the git-dated export, so `added` is written by hand); clips in `public/animace/` (re-encoded H.264 about 300 KB: `ffmpeg -i in.mp4 -an -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart out.mp4`); originals and captions in `dokumenty/<datum>_animace/`. **No text inside the clip** (no end card, caption or any burned-in text; the "Oživeno AI, 2026" card added that day was removed again). The AI notice lives only in the page around the video. The print gets a play mark and "Oživená fotka (AI)", the lightbox opens on the original with a "Původní fotka / Oživená (AI)" switch (the clip loops until "Původní fotka" is pressed or the photo is closed;and the AI label (`clip.*` keys). Code: `PhotoPrints.astro` (`clips` prop, set only by `PersonView`), `clipPlayer` in `src/scripts/person.ts`, styles in `components.css`. Strom card and Archiv photos show no clips |
| Life rows, mentions, plain language | `src/lib/events.ts`, `mentions.ts`, `dates.ts`, `plain.ts`, `places.ts` (add a village's "v …" form there) |
| Every internal link | `src/lib/links.ts` |
| Domů (`/`) | `src/views/HomeView.astro`, picks in `src/lib/home-data.ts` (oldest ancestor, anniversary candidates, newest entries, featured zajímavost, open question), anniversary for today's date in `src/scripts/home.ts`, styles `src/styles/home.css` |
| Příběhy hub, Zajímavosti, Jména | `src/views/PribehyView.astro`, `ZajimavostiView.astro` (`/pribehy/zajimavosti/#<id>`), `JmenaView.astro` (`/pribehy/jmena/#<id>`); cards and their facets `src/lib/facts.ts`, `src/components/pribehy/FactCard.astro`; sub-nav `src/components/SubNav.astro`; styles `src/styles/pribehy.css` |
| Lineage stories (`/pribeh/<line slug>/`, `?osoba=`) | `src/views/PribehView.astro`; Markdown to chapters (a small renderer, no package) in `src/lib/stories.ts`, key to URL slug in `src/lib/story-keys.ts`; period images per chapter in `STORY_IMAGES` there; rail and `?osoba=` in `src/scripts/pribeh.ts` |
| Archiv (`/archiv/`, `zapisy/`, `fotky/`, `hledame/`, `co-pribylo/`; the old `jak-to-vime/` redirects to Zápisy) | `src/views/ArchivView.astro`, `ZapisyView.astro`, `FotkyView.astro`, `HledameView.astro`, `NovinkyView.astro` (days built in `src/lib/novinky.ts`); data (records index, year strip, photos, coverage grid) in `src/lib/archive.ts`; coverage grid `src/components/archiv/Coverage.astro`; filters `src/scripts/filter.ts`, year strip `src/scripts/zapisy.ts`; styles `src/styles/archiv.css` |
| One register entry (`/zapis/<key>/`) | `src/views/ZapisView.astro`; the entry's content `src/components/person/RecordBody.astro` (also inside the drawer's `<template>`, `RecordTemplate.astro`). Pages without the template (home, records index) fetch it from this page when a row is clicked |
| Search | button in `src/components/SiteHeader.astro`, form `src/components/SearchBox.astro`, dialog in `Base.astro`, page `/hledat/` (`src/views/HledatView.astro`), behaviour `src/scripts/search.ts`; the index is written after each build by `integrations/pagefind.mjs`. Pages join the index with `data-pagefind-body` and say what they are with `data-pagefind-meta="typ:person|story|place|record"` (the result groups) |
| English versions of the long texts | `preklady/` (stories `pribeh*.en.md`, `zajimavosti.en.json`, `jmena.en.json`, `doby.en.json`, `vzpominky.en.json`); read by `src/lib/translations.ts`, states and counting in `src/lib/preklady-core.mjs`; the note on English pages is `src/components/TrNote.astro`. See "English texts" below |
| Family login gate (Cloudflare) | `brana/worker.js`, shared helpers `brana/spolecne.js` (the Workers runtime allows only handlers as exports of the main file), tests `brana/worker.test.mjs`, settings `wrangler.jsonc`; old-address table written by `integrations/redirects.mjs` into `dist/presmerovani.json`. See "Family login" below |
| Doplnit (memory, photo or correction from family) | The (+) in `src/components/SiteHeader.astro` opens `/doplnit/`: `src/views/DoplnitView.astro` (form and waiting list), behaviour `src/scripts/doplnit.ts`, thank-you page `src/views/DekujemeView.astro` (`/doplnit/dekujeme/`); the gate stores submissions in Cloudflare KV; download script `scripts/doplneni.mjs`. See "Doplnit inbox" below |
| Export (gitignored, written by `npm run data`) | `src/data/site.json`, `src/generated/*.md`, `public/img/`, `public/zdroje/` |
| Era data and pictures (tracked; written by hand or by your own scripts) | `src/data/doby.json`, `public/doby/`, `public/domy/`, `public/osa/` |
| Fonts | npm packages `@fontsource-variable/literata` and `/source-sans-3` (weight-only files), wired in `astro.config.mjs` (self-hosted, no font CDN); `src/fonts/` holds the Czech-trimmed Latin Extended-A files and the static "Literata Title" cut for page titles (token `--font-title`), made by `python -I -X utf8 web/tools/fonts_cz.py` (fontTools): run it again after updating a font package |
| Small photo copies | `public/img/s/<key>-480.webp` and `-960.webp` (gitignored), made for new or changed photos by `npm run data` (`scripts/thumbs.mjs`, ImageMagick); listed in `src/generated/thumbs.json` and used through `lib/thumbs.ts` / `printSrc` for prints, cameos and the gallery; the photo viewer still opens the full JPG. Without them the site shows the full JPGs |

## Where the data comes from

`npm run data` runs `../tools/export_web.py`, which writes straight into this folder, then checks that `site.json`
has `schemaVersion` 2 or higher. Pages read only the structured fields of the export contract
(`tools/export_struktura.py` docstring); they never parse fact strings. `npm run data -- --jen-kopie` skips the
export and only checks, for when a research round has just exported.

**Land-book entries** (gruntovní / pozemkové knihy) are records like the register entries, with `"druh": "G"` in
`data/zaznamy.json` plus `"folio"` (the leaf, "fol. 97") and `"cteno"`: `"sken"` (read on the archive scan) or `"opis"`
(known only from another researcher's transcription, for example a local historian's website). They get the same crop, box and transcription and
show on `/zapis/<key>/`, in the person's evidence and on Zápisy (filter "Gruntovní kniha", a flat bar in the year strip),
never on Doby or "Dnes před N lety". A fact that cites "G 594 fol. 97" links to the entry with that folio.
`tools/kontrola.py` refuses a "doc" person whose only cited records are `opis` land-book entries.

**"Přidáno" dates and Co přibylo (`/archiv/co-pribylo/`) come from git, nothing is kept by hand.** The export
(`tools/export_pridano.py`, called by `export_web.py`) reads the history of the five data files in one `git log` and
one `git cat-file` pass: every person, register entry, photo, house and timeline card gets `added`, the day of the
commit it first appeared in (not committed yet: the export day), and name or proof-status corrections to people
become `changes`. Without git the site builds without dates and the export prints a `POZOR` line. An optional
note per day goes in `data/novinky.json`: `{"2026-11-13": {"cs": "…", "en": "…"}}`.

**Then/now pictures in the house cards** (village pages). `python -I -X utf8 tools/dnes_domy.py` (from the project
root) takes every house in `data/domy.json` that has a map crop and control points (`mapa.georef`), downloads one ČÚZK
aerial photo through the network brake (open data, CC BY 4.0, credited "ČÚZK, year"), aligns it to the crop and
writes `public/domy/dnes/<crop>.jpg` and `src/data/dnes_domy.json`. It fetches only what is missing; `--znovu`
refetches all (a new ČÚZK photo: also update `ZDROJ` in the tool), `<house id>` refetches one (after its crop or
control points change). A house without an entry keeps the plain picture. Tests: `python -I -X utf8 -m pytest
tools/test_dnes_domy.py -q`.

**Village map, then and now** (`/misto/<slug>/mapa/`, linked from the houses section of each village page that has
a mapped house). `src/views/MapaView.astro` + `src/scripts/mapa.ts`, Leaflet 1.9.4 (npm, pinned). The same houses
and control points as the slider; the family label comes from `src/lib/house-family.ts` (tested). This is the one
place where visitors' browsers load something from outside the site: map tiles from ČÚZK
(`ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM` and `ZTM_WM`, open data, CC BY 4.0). ČÚZK moved its tile
addresses in 2023 and will again: when the map turns grey, find the new Web Mercator tile service on
`ags.cuzk.gov.cz` and update `CUZK`/`BASES` in `src/scripts/mapa.ts`. The house crops still show without tiles.

Under the crops on the "then" side lies the 2nd military survey (1836 to 1840 in Moravia and Silesia), one stored
picture per village in `public/mapa/stara/<slug>.webp`, listed in `src/data/stara_mapa.json` with three corners and
placed like the crops. Source: CENIA's WMS `gis.cenia.cz/mapcache/II_vojenske_mapovani` ("no conditions apply";
credit line `mapa.attr_old` in `src/i18n/`, as UJEP asks). Nothing is loaded from CENIA by visitors. A new village or
a house whose crop moves: from the project root run `python -I -X utf8 tools/stara_mapa.py` (only missing or changed
villages; `--znovu` for all, or a village slug for one), then build. The service publishes only in S-JTSK, so the tool
converts coordinates itself (tested in the skill's `tests/export/test_stara_mapa.py` on a RÚIAN address point). The map is coarse: it
reads well at village zoom and goes soft at house zoom, where the crops take over. Sheet seams of the original are
visible in places. A sharper layer (the imperial prints) needs ČÚZK's permission.

`web/` is no longer the skill's template: a skill update (`novy_projekt.py`) must not merge the template into it.

Per-device choices are in the browser's localStorage: `ft-viewer` (who picked "Kdo jsi?"), `ft-nudge` (the
first-visit hint was shown; it appears 1.5 s after the first page loads, or at the first scroll). Language is in the URL (`/en/…`). One theme only: day (no night mode).

## English texts

UI text is translated in `src/i18n/en.ts`. The long texts (the two lineage stories, the zajímavosti, Jména, the era
texts and picture captions) have English versions in `preklady/`, written as drafts for the owner to read.

- Every unit has `"stav": "draft"` (stories: `stav: draft` in the front matter). When the owner has read and approved
  one, change it to `"ok"`. English pages show "Draft translation, not checked yet." while anything on the page is a
  draft, and "only in Czech so far" where a text has no English version (that text keeps `lang="cs"`).
- `"zdroj"` is a fingerprint of the Czech the translation was made from. If research changes the Czech, the build
  and `npm run preklady` list that text as "out of date"; update the English, then re-stamp it:
  `npm run preklady -- --razitko <id>` (the ids are in the list, e.g. `fact:nejstarsi-predek-1720`).
- A new Czech text (a new zajímavost, surname, era or story) shows up as "untranslated" until an entry is added to
  the matching file; `npm run preklady -- --razitko` then stamps every entry that has no fingerprint yet.
- Every build prints one line: `English texts: N checked, N draft, N out of date, N untranslated`.

## Hosting
`data/web.json` → `"hosting"` says where the site runs. **cloudflare** (default): the Worker gate below
(`brana/worker.js`): family question, family link, Doplnit inbox; `npm run nasadit-cloudflare` creates the KV store and
sets the secrets from `web.json` → `prihlaseni`. **netlify**, **server** (Docker/CapRover) and **apache**: the older
cookie gate made by `tools/export_web.py` (`public/prihlaseni.html`, `netlify/edge-functions/brana.js`, `nginx.conf`,
`apache.htaccess`); commands `npm run nasadit`, `npm run deploy-caprover`, `npm run pripravit-apache`, then
`npm run overit -- --url …`. Off Cloudflare there is no Doplnit inbox and no family link, so the (+) button is hidden.

## Family login

Without the cookie the gate serves only `OPEN_FILES` (`brana/spolecne.js`): the login page's title font and 1922 postcard in `public/dvere/`, and the favicon, home-screen icons and `site.webmanifest`, which phones fetch without cookies. A new file the login page needs goes into that list (`worker.test.mjs` checks the page loads nothing else). The page footer links to Odhlásit (`components/SiteFooter.astro`).

The site holds living relatives, so on Cloudflare it sits behind a family login. `brana/worker.js` runs before
every file (`run_worker_first` in `wrangler.jsonc`): without the right cookie every address shows the login page
(Czech, or English under `/en/`). Two ways in, both giving the same signed cookie (the browser cannot read it, valid a
year): the family question, or the family link. `/odhlasit/` logs out. Old addresses of the first site are redirected
before the gate.

Nothing secret is in the repo or in `dist/`. Cloudflare secrets, set from `web/` (the first `wrangler` run asks to
log in to Cloudflare in the browser; `npx wrangler@4 secret list` shows which are set):

| Secret | What | How |
|---|---|---|
| `RODINA_OTAZKA` | the question on the login page | `npx wrangler@4 secret put RODINA_OTAZKA`, type the question |
| `RODINA_OTISK` | fingerprints of the accepted answers, comma-separated | `npm run brana-otisk`, type each answer (hidden), empty line ends; paste the printed line into `npx wrangler@4 secret put RODINA_OTISK` |
| `RODINA_KLIC` | signs the cookie | `npx wrangler@4 secret put RODINA_KLIC`, paste a long random string (a password manager can make one) |
| `RODINA_VSTUP` | the family link code (optional) | see "Family link" below |

The answers ignore case, accents and spaces ("Alík", "alik " are the same). Several answers let every branch in
(for example how mum's side and dad's side each know the same person). Without the first three secrets the gate
stays shut (503) instead of opening.

**Who gets logged out.** A new `RODINA_KLIC` logs everyone out: the fix when someone who should not be in got in.
Changing the question, the answers or the link logs nobody out.


### Family link

A private address that logs in with one tap, for sharing on WhatsApp with relatives who would struggle with the
question: `https://rodokmen.VAS-UCET.workers.dev/vstup/<code>`. It opens the home page, which offers "Kdo jsi?".

- **Make or rotate:** `npm run brana-odkaz` prints a new random code and the full link (nothing is saved). Then
  `npx wrangler@4 secret put RODINA_VSTUP` and paste the code. The link works from that moment.
- **Share:** send the printed link. WhatsApp's link preview shows only the site name; the preview does not log in.
- **Shut it:** run both steps again (a new code shuts the old link at once), or `npx wrangler@4 secret delete
  RODINA_VSTUP` for no link at all. People who already came in stay in; to log them out too, change `RODINA_KLIC`.
- A wrong or old code shows the normal login page, with no hint. Codes shorter than 24 characters are ignored.

Anyone who has the link is in, like anyone who knows an answer. Share it in family chats only.

### Deploying and checking

**Deploying is the owner's call, never automatic.** When she says so: `npm run build`, then `npx wrangler@4 deploy`;
the address is `https://rodokmen.VAS-UCET.workers.dev`. Check it in a private window: every page must show the
question first. `npm test` covers the gate locally (wrong and right answers, several answers, family link right,
wrong and rotated, forged cookie, open redirect, old addresses, missing secrets, Doplnit).

To try the real gate on this computer: the Claude Code preview config `web-brana` (`.claude/launch.json`) runs
`wrangler dev` on http://127.0.0.1:4342 with made-up test values (answer "test", link
`/vstup/mistni-test-odkaz-0123456789`) and local storage in `web/.wrangler/state` (gitignored). Build first.

Limits: a family question is a soft lock. Anyone who knows an answer, or guesses it, gets in; wrong answers are
slowed down but not counted. Pick answers outsiders cannot look up.

**Guessing.** The gate slows wrong answers but does not count them. Family answers are short words, so on
Cloudflare add a rate-limiting rule for `POST /prihlaseni` (dashboard → Security → WAF → Rate limiting rules, free
plan: one rule), for example 10 requests per minute per IP.

## Doplnit inbox

The (+) in the header, next to "Kdo jsi?", opens `/doplnit/` (EN "Add"). From a person or village page it starts
about that page (`?o=`); elsewhere "O kom nebo o čem" picks from everyone and every village, or takes free text. The
sender is the "Kdo jsi?" person of that device, or no one; nobody types a name, relation or contact. The form has a
short hint on what to write (who, when and where, how you know, what the photo shows), the text, and up to 5 photos
or documents (JPG, PNG, HEIC, PDF; 10 MB each, 25 MB in all). It posts to the gate, which takes it only from a
logged-in device and stores it in the Cloudflare KV namespace `rodokmen-doplneni` (binding `DOPLNENI` in
`wrangler.jsonc`). The sender sees a thank-you page.

Below the form, "Čeká na zpracování" lists what still waits to be sorted, **titles only**: about whom, who sent it,
how many files, which day. Each submission gets a small `cek:<id>` key whose metadata holds just that; the gate's
`/doplnit/cekaji.json` (login only) lists those keys and never reads a message or a file. Code: page
`src/views/DoplnitView.astro`, behaviour `src/scripts/doplnit.ts`, gate `brana/worker.js`, tests `brana/worker.test.mjs`.

Limits in `brana/spolecne.js` (`LIMITS`): file types are judged by content, not name; 5 submissions per device per
hour, 50 per day for the whole family (Cloudflare's free plan allows 1000 writes and 1000 lists a day).

**Check the inbox** (from `web/`, logged in to Cloudflare as above). A session starts with this (project `CLAUDE.md`):

```bash
npm run doplneni
```

New submissions land in `../dokumenty/<today>_doplneni/<id>/`: `zprava.txt` (who, about whom, which page, when, the
text) plus `foto-1.jpg`, `dokument-2.pdf` and so on, and are marked fetched on Cloudflare, so the next run says
"Nic nového." It ends with how many still wait on the site. Once a submission is sorted (integrated, or decided
against), take it off the waiting list: `npm run doplneni -- --zpracovano <id>` (several ids, or `vse`).
`npm run doplneni -- --smazat` also deletes from Cloudflare the ones already in `dokumenty/` (the local copies stay).
Each call to Cloudflare takes a few seconds.

Nothing goes on the site by itself. A later session integrates them under the usual rules: memories verbatim into
`../data/vzpominky.json` (who told it, when, source), corrections checked against the records first, photos into
`dokumenty/` and restored before they go on a page.

## When it breaks

| Symptom | Fix |
|---|---|
| `site.json not found` or `schemaVersion … needs 2` | Run `npm run data`. If the export itself fails, read its message; the export code is in `tools/` (owned by the research side, not this site). |
| `UI catalogues src/i18n/cs.ts and en.ts do not match` | The message lists the key. Add it to the file that lacks it, or add the missing plural form (Czech needs one, few, many, other). |
| `Python 3.9+ not found` | Install Python from python.org (`python` must work in the terminal). |
| Port 4340 busy | Another dev server is running: stop it, or start this one with `npm run dev -- --port 4341`. |
| Images missing in dev | `public/img` is empty: run `npm run data` (the export copies crops there). |
| Fonts look like Georgia or Arial | Run `npm install` (the font packages live in `node_modules`). |
| Fan labels overlap or get cut after a font change | Labels are fitted with a width table for Source Sans 3 in `src/lib/fan-core.ts` (the build has no fonts). Re-measure it in the browser (the comment there says how) and paste the new numbers. |
| A new village from research has no mark label or sits in the wrong region on the map | Add a line for it to `GEO` in `src/lib/map-data.ts` (region B, D or X, label offset). If it lies outside the relief picture, widen the bounds in `tools/build_relief.py` and run it again: `python -I -X utf8 tools/slusne.py web/tools/build_relief.py` from the project root (needs numpy and Pillow; tiles are cached in %TEMP%). |
| `doby.json eras (…) differ from ERA_STARTS` | Research added or renamed an era in `doby.json`: add its id and start date to `ERA_STARTS` in `src/lib/eras-core.ts`. |
| Card under the fan says it could not be loaded | The partial page `/strom/karta/<slug>/` is missing: run `npm run build` again; in dev, restart `npm run dev`. |
| Search says it works only in the built site | You are on `npm run dev`. Run `npm run build` and open the `web-nahled` preview (port 4341), or `npm run nahled`. |
| Build stops with `Pagefind could not start` | Run `npm install` (the `pagefind` package brings its own program for Windows). |
| A new page type is missing from search results | Give its main element `data-pagefind-body` and `data-pagefind-meta="typ:…"` (see the Search row above); parts that should not be searched get `data-pagefind-ignore`. |
| Build says "N out of date" for English texts | Research changed the Czech of those texts. Update the English in `preklady/`, then `npm run preklady -- --razitko <id>` (see "English texts"). Nothing breaks meanwhile: the page shows the old English as a draft. |
| Co přibylo says "Zatím tu nic není" or the "přidáno" dates are gone | The export could not read git history (its `POZOR: data „Co přibylo“` line says why). Run `npm run data` from inside the repository with Git installed. |
| An English page shows Czech text | That text has no entry in `preklady/` yet (`npm run preklady` lists it as untranslated). |
| The deployed site says "The family login is not set up yet" | One of the three secrets is missing or `RODINA_OTISK` holds no valid fingerprint: `npx wrangler@4 secret list`, then set it (see "Family login"). |
| Doplnit says "Posílání doplnění zatím není zapnuté" | The `DOPLNENI` binding is missing from `wrangler.jsonc` or the namespace was deleted: `npx wrangler@4 kv namespace list`, put its id back, deploy. |
| "Čeká na zpracování" says the list could not be loaded | Normal in `npm run dev` and `npm run preview` (no gate there; use the `web-brana` preview). Live: the `DOPLNENI` binding is missing, or the day's 1000 free KV lists are used up (it works again the next day). |
| `npm run doplneni` fails | Log in again: `npx wrangler@4 login`. It needs the `kv_namespaces` entry in `wrangler.jsonc`. |
| `wrangler dev` stops with "Incorrect type for map entry" | Something that is not a function is exported from `brana/worker.js`; move it to `brana/spolecne.js`. |
| Page transitions do not animate | Normal in Firefox and in a background tab; Chrome and Safari 18+ animate them. Reduced motion in the system settings shortens them to a fade on purpose. |
