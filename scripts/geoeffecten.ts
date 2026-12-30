/**
 * De demonstratie van de geografische effecten, met echte gegevens. Alles beweegt, ook de camera.
 *
 *   node scripts/geoeffecten.ts                     (alle effecten op een blad, met G-nummer en naam)
 *   node scripts/geoeffecten.ts --soort G08,G10     (alleen deze, met het begin, het midden en het eind naast elkaar)
 *   node scripts/geoeffecten.ts --film [--soort X1] (alles achter elkaar, of alleen deze)
 *   node scripts/geoeffecten.ts --theme default     (zonder waarde NOS)
 *   node scripts/geoeffecten.ts --keur              (alleen de controle, zonder beeld)
 *   node scripts/geoeffecten.ts --lijst             (tabel uit het register, voor docs/map-effects.md)
 */
import {cpSync, mkdirSync, readFileSync, rmSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {afleveringSchema} from '../src/aflevering.ts';
import {GEOEFFECTEN} from '../src/geo/soorten.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {FPS} from '../src/maten.ts';
import {leesThema} from '../src/themas/namen.ts';
import {NAMEN, VOORBEELDEN, vulAan} from './geoeffecten-voorbeelden.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import {keurKaart} from './geocontrole.ts';
import {blad, ff, maakKlok, openProefbank, opschrift, zetKlaar} from './proefbank.ts';

const {values} = parseArgs({options: {soort: {type: 'string'}, theme: {type: 'string', default: 'NOS'}, uit: {type: 'string', default: 'uitvoer/geoeffecten'}, film: {type: 'boolean', default: false}, lijst: {type: 'boolean', default: false}, keur: {type: 'boolean', default: false}, naam: {type: 'string', default: 'geoeffecten'}}});
if (values.lijst) {
  console.log(['| Nr | Naam | In het bestand | Hoe | Gebruik het voor |', '| --- | --- | --- | --- | --- |', ...GEOEFFECTEN.map((g) => `| ${g.nr} | ${g.naam} | \`${g.soort}\` | ${g.hoe} | ${g.gebruik} |`)].join('\n'));
  process.exit(0);
}
const theme = leesThema(values.theme);
const wens = values.soort?.split(',');
vulAan((n) => JSON.parse(readFileSync(`public/geo/proef-geo/lijst-${n}.json`, 'utf8')) as never);
const rij = VOORBEELDEN.filter((d) => !wens || wens.includes(d.nr));
if (!rij.length) throw new Error(`Geen voorbeeld gevonden. Kies uit ${VOORBEELDEN.map((d) => d.nr).join(', ')}.`);
const naamVan = (nr: string) => `${nr}  ${NAMEN[nr] ?? GEOEFFECTEN.find((g) => g.nr === nr)!.naam}`;

// De vormen staan in public/geo/proef-geo. Een eigen naam per run houdt twee runs uit elkaar.
const NAAM = `geoeffecten-${process.pid}`;
for (const m of ['werk', 'geo']) mkdirSync(`public/${m}/${NAAM}`, {recursive: true});
cpSync('public/geo/proef-geo', `public/geo/${NAAM}`, {recursive: true});
const opruimen = () => rmSync(`public/geo/${NAAM}`, {recursive: true, force: true});
process.on('exit', opruimen);
const tijdlijn = maakKlok(NAAM, rij);
const waarom = 'Voorbeeld uit de demonstratie van de geografische effecten';
const aflevering = afleveringSchema.parse({
  soort: 'demo', titel: 'Geografische effecten', regie: false, werkwijze: 3, taal: 'en', theme, aanloop: 0, basis: '2026-12-30-week', volg: {bij: 'Follow'},
  scenes: rij.map((d, i) => ({
    id: d.nr.toLowerCase(), zinnen: tijdlijn.scenes[i].zinnen.map(({tekst}) => ({tekst})),
    camera: d.camera.map(({op, hoogte, kanteling = 14, duur = op === 'begin' ? 0.9 : 1.2, ...naar}) => ({op, naar: {...naar, kanteling, draaiing: 0, ...(hoogte ? {hoogte} : {})}, duur, aankomst: false})),
    markeringen: (d.punten ?? []).map((p) => ({bij: 'begin', tot: 'eind', ...p})), objecten: d.objecten ?? [], gegevens: d.gegevens ?? [], geo: d.geo,
    visuals: (d.visuals ?? []).map((v) => ({waarom, ...v})), alleenKaart: d.visuals ? [] : [{bij: 'begin', waarom: 'De kaart vertelt dit voorbeeld zelf'}],
  })),
});
maakCamerapad(aflevering, tijdlijn);
ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(tijdlijn.duur), '-c:a', 'pcm_s16le', `public/werk/${NAAM}/stil.wav`);
zetKlaar(NAAM, aflevering, tijdlijn, {});
const kaart = keurKaart(NAAM, aflevering, tijdlijn, VAKKEN[theme], {});
for (const m of [...kaart.fouten.map((x) => `KAART ${x}`), ...kaart.vragen.map((x) => `LET OP ${x}`)]) console.log(m);
if (values.keur) process.exit(0);

mkdirSync(values.uit, {recursive: true});
const bank = await openProefbank({naam: NAAM, theme});
if (values.film) {
  const [ruw, uit] = [`${values.uit}/ruw-${process.pid}.mp4`, `${values.uit}/${values.naam}-${theme}.mp4`];
  await bank.film(ruw, Math.floor(tijdlijn.scenes.at(-1)!.zinnen[0].eind * FPS));
  ff('-i', ruw, '-vf', rij.map((d, i) => opschrift(naamVan(d.nr), '', `:enable='between(t,${tijdlijn.scenes[i].begin + (i ? 0.3 : 0)},${tijdlijn.scenes[i].eind - 0.05})'`)).join(','), '-an', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', uit);
  rmSync(ruw);
  console.log(uit);
} else {
  const delen = wens ? [0.25, 0.55, 0.88] : [0.95];
  const beeldjes = rij.flatMap((d, i) => delen.map((deel, k) => {
    const {begin, eind} = tijdlijn.scenes[i].zinnen[0];
    return {d, uit: `${values.uit}/${theme}-${d.nr}-${k + 1}.png`, frame: Math.round((begin + (eind - begin) * (wens ? deel : d.blad ?? 0.86)) * FPS)};
  }));
  await bank.beelden(beeldjes);
  for (const {d, uit} of beeldjes) { ff('-i', uit, '-vf', opschrift(naamVan(d.nr), ''), '-frames:v', '1', `${uit}.tmp.png`); cpSync(`${uit}.tmp.png`, uit); rmSync(`${uit}.tmp.png`); }
  blad(beeldjes.map((b) => b.uit), `${values.uit}/blad-${theme}${wens ? '-keuze' : ''}.jpg`, wens ? 3 * Math.min(2, rij.length) : 6);
  console.log(`${beeldjes.length} beelden, blad in ${values.uit}/`);
}
await bank.sluit();
