import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {leesAtlas} from '../scripts/geocontrole.ts';
import * as THREE from 'three';
import {ligtIn, type Plek} from '../src/geo/rekenen.ts';
import {maakLens, type Lens} from '../src/kaart/projectie.ts';
import {schaalVan} from '../src/kaart/schaal.ts';
import {CATALOGUS, vind, zoek} from '../src/library/catalog/index.ts';
import {overslag, OVERSLAG_DUUR, FASEN, CONTAINERHOOGTE} from '../src/library/animations/overslag.ts';
import {kaartmodel, type KaartId} from '../src/library/geography/modellen.ts';
import {leg, maakRoute, maatVan, opRoute, schermvak, type Kaartobject} from '../src/library/geography/tekenen.ts';
import {HAVENKRAAN} from '../src/library/objects/infrastructure/harbour-crane.maten.ts';
import {maakVliegtuig} from '../src/library/objects/aviation/passenger-aircraft.ts';
import {maakPlatform} from '../src/library/objects/energy/offshore-platform.ts';
import {maakHavenkraan} from '../src/library/objects/infrastructure/harbour-crane.ts';
import {maakContainerschip, stuwplan} from '../src/library/objects/maritime/container-ship.ts';
import {maakContainer} from '../src/library/objects/maritime/container.ts';
import {maakTanker} from '../src/library/objects/maritime/oil-tanker.ts';
import type {Model} from '../src/library/shared/model.ts';
import {OVERSLAGPLAN, STAPELTOP} from '../src/library/demos/havenplan.ts';
import {KADE, PLATFORMS, ROUTES} from '../src/library/demos/routes.ts';

const KAARTIDS: KaartId[] = ['oil-tanker', 'container-ship', 'passenger-aircraft', 'offshore-platform', 'harbour-crane'];
const MODELLEN: Record<string, () => Model<never>> = {'oil-tanker': maakTanker, 'container-ship': maakContainerschip, container: maakContainer, 'passenger-aircraft': maakVliegtuig, 'offshore-platform': () => maakPlatform({onderwater: 75}), 'harbour-crane': maakHavenkraan} as never;
// Node heeft geen canvas. De modellen maken er één voor lichte slijtage in de verf, en die doet er voor de vorm niet toe.
(globalThis as {document?: unknown}).document ??= {createElement: () => ({getContext: () => ({createImageData: (b: number, h: number) => ({data: new Uint8ClampedArray(b * h * 4)}), putImageData: () => undefined})})};
const gemaakt = new Map<string, Model<never>>(), model = (id: string) => { let m = gemaakt.get(id); if (!m) gemaakt.set(id, (m = MODELLEN[id]())); return m; };
const stand = (p: Partial<Lens['stand']> = {}) => maakLens({lon: 3, lat: 54, breedte: 1100, kanteling: 32, hoogte: 0.5, draaiing: 0, ...p});
/** De plek van elk punt van een model in de wereld, als lange rij getallen. */
const punten = (m: Model<never>) => { const uit: number[] = []; m.groep.updateMatrixWorld(true); m.groep.traverse((o) => { uit.push(...o.matrixWorld.elements); if (o instanceof THREE.InstancedMesh) uit.push(o.count); }); return uit; };

test('catalogus: unieke ids, bestaande bestanden en geldige verwijzingen', () => {
  const ids = CATALOGUS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length, ids.filter((i, k) => ids.indexOf(i) !== k).join(', '));
  for (const i of CATALOGUS) {
    for (const veld of [i.naam, i.nl, i.uitleg, i.voorbeeld, i.bestand, i.techniek]) assert.ok(veld?.trim(), `${i.id} mist een veld`);
    assert.ok(i.formats.length, i.id);
    if (i.waar === 'hier') assert.ok(existsSync(i.bestand), `${i.id}: ${i.bestand} bestaat niet`);
    if (i.opvolger) assert.equal(vind(i.opvolger)?.waar, 'hier', `${i.id} verwijst naar ${i.opvolger}`);
    if (i.opvolger) assert.notEqual(vind(i.opvolger)?.id, i.id);
  }
});
test('catalogus: nieuwe voorwerpen zijn nog niet goedgekeurd en hun niveaus bestaan echt', () => {
  const nieuw = CATALOGUS.filter((i) => i.bestand.startsWith('src/library/') && i.waar === 'hier');
  assert.deepEqual(nieuw.map((i) => i.id).sort(), Object.keys(MODELLEN).sort());
  for (const i of nieuw) {
    assert.ok(!(i.approved && i.status !== 'approved'), `${i.id}: approved en status spreken elkaar tegen`);
    assert.equal(i.niveaus.includes('map'), (KAARTIDS as string[]).includes(i.id), i.id);
    assert.ok(i.niveaus.includes('detailed') && i.id in MODELLEN, i.id);
    assert.ok(i.beperkingen.length, `${i.id} noemt geen beperking`);
  }
});
test('vindbaarheid: acht gewone opdrachten geven de juiste voorwerpen vooraan', () => {
  const vragen: [string, string[], number][] = [
    ['Maak een explainer over het belang van de Straat van Hormuz', ['oil-tanker'], 2],
    ['Maak een nieuwsitem over een containerschip dat vertraging heeft bij het Suezkanaal', ['container-ship'], 1],
    ['Maak een explainer over hoe wereldhandel werkt', ['container-ship', 'container', 'harbour-crane'], 6],
    ['Maak een explainer over de winning van olie op zee', ['offshore-platform'], 1],
    ['Maak een nieuwsitem over internationale luchtvaart', ['passenger-aircraft'], 1],
    ['Maak een explainer over containeroverslag in een haven', ['harbour-crane', 'container'], 3],
    ['Maak een explainer over stijgende olieprijzen', ['oil-tanker', 'offshore-platform'], 6],
    ['Maak een geografische uitleg van de internationale scheepvaart', ['container-ship', 'oil-tanker'], 3],
    ['Make an explainer about offshore gas', ['offshore-platform'], 1],
  ];
  for (const [vraag, ids, top] of vragen) { const uit = zoek(vraag).slice(0, top).map((t) => t.item.id); for (const id of ids) assert.ok(uit.includes(id), `"${vraag}" gaf ${uit.join(', ')} en mist ${id}`); }
  assert.equal(zoek('chip')[0].item.id, 'chip');
  assert.deepEqual(zoek('zzzz qqqq'), []);
});
test('de ingang voor de kaart laadt three niet', () => {
  const gezien = new Set<string>();
  const loop = (b: string) => {
    if (gezien.has(b)) return; gezien.add(b);
    for (const [, v] of readFileSync(b, 'utf8').matchAll(/^(?:import|export) [^'"\n]*from '([^']+)'/gm)) { assert.ok(v !== 'three' && !v.startsWith('three/'), `${b} haalt ${v} binnen`); if (v.startsWith('.')) loop(join(b, '..', v)); }
  };
  loop('src/library/kaart.ts'); loop('src/library/catalog/index.ts');
  assert.ok(gezien.size > 8);
});
test('bestaande code hangt niet van de bibliotheek af', () => {
  const zoekIn = (map: string): string[] => readdirSync(map, {withFileTypes: true}).flatMap((d) => (d.isDirectory() ? (join(map, d.name) === 'src/library' ? [] : zoekIn(join(map, d.name))) : [join(map, d.name)]));
  for (const b of zoekIn('src').filter((b) => /\.tsx?$/.test(b))) assert.ok(!/from '[^']*library\//.test(readFileSync(b, 'utf8')), `${b} gebruikt de bibliotheek al. Dat is een besluit van de hoofdontwikkelaar, pas dan deze test bewust aan.`);
});

test('kaart: elke maatklasse oogt even groot als de goedgekeurde maten', () => {
  for (const id of KAARTIDS) for (const klasse of ['klein', 'middel', 'groot'] as const) { const m = kaartmodel(id), k = maatVan(m, klasse); assert.ok(Math.abs(k * Math.sqrt(m.omvang[0] * m.omvang[1]) - schaalVan(9)![klasse].gewoon) < 1e-9, `${id} ${klasse}`); }
  const [echt] = [kaartmodel('oil-tanker')]; const x = echt.delen.flatMap((d) => [d.min[0], d.max[0]]);
  assert.ok(Math.abs(Math.max(...x) - Math.min(...x) - echt.omvang[0]) < 0.06, 'de omvang klopt met de vorm');
});
test('kaart: een voorwerp groeit niet mee bij inzoomen', () => {
  const breed = (breedte: number, id: KaartId) => { const v = schermvak(leg(stand({breedte}), {id, plaats: [3, 54], koers: 90}).vlakken)!; return v[2] - v[0]; };
  for (const id of KAARTIDS) { const [a, b] = [breed(2500, id), breed(200, id)]; assert.ok(Math.abs(a / b - 1) < 0.12, `${id}: ${a.toFixed(0)} en ${b.toFixed(0)} pixels`); assert.ok(a < 420 && a > 45, `${id} is ${a.toFixed(0)} pixels breed`); }
});
test('kaart: de boeg wijst in de koers en een route geeft de richting van de lijn', () => {
  for (const id of ['oil-tanker', 'container-ship', 'passenger-aircraft'] as const) for (const [koers, dx, dy] of [[0, 0, -1], [90, 1, 0], [180, 0, 1], [270, -1, 0]] as const) {
    const {k} = leg(stand({kanteling: 0}), {id, plaats: [3, 54], koers}), [a, b] = [k(0, 0)!, k(0.5, 0)!], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    assert.ok(((b[0] - a[0]) * dx + (b[1] - a[1]) * dy) / l > 0.97, `${id} met koers ${koers}`);
  }
  const oost = opRoute(maakRoute([[0, 50], [1, 50], [2, 50]]), 0.5, 5), noord = opRoute(maakRoute([[0, 50], [0, 51], [0, 52]]), 0.5, 5);
  assert.ok(Math.abs(oost.koers - 90) < 2 && Math.abs(((noord.koers + 180) % 360) - 180) < 2, `${oost.koers} en ${noord.koers}`);
});
test('kaart: geen sprongen in plek of koers langs een route, ook niet aan de uiteinden', () => {
  for (const [naam, r] of Object.entries(ROUTES)) {
    const l = maakRoute(r), n = 240; let vorig = opRoute(l, 0, l.lengte * 0.05);
    for (let i = 1; i <= n; i++) {
      const nu = opRoute(l, i / n, l.lengte * 0.05), draai = Math.abs(((nu.koers - vorig.koers + 540) % 360) - 180);
      assert.ok(draai < 8, `${naam} draait ${draai.toFixed(1)} graden in één stap`);
      assert.ok(Math.hypot((nu.plaats[0] - vorig.plaats[0]) * 0.6, nu.plaats[1] - vorig.plaats[1]) * 111 < (l.lengte / n) * 2.2, `${naam} springt`);
      assert.ok(Math.abs(nu.helling) <= 14);
      vorig = nu;
    }
  }
});
test('kaart: schepen varen over water, platforms staan op zee en de kraan op land', () => {
  const atlas = leesAtlas();
  // `ligtIn` ziet een ring bij 180 graden ook aan de andere kant van de wereld. Daarom eerst het vak, net als in src/geo/controle.ts.
  const landen = Object.values(atlas.fijn.vlak).flat().map((v) => Array.from({length: v.ll.length / 2}, (_, i): Plek => [v.ll[2 * i] / 1000, v.ll[2 * i + 1] / 1000])), land = (p: Plek) => landen.some((r) => { const x = r.map((q) => q[0]); return p[0] >= Math.min(...x) && p[0] <= Math.max(...x) && ligtIn(p, [r]); });
  for (const naam of ['golf', 'maas', 'noordzee', 'kust', 'engels'] as const) { const l = maakRoute(ROUTES[naam]); for (let i = 0; i <= 60; i++) { const p = opRoute(l, i / 60, 10).plaats; assert.ok(!land(p), `${naam} gaat over land bij ${p.map((q) => q.toFixed(2))}`); } }
  for (const p of PLATFORMS) assert.ok(!land(p), `platform op land bij ${p}`);
  assert.ok(land(KADE), 'de kade ligt op land');
});
test('kaart: achter de horizon verdwijnt een voorwerp geleidelijk en zonder ongeldige punten', () => {
  const lens = stand({lon: 0, lat: 20, breedte: 15000, kanteling: 0}); let vorig = 1;
  for (let lon = 0; lon <= 180; lon += 1) for (const id of KAARTIDS) {
    const q = leg(lens, {id, plaats: [lon, 20], koers: 45});
    assert.ok(q.zicht >= 0 && q.zicht <= 1);
    if (id === 'oil-tanker') { assert.ok(Math.abs(q.zicht - vorig) < 0.3, `sprong bij ${lon}`); vorig = q.zicht; }
    if (q.zicht > 0) for (const v of q.vlakken) for (const p of v.punten) assert.ok(p.every(Number.isFinite), `${id} bij ${lon}`);
  }
  assert.equal(vorig, 0);
});
test('kaart: dezelfde vraag geeft dezelfde tekening, in elke volgorde', () => {
  const o: Kaartobject[] = [{id: 'container-ship', plaats: [3, 54], koers: 40, opties: {vulling: 0.5}}, {id: 'harbour-crane', plaats: [3, 54], opties: {slag: 0.2, hijs: 0.7}}, {id: 'oil-tanker', plaats: [3, 54], variant: 'warm'}];
  const nu = o.map((q) => JSON.stringify(leg(stand(), q).vlakken));
  for (const i of [2, 0, 1, 2]) assert.equal(JSON.stringify(leg(stand(), o[i]).vlakken), nu[i]);
  assert.throws(() => kaartmodel('onderzeeboot' as never), /Geen kaartuitvoering/);
});

test('3D: elk model heeft geldige geometrie, staat goed en heeft de opgegeven maat', () => {
  for (const id of Object.keys(MODELLEN)) {
    const m = model(id); m.zet(); let drie = 0;
    m.groep.traverse((o) => { if (o instanceof THREE.Mesh) { const g = o.geometry as THREE.BufferGeometry; for (const naam of ['position', 'normal']) assert.ok((g.attributes[naam]?.array as Float32Array | undefined)?.every(Number.isFinite), `${id}: ongeldige ${naam}`); drie += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    assert.ok(drie > 200 && drie < 120000, `${id} heeft ${drie} driehoeken`);
    const v = new THREE.Box3().setFromObject(m.groep).getSize(new THREE.Vector3());
    assert.ok(v.x > m.maat.lengte * 0.9 && v.x < m.maat.lengte * 1.5, `${id}: ${v.x.toFixed(1)} m lang en ${m.maat.lengte} opgegeven`);
    assert.ok(m.delen.length && m.delen.every((d) => /^[a-z-]+$/.test(d)), id);
  }
});
test('3D: de toestand hangt niet af van eerdere frames', () => {
  const rij: [string, object, object][] = [['oil-tanker', {lading: 1, deining: 0.6}, {lading: 0}], ['container-ship', {geladen: 0.4, diepgang: 0.2}, {geladen: 1, deining: -1}], ['passenger-aircraft', {onderstel: 0, helling: 12}, {stijging: 8}], ['offshore-platform', {kraan: 60, boor: 1}, {kraan: -20}], ['harbour-crane', {kar: 50, hijs: 10, klem: 1}, {giek: 1, kar: -5}]];
  for (const [id, a, b] of rij) {
    const m = model(id) as Model<object>; m.zet(a); const eerst = punten(m as never);
    m.zet(b); assert.notDeepEqual(punten(m as never), eerst, `${id} beweegt niet`);
    m.zet(a); assert.deepEqual(punten(m as never), eerst, id);
    assert.ok(eerst.every(Number.isFinite), id); m.zet();
  }
});
test('3D: uitlichten en verbergen zijn helemaal terug te draaien en een onbekend deel geeft een duidelijke fout', () => {
  for (const id of Object.keys(MODELLEN)) {
    const m = model(id), stoffen = () => { const uit: unknown[] = []; m.groep.traverse((o) => { if (o instanceof THREE.Mesh) uit.push((o.material as THREE.Material).uuid); }); return uit; }, was = stoffen();
    m.nadruk({deel: m.delen[0], u: 1}); assert.notDeepEqual(stoffen(), was, id); m.nadruk(null); assert.deepEqual(stoffen(), was, id);
    m.verberg([m.delen[0]]); assert.equal(m.groep.getObjectByName(m.delen[0])!.visible, false); m.verberg([]); assert.equal(m.groep.getObjectByName(m.delen[0])!.visible, true);
    assert.throws(() => m.nadruk({deel: 'bestaat-niet', u: 1}), /Kies uit/);
  }
});
test('containerschip: de vulling loopt van leeg naar vol, geen container zweeft en laden gaat van onder naar boven', () => {
  const n = [0, 0.25, 0.5, 0.75, 1].map((vulling) => stuwplan({vulling}).containers.length);
  assert.equal(n[0], 0); for (let i = 1; i < 5; i++) assert.ok(n[i] > n[i - 1], n.join(' '));
  const {containers} = stuwplan({}), vak = (p: number[]) => p.map((q) => Math.round(q * 0.9)).join(' '), plekken = new Set(containers.map((c) => vak(c.plaats))), onder = Math.min(...containers.map((c) => c.plaats[1]));
  assert.equal(plekken.size, containers.length, 'geen twee containers op één plek');
  // Elke container komt na die eronder. Dus ook halverwege het laden hangt er geen in de lucht.
  const staat = new Set<string>();
  for (const c of containers) { if (c.plaats[1] > onder + 1) assert.ok(staat.has(vak([c.plaats[0], c.plaats[1] - 2.61, c.plaats[2]])), `container zweeft op ${c.plaats}`); staat.add(vak(c.plaats)); }
});

test('overslag: begint en eindigt goed en beweegt vloeiend', () => {
  const a = overslag(-5, OVERSLAGPLAN), b = overslag(OVERSLAG_DUUR + 5, OVERSLAGPLAN);
  assert.deepEqual(a.container, OVERSLAGPLAN.van); assert.equal(a.kraan.klem, 0); assert.ok(a.los);
  assert.deepEqual(b.container, OVERSLAGPLAN.naar); assert.equal(b.kraan.klem, 0); assert.ok(b.los);
  assert.equal(FASEN.length, 8);
  let v = a; for (let t = 0; t <= OVERSLAG_DUUR; t += 1 / 30) { const n = overslag(t, OVERSLAGPLAN); assert.ok(Math.hypot(n.container[0] - v.container[0], n.container[1] - v.container[1]) < 1.9, `sprong op ${t.toFixed(2)} s`); assert.ok(Math.abs(n.kraan.kar - v.kraan.kar) < 1.9 && Math.abs(n.kraan.hijs - v.kraan.hijs) < 1.7); assert.ok(n.fase >= v.fase); v = n; }
});
test('overslag: de container gaat niet door schip, kraan of kade', () => {
  for (let t = 0; t <= OVERSLAG_DUUR; t += 1 / 60) {
    const {container: [x, y], kraan, los} = overslag(t, OVERSLAGPLAN);
    assert.ok(y >= Math.min(OVERSLAGPLAN.van[1], OVERSLAGPLAN.naar[1]) - 1e-6, 'nooit onder de kade');
    assert.ok(kraan.hijs <= HAVENKRAAN.HIJS_MAX + 1e-6 && kraan.kar <= HAVENKRAAN.ARM && kraan.kar >= -HAVENKRAAN.SPOOR - HAVENKRAAN.ACHTER);
    // Rijdt de container opzij boven het schip, dan boven de hoogste stapel.
    if (Math.abs(x - OVERSLAGPLAN.van[0]) > 0.3 && x > 2) assert.ok(y > STAPELTOP, `door een stapel op ${t.toFixed(2)} s`);
    for (const balk of [0, -HAVENKRAAN.SPOOR]) if (Math.abs(x - balk) < 2.2) assert.ok(y > HAVENKRAAN.DREMPEL, `door de drempel op ${t.toFixed(2)} s`);
    if (!los) assert.ok(Math.abs(kraan.hijs - CONTAINERHOOGTE - y) < 1e-6, 'de container hangt aan de grijper');
  }
});
