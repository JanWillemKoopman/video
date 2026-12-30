import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {afleveringSchema, zoekMoment, type Tijdlijn} from '../src/aflevering.ts';
import {FPS} from '../src/maten.ts';
import {aandacht, controleerRitme, leesduur} from '../src/ritme.ts';
import {botsingen, delenVan, duurVanEffect, EFFECTEN, effectSchema, tekstenVan} from '../src/visuals/effecten.ts';
import {eersteStart, leesvenster, NA_WISSEL} from '../src/visuals/leesvenster.ts';
import {beeldenVan, keur, visualSchema, type Visual} from '../src/visuals/soorten.ts';
import {DEMOS} from '../scripts/effecten-voorbeelden.ts';
import {VOORBEELDEN} from '../scripts/visuals-voorbeelden.ts';

const NAAM = '2026-12-30-dag-v2';
const lees = () => JSON.parse(readFileSync(`afleveringen/${NAAM}.json`, 'utf8'));
const tijdlijn = JSON.parse(readFileSync(`opname/${NAAM}/tijdlijn.json`, 'utf8')) as Tijdlijn;
const waarom = 'een reden die lang genoeg is';
const maak = (v: object) => visualSchema.parse({bij: 'begin', waarom, ...v}) as Visual;
const foto = {soort: 'foto', beeld: 'a', titel: 'Titel'};
const cijfer = {soort: 'kerncijfer', waarde: '1,400', eenheid: 'prisoners', bron: 'AP'};
const fouten = (v: object, ...effecten: object[]) => keur(maak({...v, effecten: effecten.map((e) => ({bij: 'begin', waarom, ...e}))})).join(' ');

test('alle zeventien effecten van fase 2A bestaan en staan in de demonstratie', () => {
  const nummers = ['E01', 'E02', 'E03', 'E04', 'E07', 'E08', 'E09', 'E11', 'E13', 'E15', 'E16', 'E18', 'E19', 'E20', 'E21', 'E22', 'E23'];
  // E21 is geen los effect. De delen van een grafiek komen op hun eigen woord op.
  assert.deepEqual([...new Set([...Object.values(EFFECTEN).map((e) => e.nr), 'E21'])].sort(), nummers);
  for (const nr of nummers) assert.ok(DEMOS.some((d) => d.nr.includes(nr)), nr);
  for (const [soort, e] of Object.entries(EFFECTEN)) assert.ok(e.nr === 'E21' || DEMOS.some((d) => [...(d.visual?.effecten ?? []), ...(d.kaart ?? [])].some((x) => x.soort === soort)), soort);
});

test('elk effect zegt waarom het er is en wijst iets aan dat bestaat', () => {
  assert.ok(!effectSchema.safeParse({soort: 'kring', bij: 'begin', doel: {punt: [0.5, 0.5]}}).success, 'zonder reden');
  assert.equal(fouten(foto, {soort: 'kring', doel: {punt: [0.5, 0.5]}}), '');
  assert.match(fouten(foto, {soort: 'kring', doel: {tekst: 'Titel'}}), /niet letterlijk/);
  assert.match(fouten(foto, {soort: 'focus', doel: {deel: 'Italy'}}), /geen deel/);
  assert.match(fouten(foto, {soort: 'kring', doel: {plaats: [5, 52]}}), /kaart/);
  assert.match(fouten(foto, {soort: 'stil'}), /alleen een clip/);
  assert.match(fouten(foto, {soort: 'uitknip'}), /portret/);
  assert.match(fouten(foto, {soort: 'getal'}), /kerncijfer/);
  for (const d of DEMOS) if (d.visual) assert.deepEqual(keur(visualSchema.parse({...d.visual, waarom}) as Visual), [], d.naam);
});

test('een aantal mensen telt nooit op en een deel klopt met het grote getal', () => {
  assert.match(fouten(cijfer, {soort: 'getal', wijze: 'tel'}), /mensen telt nooit op/);
  assert.equal(fouten(cijfer, {soort: 'getal', wijze: 'onthul'}), '');
  const deel = {soort: 'deelgeheel', deel: 28.4, geheel: 33.6, tekst: 'of the total'};
  assert.equal(fouten({...cijfer, waarde: '€28.4 billion', eenheid: 'for Italy'}, deel), '');
  assert.match(fouten({...cijfer, waarde: '€30 billion', eenheid: 'for Italy'}, deel), /ander getal/);
  assert.match(fouten({...cijfer, waarde: '40', eenheid: 'x'}, {...deel, deel: 40}), /groter dan het geheel/);
});

test('een vertaald citaat zegt dat, en een parafrase krijgt geen aanhalingstekens', () => {
  const quote = {soort: 'quote', citaat: 'We stay', spreker: 'A', rol: 'B', bron: 'C', url: 'https://a.example'};
  assert.equal(keur(maak(quote)).join(), '');
  assert.match(keur(maak({...quote, vorm: 'vertaald'})).join(), /oorspronkelijke taal/);
  assert.equal(keur(maak({...quote, vorm: 'vertaald', uitTaal: 'Turkish'})).join(), '');
  assert.match(keur(maak({...quote, vorm: 'parafrase', citaat: 'He says “no”'})).join(), /aanhalingstekens/);
});

test('het tweede beeld van voor en na telt mee voor toestemming', () => {
  const v = maak({...foto, effecten: [{soort: 'voorna', bij: 'begin', beeld: 'b', voor: '2016', na: '2025', waarom}]});
  assert.deepEqual(beeldenVan(v).map((b) => b.beeld), ['a', 'b']);
});

test('netto leestijd telt pas als alles er staat en stopt vóór het weggaan', () => {
  const v = maak({soort: 'artikel', uitgever: 'AP', kop: 'Six words are in this headline', datum: '2026-12-30', url: 'https://a.example'});
  const l = leesvenster(v, 10, 13, () => 10);
  assert.ok(l.netto < l.zichtbaar && l.netto > 0);
  assert.ok(leesvenster(v, 10, 10.6, () => 10).tekort.length > 0);
});

test('twee aandachttrekkers tegelijk mogen alleen hetzelfde aanwijzen', () => {
  const a = {naam: 'Kring', doel: 'x', van: 1, tot: 3};
  assert.equal(botsingen([a, {...a, naam: 'Spot', doel: 'y', van: 2, tot: 4}]).length, 1);
  assert.equal(botsingen([a, {...a, naam: 'Spot', van: 2, tot: 4}]).length, 0);
  assert.equal(botsingen([a, {...a, naam: 'Spot', doel: 'y', van: 3, tot: 4}]).length, 0);
});

test('de aflevering van 30 december is te lezen en heeft één aandachtspunt tegelijk', () => {
  const a = afleveringSchema.parse(lees());
  assert.deepEqual(controleerRitme(a, tijdlijn).filter((m) => /leesbaar|laatste onderdeel|tegelijk/.test(m)), []);
  a.scenes.forEach((_, i) => {
    assert.deepEqual(botsingen(aandacht(a, tijdlijn, i)), []);
    // Bij elke wissel is het oude bericht weg voordat het eerste beeld van het nieuwe bericht komt.
    if (i) for (const v of leesduur(a, tijdlijn, i)) assert.ok(v.van >= tijdlijn.scenes[i].begin + (NA_WISSEL - 1) / FPS);
  });
});

test('de focus op een land valt samen met het gesproken woord', () => {
  const i = lees().scenes.findIndex((s: {id: string}) => s.id === 'recovery');
  const v = afleveringSchema.parse(lees()).scenes[i].visuals.find((x) => x.soort === 'geldstromen')!;
  const foci = v.effecten.filter((e) => e.soort === 'focus');
  assert.deepEqual(foci.map((e) => e.doel.deel), ['Italy', 'Romania', 'Slovakia']);
  for (const e of foci) assert.ok(zoekMoment(tijdlijn.scenes[i], e.bij) >= tijdlijn.scenes[i].begin && delenVan(v).includes(e.bij));
  assert.ok(eersteStart(tijdlijn, i) > 0 && duurVanEffect({tempo: 'snel'}) < duurVanEffect({tempo: 'rustig'}));
  assert.deepEqual(tekstenVan(v), []);
});

test('de documentatie loopt gelijk met het register', () => {
  const doc = readFileSync('docs/effects.md', 'utf8');
  for (const [soort, e] of Object.entries(EFFECTEN)) assert.ok(doc.includes(`### ${e.nr}`) && doc.includes(`\`${soort}\``), `${e.nr} ${soort} ontbreekt in docs/effects.md`);
  const visuals = readFileSync('docs/visuals.md', 'utf8');
  for (const x of VOORBEELDEN) {
    const v = maak(x);
    const rij = visuals.match(new RegExp(`^\\| \\d+ \\| ${v.soort} \\|.*$`, 'm'))?.[0] ?? '';
    const kolom = rij.split('|').at(-3) ?? '';
    assert.equal(kolom.includes('tekst'), tekstenVan(v).length > 0, `${v.soort} en tekst in docs/visuals.md`);
    assert.equal(kolom.includes('deel'), delenVan(v).length > 0, `${v.soort} en deel in docs/visuals.md`);
  }
  const wijzer = readFileSync('CLAUDE.md', 'utf8');
  for (const pad of ['docs/roadmap.md', 'docs/effects.md', 'docs/visuals.md']) assert.ok(existsSync(pad) && wijzer.includes(pad), pad);
});
