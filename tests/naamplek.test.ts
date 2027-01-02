/** Bewaakt dat een naam bij zijn eigen land of plaats staat, vanaf versie 10 van het format. De regels staan onder Namen en getallen in docs/camera.md. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {HUIDIG} from '../src/format.ts';
import {raakt, STAP, type Geplaatst} from '../src/geo/plaatsing.ts';
import {landOp} from '../src/geo/plan.ts';
import {codeVan} from '../src/kaart/atlas.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {bol, grondpunt, maakLens, projecteer} from '../src/kaart/projectie.ts';
import {maakDemo} from '../scripts/camerademo.ts';
import {NAAMVOORBEELDEN} from '../scripts/camerademo-voorbeelden.ts';
import {leesAtlas} from '../scripts/geocontrole.ts';

const beelden = {toscane: {breedte: 1280, hoogte: 854}} as never;
const demo = maakDemo('namen', NAAMVOORBEELDEN, beelden, HUIDIG.versie);
const oud = maakDemo('namen', NAAMVOORBEELDEN, beelden, 9);
const atlas = leesAtlas();
const camera = maakCamerapad(demo.aflevering, demo.tijdlijn);
const scene = (id: string) => demo.tijdlijn.scenes[NAAMVOORBEELDEN.findIndex((v) => v.id === id)];
const bij = (id: string, rij = demo.labels.plan.verslag) => rij.filter((p) => p.stuk.rang < 2 && p.stuk.van / 30 >= scene(id).begin - 0.1 && p.stuk.van / 30 < scene(id).eind);
/** Het land onder het midden van een label, per moment. Los van de plaatsing uitgerekend. */
const landen = (p: Geplaatst) => p.dozen.flatMap((d, i) => {
  if (!d) return [];
  const g = grondpunt(maakLens(camera.stand((i * STAP) / 30)), [(d[0] + d[2]) / 2, (d[1] + d[3]) / 2]);
  return [g && landOp(atlas, g)];
});
const gat = (p: Geplaatst, plek: [number, number]) => Math.max(0, ...p.dozen.flatMap((d, i) => {
  const s = d && projecteer(maakLens(camera.stand((i * STAP) / 30)), bol(...plek));
  return s ? [Math.hypot(Math.max(d[0] - s[0], 0, s[0] - d[2]), Math.max(d[1] - s[1], 0, s[1] - d[3]))] : [];
}));

test('van scherm naar kaart en terug komt op dezelfde plek uit', () => {
  const lens = maakLens({plaats: [51, 30], lon: 51, lat: 30, breedte: 3000, kanteling: 25, draaiing: 12, hoogte: 0.45} as never);
  for (const p of [[51, 30], [45, 35], [58, 22]] as [number, number][]) {
    const q = grondpunt(lens, projecteer(lens, bol(...p))!)!;
    assert.ok(Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6, String(q));
  }
  assert.equal(grondpunt(maakLens({lon: 0, lat: 0, breedte: 30000, kanteling: 0, draaiing: 0, hoogte: 0.5} as never), [2, 2]), null);
  assert.deepEqual([[51.4, 35.7], [51.2, 25.3], [6.1, 49.8], [52, 27]].map((p) => landOp(atlas, p as [number, number])), ['IRN', 'QAT', 'LUX', null]);
});

test('geen enkele landnaam ligt zonder lijn op een ander land', () => {
  for (const v of NAAMVOORBEELDEN) for (const p of bij(v.id)) {
    const code = codeVan(atlas, p.stuk.naam);
    if (!code) continue;
    const op = landen(p);
    assert.ok(op.length, `${v.id}: ${p.stuk.naam} is te zien`);
    // Tijdens de vlucht erheen schuift een naam langs de rand van het beeld. Daarna staat hij goed.
    assert.ok(p.lijn || op.filter((c) => c === code || c === null).length >= op.length * 0.85, `${v.id}: ${p.stuk.naam} ligt op ${[...new Set(op)]}`);
  }
  assert.deepEqual(demo.labels.waarschuwingen.filter((m) => m.includes('ander land')), []);
});

test('bij een overleg staat elke naam bij zijn eigen land, en niet halverwege de lijn', () => {
  const namen = ['Turkey', 'Saudi Arabia', 'Qatar', 'Egypt', 'Pakistan'];
  const nu = Object.fromEntries(bij('overleg').map((p) => [p.stuk.naam, p]));
  for (const n of namen) assert.ok(nu[n].staat > 0.9 * nu[n].kon, `${n} blijft staan`);
  for (const n of ['Turkey', 'Saudi Arabia', 'Egypt']) assert.ok(landen(nu[n]).filter((c) => c === codeVan(atlas, n) || c === null).length >= landen(nu[n]).length * 0.95, `${n} ${landen(nu[n])}`);
  // Zo ging het in versie 9: de naam van Qatar stond op Iran.
  const toen = bij('overleg', oud.labels.plan.verslag).find((p) => p.stuk.naam === 'Qatar')!;
  assert.ok(!toen.lijn && landen(toen).includes('IRN'));
});

test('een naam staat dicht bij zijn plek, en anders hangt hij aan een korte lijn', () => {
  for (const [id, naam, plek] of [['hormuz', 'Strait of Hormuz', [56.45, 26.55]], ['ruhr', 'Dortmund', [7.47, 51.51]], ['overleg', 'Tehran', [51.39, 35.69]], ['voorwerp', 'Havana', [-82.3348, 23.1443]]] as const) {
    const p = bij(id).find((q) => q.stuk.naam === naam)!;
    assert.ok(p.staat > 1, naam);
    assert.ok(gat(p, plek as never) <= (p.lijn ? 170 : 46), `${naam} op ${gat(p, plek as never).toFixed(0)} pixels`);
  }
  for (const v of NAAMVOORBEELDEN) for (const p of bij(v.id)) if (p.lijn) assert.ok(Math.hypot(...p.kant.d) < 330, `${p.stuk.naam} heeft een te lange lijn`);
});

test('namen raken elkaar, een beeld of een gebouw niet en blijven op één vaste kant', () => {
  const rij = demo.labels.plan.verslag;
  rij.forEach((p, i) => rij.slice(i + 1).forEach((q) => p.dozen.forEach((d, k) => { const e = q.dozen[k]; assert.ok(!(d && e && raakt(d, e, 0)), `${p.stuk.naam} en ${q.stuk.naam}`); })));
  assert.deepEqual(demo.labels.fouten, []);
  for (const v of NAAMVOORBEELDEN) for (const p of bij(v.id)) assert.ok(p.beurten.length <= 1, `${p.stuk.naam} knippert`);
  // De naam ligt naast de werf en niet eroverheen: het midden van het gebouw blijft vrij.
  const havana = bij('voorwerp').find((p) => p.stuk.naam === 'Havana')!;
  havana.dozen.forEach((d, i) => { const s = d && projecteer(maakLens(camera.stand((i * STAP) / 30)), bol(-82.3348, 23.1443)); if (s) assert.ok(!raakt(d, [s[0] - 30, s[1] - 60, s[0] + 30, s[1] + 20], 0)); });
});

test('dezelfde plaats met eerst wel en dan geen bijschrift is één label zonder gat', () => {
  const met = (formaat: number) => maakDemo('door', [{id: 'door', naam: 'Door', test: '', zin: 'In Havana there is a shipyard and later the city stays in view.', na: 1, punten: [
    {naam: 'Havana', plaats: [-82.3348, 23.1443], tot: 'later', ...{onderregel: 'Shipyard', onderregelBij: 'shipyard'}}, {naam: 'Havana', plaats: [-82.3348, 23.1443], bij: 'later'}]}], {}, formaat).labels.plan;
  assert.equal(met(9).labels.filter((l) => l.naam === 'Havana').length, 2);
  const [l, ...rest] = met(HUIDIG.versie).labels.filter((x) => x.naam === 'Havana');
  assert.equal(rest.length, 0);
  assert.equal(l.beurten.length, 1);
  assert.ok(l.onderregel === 'Shipyard' && l.onderregelTot! > l.onderregelVan!);
});
