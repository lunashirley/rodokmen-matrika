// Astro config for the new family site ("Matrika", pracovni/web_redesign/HANDOFF.md). Static output only.
import { readFileSync } from 'node:fs';
import { defineConfig, fontProviders } from 'astro/config';
import pagefindIndex from './integrations/pagefind.mjs';
import prekladyReport from './integrations/preklady.mjs';
import redirects from './integrations/redirects.mjs';

// Fonts: self-hosted from the @fontsource-variable npm packages through Astro's Fonts API, which writes the
// @font-face rules, preload links and metric-matched fallbacks (less layout jump while fonts load).
// Weight axis only (the "wght" files; Literata's optical-size axis doubled every file). Per style two files, each
// downloaded only when a page uses a character from its range: the package's latin file, and Latin Extended-A
// (č, ř, ě) trimmed from its latin-ext file by tools/fonts_cz.py into src/fonts/. Page titles get their own static
// display cut of Literata from the same script, kept in public/dvere/ because the login page uses it too. Art review item 7: 483 KB of fonts on a first visit became about 220 KB.
const latinRange = (pkg) => JSON.parse(readFileSync(new URL(`./node_modules/@fontsource-variable/${pkg}/unicode.json`, import.meta.url), 'utf8')).latin;
const variants = (pkg) => {
  return ['normal', 'italic'].flatMap((style) => [
    { src: [`@fontsource-variable/${pkg}/files/${pkg}-latin-wght-${style}.woff2`], weight: '200 900', style, unicodeRange: [latinRange(pkg)] },
    { src: [`./src/fonts/${pkg}-latin-ext-a-wght-${style}.woff2`], weight: '200 900', style, unicodeRange: ['U+0100-017F'] },
  ]);
};

export default defineConfig({
  trailingSlash: 'always',
  build: { format: 'directory' },
  server: { host: '127.0.0.1', port: 4340 },
  devToolbar: { enabled: false },
  // cs is unprefixed, sk and en live under /sk/ and /en/ with the same path segments (ia_ux.md section 8).
  i18n: {
    locales: ['cs', 'sk', 'en'],
    defaultLocale: 'cs',
    routing: { prefixDefaultLocale: false },
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Literata',
      cssVariable: '--font-literata',
      fallbacks: ['Georgia', 'serif'],
      options: { variants: variants('literata') },
    },
    {
      provider: fontProviders.local(),
      name: 'Literata Title',
      cssVariable: '--font-literata-title',
      fallbacks: ['Georgia', 'serif'],
      options: { variants: [
        { src: ['./public/dvere/titul.woff2'], weight: '400 600', style: 'normal', unicodeRange: [latinRange('literata')] },
        { src: ['./public/dvere/titul-ext.woff2'], weight: '400 600', style: 'normal', unicodeRange: ['U+0100-017F'] },
      ] },
    },
    {
      provider: fontProviders.local(),
      name: 'Source Sans 3',
      cssVariable: '--font-source-sans',
      fallbacks: ['Arial', 'sans-serif'],
      options: { variants: variants('source-sans-3') },
    },
  ],
  integrations: [prekladyReport(), redirects(), pagefindIndex()],
});
