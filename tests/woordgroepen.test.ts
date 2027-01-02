import assert from 'node:assert/strict';
import test from 'node:test';
import type {Tijdlijn} from '../src/aflevering.ts';
import {ENKEL, knipVoor, maakOndertitels} from '../src/ondertitels.ts';
import {breukstraf, inCijfers} from '../src/woordgroepen.ts';

const woorden = (zin: string) => zin.split(' ').map((woord, i) => ({woord, begin: i * 0.35, eind: i * 0.35 + 0.3}));
const tijdlijn = (zin: string) => { const w = woorden(zin); return {scenes: [{zinnen: [{tekst: zin, begin: 0, eind: w.at(-1)!.eind, woorden: w}]}]} as unknown as Tijdlijn; };
const blokken = (zin: string, regels: 1 | 2 = 1) => maakOndertitels(tijdlijn(zin), knipVoor(9, 'en', regels)).map((o) => o.regels.map((r) => r.map((w) => w.woord).join(' ')).join(' / '));

test('uitgesproken getallen staan in cijfers, met de tijd van alle woorden samen', () => {
  const tekst = (z: string) => inCijfers(woorden(z)).map((w) => w.woord).join(' ');
  assert.equal(tekst('Each side freed seven hundred prisoners of war.'), 'Each side freed 700 prisoners of war.');
  assert.equal(tekst('About four thousand and seven people, twenty-four children'), 'About 4,007 people, 24 children');
  assert.equal(tekst('It costs two million euros, or five percent.'), 'It costs 2 million euros, or 5 percent.');
  assert.equal(tekst('one hundred and twenty thousand homes'), '120,000 homes');
  // Kleine getallen, samenstellingen en breuken blijven zoals ze klinken.
  for (const z of ['Ukraine says six civilians died in a two-day truce.', 'about a fifth of the oil', 'one and a half years', 'No one came.']) assert.equal(tekst(z), z);
  const w = inCijfers(woorden('freed seven hundred people'))[1];
  assert.ok(Math.abs(w.begin - 0.35) < 1e-9 && Math.abs(w.eind - 1.0) < 1e-9);
});

test('een getal, naam, datum of ontkenning breekt niet over twee ondertitels', () => {
  const zinnen = ['Each side freed seven hundred prisoners of war.', 'The flood left more than three million people without power.', 'On Friday the United States said it would not attack Iran.', 'The talks start on 3 January in the city of Tehran.', 'They were never told about the price of twelve billion dollars.'];
  for (const z of zinnen) for (const regels of [1, 2] as const) {
    const delen = blokken(z, regels).flatMap((b) => b.split(' / '));
    for (const d of delen.slice(0, -1)) {
      const tot = delen.slice(0, delen.indexOf(d) + 1).join(' ').split(' ').length;
      assert.ok(breukstraf(inCijfers(woorden(z)), tot) < 24, `"${d}" breekt in "${z}"`);
    }
    assert.ok(delen.every((d) => d.length <= 27));
  }
  assert.deepEqual(blokken('Each side freed seven hundred prisoners of war.'), ['Each side freed', '700 prisoners of war.']);
});

test('eerdere versies van het format en Nederlands houden hun ondertitel', () => {
  const t = tijdlijn('Each side freed seven hundred prisoners of war.');
  assert.deepEqual(maakOndertitels(t, knipVoor(8, 'en', 1)), maakOndertitels(t, ENKEL));
  assert.deepEqual(maakOndertitels(t, knipVoor(9, 'nl', 2)), maakOndertitels(t));
});

test('alleen het nieuwsformat vanaf versie 9 groepeert, eerdere films en andere formats niet', () => {
  for (const f of [undefined, 3, 8, 101]) assert.equal(knipVoor(f, 'en', 1).groepen, false, String(f));
  assert.equal(knipVoor(9, 'nl', 1).groepen, false);
});
