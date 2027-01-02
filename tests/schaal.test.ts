import assert from 'node:assert/strict';
import test from 'node:test';
import {HUIDIG} from '../src/format.ts';
import {gewoneMaat, keurMaat, klasseVan, oog, OMVANG, schaalVan, vulMaten} from '../src/kaart/schaal.ts';
import {GEBOUWEN, VORMEN} from '../src/kaart/verhaalsoorten.ts';
import {gebouwVlakken, vlakken} from '../src/kaart/vormen.ts';

const schaal = schaalVan(HUIDIG.versie)!;
test('de tabel met afmetingen klopt met de getekende modellen', () => {
  const k = (v: number, r: number) => [v, r] as [number, number];
  for (const v of [...VORMEN, ...GEBOUWEN]) {
    const p = ((VORMEN as readonly string[]).includes(v) ? vlakken(v as never, k as never, 0, 0) : gebouwVlakken(v as never, k as never, 1)).flatMap((x) => x.punten);
    [0, 1].forEach((as) => assert.ok(Math.abs(Math.max(...p.map((q) => q[as])) - Math.min(...p.map((q) => q[as])) - OMVANG[v][as]) < 0.06, `${v} as ${as}`));
  }
});
test('een voorwerp zonder maat krijgt de gewone maat van zijn klasse', () => {
  for (const v of [...VORMEN, ...GEBOUWEN]) for (const n of [1, 3, 7]) assert.deepEqual(keurMaat(v, n, gewoneMaat(v, n, schaal), schaal), {});
  assert.equal(klasseVan('touringcar', 7), 'klein');
  assert.equal(klasseVan('vleugeldrone', 3), 'middel');
  assert.equal(klasseVan('werf', 1), 'groot');
  const vul = (formaat?: number) => (vulMaten({formaat, scenes: [{objecten: [{soort: 'eenheden', vorm: 'drone', aantal: 3}, {soort: 'eenheden', vorm: 'bus', maat: 0.2}], geo: [{soort: 'reis', voertuig: 'tanker', aantal: 4, trajecten: [{}]}]}]}) as {scenes: {objecten: {maat?: number}[]; geo: {maat?: number}[]}[]}).scenes[0];
  const nu = vul(HUIDIG.versie);
  assert.ok(Math.abs(oog('drone', nu.objecten[0].maat!) - schaal.middel.gewoon) < 0.001);
  assert.equal(nu.objecten[1].maat, 0.2);
  assert.ok(nu.geo[0].maat! > 0.1);
  // Eerdere afleveringen en de explainers hebben geen schaal en blijven zoals ze waren.
  for (const f of [8, 3, undefined]) assert.equal(vul(f).objecten[0].maat, undefined);
});
test('te klein en te groot zijn allebei een fout', () => {
  assert.match(keurMaat('werf', 1, 0.24, schaal).fout!, /te groot/);
  assert.match(keurMaat('touringcar', 7, 0.06, schaal).fout!, /te klein/);
  assert.ok(keurMaat('vleugeldrone', 3, 0.13, schaal).fout);
});
