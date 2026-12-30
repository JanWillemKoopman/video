/**
 * De proefbank: bekijk elke visual los, zonder aflevering te maken.
 *
 *   node scripts/visuals.ts                              (alle 36 op een blad, boven de echte kaart met ondertitel)
 *   node scripts/visuals.ts --soort quote,versus         (alleen deze, op volle grootte)
 *   node scripts/visuals.ts --grond neutraal             (of transparant, zonder kaart)
 *   node scripts/visuals.ts --ondertitel uit
 *   node scripts/visuals.ts --rand                       (lange teksten, lege velden, nullen en andere beeldmaten)
 *   node scripts/visuals.ts --film                       (alle animaties achter elkaar)
 *   node scripts/visuals.ts --lijst                      (waar elke visual voor is, wat hij nodig heeft en de terugval)
 *   node scripts/visuals.ts --theme default              (zonder waarde NOS)
 */
import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {afleveringSchema, type Beeld, type Tijdlijn, type Woord} from '../src/aflevering.ts';
import {FPS} from '../src/maten.ts';
import {leesThema} from '../src/themas/namen.ts';
import {beeldenVan, REGISTER, SOORTEN, type Soort} from '../src/visuals/soorten.ts';
import {RANDGEVALLEN, VOORBEELDEN} from './visuals-voorbeelden.ts';
import {golfVan} from './voorbereiden.ts';

const {values} = parseArgs({options: {
  soort: {type: 'string'}, grond: {type: 'string', default: 'kaart'}, ondertitel: {type: 'string', default: 'aan'}, theme: {type: 'string', default: 'NOS'}, uit: {type: 'string', default: 'uitvoer/visuals'},
  rand: {type: 'boolean', default: false}, film: {type: 'boolean', default: false}, lijst: {type: 'boolean', default: false}, zones: {type: 'boolean', default: false},
}});
if (values.lijst) {
  console.log(['| Nr | Soort | Voor | Nodig | Terugval |', '| --- | --- | --- | --- | --- |', ...SOORTEN.map((s) => `| ${REGISTER[s].nr} | ${s} | ${REGISTER[s].gebruik} | ${REGISTER[s].nodig} | ${REGISTER[s].terugval} |`)].join('\n'));
  process.exit(0);
}
if (!['kaart', 'neutraal', 'transparant'].includes(values.grond)) throw new Error('Kies --grond kaart, neutraal of transparant.');
const theme = leesThema(values.theme);
const wens = values.soort?.split(',') as Soort[] | undefined;
for (const s of wens ?? []) if (!REGISTER[s]) throw new Error(`Onbekende visual "${s}". Kies uit ${SOORTEN.join(', ')}.`);
const rij = (values.rand ? RANDGEVALLEN : VOORBEELDEN).filter((v) => !wens || wens.includes(v.soort));
if (!rij.length) throw new Error('Van deze soort is er geen randgeval.');

const NAAM = `proefbank-${process.pid}`;
const DUUR = 4.2;
const map = `public/werk/${NAAM}`;
rmSync(map, {recursive: true, force: true});
mkdirSync(`${map}/clip`, {recursive: true});
const ff = (...a: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
const haven = 'public/visuals/haven.jpg';
copyFileSync(haven, `${map}/breed.jpg`);
ff('-i', haven, '-vf', 'crop=ih*3/4:ih', `${map}/staand.jpg`);
ff('-i', haven, '-vf', 'crop=ih:ih', `${map}/vierkant.jpg`);
ff('-loop', '1', '-i', haven, '-vf', "scale=2400:-2,zoompan=z='1.05+0.0012*on':x='iw/2-(iw/zoom/2)+on':y='ih/2-(ih/zoom/2)':d=130:s=960x540:fps=30", '-frames:v', '130', '-q:v', '4', `${map}/clip/%04d.jpg`);
ff('-ss', '0.25', '-t', '3.2', '-i', 'opname/2026-12-30-dag/voice-over.flac', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', '-map_metadata', '-1', `${map}/geluid.wav`);
// Een silhouet met doorzichtige achtergrond, zodat ook het vrijstaande portret echt getest wordt.
ff('-f', 'lavfi', '-i', 'color=c=0x89A6B8:s=430x560', '-vf', "format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*max(lte(hypot((X-215)/108,(Y-140)/130),1),lte(hypot((X-215)/210,(Y-560)/275),1))'", '-frames:v', '1', `${map}/persoon.png`);
const deel = {credit: 'AI illustration', soort: 'foto' as const};
const beelden: Record<string, Beeld> = {
  breed: {...deel, breedte: 1200, hoogte: 676, pad: `werk/${NAAM}/breed.jpg`}, staand: {...deel, breedte: 507, hoogte: 676, pad: `werk/${NAAM}/staand.jpg`}, vierkant: {...deel, breedte: 676, hoogte: 676, pad: `werk/${NAAM}/vierkant.jpg`},
  clip: {...deel, soort: 'video', breedte: 960, hoogte: 540, pad: `werk/${NAAM}/clip`, frames: 130},
  geluid: {...deel, soort: 'video', breedte: 960, hoogte: 540, pad: `werk/${NAAM}/clip`, frames: 130, geluid: `werk/${NAAM}/geluid.wav`, ...golfVan(`${map}/geluid.wav`)},
  persoon: {...deel, credit: 'Silhouette', breedte: 430, hoogte: 560, pad: `werk/${NAAM}/persoon.png`, vrij: {pad: `werk/${NAAM}/persoon.png`}},
  ontbreekt: {soort: 'proef', breedte: 1600, hoogte: 900, credit: 'nog onbekend', pad: '', proef: {status: 'Toestemming nog te vragen', toont: 'Wat er op de gekozen foto te zien is', herkomst: ''}},
};

// Een gewone aflevering met een gemaakte tijdlijn, zodat kaart, namen, ondertitel en visual precies zo werken als in een film.
const PLEKKEN: {plaats: [number, number]; breedte: number; naam: string; land: string}[] = [
  {plaats: [4.4, 51.92], breedte: 620, naam: 'Rotterdam', land: 'Nederland'}, {plaats: [23.7, 37.98], breedte: 1100, naam: 'Athens', land: 'Griekenland'}, {plaats: [-3.7, 40.4], breedte: 1500, naam: 'Madrid', land: 'Spanje'},
  {plaats: [18.07, 59.33], breedte: 1300, naam: 'Stockholm', land: 'Zweden'}, {plaats: [139.7, 35.7], breedte: 1700, naam: 'Tokyo', land: 'Japan'}, {plaats: [30.52, 50.45], breedte: 1400, naam: 'Kyiv', land: 'Oekraïne'},
];
const woorden = rij.map((v, i) => `${String(i + 1).padStart(2, '0')} ${REGISTER[v.soort].naam === v.soort ? v.soort : `visual ${v.soort}`} above the full map`);
const groepen = Array.from({length: Math.ceil(rij.length / 6)}, (_, g) => rij.slice(g * 6, g * 6 + 6).map((v, i) => ({v, nr: g * 6 + i})));
const ruw = {
  soort: 'demo', titel: 'Proefbank', regie: false, werkwijze: 3, taal: 'en', theme, aanloop: 0, volg: {bij: 'Follow'},
  scenes: groepen.map((g, i) => {
    const p = PLEKKEN[i % PLEKKEN.length];
    const eerste = String(g[0].nr + 1).padStart(2, '0');
    return {
      id: `groep-${i + 1}`, zinnen: [...g.map(({nr}) => ({tekst: woorden[nr]})), ...(i === groepen.length - 1 ? [{tekst: 'Follow'}] : [])],
      camera: g.map(({nr}, k) => ({op: String(nr + 1).padStart(2, '0'), naar: {plaats: [p.plaats[0] + (k % 2 ? 1.2 : 0) * (p.breedte / 1000), p.plaats[1]], breedte: p.breedte * (k % 2 ? 1.25 : 1), kanteling: 40, draaiing: k % 2 ? 6 : -4}, duur: 1.2, aankomst: false})),
      markeringen: [{naam: p.naam, plaats: p.plaats, bij: 'begin', klein: true}],
      objecten: [
        {soort: 'eenheden', vorm: 'vliegtuig', aantal: 3, beweging: 'stroom', vanaf: [p.plaats[0] - p.breedte / 260, p.plaats[1] + p.breedte / 520], plaats: [p.plaats[0] + p.breedte / 260, p.plaats[1] + p.breedte / 420], bij: eerste, duur: 5, maat: 0.09},
        {soort: 'eenheden', vorm: 'schip', aantal: 2, beweging: 'cirkel', plaats: [p.plaats[0] - p.breedte / 420, p.plaats[1] - p.breedte / 900], bij: eerste, spreiding: 1.4, maat: 0.07},
      ],
      visuals: g.map(({v, nr}) => ({...v, ...(v.soort === 'bereik' ? {middelpunt: p.plaats, ringen: v.ringen.map((r) => ({...r, km: Math.round((r.km * p.breedte) / 600 / 10) * 10}))} : {}), bij: String(nr + 1).padStart(2, '0'), tot: g.some((q) => q.nr === nr + 1) ? String(nr + 2).padStart(2, '0') : i === groepen.length - 1 ? 'Follow' : 'eind', eerder: 0, waarom: 'Voorbeeld uit de proefbank om de vorm te beoordelen'})),
    };
  }),
};
const aflevering = afleveringSchema.parse(ruw);
let klok = 0;
const tijdlijn: Tijdlijn = {aflevering: NAAM, stem: 'geen', audio: `werk/${NAAM}/stil.wav`, duur: rij.length * DUUR + 2, scenes: ruw.scenes.map((s) => {
  const begin = klok;
  const zinnen = s.zinnen.map((z) => {
    const w = z.tekst.split(' ');
    const van = klok;
    const lengte = z.tekst === 'Follow' ? 0.6 : DUUR;
    klok += lengte;
    return {tekst: z.tekst, begin: van, eind: klok - 0.2, woorden: w.map((woord, i): Woord => ({woord, begin: van + i * 0.3, eind: van + (i + 1) * 0.3 - 0.04}))};
  });
  return {id: s.id, begin, eind: klok, zinnen};
})};
ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(tijdlijn.duur), '-c:a', 'pcm_s16le', `${map}/stil.wav`);
const zet = (naam: string, d: unknown) => writeFileSync(`${map}/${naam}.json`, JSON.stringify(d));
zet('aflevering', aflevering);
zet('tijdlijn', tijdlijn);
zet('beeld', Object.fromEntries(aflevering.scenes.flatMap((s) => s.visuals.flatMap(beeldenVan)).filter((b) => beelden[b.beeld]).map((b) => [b.beeld, beelden[b.beeld]])));

mkdirSync(values.uit, {recursive: true});
const chromiumOptions = {gl: 'swangle' as const};
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const inputProps = {naam: NAAM, theme, zones: values.zones, proef: {grond: values.grond, ondertitel: values.ondertitel !== 'uit'}, aflevering: null, tijdlijn: null, reeksen: {}, beelden: {}, geo: {}};
const puppeteerInstance = await openBrowser('chrome', {chromiumOptions, browserExecutable});
const gedeeld = {serveUrl, inputProps, puppeteerInstance, chromiumOptions, browserExecutable, timeoutInMilliseconds: 90000};
const composition = await selectComposition({...gedeeld, id: 'Nieuwsaflevering'});
const staart = [theme, values.rand && 'rand', values.grond !== 'kaart' && values.grond, values.ondertitel === 'uit' && 'zonder-ondertitel'].filter(Boolean).join('-');
if (values.film) {
  await renderMedia({...gedeeld, composition, codec: 'h264', crf: 20, concurrency: 4, outputLocation: `${values.uit}/film-${staart}.mp4`, frameRange: [0, Math.round(rij.length * DUUR * FPS) - 1]});
  console.log(`${values.uit}/film-${staart}.mp4`);
} else {
  const bestanden = rij.map((v, i) => `${values.uit}/${staart}-${String(values.rand ? i + 1 : REGISTER[v.soort].nr).padStart(2, '0')}-${v.soort}.png`);
  let volgende = 0;
  await Promise.all(Array.from({length: 4}, async () => {
    for (let i = volgende++; i < rij.length; i = volgende++) await renderStill({...gedeeld, composition, frame: Math.round((i + 0.78) * DUUR * FPS), output: bestanden[i], imageFormat: 'png'});
  }));
  const PER = Math.min(6, rij.length);
  const plek = bestanden.map((_, i) => `${(i % PER) * 364}_${Math.floor(i / PER) * 644}`);
  if (rij.length > 1) ff(...bestanden.flatMap((b) => ['-i', b]), '-filter_complex', `${bestanden.map((_, i) => `[${i}:v]scale=360:640,format=rgb24,pad=364:644[v${i}];`).join('')}${bestanden.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${rij.length}:layout=${plek.join('|')}:fill=white`, '-frames:v', '1', '-q:v', '2', `${values.uit}/blad-${staart}.jpg`);
  console.log(`${rij.length} beelden in ${values.uit}/, blad in blad-${staart}.jpg`);
}
await puppeteerInstance.close({silent: true});
rmSync(map, {recursive: true, force: true});
