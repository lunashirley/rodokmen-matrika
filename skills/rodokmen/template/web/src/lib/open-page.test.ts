// `npm test`: one way to open a page from a preview (lib/open-page.ts, art review item 6). Every Strom card ends with
// exactly one "Otevřít stránku" to its person page and names that page as the preview. Reads dist/: build first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openPageHtml } from './open-page.ts';

test('the button escapes its text and names the page for screen readers', () => {
  const h = openPageHtml({ href: '/osoba/a-b/', label: 'Otevřít stránku', name: 'Anna "Ája" <B>', dir: 'past' });
  assert.match(h, /^<p class="open-row"><a class="btn open-page" href="\/osoba\/a-b\/" data-dir="past">Otevřít stránku<span class="sr">: Anna &quot;Ája&quot; &lt;B&gt;<\/span>/);
  assert.doesNotMatch(openPageHtml({ href: '/misto/x/', label: 'Open', name: 'X' }), /data-dir/);
});

test('every Strom card opens its person page once, from its foot', () => {
  const cards = join(import.meta.dirname, '..', '..', 'dist', 'strom', 'karta');
  assert.ok(existsSync(cards), 'build the site first (npm run build)');
  for (const slug of readdirSync(cards)) {
    const html = readFileSync(join(cards, slug, 'index.html'), 'utf8');
    const opens = [...html.matchAll(/<a class="btn open-page" href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(opens, [`/osoba/${slug}/`], slug);
    assert.match(html, new RegExp(`data-preview="/osoba/${slug}/"`), slug);
  }
});
