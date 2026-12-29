/**
 * Bewaakt de vaste afspraken van het template met verzonnen testinvoer. Rendert niets.
 *
 *   npm test
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {after, test} from 'node:test';
import {afleveringSchema, type Tijdlijn} from '../src/aflevering.ts';
import {maakBeeldverslag} from '../scripts/bronnenlijst.ts';
import {bereidBeeldenVoor, leesBeelden, verdrongen} from '../scripts/voorbereiden.ts';

const NAAM = 'test-template';
const mappen = [`public/beeld/${NAAM}`, `public/werk/${NAAM}`];
after(() => mappen.forEach((m) => rmSync(m, {recursive: true, force: true})));

const bericht = (i: number) => ({
  id: `b${i}`, kop: `Testbericht ${i}`, kernclaim: `Verzonnen claim ${i}`, gebeurtenisdatum: '2027-02-03',
  bronnen: [{titel: 'Test', uitgever: 'Test', url: `https://example.org/${i}`, soort: 'primair', gepubliceerd: '2027-02-03'}],
  verhaal: {vraag: 'v', feit: 'f', gevolg: 'g', opening: 'vraag'}, handeling: {eerst: 'a', verandert: 'b', eind: 'c'}, overgang: {soort: 'beeld', waarom: 'w'}, idee: 'i',
  zinnen: [{tekst: 'Een twee drie vier.'}],
  vensters: [{beeld: 'foto', bij: 'begin', titel: 'Test', naar: {bij: 'twee', focus: [0.5, 0.5], zoom: 2}}],
  draaiboek: [['begin', 'foto'], ['twee', 'foto'], ['begin', 'titel']].map(([op, vorm]) => ({op, vorm, passage: 'p', kijker: 'k', bron: 'b'})),
});
type Invoer = Record<string, unknown> & {scenes: ReturnType<typeof bericht>[]};
const maak = (aantal = 4, anders: Record<string, unknown> = {}): Invoer => ({
  soort: 'nieuws', titel: 'Test', regie: true, werkwijze: 2, datum: '2027-02-03', periode: {van: '2027-02-02', tot: '2027-02-03'}, aanloop: 0.2,
  selectie: {soort: 'dag', peildatum: '2027-02-03', opdracht: 'test'}, afsluiting: {regel: 'r', bij: 'vier'}, scenes: Array.from({length: aantal}, (_, i) => bericht(i + 1)), ...anders,
});
const fouten = (a: unknown) => afleveringSchema.safeParse(a).error?.issues.map((i) => i.message).join(' ') ?? '';

test('precies vier berichten', () => {
  assert.equal(fouten(maak(4)), '');
  for (const n of [3, 5]) assert.match(fouten(maak(n)), /precies 4 berichten/);
  const extra = maak(4);
  extra.scenes.push({...bericht(5), kop: undefined} as never);
  assert.match(fouten(extra), /precies 4 berichten/);
});

test('eerdere afleveringen blijven geldig en een nieuwe kan niet terug naar de oude werkwijze', () => {
  for (const b of readdirSync('afleveringen').filter((x) => x.endsWith('.json'))) assert.equal(fouten(JSON.parse(readFileSync(`afleveringen/${b}`, 'utf8'))), '', b);
  assert.match(fouten(maak(5, {werkwijze: 1})), /werkwijze/);
});

test('dag, week en opgegeven periode zijn verschillend', () => {
  const week = {van: '2027-01-28', tot: '2027-02-03'};
  const keuze = (soort: string) => ({soort, peildatum: '2027-02-03', opdracht: 'test'});
  assert.match(fouten(maak(4, {periode: week})), /dagselectie/);
  assert.equal(fouten(maak(4, {periode: week, selectie: keuze('week')})), '');
  assert.match(fouten(maak(4, {selectie: keuze('week')})), /weekselectie/);
  assert.equal(fouten(maak(4, {periode: {van: '2027-01-04', tot: '2027-02-03'}, selectie: keuze('periode')})), '');
  assert.match(fouten(maak(4, {selectie: undefined})), /selectie/);
  assert.match(fouten(maak(4, {selectie: {...keuze('dag'), peildatum: '2027-02-02'}})), /na de peildatum/);
});

test('de film opent en sluit met nieuws', () => {
  assert.match(fouten(maak(4, {afsluiting: undefined})), /bronregel/);
  assert.match(fouten(maak(4, {slot: {kop: 'k', regel: 'r'}})), /bronregel/);
  assert.match(fouten(maak(4, {aanloop: 2})), /aanloop/);
});

const kandidaat = {
  soort: 'foto', breedte: 1600, hoogte: 900, titel: 'Voorkeursbeeld', toont: 'Voorkeursbeeld', bronpagina: 'https://example.org/1', bestandsUrl: 'https://example.org/1.jpg', maker: 'M', credit: 'Foto: M',
  licentie: '', licentieUrl: '', bewerking: '', passage: '', reden: 'r', artikel: {url: 'https://example.org/1', titel: 't', uitgever: 'u', gepubliceerd: '2027-02-03'},
};
const zet = (beelden: unknown) => {
  mappen.forEach((m) => mkdirSync(m, {recursive: true}));
  writeFileSync(`${mappen[0]}/beeld.json`, JSON.stringify(beelden));
};
const metAlternatief = (extra: Record<string, unknown>) => {
  const a = maak(4);
  a.scenes.forEach((s) => Object.assign(s.vensters[0], {alternatief: {soort: 'bronkaart', afzender: 'a', datum: 'd', tekst: 't'}}, extra));
  return a;
};

test('open toestemming houdt de voorkeur, ook als er een alternatief klaarstaat', () => {
  for (const status of ['nog te vragen', 'gevraagd', 'geweigerd']) {
    zet({foto: {...kandidaat, toestemming: {status, datum: '2027-02-03'}}});
    const a = afleveringSchema.parse(metAlternatief({}));
    const klaar = bereidBeeldenVoor(NAAM, a);
    assert.equal(klaar.foto.soort, 'proef');
    assert.equal(klaar.foto.proef?.toont, 'Voorkeursbeeld');
    assert.throws(() => bereidBeeldenVoor(NAAM, a, true), /Geen publicatierender/);
  }
});

test('een alternatief komt er alleen bewust en staat dan in het verslag', () => {
  zet({foto: {...kandidaat, toestemming: {status: 'gevraagd', datum: '2027-02-03'}}});
  assert.match(fouten(metAlternatief({gebruik: 'alternatief'})), /zonder gebruikReden/);
  const a = afleveringSchema.parse(metAlternatief({gebruik: 'alternatief', gebruikReden: 'Besluit van de gebruiker'}));
  assert.deepEqual(bereidBeeldenVoor(NAAM, a), {});
  assert.match(verdrongen(a, leesBeelden(NAAM), NAAM).join(), /Besluit van de gebruiker/);
  // Ook een venster dat naar een ander beeld wijst, laat het voorkeursbeeld niet ongemerkt vallen.
  const ander = maak(4);
  ander.scenes.forEach((s) => (s.vensters[0].beeld = 'iets-anders'));
  assert.match(verdrongen(afleveringSchema.parse(ander), leesBeelden(NAAM), NAAM).join(), /geen venster gebruikt het/);
});

test('een later goedgekeurd beeld past in dezelfde editie', () => {
  zet({});
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=640x360', '-frames:v', '1', `${mappen[0]}/foto.jpg`]);
  const sha256 = createHash('sha256').update(readFileSync(`${mappen[0]}/foto.jpg`)).digest('hex');
  zet({foto: {...kandidaat, bestand: 'foto.jpg', sha256, toestemming: {status: 'verleend', datum: '2027-02-04', door: 'M', bewijs: 'e-mail'}}});
  // Eerst nakijken, dan pas publiceren.
  assert.throws(() => bereidBeeldenVoor(NAAM, afleveringSchema.parse(maak(4)), true), /niet nagekeken/);
  const a = maak(4);
  a.scenes.forEach((s) => Object.assign(s.vensters[0], {uitsnedeVoor: sha256.slice(0, 8)}));
  const goed = afleveringSchema.parse(a);
  const klaar = bereidBeeldenVoor(NAAM, goed, true);
  assert.equal(klaar.foto.soort, 'foto');
  const woorden = ['Een', 'twee', 'drie', 'vier.'].map((woord, i) => ({woord, begin: i, eind: i + 1}));
  const tijdlijn = {scenes: goed.scenes.map((s) => ({id: s.id, begin: 0, eind: 4, zinnen: [{tekst: 'Een twee drie vier.', begin: 0, eind: 4, woorden}]}))} as unknown as Tijdlijn;
  assert.match(maakBeeldverslag(goed, tijdlijn, leesBeelden(NAAM), klaar, true), /Niets, alle beelden zijn vrij/);
});
