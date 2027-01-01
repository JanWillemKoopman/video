import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, formatVan, type Tijdlijn} from '../src/aflevering.ts';
import {formaatVan, HUIDIG, keurFormaat, meetFormaat} from '../src/format.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {kopkaarten} from '../src/wissel.ts';
import {perioderegel, raamwerk} from '../scripts/nieuw.ts';
import {grenzenVan} from '../src/tijdsbudget.ts';

const NAAM = '2026-12-30-wereldweek-v3';
const ruw = () => JSON.parse(readFileSync(`afleveringen/${NAAM}.json`, 'utf8'));
const a = afleveringSchema.parse(ruw());
const t = JSON.parse(readFileSync(`opname/${NAAM}/tijdlijn.json`, 'utf8')) as Tijdlijn;
const klachten = (x: unknown) => afleveringSchema.safeParse(x).error?.issues.map((i) => i.message).join(' ') ?? '';

test('een nieuwe weekaflevering krijgt alles van het format uit config/format.json', () => {
  const n = raamwerk('2027-01-06');
  assert.deepEqual([n.formaat, n.theme, n.scenes.length, n.intro.naam], [HUIDIG.versie, 'NOS', HUIDIG.berichten, HUIDIG.serie.join('\n')]);
  assert.deepEqual(n.periode, {van: '2026-12-31', tot: '2027-01-06'});
  assert.deepEqual(keurFormaat(n), []);
  assert.equal(perioderegel('2026-12-24', '2026-12-30'), '24–30 December 2026');
  assert.equal(perioderegel('2027-01-28', '2027-02-03'), '28 Jan – 3 Feb 2027');
  assert.equal(perioderegel('2026-12-28', '2027-01-03'), '28 Dec 2026 – 3 Jan 2027');
});

test('een nieuwe weekaflevering zonder formaat of met een andere serienaam wordt geweigerd', () => {
  const zonder = {...ruw(), datum: '2027-01-06', periode: {van: '2026-12-31', tot: '2027-01-06'}, selectie: {...ruw().selectie, peildatum: '2027-01-06'}};
  delete zonder.formaat;
  assert.match(klachten(zonder), /noemt in "formaat" de versie/);
  const naam = ruw();
  naam.intro.naam = 'The World\nin 60 seconds';
  assert.match(klachten(naam), /serienaam/);
  const eind = ruw();
  eind.scenes.at(-1).zinnen.at(-1).tekst = 'Follow us.';
  assert.match(klachten(eind), /laatste twee zinnen/);
  const bron = ruw();
  delete bron.outro.regel;
  assert.equal(klachten(bron), '');
});

test('oude weekafleveringen houden hun eigen naam en duur', () => {
  for (const f of ['2026-12-30-wereldweek', '2026-12-30-wereldweek-v2']) {
    const oud = afleveringSchema.parse(JSON.parse(readFileSync(`afleveringen/${f}.json`, 'utf8')));
    assert.equal(oud.formaat, undefined);
    assert.deepEqual(meetFormaat(oud, t), []);
  }
  assert.deepEqual(formatVan({werkwijze: 3, formaat: 1, selectie: {bereik: 'wereld'}}), {berichten: 4, duur: 90});
  // Elke versie die een aflevering noemt, moet blijven bestaan.
  for (const f of readdirSync('afleveringen')) {
    const {formaat} = JSON.parse(readFileSync(`afleveringen/${f}`, 'utf8')) as {formaat?: number};
    if (formaat !== undefined) assert.ok(formaatVan(formaat), f);
  }
});

test('de wereldweek haalt de richtlijnen, op het bericht met de meeste uitleg na', () => {
  const m = meetFormaat(a, t);
  assert.equal(m.length, 11);
  assert.deepEqual(m.filter((x) => !x.goed).map((x) => x.deel), ['Bericht YEMEN']);
  assert.ok(meetFormaat(a, {...t, duur: 95}).some((x) => x.deel === 'Hele film' && !x.goed));
});

test('de camera is aangekomen als de stem begint en de kop is lang genoeg te lezen', () => {
  const pad = maakCamerapad(a, t);
  a.scenes.forEach((s, i) => {
    const stem = t.scenes[i].zinnen[0].begin;
    assert.ok(Math.abs(pad.stand(stem + 0.15).breedte / (s.camera[0].naar as {breedte: number}).breedte - 1) < 0.02, s.id);
    const kop = kopkaarten(a, t)[i]!;
    assert.ok(kop.tot - kop.van >= 60, s.id);
  });
});

test('de stem rekent met hetzelfde format en een verdere vlucht duurt langer', () => {
  const uit = execFileSync('python3', ['-c', [
    'import sys, json', 'sys.path.insert(0, "scripts")', 'from formaat import berichten, wissel, grens',
    `a = json.load(open("afleveringen/${NAAM}.json"))`,
    'v2 = json.load(open("afleveringen/2026-12-30-wereldweek-v2.json"))',
    'print(json.dumps([grens(a), grens(v2), [wissel(a, i)["vlucht"] for i in range(4)], wissel(v2, 2), berichten(a), berichten({"werkwijze": 3})]))'].join('\n')], {encoding: 'utf8'});
  const [grens, oud, vlucht, v2, aantal, gewoon] = JSON.parse(uit) as [number, number, number[], {rust: number; vlucht: number}, number, number];
  assert.deepEqual([aantal, gewoon], [HUIDIG.berichten, formatVan({werkwijze: 3}).berichten]);
  assert.deepEqual([grens, oud, v2], [90, 90, {rust: 0.7, vlucht: 2.2}]);
  assert.equal(vlucht[0], HUIDIG.overgang.eerste);
  assert.ok(vlucht[2] > vlucht[1] && vlucht[1] > vlucht[3], vlucht.join());
  assert.ok(vlucht.slice(1).every((x) => x >= HUIDIG.overgang.min && x <= HUIDIG.overgang.max));
});

test('docs/format.md noemt dezelfde getallen als config/format.json', () => {
  const uitleg = readFileSync('docs/format.md', 'utf8');
  const f = HUIDIG;
  const g = grenzenVan(f.versie)!;
  for (const rij of [`| Serienaam | ${f.serie.join(' ')},`, `| Berichten | ${f.berichten} |`, `| Duur | ${f.duur.min} tot ${f.duur.max} seconden, het liefst ${[f.duur.doel].flat().join(' tot ')} |`, `| Meer dan ${f.duur.ruim} seconden |`,
    `| Per bericht | ${g.eenvoudig} tot ${g.ideaal} seconden is ideaal, ${g.min} tot ${g.max} is gewoon |`, `| ${g.min} tot ${g.eenvoudig} seconden |`, `| ${g.ideaal} tot ${g.max} seconden |`, `| ${g.max} tot ${g.ruim} seconden |`, `| Meer dan ${g.ruim} seconden |`, `| ${f.duur.max} tot ${f.duur.ruim} seconden |`, `| Meer dan ${(f.duur as {uiterst: number}).uiterst} seconden |`, `| Serietitel | ${f.titel.min} tot ${f.titel.max} seconden |`, `| Eerste nieuwszin | Tussen ${f.nieuws.min} en ${f.nieuws.max} seconden |`,
    `| Overgang | ${f.overgang.min} tot ${f.overgang.max} seconden`, `| Outro | ${f.outro.min} tot ${f.outro.max} seconden |`, `| Opening | De wereldbol met de serietitel. Geen venster in de eerste ${f.vensterVrij} seconden |`]) assert.ok(uitleg.includes(rij), rij);
  for (const zin of [f.zegt, f.bronregel, `${f.slotzin} ${f.volgzin}`]) assert.ok(uitleg.includes(zin), zin);
});
