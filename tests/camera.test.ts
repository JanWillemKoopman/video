import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, zoekMoment, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {controleerCamera} from '../src/camera/controle.ts';
import {berekenCamera} from '../src/camera/plan.ts';
import {hoofddeel} from '../src/camera/onderwerpen.ts';
import {CAMERAS, GRENS} from '../src/camera/soorten.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {bol, maakLens, projecteer} from '../src/kaart/projectie.ts';
import {FPS} from '../src/maten.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import {CAMERAVOORBEELDEN, type Cameravoorbeeld} from '../scripts/camerademo-voorbeelden.ts';
import {maakDemo} from '../scripts/camerademo.ts';
import {maatVan, sleutelVan} from '../scripts/camerasleutel.ts';
import {leesAtlas, leesGeo} from '../scripts/geocontrole.ts';
import {raamwerk} from '../scripts/nieuw.ts';

const lees = (pad: string) => JSON.parse(readFileSync(pad, 'utf8'));
const NAAM = '2026-12-30-wereldweek-v4';
const VORIG = '2026-12-30-wereldweek-v3';
const ruw = () => lees(`afleveringen/${NAAM}.json`);
const a = afleveringSchema.parse(ruw());
const t = lees(`opname/${NAAM}/tijdlijn.json`) as Tijdlijn;
const beelden = maatVan(NAAM, a);
const inv = {t, atlas: leesAtlas(), geo: leesGeo(NAAM, a), vak: VAKKEN.NOS, beelden};
const klachten = (x: unknown) => afleveringSchema.safeParse(x).error?.issues.map((i) => i.message).join(' ') ?? '';
const naar = (s: Aflevering['scenes'][number], k = 0) => s.camera[k].naar as Exclude<Aflevering['scenes'][number]['camera'][number]['naar'], string | undefined>;

const los = (rij: Cameravoorbeeld[]) => maakDemo('test', rij, {poetin: {breedte: 900, hoogte: 1200, vrij: {pad: '', vak: undefined}}, toscane: {breedte: 1280, hoogte: 854}} as never);
const demo = los(CAMERAVOORBEELDEN);
const scene = (id: string) => demo.aflevering.scenes.find((s) => s.id === id)!;
/** Waar een plek staat op een deel van de zin van een voorbeeld. */
const plek = (id: string, p: [number, number], deel = 0.7) => {
  const s = demo.tijdlijn.scenes.find((x) => x.id === id)!;
  return projecteer(maakLens(maakCamerapad(demo.aflevering, demo.tijdlijn).stand(s.zinnen[0].begin + (s.zinnen[0].eind - s.zinnen[0].begin) * deel)), bol(...p));
};
const inVeld = (q: readonly number[] | null) => !!q && q[0] > GRENS.veld[0] && q[0] < GRENS.veld[2] && q[1] > GRENS.veld[1] && q[1] < GRENS.veld[3];

test('oude afleveringen houden tot op het frame hun eigen camera', () => {
  const vast = lees('tests/camerapaden.json') as Record<string, string>;
  assert.ok(Object.keys(vast).length >= 8);
  for (const [naam, som] of Object.entries(vast)) {
    const oud = afleveringSchema.parse(lees(`afleveringen/${naam}.json`));
    const klok = lees(`opname/${naam}/tijdlijn.json`) as Tijdlijn;
    const pad = maakCamerapad(oud, klok);
    const h = createHash('sha256');
    for (let f = 0; f < klok.duur * FPS; f += 5) { const s = pad.stand(f / FPS); h.update([s.lon, s.lat, s.breedte, s.kanteling, s.hoogte, s.draaiing].map((v) => v.toFixed(5)).join()); }
    assert.equal(h.digest('hex').slice(0, 16), som, naam);
  }
});

test('de aflevering met automatische camera vertelt verder precies hetzelfde', () => {
  const kaal = (naam: string) => { const x = lees(`afleveringen/${naam}.json`); delete x.cameravoering; x.selectie.opdracht = ''; for (const s of x.scenes) delete s.camera; return x; };
  assert.deepEqual(kaal(NAAM), kaal(VORIG));
  const oud = lees(`opname/${VORIG}/tijdlijn.json`) as Tijdlijn;
  assert.deepEqual(t.scenes, oud.scenes);
  assert.ok(readFileSync(`opname/${NAAM}/voice-over.flac`).equals(readFileSync(`opname/${VORIG}/voice-over.flac`)));
});

test('elke shot van de weekaflevering is door het systeem gekozen en de berekening is te herhalen', () => {
  assert.ok(a.scenes.every((s) => s.camera.length && s.camera.every((c) => c.berekend?.zelf && !c.handmatig && !c.toon)));
  const schoon = ruw();
  for (const s of schoon.scenes) s.camera = [];
  const opnieuw = berekenCamera({a: afleveringSchema.parse(schoon), ...inv});
  assert.deepEqual(JSON.parse(JSON.stringify(opnieuw)), ruw().scenes.map((s: {camera: unknown}) => s.camera));
  assert.equal(sleutelVan(a, t, beelden, inv.geo), a.cameravoering!.sleutel);
});

test('een andere tekst, tijd of beeldmaat maakt de vastgelegde camera ongeldig', () => {
  const later = structuredClone(t);
  later.scenes[1].zinnen[0].woorden[0].begin += 0.1;
  assert.notEqual(sleutelVan(a, later, beelden, inv.geo), a.cameravoering!.sleutel);
  const anders = structuredClone(a);
  anders.scenes[0].markeringen[0].plaats = [0, 0];
  assert.notEqual(sleutelVan(anders, t, beelden, inv.geo), a.cameravoering!.sleutel);
  const [id] = Object.keys(beelden).filter((k) => JSON.stringify(a.scenes).includes(`"${k}"`));
  assert.notEqual(sleutelVan(a, t, {...beelden, [id]: {...beelden[id], breedte: 1}}, inv.geo), a.cameravoering!.sleutel);
});

test('de controle keurt de automatische camera goed en vindt de fouten in de oude', () => {
  const {uitslag, meting} = controleerCamera({a, ...inv});
  assert.deepEqual(uitslag.fouten, []);
  assert.ok(meting.goed > 0.95, String(meting.goed));
  const oud = afleveringSchema.parse(lees(`afleveringen/${VORIG}.json`));
  const vorig = controleerCamera({a: oud, ...inv});
  assert.ok(vorig.uitslag.fouten.some((m) => /beweegt rond de wissel van satellietbeeld/.test(m)));
  assert.ok(vorig.uitslag.fouten.some((m) => /"Kyiv".*niet te zien/.test(m)));
  assert.ok(vorig.meting.goed < meting.goed);
});

test('een camera die het onderwerp mist, springt of te snel gaat, valt door de mand', () => {
  const weg = structuredClone(a);
  naar(weg.scenes[2], 0).plaats = [100, -20];
  assert.ok(controleerCamera({a: weg, ...inv}).uitslag.fouten.some((m) => m.startsWith('oekraine')));
  // Pas later goed staan maakt het begin niet goed.
  const laat = structuredClone(a);
  naar(laat.scenes[3], 0).plaats = [-100, 40];
  assert.ok(controleerCamera({a: laat, ...inv}).uitslag.fouten.some((m) => m.startsWith('jemen')));
  const schuift = structuredClone(a);
  schuift.scenes[1].camera[1].zweef = {zoom: 0.02, draai: 0};
  assert.ok(controleerCamera({a: schuift, ...inv}).uitslag.fouten.some((m) => /satellietbeeld/.test(m)));
});

test('een satellietvergelijking staat op elk frame muurvast', () => {
  for (const [af, klok, id] of [[a, t, 'elnino'], [demo.aflevering, demo.tijdlijn, 'vergelijk']] as const) {
    const i = af.scenes.findIndex((s) => s.id === id);
    const wissel = af.scenes[i].geo.flatMap((g) => (g.soort === 'satelliet' ? g.beelden.map((b) => b.bij) : [])).filter((m) => m !== 'begin').at(-1)!;
    const op = zoekMoment(klok.scenes[i], wissel);
    const pad = maakCamerapad(af, klok);
    const eerst = JSON.stringify(pad.stand(op - 0.9));
    for (let s = op - 0.9; s < op + 0.9; s += 1 / FPS) assert.equal(JSON.stringify(pad.stand(s)), eerst, `${id} op ${s.toFixed(2)}`);
  }
});

test('nieuwe geografische situaties lossen zonder camerawaarden op', () => {
  assert.ok(CAMERAVOORBEELDEN.length >= 10);
  assert.ok(!/breedte|lon:|kanteling/.test(readFileSync('scripts/camerademo-voorbeelden.ts', 'utf8')));
  assert.deepEqual(demo.controle.uitslag.fouten, []);
  // Klein eiland: het vasteland van Sicilië is te zien. Zeer groot land: heel in beeld, ook over de datumgrens.
  assert.ok(inVeld(plek('eiland', [14.43, 35.89])) && inVeld(plek('eiland', [14.3, 37.1])));
  for (const p of [[30, 60], [96, 62], [170, 65]] as const) assert.ok(inVeld(plek('groot', [...p])), String(p));
  for (const p of [[-69.5, -18.5], [-70.9, -53.1]] as const) assert.ok(inVeld(plek('smal', [...p])), String(p));
  for (const p of [[4.6, 50.6], [5.6, 52.3], [6.1, 49.75]] as const) assert.ok(inVeld(plek('landen', [...p])), String(p));
  // De kortste kant op: Fiji en Samoa staan naast elkaar en niet aan twee kanten van de wereld.
  const [suva, apia] = [plek('datumgrens', [178.44, -18.14])!, plek('datumgrens', [-171.77, -13.83])!];
  assert.ok(inVeld(suva) && inVeld(apia) && apia[0] > suva[0] && naar(scene('datumgrens')).breedte < 2500);
  assert.ok(inVeld(plek('route', [28.05, -26.2])) && inVeld(plek('route', [-46.63, -23.55])));
  assert.ok(inVeld(plek('pool', [15.65, 78.22])));
  const breed = scene('stap').camera.map((_, k) => naar(scene('stap'), k).breedte);
  assert.ok(breed[0] > 3 * breed[1] && breed[1] > 2 * breed[2], breed.join());
  assert.ok(naar(scene('bol'), 1).breedte > 12000);
});

test('een hele bol draait door in de richting van aankomst en een detail niet', () => {
  for (const x of a.scenes) x.camera.forEach((c, k) => assert.equal(!!c.zweef?.oost, naar(x, k).breedte > GRENS.bol * 0.7, c.op));
  const elnino = a.scenes.find((x) => x.id === 'elnino')!.camera.at(-1)!;
  assert.ok(elnino.zweef!.oost! < 0, 'van Asunción naar de Stille Oceaan is naar het westen');
});

test('een land houdt zijn grote eilanden en laat verre delen weg', () => {
  const vak = (code: string) => { const p = hoofddeel(inv.atlas, code).flat(); return [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))]; };
  assert.ok(vak('GRC')[1] < 35.3, 'Kreta');
  assert.ok(vak('ITA')[0] < 9 && vak('ITA')[1] < 38, 'Sardinië en Sicilië');
  assert.ok(vak('USA')[2] < 50, 'Alaska');
  assert.ok(vak('NOR')[2] < 72, 'Spitsbergen');
  assert.ok(vak('FRA')[0] > -10 && vak('FRA')[1] > 41, 'Frans-Guyana');
});

test('een visual duwt het onderwerp opzij en een visual zonder compositie wordt geweigerd', () => {
  const moskou = CAMERAVOORBEELDEN.filter((d) => d.id === 'portret');
  const [met, zonder] = [moskou, moskou.map(({visuals: _, ...d}) => d)].map((rij) => los(rij).aflevering.scenes[0]) as [Aflevering['scenes'][number], Aflevering['scenes'][number]];
  assert.ok(naar(met).hoogte! < naar(zonder).hoogte! || naar(met).plaats[1] < naar(zonder).plaats[1]);
  assert.ok(met.camera[0].berekend!.cam.includes('CAM12') && !zonder.camera[0].berekend!.cam.includes('CAM12'));
  const x = ruw();
  delete x.scenes[0].visuals[0].compositie;
  assert.match(klachten(x), /heeft een "compositie" nodig/);
});

test('met de hand mag, maar alleen met een reden en nooit half', () => {
  const x = ruw();
  delete x.scenes[0].camera[0].berekend;
  assert.match(klachten(x), /met de hand gezet/);
  x.scenes[0].camera[0].handmatig = 'De redactie wil hier bewust alleen de haven laten zien';
  assert.equal(klachten(x), '');
  const v = afleveringSchema.parse(x);
  assert.deepEqual(berekenCamera({a: v, ...inv})[0][0].naar, v.scenes[0].camera[0].naar);
  const y = lees(`afleveringen/${VORIG}.json`);
  y.scenes[0].camera[0].toon = {kern: ['Havana'], waarom: 'Dit hoort hier niet te kunnen staan'};
  assert.match(klachten(y), /cameravoering/);
});

test('een nieuwe aflevering gebruikt de automatische camera vanzelf', () => {
  assert.equal(raamwerk('2027-01-06').cameravoering.versie, 2);
  const x = {...lees(`afleveringen/${VORIG}.json`), datum: '2027-01-06', periode: {van: '2026-12-31', tot: '2027-01-06'}};
  assert.match(klachten(x), /automatische camera/);
});

test('zestien mogelijkheden in het register, allemaal gebruikt en gedocumenteerd', () => {
  assert.deepEqual(CAMERAS.map((c) => c.nr), Array.from({length: 16}, (_, i) => `CAM${String(i + 1).padStart(2, '0')}`));
  const gebruikt = new Set([a, demo.aflevering].flatMap((x) => x.scenes.flatMap((s) => s.camera.flatMap((c) => c.berekend!.cam))));
  assert.deepEqual(CAMERAS.map((c) => c.nr).filter((n) => !gebruikt.has(n)), []);
  const doc = readFileSync('docs/camera.md', 'utf8');
  for (const c of CAMERAS) assert.ok(doc.includes(`| ${c.nr} | ${c.naam} | ${c.techniek} | ${c.wanneer} | ${c.hoe} |`), c.nr);
  for (const n of [GRENS.punt.europa.join(' tot '), GRENS.punt.wereld.join(' tot '), `${GRENS.zicht[1] * 100}%`]) assert.ok(doc.includes(n), n);
});

test('de diagnose zit nooit in een film', () => {
  const render = readFileSync('scripts/render.ts', 'utf8');
  assert.match(render, /values\.diagnose && \(!values\.beelden \|\| values\.publicatie\)\) throw/);
  assert.ok(readdirSync('afleveringen').every((f) => !readFileSync(`afleveringen/${f}`, 'utf8').includes('diagnose')));
  assert.ok(existsSync('src/camera/Diagnose.tsx'));
});
