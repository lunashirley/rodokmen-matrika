// The card under the fan (/strom/?osoba=…, built as /strom/karta/<slug>/) must show the same person as their page
// (/osoba/<slug>/): the same portrait, the same photos with the same AI clips and prints, the same memories. Both are
// built from the same components (components/strom/PersonCard.astro); this checks the result on the built site, so
// a view that drops a section or a switch again fails here. Reads dist/: run `npm run build` first
// (npm run data && npm run build && npm test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { enabledLangs } from '../i18n/langs.ts';

const WEB = join(import.meta.dirname, '..', '..');
const DIST = join(WEB, 'dist');
const CLIPS: { img: string; video: string; people: string[] }[] = JSON.parse(readFileSync(join(WEB, 'src', 'data', 'animace.json'), 'utf8'));

const SITE = JSON.parse(readFileSync(join(WEB, 'src', 'data', 'site.json'), 'utf8'));
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

interface Photo { src: string; clip?: { src: string } }
/** What a person view shows that the card must match: portrait, lightbox photos with their clips, print images, memories. */
function shown(html: string) {
  const portrait = html.match(/class="ph-portrait"[\s\S]*?<img[^>]*?\ssrc="([^"]+)"/)?.[1] ?? null;
  const photosAttr = html.match(/<div data-photos="([^"]*)"/)?.[1];
  const photos: Photo[] = photosAttr ? JSON.parse(unescape(photosAttr)) : [];
  const fotky = html.match(/<section class="sec" id="fotky">([\s\S]*?)<\/section>/)?.[1] ?? '';
  const prints = [...fotky.matchAll(/<figure class="print[^"]*"[^>]*>\s*<button[^>]*>\s*<img src="([^"]+)"/g)].map((m) => m[1]);
  return {
    portrait,
    photos: photos.map((p) => p.src),
    clips: photos.map((p) => p.clip?.src ?? null),
    prints,
    memories: (html.match(/<figure class="mem"/g) ?? []).length,
    lived: [...html.matchAll(/<p class="lived-ev-l[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/\s*data-astro-cid-\w+/g, '')),
  };
}

for (const lang of enabledLangs(SITE.config?.jazyky)) {
  const root = lang === 'cs' ? DIST : join(DIST, lang);
  const cardDir = join(root, 'strom', 'karta');

  test(`${lang}: every Strom card shows what the person page shows`, () => {
    assert.ok(existsSync(cardDir), `no ${cardDir}: build the site first (npm run build)`);
    const slugs = readdirSync(cardDir);
    assert.ok(slugs.length > 0, `no cards in ${cardDir}`);
    for (const slug of slugs) {
      const card = shown(readFileSync(join(cardDir, slug, 'index.html'), 'utf8'));
      const page = shown(readFileSync(join(root, 'osoba', slug, 'index.html'), 'utf8'));
      assert.deepEqual(card, page, `${lang} ${slug}: card under the fan differs from the person page`);
    }
  });

  test(`${lang}: every AI clip is on the card of everyone in it`, () => {
    let checked = 0;
    for (const c of CLIPS) for (const slug of c.people) {
      const file = join(cardDir, slug, 'index.html');
      if (!existsSync(file)) continue;            // not in the fan (the root siblings, a partner outside the tree)
      const { clips } = shown(readFileSync(file, 'utf8'));
      assert.ok(clips.includes(`/animace/${c.video}`), `${lang} ${slug}: clip ${c.video} missing from the card (rebuild after editing animace.json)`);
      checked++;
    }
    assert.ok(checked > 0 || CLIPS.length === 0, 'no clip person has a card');
  });
}
