/**
 * Toont de aflevering als één geheel, vóór de definitieve stem. Eén regel per bericht, met een schatting van de duur.
 * Werkt ook als het afleveringsbestand nog niet af is en noemt dan wat er mist.
 *
 *   node scripts/overzicht.ts 2026-12-30-dag
 */
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {afleveringSchema, BERICHTEN, MAXDUUR, type Tijdlijn} from '../src/aflevering.ts';
import {maakOverzicht} from './bronnenlijst.ts';
import {leesBeelden} from './voorbereiden.ts';

type Zin = {tekst: string; uitspraak?: Record<string, string>; pauze?: number; voordracht?: string | number};
type Concept = {datum?: string; aanloop?: number; uitloop?: number; basis?: string; stem?: {tempo?: number; pauzeTussenZinnen?: number}; uitspraak?: Record<string, string>;
  scenes?: {id?: string; kop?: string; kernclaim?: string; pauzeNa?: number; zinnen?: Zin[]; verhaal?: {opening?: string}; overgang?: {soort?: string}; draaiboek?: {vorm: string}[]; bronnen?: {url: string}[]; vensters?: {beeld: string}[]}[]};
const lees = <T>(pad: string) => JSON.parse(readFileSync(pad, 'utf8')) as T;
const naam = process.argv[2];
if (!naam || !existsSync(`afleveringen/${naam}.json`)) throw new Error('Geef de naam van een aflevering uit de map afleveringen.');
const a = lees<Concept>(`afleveringen/${naam}.json`);
const scenes = a.scenes ?? [];
const stem = {...lees<{tempo: number; pauzeTussenZinnen: number}>('config/stem.json'), ...a.stem};
const uitspraak = {...lees<Record<string, string>>('config/uitspraak.json'), ...a.uitspraak};

/** Gemeten op de tweede en derde versie van 29 december: seconden spraak per uitgesproken letter bij tempo 1. */
const PER_LETTER = 0.0685;
const FACTOR: Record<string, number> = {vlot: 0.94, rustig: 1.05, gevolg: 1.07};
const schat = (z: Zin) => {
  const lijst = {...uitspraak, ...z.uitspraak};
  const klank = z.tekst.split(/\s+/).map((w) => lijst[w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')] ?? w).join(' ');
  return klank.length * PER_LETTER * stem.tempo * (typeof z.voordracht === 'number' ? z.voordracht : (FACTOR[z.voordracht ?? ''] ?? 1)) + (z.pauze ?? stem.pauzeTussenZinnen);
};
const tekst = (s: {zinnen?: {tekst: string}[]}[]) => JSON.stringify(s.map((x) => (x.zinnen ?? []).map((z) => z.tekst)));
const pad = `public/werk/${naam}/tijdlijn.json`;
const gemaakt = existsSync(pad) ? lees<Tijdlijn>(pad) : null;
const gemeten = gemaakt && tekst(gemaakt.scenes) === tekst(scenes) ? gemaakt : null;
const duren = gemeten ? gemeten.scenes.map((s) => s.eind - s.begin) : scenes.map((s) => (s.zinnen ?? []).reduce((t, z) => t + schat(z), 0));
const totaal = gemeten?.duur ?? duren.reduce((t, d) => t + d, 0) + (a.aanloop ?? 0.6) + (a.uitloop ?? 1.5);

console.log(maakOverzicht(a, leesBeelden(naam, a.basis), duren));
console.log(`\nTotaal ${totaal.toFixed(1)} s, ${gemeten ? 'gemeten' : 'geschat'}. De grens is ${MAXDUUR} s.\n`);

const letOp: string[] = [];
if (scenes.length !== BERICHTEN) letOp.push(`Er staan ${scenes.length} berichten in, het format vraagt er ${BERICHTEN}.`);
if (totaal > MAXDUUR) letOp.push('Te lang. Schrap inhoud bij het bericht dat het minst verliest.');
const gelijk = (wat: string, van: (s: (typeof scenes)[number]) => string | undefined) => scenes.slice(1).forEach((s, i) => {
  if (van(s) && van(s) === van(scenes[i])) letOp.push(`Bericht ${i + 1} en ${i + 2} ${wat} ("${van(s)}"). Is dat bedoeld?`);
});
gelijk('openen met dezelfde soort zin', (s) => s.verhaal?.opening);
gelijk('openen met dezelfde beeldvorm', (s) => s.draaiboek?.[0]?.vorm);
if (scenes.length > 2 && scenes[1].overgang?.soort && scenes.slice(1).every((s) => s.overgang?.soort === scenes[1].overgang!.soort)) letOp.push(`Elke overgang is "${scenes[1].overgang.soort}".`);
// Een bron die al eerder is gebruikt, wijst op terugkerend nieuws. Dan moet er een nieuwe ontwikkeling zijn.
for (const bestand of readdirSync('afleveringen').filter((b) => b.endsWith('.json') && b !== `${naam}.json`)) {
  const eerder = lees<Concept & {soort: string; proefscene?: unknown}>(`afleveringen/${bestand}`);
  if (eerder.soort !== 'nieuws' || eerder.proefscene) continue;
  for (const s of scenes) if (s.bronnen?.some((b) => eerder.scenes?.some((e) => e.bronnen?.some((x) => x.url === b.url)))) letOp.push(`"${s.id}" gebruikt een bron die ook in ${bestand.replace('.json', '')} stond. Wat is er sindsdien nieuw?`);
}
for (const l of letOp) console.log(`LET OP ${l}`);
const uitslag = afleveringSchema.safeParse(a);
if (!uitslag.success) console.log(`\nNog niet rond:\n${uitslag.error.issues.map((i) => `- ${i.path.join('.')}${i.path.length ? ': ' : ''}${i.message}`).join('\n')}`);
else console.log('\nHet afleveringsbestand is volledig.');
