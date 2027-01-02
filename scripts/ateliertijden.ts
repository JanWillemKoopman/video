/**
 * Rekent de ankers van een film om naar seconden en keurt de film: node scripts/ateliertijden.ts venezuela [--publicatie] [--meting]
 *
 * Leest src/atelier/inhoud/film-<naam>.json en de vaste opname van de stem, en schrijft <naam>-tijden.json. Het beeld en het geluid lezen
 * alleen dat laatste bestand. Draai dit opnieuw na elke wijziging in de film of de stem.
 */
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {reken, type Film} from '../src/atelier/anker.ts';
import {keurFilm, keurRedactie, meetFilm, tempo} from '../src/atelier/filmkeuring.ts';

const naam = process.argv[2]; if (!naam) throw new Error('Geef de naam van de film, bijvoorbeeld venezuela.');
const lees = (n: string) => JSON.parse(readFileSync(`src/atelier/inhoud/${n}.json`, 'utf8'));
const film = lees(`film-${naam}`) as Film; const opname = lees(`${film.stem.bestand}-tijdlijn`); const m = reken(film, opname);
writeFileSync(`src/atelier/inhoud/${naam}-tijden.json`, `${JSON.stringify(m, null, 1)}\n`);
const t = tempo(m, opname);
console.log(`${m.naam}: ${m.duur.toFixed(1)} s, ${t.woorden} woorden, ${t.perMinuut} per minuut, ${m.beelden.length} clips, ${t.beeld.toFixed(0)} procent echt beeld`);
for (const h of t.hoofdstukken) console.log(`  ${h.op.toFixed(1).padStart(6)}  ${h.duur.toFixed(1).padStart(5)} s van ${String(h.budget).padStart(3)} s  ${h.naam}`);
if (process.argv.includes('--meting')) {
  const r = meetFilm(m, opname); const n = (x: number, d = 1) => x.toFixed(d);
  console.log(`\nTempo, gemeten uit de film. Welke onthulling telt, is met de hand benoemd. Dit voorspelt geen kijkgedrag.\n  vraag uitgesproken na ${n(r.vraagUit)} s\n  ${r.onthullingen} onthullingen, een per ${n(r.gemiddeld)} s, waarvan ${r.groot} groot, een per ${n(r.grootGemiddeld)} s\n  per soort: ${Object.entries(r.perSoort).map(([k, x]) => `${k} ${x}`).join(', ')}\n  ${r.overgangen} wissels tussen echt en getekend beeld\n  ${r.clips} clips van gemiddeld ${n(r.clipGemiddeld)} s, de langste ${n(r.clipLangst)} s\n  ${r.citaten} uitspraken, samen ${n(r.citaatTijd)} s\n  omgevingsgeluid ${n(r.omgeving)} s, waarvan ${n(r.omgevingVrij)} s zonder stem\n  stilte van alle stemmen samen ${n(r.stilte)} s\n  langste passages zonder nieuwe onthulling:`);
  for (const g of r.gaten) console.log(`    ${n(g.op)} s, ${n(g.duur)} s lang: ${g.wat}`);
  for (const x of r.rust) console.log(`  rust ${n(x.op)} tot ${n(x.tot)} s: ${x.waarom}`);
}
const {fouten, meldingen} = keurFilm(m, opname, {publicatie: process.argv.includes('--publicatie')});
if (process.argv.includes('--publicatie')) { const p = `redactie/explainer-${naam}.md`; fouten.push(...(existsSync(p) ? keurRedactie(readFileSync(p, 'utf8')) : [`${p} ontbreekt.`])); }
for (const x of meldingen) console.log(`LET OP ${x}`); for (const x of fouten) console.log(`FOUT ${x}`);
if (fouten.length) process.exit(1);
