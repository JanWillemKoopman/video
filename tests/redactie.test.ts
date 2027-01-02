import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {formatVan} from '../src/aflevering.ts';
import {gerangschikt, keurRanglijst, onafhankelijk, ranglijstSchema, score, WEGING} from '../src/ranglijst.ts';
import {keuzefouten} from '../scripts/voorbereiden.ts';

const echt = () => ranglijstSchema.parse(JSON.parse(readFileSync('redactie/2026-12-30-wereldweek-longlist.json', 'utf8')));

test('de weging telt op tot honderd procent en beeld telt niet mee', () => {
  assert.equal(Number(Object.values(WEGING).reduce((a, b) => a + b, 0).toFixed(6)), 1);
  assert.ok(!Object.keys(WEGING).some((k) => /beeld|kaart|video/.test(k)));
  assert.equal(score({scores: {geopolitiek: 10, impact: 6, prominentie: 10, gevolgen: 10, nieuw: 10, publiek: 10}}), 9.2);
});

test('de ranglijst van de eerste internationale weekaflevering klopt met de berichten', () => {
  const r = echt();
  assert.deepEqual(keurRanglijst(r, r.gekozen), []);
  assert.deepEqual(new Set(r.gekozen), new Set(gerangschikt(r).slice(0, 5).map((k) => k.id)));
  assert.match(keurRanglijst(r, [...r.gekozen].reverse()).join(), /de ranglijst koos/);
  assert.deepEqual(keurRanglijst(r, ['bericht-1', 'bericht-2', 'bericht-3', 'bericht-4']), [], 'net na scripts/nieuw.ts is er nog niets te vergelijken');
});

test('hetzelfde persbericht op twee sites is één bevestiging', () => {
  const b = (uitgever: string, herkomst?: string) => ({uitgever, url: 'https://example.org', herkomst});
  assert.equal(onafhankelijk({bronnen: [b('A', 'Reuters'), b('B', 'Reuters')]}), 1);
  const r = echt();
  const k = r.kandidaten.find((x) => x.id === r.gekozen[0])!;
  k.bronnen = [b('A', 'Reuters'), b('B', 'Reuters')];
  assert.match(keurRanglijst(r).join(), /één onafhankelijke bron/);
});

test('een hoger bericht overslaan vraagt om een reden', () => {
  const r = echt();
  const weg = r.gekozen.at(-1)!;
  r.gekozen = [...r.gekozen.slice(0, -1), gerangschikt(r).at(-1)!.id];
  delete r.afwijking;
  assert.ok(keurRanglijst(r).some((f) => f.includes(`"${weg}"`) && f.includes('afwijking')));
});

test('een ontwikkeling buiten de periode en een korte longlist vallen op', () => {
  const r = echt();
  r.kandidaten[0].datum = '2026-11-01';
  r.kandidaten = r.kandidaten.slice(0, 8);
  const uit = keurRanglijst(r).join();
  assert.match(uit, /valt buiten de periode/);
  assert.match(uit, /8 kandidaten/);
});

test('een internationale weekaflevering heeft vijf berichten en altijd een ranglijst', () => {
  assert.equal(formatVan({werkwijze: 3, selectie: {bereik: 'wereld'}}).berichten, 5);
  assert.equal(formatVan({werkwijze: 3, selectie: {bereik: 'wereld', berichten: 4}}).berichten, 4);
  assert.equal(formatVan({werkwijze: 3, selectie: {}}).berichten, 6);
  assert.match(keuzefouten('bestaat-niet', {selectie: {bereik: 'wereld'}, scenes: []}).join(), /ranglijst/);
  assert.deepEqual(keuzefouten('bestaat-niet', {selectie: {}, scenes: []}), []);
});
