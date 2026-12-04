// Prints the fingerprints of the accepted family answers for the Cloudflare secret RODINA_OTISK. The answers are
// typed here one by one (not shown, not saved, not sent anywhere); an empty line ends. Only the fingerprints are
// printed, joined by commas, ready to paste. RUNBOOK "Family login".
//   npm run brana-otisk
import { createInterface } from 'node:readline';
import { answerHash, normalise } from '../brana/spolecne.js';

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
rl._writeToOutput = (s) => { if (!rl.muted) rl.output.write(s); };
const hashes = [];
const prompt = () => { process.stdout.write(`Odpověď ${hashes.length + 1} (nezobrazí se; prázdný řádek = konec): `); rl.muted = true; };
prompt();
for await (const answer of rl) {
  process.stdout.write(rl.terminal ? '\n' : '');
  if (!normalise(answer)) break;
  hashes.push(await answerHash(answer));
  prompt();
}
rl.close();
if (!hashes.length) { console.error('Žádná odpověď. Nic nevypsáno.'); process.exit(1); }
console.log(`\nOtisk pro RODINA_OTISK (${hashes.length} ${hashes.length === 1 ? 'odpověď' : 'odpovědi'}):\n${[...new Set(hashes)].join(',')}`);
