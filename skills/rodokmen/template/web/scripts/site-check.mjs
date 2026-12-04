// Reads an exported site.json and refuses anything older than the structured export contract
// (schemaVersion 2, tools/export_struktura.py). Used by `npm run data`.
import { existsSync, readFileSync } from 'node:fs';

export const MIN_SCHEMA = 2;

export function readSite(file, hint) {
  if (!existsSync(file)) {
    throw new Error(`site.json not found at ${file}. ${hint}`);
  }
  let site;
  try {
    site = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`site.json at ${file} is not valid JSON (${e.message}). ${hint}`);
  }
  const v = Number(site.schemaVersion);
  if (!(v >= MIN_SCHEMA)) {
    throw new Error(
      `site.json at ${file} has schemaVersion ${site.schemaVersion ?? '(missing)'}; the new site needs ${MIN_SCHEMA} or higher. ` +
        'The structured fields come from tools/export_struktura.py, called by tools/export_web.py. ' + hint,
    );
  }
  return site;
}
