// Makes a new family link code for the Cloudflare secret RODINA_VSTUP and prints the link to share. Nothing is saved
// or sent; the code only works once the owner puts it into Cloudflare. A new code shuts the old link. RUNBOOK "Family login".
//   npm run brana-odkaz
import { randomInt } from 'node:crypto';

const SITE = process.env.RODOKMEN_ADRESA || 'https://rodokmen.VAS-UCET.workers.dev';   // adresa webu po prvním nasazení
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';   // no 0/O, 1/l/I: readable if typed
const code = Array.from({ length: 32 }, () => ABC[randomInt(ABC.length)]).join('');
console.log(`Kód pro RODINA_VSTUP:\n${code}\n\nOdkaz pro rodinu:\n${SITE}/vstup/${code}`);
