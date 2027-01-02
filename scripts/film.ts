/**
 * Maakt van de tekst en de ankers van een film alles wat de render nodig heeft: node scripts/film.ts <naam> [--opnieuw] [--meting] [--publicatie]
 *
 *   1. de stem, alleen als de gesproken tekst, de stemkeuze of de uitspraak is veranderd
 *   2. de tijden en de keuring (scripts/ateliertijden.ts)
 *   3. het geluid en de beelden uit de clips (scripts/atelierbouw.py)
 *
 * Daarna rendert scripts/atelier.ts explainer-<naam>. De stem ligt vast in git, dus een tweede keer draaien geeft dezelfde film.
 */
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {inRegister, REGISTER} from './explainer.ts';

const MAP = 'src/atelier/inhoud';
/** Het kenmerk van een opname: alles in het stembestand waar de stem van verandert. */
export const stemkenmerk = (stem: unknown) => createHash('sha256').update(JSON.stringify(stem)).digest('hex').slice(0, 16);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const naam = process.argv[2]; const mee = process.argv.slice(3);
  if (!naam || !existsSync(`${MAP}/film-${naam}.json`)) { console.error(`Geef de naam van een film. ${naam ? `${MAP}/film-${naam}.json bestaat niet. Begin met node scripts/explainer.ts.` : ''}`); process.exit(1); }
  const doe = (op: string, ...a: string[]) => { const r = spawnSync(op, a, {stdio: 'inherit'}); if (r.status !== 0) { console.error(`Gestopt bij ${a[0]}.`); process.exit(r.status ?? 1); } };
  const bron = `stem-${naam}`; const pad = `${MAP}/${bron}-tijdlijn.json`; const kenmerk = stemkenmerk(JSON.parse(readFileSync(`${MAP}/${bron}.json`, 'utf8')));
  const oud = existsSync(pad) ? (JSON.parse(readFileSync(pad, 'utf8')) as {kenmerk?: string}).kenmerk : undefined;
  if (oud !== kenmerk || mee.includes('--opnieuw')) {
    doe('python3', 'scripts/spraak.py', `${MAP}/${bron}.json`);
    doe('ffmpeg', '-v', 'error', '-y', '-i', `public/werk/${bron}/voice-over.wav`, '-c:a', 'flac', '-compression_level', '8', '-map_metadata', '-1', `${MAP}/${bron}.flac`);
    writeFileSync(pad, `${JSON.stringify({kenmerk, ...JSON.parse(readFileSync(`public/werk/${bron}/tijdlijn.json`, 'utf8'))}, null, 1)}\n`);
  } else console.log('De vastgelegde stem is gebruikt.');
  doe('node', 'scripts/ateliertijden.ts', naam, ...mee.filter((x) => x === '--meting' || x === '--publicatie'));
  const r = readFileSync(REGISTER, 'utf8'); if (inRegister(r, naam) !== r) { writeFileSync(REGISTER, inRegister(r, naam)); console.log(`explainer-${naam} staat in het register en is te renderen.`); }
  doe('python3', 'scripts/atelierbouw.py', naam);
}
