/**
 * De demonstratie van de effectenbibliotheek, met echt beeld en echte bronnen.
 *
 *   node scripts/effecten.ts                     (alle effecten op een blad)
 *   node scripts/effecten.ts --soort E09,E16     (alleen deze, met het begin, het midden en het eind naast elkaar)
 *   node scripts/effecten.ts --film              (alles achter elkaar)
 *   node scripts/effecten.ts --theme default     (zonder waarde NOS)
 *   node scripts/effecten.ts --lijst             (tabel uit het register)
 */
import {cpSync, mkdirSync, readFileSync, rmSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {afleveringSchema, type Beeld, type Tijdlijn, type Woord} from '../src/aflevering.ts';
import {FPS} from '../src/maten.ts';
import {leesThema} from '../src/themas/namen.ts';
import {EFFECTEN} from '../src/visuals/effecten.ts';
import {DEMOS} from './effecten-voorbeelden.ts';
import {blad, ff, openProefbank, zetKlaar} from './proefbank.ts';

const {values} = parseArgs({options: {soort: {type: 'string'}, theme: {type: 'string', default: 'NOS'}, uit: {type: 'string', default: 'uitvoer/effecten'}, film: {type: 'boolean', default: false}, lijst: {type: 'boolean', default: false}}});
if (values.lijst) {
  console.log(['| Nr | Effect | In het bestand | Voor |', '| --- | --- | --- | --- |', ...Object.entries(EFFECTEN).map(([soort, e]) => `| ${e.nr} | ${e.naam} | \`${soort}\` | ${e.gebruik} |`)].join('\n'));
  process.exit(0);
}
const theme = leesThema(values.theme);
const wens = values.soort?.split(',');
const rij = DEMOS.filter((d) => !wens || wens.some((w) => d.nr.includes(w)));
if (!rij.length) throw new Error(`Geen voorbeeld gevonden. Kies uit ${[...new Set(DEMOS.map((d) => d.nr))].join(', ')}.`);

// Vastgelegd beeld met een vrije licentie, uit eerdere edities. Er gaat dus niets zonder toestemming de demonstratie in.
const NAAM = `effecten-${process.pid}`;
const map = `public/werk/${NAAM}`;
rmSync(map, {recursive: true, force: true});
mkdirSync(map, {recursive: true});
const HERKOMST = {leeuwarden: '2026-12-29-v3', bril: '2026-12-29-v3', trein: '2026-12-29-v3', maas: '2026-12-29-v3', vn: 'proef-verhaal', havana: 'proef-verhaal', mvg: 'proef-effecten', 'lucht-2016': 'proef-effecten', 'lucht-2025': 'proef-effecten'};
const beelden = Object.fromEntries(Object.entries(HERKOMST).map(([id, editie]): [string, Beeld] => {
  const b = JSON.parse(readFileSync(`public/beeld/${editie}/beeld.json`, 'utf8'))[id];
  const van = `public/beeld/${editie}`;
  const deel = {soort: b.soort, breedte: b.breedte, hoogte: b.hoogte, credit: b.credit} as const;
  if (b.soort === 'video') {
    mkdirSync(`${map}/${id}`);
    ff('-i', `${van}/${b.bestand}`, '-vf', `fps=${FPS}`, '-q:v', '3', `${map}/${id}/%04d.jpg`);
    return [id, {...deel, pad: `werk/${NAAM}/${id}`, frames: Math.round(3 * FPS)}];
  }
  cpSync(`${van}/${b.bestand}`, `${map}/${b.bestand}`);
  if (b.vrijstaand) cpSync(`${van}/${b.vrijstaand.bestand}`, `${map}/${b.vrijstaand.bestand}`);
  return [id, {...deel, pad: `werk/${NAAM}/${b.bestand}`, ...(b.vrijstaand ? {vrij: {pad: `werk/${NAAM}/${b.vrijstaand.bestand}`, vak: b.vrijstaand.vak}} : {})}];
}));

const WOORD = 0.33;
let klok = 0;
const tijdlijn: Tijdlijn = {aflevering: NAAM, stem: 'geen', audio: `werk/${NAAM}/stil.wav`, duur: 0, scenes: rij.map((d, i) => {
  const begin = klok;
  const zeg = (tekst: string, na: number) => {
    const van = klok + 0.5 * Number(klok === begin);
    const w = tekst.split(' ');
    klok = van + w.length * WOORD + na;
    return {tekst, begin: van, eind: klok, woorden: w.map((woord, k): Woord => ({woord, begin: van + k * WOORD, eind: van + (k + 1) * WOORD - 0.04}))};
  };
  const zinnen = [zeg(d.zin, d.na ?? 0.8), ...(i === rij.length - 1 ? [zeg('Follow', 0.6)] : [])];
  return {id: `demo-${i + 1}`, begin, eind: klok, zinnen};
})};
tijdlijn.duur = klok + 1;
const aflevering = afleveringSchema.parse({
  soort: 'demo', titel: 'Effecten', regie: false, werkwijze: 3, taal: 'en', theme, aanloop: 0, volg: {bij: 'Follow'},
  scenes: rij.map((d, i) => ({
    id: `demo-${i + 1}`, zinnen: tijdlijn.scenes[i].zinnen.map(({tekst}) => ({tekst})),
    camera: [{op: 'begin', naar: {plaats: d.plaats, breedte: d.breedte, kanteling: 40, draaiing: i % 2 ? 5 : -4}, duur: 1.1, aankomst: false}],
    objecten: [{soort: 'vlag', land: d.land, bij: 'begin'}],
    effecten: d.kaart ?? [], visuals: d.visual ? [{...d.visual, waarom: 'Voorbeeld uit de demonstratie van de effecten'}] : [], alleenKaart: d.visual ? [] : [{bij: 'begin', waarom: 'Het effect werkt hier op de kaart zelf'}],
  })),
});
ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(tijdlijn.duur), '-c:a', 'pcm_s16le', `${map}/stil.wav`);
zetKlaar(NAAM, aflevering, tijdlijn, beelden);

mkdirSync(values.uit, {recursive: true});
const bank = await openProefbank({naam: NAAM, theme});
/** Het opschrift hoort bij de demonstratie en niet bij het effect, dus het komt er pas achteraf op. */
const opschrift = (d: (typeof rij)[number], tijd = '') => {
  const vlak = (tekst: string, y: number, maat: number, kleur: string) => `drawtext=text='${tekst.replaceAll("'", '’').replaceAll(':', '\\:').replaceAll(',', '\\,')}':x=60:y=${y}:fontsize=${maat}:fontcolor=white:box=1:boxcolor=${kleur}:boxborderw=14${tijd}`;
  return [vlak(`${d.nr}  ${d.naam}`, 84, 44, '0x16202A'), vlak({nieuws: 'Real news', archief: 'Real archive footage', statistiek: 'Real statistics'}[d.soort], 164, 27, '0x4A5A68')].join(',');
};
if (values.film) {
  const ruw = `${values.uit}/ruw-${theme}.mp4`;
  const uit = `${values.uit}/effecten-${theme}.mp4`;
  await bank.film(ruw, Math.floor(tijdlijn.scenes.at(-1)!.zinnen[0].eind * FPS));
  ff('-i', ruw, '-vf', rij.map((d, i) => opschrift(d, `:enable='between(t,${tijdlijn.scenes[i].begin + (i ? 0.3 : 0)},${tijdlijn.scenes[i].eind - 0.05})'`)).join(','), '-an', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', uit);
  rmSync(ruw);
  console.log(uit);
} else {
  // Van het hele blad één beeld per effect, van een keuze drie momenten.
  const delen = wens ? [0.35, 0.65, 0.96] : [0.93];
  const beeldjes = rij.flatMap((d, i) => delen.map((deel, k) => {
    const {begin, eind} = tijdlijn.scenes[i].zinnen[0];
    return {d, uit: `${values.uit}/${theme}-${String(i + 1).padStart(2, '0')}-${k + 1}.png`, frame: Math.round((begin + (eind - begin) * (wens ? deel : d.blad ?? 0.93)) * FPS)};
  }));
  await bank.beelden(beeldjes);
  for (const {d, uit} of beeldjes) { ff('-i', uit, '-vf', opschrift(d), '-frames:v', '1', `${uit}.tmp.png`); cpSync(`${uit}.tmp.png`, uit); rmSync(`${uit}.tmp.png`); }
  blad(beeldjes.map((b) => b.uit), `${values.uit}/blad-${theme}${wens ? '-keuze' : ''}.jpg`, wens ? 3 * Math.min(2, rij.length) : 5);
  console.log(`${beeldjes.length} beelden, blad in ${values.uit}/`);
}
await bank.sluit();
