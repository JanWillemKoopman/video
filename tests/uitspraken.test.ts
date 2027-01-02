/** Bewaakt de uitspraakkaarten vanaf versie 9 van het format. De regels staan onder Uitspraken in docs/visuals.md. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {afleveringSchema, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {keurUitspraken} from '../src/uitspraken.ts';
import {keur, visualSchema} from '../src/visuals/soorten.ts';

const NAAM = '2027-01-01-wereldweek-mvp6-2';
const lees = (n = NAAM) => ({a: afleveringSchema.parse(JSON.parse(readFileSync(`afleveringen/${n}.json`, 'utf8'))) as Aflevering, t: JSON.parse(readFileSync(`opname/${n}/tijdlijn.json`, 'utf8')) as Tijdlijn});
const basis = {soort: 'uitspraak', bij: 'begin', waarom: 'Voorbeeld om de regels te toetsen', naam: 'Example Person', rol: 'President', bron: 'Source: Example', url: 'https://example.com/a', compositie: {vorm: 'kaartje', waarom: 'Smal genoeg om de kaart te laten zien'}};
const fout = (x: object) => keur(visualSchema.parse({...basis, ...x})).join(' ');

test('een citaat, een standpunt en een instantie zijn uit elkaar te houden', () => {
  assert.equal(fout({vorm: 'citaat', tekst: 'It was a direct threat.'}), '');
  assert.notEqual(fout({vorm: 'standpunt', tekst: '“It was a direct threat.”'}), '', 'een standpunt heeft geen aanhalingstekens');
  assert.notEqual(fout({vorm: 'instantie', tekst: 'The truce was broken', beeld: 'gezicht'}), '', 'een instantie heeft geen gezicht');
  assert.notEqual(fout({vorm: 'citaat', tekst: 'OUT OF REACH NOW'}), '', 'niet in hoofdletters');
  assert.notEqual(fout({vorm: 'citaat', tekst: 'It was a threat.', rol: undefined}), '', 'een persoon heeft een functie');
});

test('er staat één kaart tegelijk, nooit tijdens iemands eigen woorden, en een stempel zegt niet wat iemand vindt', () => {
  const {a, t} = lees();
  assert.deepEqual(keurUitspraken(a, t).fouten, []);
  const spreekt = structuredClone(a);
  const s = spreekt.scenes.find((x) => x.zinnen.some((z) => z.origineel) && x.visuals.some((v) => v.soort === 'uitspraak'))!;
  s.visuals.find((v) => v.soort === 'uitspraak')!.tot = 'eind';
  assert.match(keurUitspraken(spreekt, t).fouten.join(' '), /zelf te horen/);
  const stempel = structuredClone(a);
  stempel.scenes[0].objecten.push({soort: 'stempel', wie: 'X says', tekst: 'NO'} as never);
  assert.match(keurUitspraken(stempel, t).fouten.join(' '), /uitspraakkaart/);
});

test('eerdere afleveringen merken niets van deze regels', () => {
  const {a, t} = lees('2027-01-01-wereldweek-mvp6-1');
  assert.ok(a.scenes.some((s) => s.objecten.some((o) => o.soort === 'stempel' && o.wie)));
  assert.deepEqual(keurUitspraken(a, t), {fouten: [], vragen: []});
});
