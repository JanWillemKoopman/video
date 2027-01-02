/**
 * De demonstratie van de automatische camera, met situaties die in geen enkele aflevering voorkomen. Geen voorbeeld noemt een
 * coördinaat of zoom voor de camera.
 *
 *   node scripts/camerademo.ts                      (elk voorbeeld op een blad, met de gebruikte CAM-nummers)
 *   node scripts/camerademo.ts --diagnose           (hetzelfde blad met de uitleg van het systeem eroverheen)
 *   node scripts/camerademo.ts --soort route,bol    (alleen deze, met begin, midden en eind naast elkaar)
 *   node scripts/camerademo.ts --film               (alles achter elkaar)
 *   node scripts/camerademo.ts --keur               (alleen rekenen en controleren, zonder beeld)
 */
import {cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {afleveringSchema, type Aflevering, type Beeld, type Tijdlijn} from '../src/aflevering.ts';
import {controleerCamera} from '../src/camera/controle.ts';
import {berekenCamera} from '../src/camera/plan.ts';
import {CAMERAVERSIE} from '../src/camera/soorten.ts';
import {controleerLabels} from '../src/themas/nos/labelcontrole.ts';
import type {Bestanden} from '../src/geo/plan.ts';
import {HUIDIG} from '../src/format.ts';
import {FPS} from '../src/maten.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import {CAMERAVOORBEELDEN, LABELVOORBEELDEN, NAAMVOORBEELDEN, type Cameravoorbeeld} from './camerademo-voorbeelden.ts';
import {keurKaart, leesAtlas} from './geocontrole.ts';
import {blad, ff, maakKlok, openProefbank, opschrift, zetKlaar} from './proefbank.ts';

const GEO = ['maas-2016', 'maas-2025'];
const GEOMAP = 'public/geo/2026-12-29-v3';
const HERKOMST = {poetin: 'proef-composities', toscane: 'proef-verhaal'};
/** Rekent de camera van de voorbeelden uit. De test gebruikt dit ook, zonder beeld. */
export const maakDemo = (naam: string, rij: Cameravoorbeeld[], beelden: Record<string, Beeld>, formaat?: number) => {
  const tijdlijn: Tijdlijn = maakKlok(naam, rij.map((d) => ({...d, nr: d.id})), 1.8);
  const waarom = 'Voorbeeld uit de demonstratie van de camera';
  const ruw = {
    soort: 'demo', titel: 'Automatische camera', regie: false, werkwijze: 3, taal: 'en', theme: 'NOS', aanloop: 0, volg: {bij: 'Follow'}, cameravoering: {versie: CAMERAVERSIE},
    scenes: rij.map((d, i) => ({
      id: d.id, zinnen: tijdlijn.scenes[i].zinnen.map(({tekst}) => ({tekst})), camera: (d.camera ?? []).map((c, k) => ({...c, eerder: k ? 0.35 : 0})) as unknown[],
      markeringen: (d.punten ?? []).map((p) => ({bij: 'begin', tot: 'eind', ...p})), uitlichten: d.uitlichten ?? [], geo: (d.geo ?? []).map((g) => ({waarom, ...g})), objecten: d.objecten ?? [],
      visuals: (d.visuals ?? []).map(({v, in: c}) => ({...v, waarom, ...(c ? {compositie: {...c, waarom, dan: ((c as {dan?: object[]}).dan ?? []).map((x) => ({...x, waarom}))}} : {})})),
      alleenKaart: d.visuals ? [] : [{bij: 'begin', waarom: 'De kaart vertelt dit voorbeeld zelf'}],
    })),
  };
  const geo: Bestanden = Object.fromEntries(GEO.map((id) => [id, JSON.parse(readFileSync(`${GEOMAP}/${id}.json`, 'utf8'))]));
  const inv = {t: tijdlijn, atlas: leesAtlas(), geo, vak: VAKKEN.NOS, beelden};
  const camera = berekenCamera({a: afleveringSchema.parse(ruw), ...inv});
  ruw.scenes.forEach((s, i) => { s.camera = camera[i]; });
  // Het format wordt na de keuring gezet, want een losse demo heeft geen intro, ranglijst of vaste slotzin.
  const aflevering: Aflevering = {...afleveringSchema.parse(ruw), ...(formaat ? {formaat} : {})};
  return {aflevering, tijdlijn, controle: controleerCamera({a: aflevering, ...inv}), labels: controleerLabels(aflevering, tijdlijn, inv.atlas, geo, beelden)!};
};

const hoofd = async () => {
  const {values} = parseArgs({options: {soort: {type: 'string'}, uit: {type: 'string', default: 'uitvoer/camerademo'}, film: {type: 'boolean', default: false}, keur: {type: 'boolean', default: false}, diagnose: {type: 'boolean', default: false}, set: {type: 'string', default: 'camera'}, schaal: {type: 'string', default: '1'}}});
  const SET = values.set === 'namen' ? NAAMVOORBEELDEN : values.set === 'labels' ? LABELVOORBEELDEN : CAMERAVOORBEELDEN;
  const wens = values.soort?.split(',');
  const rij = SET.filter((d) => !wens || wens.includes(d.id));
  if (!rij.length) throw new Error(`Geen voorbeeld gevonden. Kies uit ${SET.map((d) => d.id).join(', ')}.`);
  const NAAM = `camerademo-${process.pid}`;
  for (const m of ['werk', 'geo']) mkdirSync(`public/${m}/${NAAM}`, {recursive: true});
  process.on('exit', () => { for (const m of ['werk', 'geo']) rmSync(`public/${m}/${NAAM}`, {recursive: true, force: true}); });
  for (const id of GEO) for (const e of ['json', 'webp']) cpSync(`${GEOMAP}/${id}.${e}`, `public/geo/${NAAM}/${id}.${e}`);
  const beelden = Object.fromEntries(Object.entries(HERKOMST).map(([id, editie]): [string, Beeld] => {
    const van = `public/beeld/${editie}`;
    const b = JSON.parse(readFileSync(`${van}/beeld.json`, 'utf8'))[id];
    const deel = {soort: 'foto', breedte: b.breedte ?? 1600, hoogte: b.hoogte ?? 900, credit: b.credit ?? ''} as const;
    if (!b.bestand || !existsSync(`${van}/${b.bestand}`)) return [id, {...deel, pad: '', proef: {toont: b.toont ?? id, status: 'Bestand niet aanwezig'}} as unknown as Beeld];
    cpSync(`${van}/${b.bestand}`, `public/werk/${NAAM}/${id}.jpg`);
    if (b.vrijstaand) cpSync(`${van}/${b.vrijstaand.bestand}`, `public/werk/${NAAM}/${id}-vrij.png`);
    return [id, {...deel, pad: `werk/${NAAM}/${id}.jpg`, ...(b.vrijstaand ? {vrij: {pad: `werk/${NAAM}/${id}-vrij.png`, vak: b.vrijstaand.vak}} : {})}];
  }));
  const {aflevering, tijdlijn, controle, labels} = maakDemo(NAAM, rij, beelden, values.set === 'namen' ? HUIDIG.versie : undefined);
  const kaart = keurKaart(NAAM, aflevering, tijdlijn, VAKKEN.NOS, beelden);
  const cams = aflevering.scenes.map((s) => [...new Set(s.camera.flatMap((c) => c.berekend!.cam))].sort());
  const regels = ['| Voorbeeld | Wat het test | Camera | Mogelijkheden | Oordeel |', '| --- | --- | --- | --- | --- |', ...rij.map((d, i) => {
    const c = aflevering.scenes[i].camera;
    return `| ${d.naam} | ${d.test} | ${c.map((x) => { const n = x.naar as {plaats: number[]; breedte: number}; return `${n.breedte < 100 ? n.breedte : Math.round(n.breedte)} km bij ${n.plaats.map((v) => v.toFixed(1)).join(', ')}`; }).join(', daarna ')} | ${cams[i].join(' ')} | ${c.map((x) => x.berekend!.oordeel).join(', ')} |`;
  })];
  mkdirSync(values.uit, {recursive: true});
  if (!wens) writeFileSync(`${values.uit}/overzicht.md`, `${regels.join('\n')}\n`);
  console.log(regels.slice(2).join('\n'));
  for (const m of [...controle.uitslag.fouten.map((x) => `CAMERA ${x}`), ...kaart.fouten.map((x) => `KAART ${x}`), ...labels.fouten.map((x) => `LABEL ${x}`), ...labels.waarschuwingen.map((x) => `LET OP ${x}`), ...controle.uitslag.waarschuwingen.map((x) => `LET OP ${x}`), ...controle.uitslag.suggesties.map((x) => `SUGGESTIE ${x}`)]) console.log(m);
  if (values.keur) return;
  ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(tijdlijn.duur), '-c:a', 'pcm_s16le', `public/werk/${NAAM}/stil.wav`);
  zetKlaar(NAAM, aflevering, tijdlijn, beelden);
  const bank = await openProefbank({naam: NAAM, theme: 'NOS', diagnose: values.diagnose});
  const onder = (i: number) => cams[i].join(' ');
  const staart = values.diagnose ? '-diagnose' : '';
  if (values.film) {
    const naam = `${values.set}demo${staart}`;
    const [ruw, uit, meting] = [`${values.uit}/ruw-${process.pid}.mp4`, `${values.uit}/${naam}.mp4`, `${values.uit}/${naam}-meting.json`];
    await bank.film(ruw, Math.floor(tijdlijn.scenes.at(-1)!.zinnen[0].eind * FPS), 0, {meting, scale: Number(values.schaal)});
    // De controle kijkt naar de film zonder opschrift, want dat hoort niet bij wat er getest wordt.
    console.log(spawnSync('python3', ['scripts/schermcontrole.py', '--film', ruw, meting], {encoding: 'utf8'}).stdout);
    rij.forEach((d, i) => console.log(`${tijdlijn.scenes[i].begin.toFixed(1)} s  ${d.naam}`));
    ff('-i', ruw, '-vf', rij.map((d, i) => opschrift(d.naam, onder(i), `:enable='between(t,${tijdlijn.scenes[i].begin + (i ? 0.3 : 0)},${tijdlijn.scenes[i].eind - 0.05})'`)).join(','), '-an', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', uit);
    rmSync(ruw);
    console.log(uit);
  } else {
    // Bij een voorbeeld met meer shots staat het laatste beeld van elke shot op het blad.
    const beeldjes = rij.flatMap((d, i) => {
      const {begin, eind} = tijdlijn.scenes[i].zinnen[0];
      const delen = wens ? [0.1, 0.5, 0.8] : d.camera || d.id === 'beweegt' || d.id === 'vergelijk' ? [0.3, 0.8] : [0.8];
      return delen.map((deel, k) => ({d, i, uit: `${values.uit}/${d.id}-${k + 1}${staart}.png`, frame: Math.round((begin + (eind - begin) * deel) * FPS)}));
    });
    await bank.beelden(beeldjes);
    for (const {d, i, uit} of beeldjes) { ff('-i', uit, '-vf', opschrift(d.naam, onder(i)), '-frames:v', '1', `${uit}.tmp.png`); cpSync(`${uit}.tmp.png`, uit); rmSync(`${uit}.tmp.png`); }
    blad(beeldjes.map((b) => b.uit), `${values.uit}/blad${wens ? '-keuze' : ''}${staart}.jpg`, wens ? 3 : 8);
    console.log(`${beeldjes.length} beelden, blad in ${values.uit}/`);
  }
  await bank.sluit();
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await hoofd();
