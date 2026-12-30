/**
 * De demonstratie van de composities, met materiaal uit eerdere afleveringen. Alles beweegt, ook de kaart.
 *
 *   node scripts/composities.ts                     (alle composities op een blad, met nummer en naam)
 *   node scripts/composities.ts --soort C08,D1      (alleen deze, met het begin, het midden en het eind naast elkaar)
 *   node scripts/composities.ts --film              (alles achter elkaar)
 *   node scripts/composities.ts --theme default     (zonder waarde NOS)
 *   node scripts/composities.ts --lijst             (tabel uit het register)
 *
 * Beeld zonder toestemming krijgt hier hetzelfde merk CONCEPT als in een aflevering. De uitvoer blijft dus lokaal.
 */
import {cpSync, existsSync, mkdirSync, readFileSync, rmSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {afleveringSchema, type Beeld, type Tijdlijn, type Woord} from '../src/aflevering.ts';
import {FPS} from '../src/maten.ts';
import {leesThema} from '../src/themas/namen.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import {LIJST, passend} from '../src/visuals/composities.ts';
import {controleerCompositie} from '../src/visuals/kaartruimte.ts';
import {SOORTEN} from '../src/visuals/soorten.ts';
import {VOORBEELDEN} from './composities-voorbeelden.ts';
import {blad, ff, openProefbank, zetKlaar} from './proefbank.ts';

const {values} = parseArgs({options: {soort: {type: 'string'}, theme: {type: 'string', default: 'NOS'}, uit: {type: 'string', default: 'uitvoer/composities'}, film: {type: 'boolean', default: false}, lijst: {type: 'boolean', default: false}}});
if (values.lijst) {
  const wie = (vorm: string, rol: 'hoofd' | 'tweede') => vorm === 'kaart' ? '' : SOORTEN.filter((s) => (passend(s, rol) as string[]).includes(vorm)).join(', ');
  console.log(['| Nr | Compositie | In het bestand | Past bij | Hoofdvisual | Tweede visual |', '| --- | --- | --- | --- | --- | --- |', ...LIJST.map((c) => `| ${c.nr} | ${c.naam} | \`${c.vorm}\` | ${c.gebruik} | ${wie(c.vorm, 'hoofd')} | ${wie(c.vorm, 'tweede')} |`)].join('\n'));
  process.exit(0);
}
const theme = leesThema(values.theme);
const wens = values.soort?.split(',');
const rij = VOORBEELDEN.filter((d) => !wens || wens.includes(d.nr));
if (!rij.length) throw new Error(`Geen voorbeeld gevonden. Kies uit ${VOORBEELDEN.map((d) => d.nr).join(', ')}.`);

const NAAM = `composities-${process.pid}`;
const map = `public/werk/${NAAM}`;
rmSync(map, {recursive: true, force: true});
mkdirSync(map, {recursive: true});
const HERKOMST = {maas: '2026-12-29-v3', havana: 'proef-verhaal', mvg: 'proef-effecten', wang: '2026-12-30-week', vulkaan: '2026-12-30-week', cacao: '2026-12-30-week', stubb: '2026-12-30-dag', poetin: 'proef-composities'};
const beelden = Object.fromEntries(Object.entries(HERKOMST).map(([id, editie]): [string, Beeld] => {
  const van = `public/beeld/${editie}`;
  const b = existsSync(`${van}/beeld.json`) ? JSON.parse(readFileSync(`${van}/beeld.json`, 'utf8'))[id] : undefined;
  const bestand = b?.bestand ?? b?.concept?.bestand;
  const deel = {soort: b?.soort ?? 'foto', breedte: b?.breedte ?? 1600, hoogte: b?.hoogte ?? 900, credit: b?.credit ?? '', ...(b?.concept && !b.bestand ? {concept: 'Toestemming nog te vragen'} : {})} as const;
  if (!bestand || !existsSync(`${van}/${bestand}`)) return [id, {...deel, pad: '', proef: {toont: b?.toont ?? id, status: 'Bestand niet aanwezig'}} as unknown as Beeld];
  if (deel.soort === 'video') {
    mkdirSync(`${map}/${id}`);
    ff('-i', `${van}/${bestand}`, '-vf', `fps=${FPS}`, '-q:v', '3', `${map}/${id}/%04d.jpg`);
    return [id, {...deel, pad: `werk/${NAAM}/${id}`, frames: Math.round(FPS * 3)}];
  }
  cpSync(`${van}/${bestand}`, `${map}/${id}.jpg`);
  const los = b.vrijstaand && existsSync(`${van}/${b.vrijstaand.bestand}`);
  if (los) cpSync(`${van}/${b.vrijstaand.bestand}`, `${map}/${id}-vrij.png`);
  return [id, {...deel, pad: `werk/${NAAM}/${id}.jpg`, ...(los ? {vrij: {pad: `werk/${NAAM}/${id}-vrij.png`, vak: b.vrijstaand.vak}} : {})}];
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
  return {id: d.nr.toLowerCase(), begin, eind: klok, zinnen};
})};
tijdlijn.duur = klok + 1;
const waarom = 'Voorbeeld uit de demonstratie van de composities';
const aflevering = afleveringSchema.parse({
  soort: 'demo', titel: 'Composities', regie: false, werkwijze: 3, taal: 'en', theme, aanloop: 0, volg: {bij: 'Follow'},
  scenes: rij.map((d, i) => ({
    id: d.nr.toLowerCase(), zinnen: tijdlijn.scenes[i].zinnen.map(({tekst}) => ({tekst})),
    camera: d.camera.map(({op, hoogte, ...naar}) => ({op, naar: {...naar, kanteling: 24, draaiing: 0, ...(hoogte ? {hoogte} : {})}, duur: 1.4, aankomst: false})),
    markeringen: (d.punten ?? []).map((p) => ({bij: 'begin', tot: 'eind', ...p})), objecten: d.objecten ?? [],
    visuals: d.visuals.map(({v, in: c}) => ({...v, waarom, ...(c ? {compositie: {...c, waarom, dan: (c.dan ?? []).map((x) => ({...x, waarom}))}} : {})})),
    alleenKaart: d.visuals.length ? [] : [{bij: 'begin', waarom: 'De kaart vertelt dit voorbeeld zelf'}],
  })),
});
for (const m of controleerCompositie(aflevering, tijdlijn, VAKKEN[theme], beelden)) console.log(`COMPOSITIE ${m}`);
ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(tijdlijn.duur), '-c:a', 'pcm_s16le', `${map}/stil.wav`);
zetKlaar(NAAM, aflevering, tijdlijn, beelden);

mkdirSync(values.uit, {recursive: true});
const bank = await openProefbank({naam: NAAM, theme});
/** Het opschrift hoort bij de demonstratie, dus het komt er pas achteraf op. */
const opschrift = (d: (typeof rij)[number], tijd = '') => {
  const vlak = (tekst: string, y: number, maat: number, kleur: string) => `drawtext=text='${tekst.replaceAll("'", '’').replaceAll(':', '\\:').replaceAll(',', '\\,')}':x=60:y=${y}:fontsize=${maat}:fontcolor=white:box=1:boxcolor=${kleur}:boxborderw=14${tijd}`;
  return [vlak(`${d.nr}  ${d.naam}`, 60, d.naam.length > 26 ? 36 : 44, '0x16202A'), vlak('Technical demo', 136, 27, '0x4A5A68')].join(',');
};
if (values.film) {
  const ruw = `${values.uit}/ruw-${theme}.mp4`;
  const uit = `${values.uit}/composities-${theme}.mp4`;
  await bank.film(ruw, Math.floor(tijdlijn.scenes.at(-1)!.zinnen[0].eind * FPS));
  ff('-i', ruw, '-vf', rij.map((d, i) => opschrift(d, `:enable='between(t,${tijdlijn.scenes[i].begin + (i ? 0.3 : 0)},${tijdlijn.scenes[i].eind - 0.05})'`)).join(','), '-an', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', uit);
  rmSync(ruw);
  console.log(uit);
} else {
  const delen = wens ? [0.3, 0.62, 0.94] : [0.93];
  const beeldjes = rij.flatMap((d, i) => delen.map((deel, k) => {
    const {begin, eind} = tijdlijn.scenes[i].zinnen[0];
    return {d, uit: `${values.uit}/${theme}-${d.nr}-${k + 1}.png`, frame: Math.round((begin + (eind - begin) * (wens ? deel : d.blad ?? 0.93)) * FPS)};
  }));
  await bank.beelden(beeldjes);
  for (const {d, uit} of beeldjes) { ff('-i', uit, '-vf', opschrift(d), '-frames:v', '1', `${uit}.tmp.png`); cpSync(`${uit}.tmp.png`, uit); rmSync(`${uit}.tmp.png`); }
  blad(beeldjes.map((b) => b.uit), `${values.uit}/blad-${theme}${wens ? '-keuze' : ''}.jpg`, wens ? 3 * Math.min(2, rij.length) : 5);
  console.log(`${beeldjes.length} beelden, blad in ${values.uit}/`);
}
await bank.sluit();
