import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {HUIDIG} from '../src/format.ts';
import {grenzenVan, keurTijden, meetTijden, soortDuur, type Tijden} from '../src/tijdsbudget.ts';
import {schatTijdlijn} from '../scripts/schatting.ts';
import {keurVoorStem, tijdsbudget} from '../scripts/tijdsbudget.ts';
import {raamwerk} from '../scripts/nieuw.ts';

const NAAM = '2026-12-17-wereldweek-mvp5-3';
const ruw = (naam = NAAM) => JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8'));
const stem = (naam = NAAM) => JSON.parse(readFileSync(`opname/${naam}/tijdlijn.json`, 'utf8')) as Tijdlijn;
const g = grenzenVan(HUIDIG.versie)!;
const reden = 'Zonder deze uitleg weet de kijker niet waarom dit land erbij hoort';
const film = (seconden: number[], extra: object = {}, selectie: object = {}) => ({formaat: HUIDIG.versie, selectie: {bereik: 'wereld', ...selectie}, scenes: seconden.map((s, i) => ({id: `b${i + 1}`, budget: {seconden: s, waarom: reden, ...extra}}))});
const tijden = (berichten: number[], outro = 4.8): Tijden => ({berichten, outro, film: berichten.reduce((n, d) => n + d, 0) + outro});
const tekst = (x: {tekst: string}[]) => x.map((m) => m.tekst).join('\n');
const stil = <T>(doe: () => T): T => { const log = console.log; console.log = () => {}; try { return doe(); } finally { console.log = log; } };

test('elke duur van een bericht valt in de afgesproken band', () => {
  assert.deepEqual([17, 18, 20, 23, 25, 26, 28, 30, 31].map((s) => soortDuur(g, s)), ['eenvoudig', 'eenvoudig', 'ideaal', 'ideaal', 'complex', 'complex', 'alleen met reden', 'alleen met reden', 'heroverwegen']);
});

test('een bericht boven 26 en 30 seconden vraagt een reden en houdt daarna niets meer tegen', () => {
  const stopt = (x: object, t?: Tijden) => keurTijden(x, t).filter((m) => m.stopt).length;
  assert.equal(stopt(film([21, 21, 21, 21])), 0);
  assert.equal(stopt(film([28, 20, 18, 18])), 1);
  assert.equal(stopt(film([28, 20, 18, 18], {langer: reden})), 0);
  // Boven 30 seconden blijft de waarschuwing staan, ook met een reden.
  assert.match(tekst(keurTijden(film([28, 20, 18, 18], {langer: reden}), tijden([31, 20, 18, 18]))), /WAARSCHUWING Bericht 1 \(b1\) duurt 31 s.*Heroverweeg/);
  assert.equal(stopt(film([28, 20, 18, 18], {langer: reden}), tijden([31, 20, 18, 18])), 0);
  assert.match(tekst(keurTijden(film([20, 20, 20, 20]), tijden([24, 20, 20, 20]))), /Bericht 1 \(b1\) is 4 s langer dan het budget van 20 s/);
  assert.match(tekst(keurTijden(film([25, 25, 25, 15]))), /3 van de 4 berichten zijn langer dan 23 s/);
});

test('de hele film houdt de streefduur in zicht, ook als de lengte nog mag', () => {
  assert.match(tekst(keurTijden(film([21, 21, 21, 21]))), /De film komt op 88.8 s. Dat past in de streefduur van 88 tot 90 s/);
  assert.match(tekst(keurTijden(film([22, 22, 22, 22]))), /2.8 s boven de streefduur/);
  const lang = (d: number, s = {}) => keurTijden(film([20, 20, 20, 20], {}, s), {berichten: [20, 20, 20, 20], outro: d - 80, film: d});
  assert.ok(lang(97).some((m) => m.stopt) && !lang(97, {duurReden: reden}).some((m) => m.stopt));
  assert.match(tekst(lang(106, {duurReden: reden})), /WAARSCHUWING .*langer dan 105 s/);
});

test('een nieuwe aflevering krijgt een leeg budget en zonder budget of reden geen stem', () => {
  const n = raamwerk('2027-01-06') as unknown as Aflevering;
  assert.ok(n.scenes.every((s) => s.budget && !s.budget.seconden));
  assert.ok(!afleveringSchema.safeParse(n).success);
  assert.throws(() => stil(() => keurVoorStem(n)), /nog geen tijdsbudget/);
  const a = {...ruw(), formaat: HUIDIG.versie};
  a.scenes.forEach((s: {budget: object}) => { s.budget = {seconden: 21, waarom: reden}; });
  assert.throws(() => stil(() => keurVoorStem(a)), /Kort eerst de tekst in/);
  a.scenes.forEach((s: {budget: object}) => { s.budget = {seconden: 21, waarom: reden, langer: reden}; });
  stil(() => { keurVoorStem(a); keurVoorStem(a, stem()); });
  // Het budget staat los van wat versie 8 van het format aan de kaart vraagt. Die regels hebben een eigen test in tests/kaartvertelling.test.ts.
  assert.ok(afleveringSchema.safeParse({...a, formaat: 7}).success);
});

test('MVP 5.3 had met deze richtlijnen twee berichten en de hele film laten opvallen', () => {
  const t = meetTijden(ruw(), stem());
  assert.ok(Math.abs(t.berichten.reduce((n, d) => n + d, 0) + t.outro - t.film) < 0.001, 'berichten en outro zijn samen de film');
  assert.deepEqual(t.berichten.map((d) => soortDuur(g, Math.round(d * 10) / 10)), ['ideaal', 'heroverwegen', 'ideaal', 'alleen met reden']);
  assert.match(tekst(tijdsbudget({...ruw(), formaat: HUIDIG.versie}, stem()).meldingen), /13.9 s boven de streefduur/);
});

test('afleveringen van vóór versie 7 krijgen geen budget en geen nieuwe meldingen', () => {
  for (const b of readdirSync('afleveringen').filter((x) => x.endsWith('.json')).map((x) => ruw(x.slice(0, -5))).filter((x) => (x.formaat ?? 0) < 7)) {
    assert.deepEqual(keurTijden(b), []);
    assert.deepEqual(tijdsbudget(b).regels, []);
  }
});

test('de schatting vóór de stem blijft dicht bij de echte opname', () => {
  const films = readdirSync('opname').filter((n) => existsSync(`afleveringen/${n}.json`) && ruw(n).intro?.opening);
  assert.ok(films.length >= 4);
  for (const n of films) {
    const verschil = schatTijdlijn(afleveringSchema.parse(ruw(n))).duur - stem(n).duur;
    assert.ok(Math.abs(verschil) <= 2.5, `${n} is ${verschil.toFixed(1)} s naast de opname geschat. Ijk "spraak" in config/stemmen.json opnieuw`);
  }
});
