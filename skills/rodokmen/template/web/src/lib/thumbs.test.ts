// `npm test`: every small picture copy a built page asks for exists (scripts/thumbs.mjs, lib/thumbs.ts). Reads dist/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIST = join(import.meta.dirname, '..', '..', 'dist');

test('every /img/s/ copy referenced by a page is in dist', () => {
  assert.ok(existsSync(DIST), 'build the site first (npm run build)');
  const missing = new Set<string>();
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (p.endsWith('.html')) for (const m of readFileSync(p, 'utf8').matchAll(/\/img\/s\/[^\s"',)]+\.webp/g)) if (!existsSync(join(DIST, m[0]))) missing.add(m[0]);
    }
  };
  walk(DIST);
  assert.deepEqual([...missing].slice(0, 5), [], 'run `npm run data` (it makes the copies), then build');
});
