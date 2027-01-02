import {spawnSync} from 'node:child_process';
import {isUitleg} from '../src/formaten.ts';
import {cpSync, existsSync, readFileSync, writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {afleveringSchema} from '../src/aflevering.ts';
import {kiesStem, STEMMEN, stemVan} from '../src/stemmen.ts';
import {keurVoorStem} from './tijdsbudget.ts';
import {bereidBeeldenVoor} from './voorbereiden.ts';

/**
 * Maakt de stem en stemt de hele montage erop af: woordtijden, ondertitel, vluchten, camera en beeldwissels.
 *
 *   node scripts/stem.ts <naam>                    (de stem die de aflevering noemt, anders de standaard)
 *   node scripts/stem.ts <naam> vrouw              (dezelfde aflevering met een andere stem)
 *   node scripts/stem.ts <naam> vrouw --als <nieuwe naam>
 *
 * Heeft een aflevering al een vastgelegde stem, dan komt een andere stem in een nieuwe aflevering, <naam>-vrouw. De eerste blijft zoals ze is.
 * Alles hangt aan woorden en niet aan seconden, dus tekst, beeld en regie blijven gelijk. De camera bepaalt hoelang een vlucht
 * duurt en de stem bepaalt wanneer de camera vertrekt. Daarom gaan ze om en om tot de duur gelijk blijft.
 * Daarna wordt de mix gemeten. Alleen het volume van een clip onder de stem (onderStem) kan daarbij lager worden.
 */
const {values, positionals} = parseArgs({allowPositionals: true, options: {als: {type: 'string'}}});
const [bron, wens] = positionals;
const pad = (n: string) => `afleveringen/${n}.json`;
if (!bron || !existsSync(pad(bron))) throw new Error('Geef de naam van een aflevering uit de map afleveringen, met eventueel man of vrouw.');
let naam = bron;
const a = JSON.parse(readFileSync(pad(bron), 'utf8'));
if (a.taal !== 'en') throw new Error('De stemmen uit config/stemmen.json spreken Engels. Een Nederlandse aflevering houdt haar eigen stem.');
const huidig = stemVan(a.stem);
const oud = !a.stem && !a.intro?.direct && !a.intro?.opening && existsSync(`opname/${bron}/tijdlijn.json`);
if (oud && !wens) throw new Error(`${bron} houdt haar eigen stem. Noem man of vrouw voor een nieuwe versie.`);
const stem = wens || !a.stem ? kiesStem(wens) : huidig;
const anders = stem !== undefined && stem !== huidig;
// Eerst de tekst, dan de stem. Een te lange eerste versie valt hier op, vóór er iets is ingesproken of weggeschreven.
keurVoorStem(anders ? {...a, stem: {...STEMMEN[stem].instelling}} : a);
if (values.als || (anders && existsSync(`opname/${bron}/tijdlijn.json`))) {
  naam = values.als ?? `${bron}-${stem}`;
  if (existsSync(pad(naam))) throw new Error(`${pad(naam)} bestaat al. Geef een andere naam met --als.`);
  for (const map of ['public/beeld', 'public/geo']) if (existsSync(`${map}/${bron}`)) cpSync(`${map}/${bron}`, `${map}/${naam}`, {recursive: true});
  for (const deel of ['-longlist.json', '-ranglijst.md']) if (existsSync(`redactie/${bron}${deel}`)) cpSync(`redactie/${bron}${deel}`, `redactie/${naam}${deel}`);
  writeFileSync(`redactie/${naam}.md`, `# ${naam}\n\nDezelfde aflevering als \`${bron}\`, met ${stem ? `de stem ${STEMMEN[stem].naam}` : 'dezelfde stem'}. Tekst, beeld en regie zijn gelijk. Het verslag staat in \`redactie/${bron}.md\`.\n`);
}
if (anders) a.stem = {...STEMMEN[stem].instelling};
if (anders || naam !== bron) writeFileSync(pad(naam), `${JSON.stringify(a, null, 2)}\n`);
console.log(`${naam} spreekt met ${stem ? STEMMEN[stem].naam : a.stem?.stem}.`);

// Een clip met een uitspraak moet er echt zijn. Een kopie in prive/ gaat niet mee in git.
const beeldpad = `public/beeld/${naam}/beeld.json`;
if (existsSync(beeldpad)) for (const [id, b] of Object.entries(JSON.parse(readFileSync(beeldpad, 'utf8'))) as [string, {concept?: {bestand: string}; bronpagina?: string; fragment?: string}][])
  if (b.concept && !existsSync(`public/beeld/${naam}/${b.concept.bestand}`)) console.log(`LET OP de kopie van "${id}" ontbreekt hier. Haal ${b.fragment ?? 'het fragment'} opnieuw op van ${b.bronpagina} en leg hem vast met beeld.py kandidaat --bestand.`);

const draai = (opdracht: string, args: string[]) => {
  const r = spawnSync(opdracht, args, {encoding: 'utf8'});
  if (r.status !== 0) { console.error(`${r.stdout}\n${r.stderr}`); process.exit(1); }
  return r.stdout;
};
const camera = () => (a.cameravoering ? draai('node', ['scripts/camera.ts', naam]) : '');
const spreek = (...extra: string[]) => draai('python3', ['scripts/spraak.py', pad(naam), '--opnieuw', ...extra]);
const tijdlijn = () => JSON.parse(readFileSync(`public/werk/${naam}/tijdlijn.json`, 'utf8'));
const duur = () => tijdlijn().duur as number;
camera();
for (let vorig = -1, ronde = 1; ; ronde++) {
  spreek();
  camera();
  const nu = duur();
  console.log(`Ronde ${ronde}: ${nu.toFixed(2)} s`);
  // In een explainer ligt de tijd tussen hoofdstukken vast en hangt ze niet van de camera af. Een tweede ronde geeft dan precies dezelfde stem.
  if (isUitleg(a) || Math.abs(nu - vorig) < 0.05) break;
  if (ronde === 6) { console.log('LET OP de vluchten blijven schuiven. Kijk of een wissel met wissel.vlucht vast moet.'); break; }
  vorig = nu;
}
// Nu met de echte duur. Pas daarna wordt de stem vastgelegd.
keurVoorStem(a, tijdlijn());
console.log(spreek('--vast').trim());

// Bij een andere stem valt een clip onder andere woorden. Is hij daar te hard, dan gaat alleen het deel onder de stem zachter, tot de grens van geluid.py gehaald is.
bereidBeeldenVoor(naam, afleveringSchema.parse(JSON.parse(readFileSync(pad(naam), 'utf8'))), false);
for (let ronde = 0; ronde < 5; ronde++) {
  draai('node', ['scripts/geluid.ts', naam]);
  if (!existsSync(`public/werk/${naam}/geluid.json`)) break;
  const meting = spawnSync('python3', ['scripts/geluid.py', '--controle', naam], {encoding: 'utf8'}).stdout;
  const teHard = [...meting.matchAll(/origineel geluid van ([^,]+),.*te hard onder (.+)/g)].map((m) => ({beeld: m[1], woorden: m[2]}));
  if (!teHard.length) { console.log(meting.trim().split('\n').at(-1)); break; }
  const nu = JSON.parse(readFileSync(pad(naam), 'utf8'));
  for (const {beeld, woorden} of teHard) for (const s of nu.scenes) for (const v of s.visuals ?? []) for (const x of [v, ...(v.knippen ?? [])]) if (x.beeld === beeld && x.bronGeluid) {
    const oudVolume = x.bronGeluid.onderStem as number | undefined;
    x.bronGeluid.onderStem = Math.round((oudVolume ?? 0.15) * 0.7 * 1000) / 1000;
    console.log(`Het geluid van "${beeld}" gaat onder de stem van ${oudVolume ?? 0.15} naar ${x.bronGeluid.onderStem}, want het was te hard onder ${woorden}.`);
  }
  writeFileSync(pad(naam), `${JSON.stringify(nu, null, 2)}\n`);
}
// Als laatste, want de camera keurt het bestand zoals het nu is.
console.log(camera().trim().split('\n').slice(-6).join('\n'));
