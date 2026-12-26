// What the gate (worker.js), its tests, the scripts and the Doplnit form share. Kept out of worker.js because the
// Workers runtime accepts only handlers as named exports of the main module (a string export stops it starting).

const MB = 1024 * 1024;
// Never indexed, cached, snippeted or used for AI training. Sent on every response, the
// login page included; robots.txt is answered before the gate so crawlers can read it.
export const ROBOTS = 'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai';

/** The only files served without the login: what the login page shows (title font, the village picture) and what a
 *  phone fetches for a home-screen icon without cookies. Nothing about the family. */
export const OPEN_FILES = new Set(['/dvere/titul.woff2', '/dvere/titul-ext.woff2', '/dvere/pohlednice.webp', '/favicon.svg',
  '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/site.webmanifest']);

/** Doplnit: at most 5 files of 10 MB, 25 MB in all; text lengths; submissions per device per hour and per day. */
export const LIMITS = { files: 5, fileBytes: 10 * MB, totalBytes: 25 * MB, text: 10000, short: 200, perHour: 5, perDay: 50 };

/** Same normalisation as the old login page: no diacritics, lower case, only a-z and 0-9. */
export const normalise = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const answerHash = async (answer) =>
  hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`rodokmen:${normalise(answer)}`)));

/** The accepted answers' fingerprints: one, or several separated by commas, spaces or new lines. */
export const fingerprints = (env) => String(env.RODINA_OTISK ?? '').toLowerCase().split(/[\s,;]+/).filter((h) => /^[0-9a-f]{64}$/.test(h));

/** Where to go after logging in: a path on this site only (no "//other.site", no backslashes). */
export function safeBack(path) {
  const p = String(path || '/');
  return /^\/(?![/\\])[^\s\\]*$/.test(p) ? p : '/';
}

/** One counter per visitor: the IPv4 address, or the IPv6 /64 network, since one connection owns a whole /64. */
export function network(ip) {
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::').map((x) => x.split(':').filter(Boolean));
  const gap = tail ? Array(Math.max(0, 8 - head.length - tail.length)).fill('0') : [];
  return [...head, ...gap, ...(tail ?? [])].slice(0, 4).join(':');
}

const ascii = (b, from, to) => String.fromCharCode(...b.subarray(from, to));
const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1']);
/** What a file really is, from its first bytes (a phone may send HEIC with no type or a wrong name). */
export function sniff(b) {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' };
  if (b.length >= 8 && ascii(b, 0, 8) === '\x89PNG\r\n\x1a\n') return { ext: 'png', type: 'image/png' };
  if (b.length >= 5 && ascii(b, 0, 5) === '%PDF-') return { ext: 'pdf', type: 'application/pdf' };
  if (b.length >= 12 && ascii(b, 4, 8) === 'ftyp' && HEIF_BRANDS.has(ascii(b, 8, 12))) return { ext: 'heic', type: 'image/heic' };
  return null;
}
