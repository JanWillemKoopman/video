import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, formatVan} from '../src/aflevering.ts';
import {HUIDIG, keurDuur} from '../src/format.ts';
import {gesproken, luistervragen, toetsvragen} from '../scripts/gesproken.ts';
import {raamwerk} from '../scripts/nieuw.ts';

const nieuw = (selectie = {}) => ({werkwijze: 3, formaat: HUIDIG.versie, selectie: {bereik: 'wereld', ...selectie}}) as const;
const reden = 'Dit conflict vraagt uitleg over drie landen die de kijker niet kent';

test('de lengte houdt een nieuwe weekaflevering nooit tegen', () => {
  assert.equal(formatVan(nieuw()).duur, Infinity);
  assert.deepEqual([80, 89, 93, 95].map((d) => keurDuur(nieuw(), d)), [[], [], [], []]);
  assert.match(keurDuur(nieuw(), 97)[0], /^LET OP .*duurReden/);
  assert.ok(!/LET OP|WAARSCHUWING/.test(keurDuur(nieuw({duurReden: reden}), 97)[0]));
  // Boven de ruime grens blijft de waarschuwing staan, ook met een reden.
  for (const s of [{}, {duurReden: reden}]) assert.match(keurDuur(nieuw(s), 100.5)[0], /^WAARSCHUWING .*Beoordeel de tekst opnieuw/);
  for (const s of [{}, {duurReden: reden}]) assert.match(keurDuur(nieuw(s), 105.5)[0], /^WAARSCHUWING .*langer dan 105 s.*redigeer hem eerst/);
});

test('een eerdere versie en een lengte van de gebruiker blijven een grens', () => {
  for (const formaat of [1, 2, 3, 4]) {
    assert.equal(formatVan({...nieuw(), formaat}).duur, 90);
    assert.deepEqual(keurDuur({...nieuw(), formaat}, 97), []);
  }
  assert.equal(formatVan(nieuw({duur: 60})).duur, 60);
  assert.equal(formatVan({werkwijze: 3}).duur, 75);
});

test('de stem en de controle in Python oordelen hetzelfde', () => {
  const code = ['import sys, json', 'sys.path.insert(0, "scripts")', 'from formaat import grens, keur_duur', 'a, oud, kort = json.loads(sys.argv[1])',
    'print(json.dumps([grens(a), grens(oud), grens(kort)] + [(keur_duur(a, d) or "")[:5] for d in (89, 93, 97, 101, 106)] + [keur_duur(oud, 97)]))'].join('\n');
  const uit = JSON.parse(execFileSync('python3', ['-c', code, JSON.stringify([nieuw(), {...nieuw(), formaat: 4}, nieuw({duur: 60})])], {encoding: 'utf8'}));
  assert.deepEqual(uit, [null, 90, 60, '', '', 'LET O', 'WAARS', 'WAARS', null]);
});

test('het schema en een nieuw raamwerk kennen de ruime duur', () => {
  assert.equal(raamwerk('2027-01-06').formaat, HUIDIG.versie);
  const a = JSON.parse(readFileSync('afleveringen/2026-12-17-wereldweek-mvp5-2.json', 'utf8'));
  assert.equal(afleveringSchema.parse(a).selectie?.duurReden, a.selectie.duurReden);
});

test('de luistertoets vindt een bericht zonder land en laat een goed bericht met rust', () => {
  const zin = (...t: string[]) => [{zinnen: t.map((tekst) => ({tekst}))}];
  assert.equal(luistervragen(zin('In two days, more than 2,000 prisoners of war went free.', "It's the biggest swap of the whole war.")).length, 1);
  assert.deepEqual(luistervragen(zin('Russia and Ukraine exchanged more than 2,000 prisoners of war in two days.')), []);
  assert.equal(luistervragen(zin('In Serbia, a factory blew up.', 'This is the factory before.')).length, 1);
  assert.match(luistervragen(zin('That war also dominated the G20 in the US.'))[0], /That war/);
  assert.equal(gesproken([{zinnen: [{tekst: 'A.'}, {tekst: 'B.', origineel: {}}]}]), 'Item 1\nA.\n[another voice] B.');
  assert.equal(toetsvragen('bestaat-niet', HUIDIG.versie).length, 2);
  assert.deepEqual(toetsvragen('bestaat-niet', 4), []);
});
