import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dagwoorden, satellietflits} from '../src/waakhond.ts';

test('een zin die alleen vandaag klopt, valt op', () => {
  const z = (...t: string[]) => t.map((tekst) => ({tekst}));
  assert.deepEqual(dagwoorden(z('Today, he came home.', 'Tonight a two-day truce begins.', 'The river rose in December.')), ['Today, he came home.', 'Tonight a two-day truce begins.']);
  assert.deepEqual(dagwoorden(z('Vanavond begint het bestand.', 'Het bestand duurt twee dagen.')), ['Vanavond begint het bestand.']);
});

test('satellietbeelden die op hetzelfde woord wisselen, vallen op', () => {
  const g = (soort: string, bij: string, tot?: string) => ({soort, bij, tot});
  assert.deepEqual(satellietflits([g('satelliet', 'begin', 'In one'), g('satelliet', 'In one', 'Behind')]), ['In one']);
  assert.deepEqual(satellietflits([g('satelliet', 'begin', 'In one'), g('satelliet', 'never', 'Behind')]), []);
  assert.deepEqual(satellietflits([g('satelliet', 'begin', 'In one'), g('ontwikkeling', 'In one')]), []);
});
