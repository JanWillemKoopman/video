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
import {gedeeldeGrens, metVlag, vlagZicht} from '../src/kaart/vlaggen.ts';
import {afleveringSchema, type Tijdlijn} from '../src/aflevering.ts';
import {controleerRitme} from '../src/ritme.ts';
import {maakBeeldverslag} from '../scripts/bronnenlijst.ts';
import {leesWav, mengGeluid, schrijfWav} from '../scripts/geluid.ts';
import {clipVolume, EFFECTEN, planGeluid} from '../src/geluid.ts';
import {bereidBeeldenVoor, leesBeelden, verdrongen} from '../scripts/voorbereiden.ts';

const NAAM = 'test-template';
const mappen = [`public/beeld/${NAAM}`, `public/werk/${NAAM}`];
after(() => mappen.forEach((m) => rmSync(m, {recursive: true, force: true})));

const bericht = (i: number) => ({
  id: `b${i}`, kop: `Testbericht ${i}`, kernclaim: `Verzonnen claim ${i}`, gebeurtenisdatum: '2026-12-30',
  bronnen: [{titel: 'Test', uitgever: 'Test', url: `https://example.org/${i}`, soort: 'primair', gepubliceerd: '2026-12-30'}],
  verhaal: {vraag: 'v', feit: 'f', gevolg: 'g', opening: 'vraag', moment: 'm', antwoordBij: 'drie', gevoel: 'spanning', speelrichting: 's'}, keuze: {door: 'claude'} as Record<string, unknown>, handeling: {eerst: 'a', verandert: 'b', eind: 'c'}, overgang: {soort: 'beeld', waarom: 'w'}, idee: 'i',
  zinnen: [{tekst: 'Een twee drie vier.'}],
  objecten: [{soort: 'politie', plaats: [7, 53], bij: 'begin', maat: 1}, {soort: 'oordeel', plaats: [7, 53], bij: 'twee', teken: 'kruis'}],
  vensters: [{beeld: 'foto', bij: 'begin', titel: 'Test', naar: {bij: 'twee', focus: [0.5, 0.5], zoom: 2}}],
  draaiboek: [['begin', 'foto'], ['twee', 'object'], ['begin', 'titel']].map(([op, vorm]) => ({op, vorm, passage: 'p', kijker: 'k', bron: 'b'})),
});
type Invoer = Record<string, unknown> & {scenes: ReturnType<typeof bericht>[]};
const maak = (aantal = 4, anders: Record<string, unknown> = {}): Invoer => ({
  soort: 'nieuws', titel: 'Test', regie: true, werkwijze: 2, datum: '2026-12-30', periode: {van: '2026-12-29', tot: '2026-12-30'}, aanloop: 0.2,
  selectie: {soort: 'dag', peildatum: '2026-12-30', opdracht: 'test'}, afsluiting: {regel: 'r', bij: 'vier'}, scenes: Array.from({length: aantal}, (_, i) => bericht(i + 1)), ...anders,
});
const fouten = (a: unknown) => afleveringSchema.safeParse(a).error?.issues.map((i) => i.message).join(' ') ?? '';

test('precies vier berichten', () => {
  assert.equal(fouten(maak(4)), '');
  for (const n of [3, 5]) assert.match(fouten(maak(n)), /precies 4 berichten/);
  const extra = maak(4);
  extra.scenes.push({...bericht(5), kop: undefined} as never);
  assert.match(fouten(extra), /precies 4 berichten/);
});

test('elk bericht heeft een animatie op de kaart met een regel in het draaiboek, of een reden waarom dat niet kan', () => {
  const zonder = maak(4);
  Object.assign(zonder.scenes[1], {objecten: [{soort: 'politie', plaats: [7, 53], bij: 'begin', maat: 1}]});
  assert.match(fouten(zonder), /"b2" heeft geen animatie op de kaart/);
  Object.assign(zonder.scenes[1], {objecten: maak(4).scenes[1].objecten});
  Object.assign(zonder.scenes[1], {draaiboek: zonder.scenes[1].draaiboek.map((r) => ({...r, op: 'begin', vorm: 'titel'}))});
  assert.match(fouten(zonder), /"b2" heeft geen eigen regel/);
  Object.assign(zonder.scenes[1], {objecten: [], zonderKaartactie: 'Er is geen plek of beweging in de bronnen'});
  assert.equal(fouten(zonder), '');
});

test('eerdere afleveringen blijven geldig en een nieuwe kan niet terug naar de oude werkwijze', () => {
  for (const b of readdirSync('afleveringen').filter((x) => x.endsWith('.json'))) assert.equal(fouten(JSON.parse(readFileSync(`afleveringen/${b}`, 'utf8'))), '', b);
  assert.match(fouten(maak(5, {werkwijze: 1})), /werkwijze/);
});

test('dag, week en opgegeven periode zijn verschillend', () => {
  const week = {van: '2026-12-24', tot: '2026-12-30'};
  const keuze = (soort: string) => ({soort, peildatum: '2026-12-30', opdracht: 'test'});
  assert.match(fouten(maak(4, {periode: week})), /dagselectie/);
  assert.equal(fouten(maak(4, {periode: week, selectie: keuze('week')})), '');
  assert.match(fouten(maak(4, {selectie: keuze('week')})), /weekselectie/);
  assert.equal(fouten(maak(4, {periode: {van: '2026-11-30', tot: '2026-12-30'}, selectie: keuze('periode')})), '');
  assert.match(fouten(maak(4, {selectie: undefined})), /selectie/);
  assert.match(fouten(maak(4, {selectie: {...keuze('dag'), peildatum: '2026-12-29'}})), /na de peildatum/);
});

test('eigen artikelen, aanvulling en volgorde zijn vastgelegd', () => {
  const zelf = (extra = {}) => ({door: 'gebruiker', aangeleverd: ['https://example.org/1'], ...extra});
  const met = (keuzes: (Record<string, unknown> | undefined)[], anders = {}) => {
    const a = maak(4, anders);
    keuzes.forEach((k, i) => (a.scenes[i].keuze = k as never));
    return a;
  };
  for (const n of [0, 1, 3, 4]) assert.equal(fouten(met(Array.from({length: n}, () => zelf()))), '', `${n} eigen onderwerpen`);
  assert.match(fouten(met([undefined])), /mist "keuze"/);
  assert.match(fouten(met([{door: 'gebruiker'}])), /wat er is aangeleverd/);
  // Een volgorde van de gebruiker ligt vast.
  assert.equal(fouten(met([zelf({plek: 1})])), '');
  assert.match(fouten(met([zelf({plek: 3})])), /vroeg plek 3/);
  // Buiten de periode alleen bij een eigen keuze en na overleg.
  const oud = (keuze: Record<string, unknown>) => {
    const a = met([keuze]);
    a.scenes[0].gebeurtenisdatum = '2026-12-16';
    return fouten(a);
  };
  assert.match(oud(zelf()), /buiten de nieuwsperiode/);
  assert.equal(oud(zelf({buitenPeriode: 'Akkoord van de gebruiker op 3 februari'})), '');
  assert.match(oud({door: 'claude', buitenPeriode: 'x'}), /buiten de nieuwsperiode/);
});

test('elk bericht belooft een antwoord en heeft een speelrichting', () => {
  for (const veld of ['moment', 'antwoordBij', 'gevoel', 'speelrichting']) {
    const a = maak(4);
    delete (a.scenes[0].verhaal as Record<string, unknown>)[veld];
    assert.match(fouten(a), /antwoordBij, gevoel of de speelrichting/, veld);
  }
});

test('de film opent en sluit met nieuws', () => {
  assert.match(fouten(maak(4, {afsluiting: undefined})), /bronregel/);
  assert.match(fouten(maak(4, {slot: {kop: 'k', regel: 'r'}})), /bronregel/);
  assert.match(fouten(maak(4, {aanloop: 2})), /aanloop/);
});

const kandidaat = {
  soort: 'foto', breedte: 1600, hoogte: 900, titel: 'Voorkeursbeeld', toont: 'Voorkeursbeeld', bronpagina: 'https://example.org/1', bestandsUrl: 'https://example.org/1.jpg', maker: 'M', credit: 'Foto: M',
  licentie: '', licentieUrl: '', bewerking: '', passage: '', reden: 'r', artikel: {url: 'https://example.org/1', titel: 't', uitgever: 'u', gepubliceerd: '2026-12-30'},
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
    zet({foto: {...kandidaat, toestemming: {status, datum: '2026-12-30'}}});
    const a = afleveringSchema.parse(metAlternatief({}));
    const klaar = bereidBeeldenVoor(NAAM, a);
    assert.equal(klaar.foto.soort, 'proef');
    assert.equal(klaar.foto.proef?.toont, 'Voorkeursbeeld');
    assert.throws(() => bereidBeeldenVoor(NAAM, a, true), /Geen publicatierender/);
  }
});

test('een alternatief komt er alleen bewust en staat dan in het verslag', () => {
  zet({foto: {...kandidaat, toestemming: {status: 'gevraagd', datum: '2026-12-30'}}});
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
  zet({foto: {...kandidaat, bestand: 'foto.jpg', sha256, toestemming: {status: 'verleend', datum: '2026-12-31', door: 'M', bewijs: 'e-mail'}}});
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

test('de beste clip zonder licentie wint van een oude vrije foto en gaat van concept naar vrijgave', () => {
  zet({});
  const beeld = (...a: string[]) => execFileSync('python3', ['scripts/beeld.py', ...a], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  const clip = ['kandidaat', NAAM, 'foto', '--soort', 'video', '--artikel', 'https://example.org/artikel', '--uitgever', 'Omroep', '--titel', 'Artikel', '--gepubliceerd', '2026-12-30', '--url', 'https://example.org/clip.m3u8', '--toont', 'Het moment zelf', '--reden', 'Op dit moment gebeurt het.', '--fragment', '0:02-0:04'];
  assert.throws(() => beeld(...clip), /vroegst verifieerbare bron/);
  beeld(...clip, '--vroegste', 'https://example.org/eerste-post');
  // Een vrije archieffoto kan de keuze niet overschrijven, en een alternatief bij het venster verdringt haar ook niet.
  assert.throws(() => beeld('haal', NAAM, 'foto', 'File:Oud.jpg', '--passage', 'x', '--reden', 'vrije licentie'), /Vervangen kan alleen bewust/);
  const a = afleveringSchema.parse(metAlternatief({}));
  assert.equal(bereidBeeldenVoor(NAAM, a).foto.soort, 'proef');
  const woorden = ['Een', 'twee', 'drie', 'vier.'].map((woord, i) => ({woord, begin: i, eind: i + 1}));
  const tijdlijn = {scenes: a.scenes.map((s) => ({id: s.id, begin: 0, eind: 4, zinnen: [{tekst: 'Een twee drie vier.', begin: 0, eind: 4, woorden}]}))} as unknown as Tijdlijn;
  const verslag = maakBeeldverslag(a, tijdlijn, leesBeelden(NAAM), bereidBeeldenVoor(NAAM, a), false);
  for (const deel of [/Fragment: 0:02 tot 0:04/, /Maker: maker onbekend\. Vroegst gevonden bron: https:\/\/example\.org\/eerste-post/, /example\.org\/artikel/, /Getoond door: Omroep/]) assert.match(verslag, deel);
  assert.equal(verslag.match(/Toestemming nog te vragen/g)?.length, 1);

  // Een lokale kopie mag wel in het concept, gemerkt en buiten git, maar nooit in een publicatie.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=30:duration=6', `${mappen[0]}/bron.mp4`]);
  beeld(...clip, '--vroegste', 'https://example.org/eerste-post', '--bestand', `${mappen[0]}/bron.mp4`);
  const concept = bereidBeeldenVoor(NAAM, a).foto;
  assert.equal(concept.concept, 'Toestemming nog te vragen');
  assert.equal(concept.frames, 60);
  assert.match(execFileSync('git', ['check-ignore', `${mappen[0]}/prive/foto-concept.mp4`], {encoding: 'utf8'}), /prive/);
  assert.throws(() => bereidBeeldenVoor(NAAM, a, true), /Toestemming nog te vragen/);

  beeld('toestemming', NAAM, 'foto', 'verleend', '--door', 'Omroep', '--bewijs', 'e-mail');
  const vrij = bereidBeeldenVoor(NAAM, a).foto;
  assert.equal(vrij.concept, undefined);
  assert.equal(vrij.frames, 60);
  assert.throws(() => bereidBeeldenVoor(NAAM, a, true), /niet nagekeken/);
});

/** Tijdlijn met vier woorden per bericht. Tempo 2 is twee keer zo langzaam. */
const lijn = (tempo = 1): Tijdlijn => ({
  aflevering: NAAM, stem: 'test', audio: `werk/${NAAM}/voice-over.wav`, duur: 17 * tempo,
  scenes: [0, 1, 2, 3].map((i) => ({id: `b${i + 1}`, begin: 4 * i * tempo, eind: (4 * i + 4) * tempo, zinnen: [{
    tekst: 'Een twee drie vier.', begin: 4 * i * tempo, eind: (4 * i + 3) * tempo,
    woorden: ['Een', 'twee', 'drie', 'vier.'].map((woord, n) => ({woord, begin: (4 * i + 0.75 * n) * tempo, eind: (4 * i + 0.75 * n + 0.6) * tempo})),
  }]})),
});
const metGeluid = (geluiden: unknown[], venster: Record<string, unknown> = {}) => {
  const a = maak(4);
  const s = a.scenes[1];
  Object.assign(s, {geluiden, camera: [{op: 'begin', naar: 'nederland', duur: 1}, {op: 'drie', naar: 'europa', duur: 1}], kaartjes: [{soort: 'cijfer', bij: 'vier', eerder: 0.2, waarde: '4', onder: 'o', bron: 'b'}]});
  Object.assign(a.scenes[0], {camera: [{op: 'begin', naar: 'nederland'}]});
  s.vensters = [{...s.vensters[0], bij: 'twee', eerder: 0.1, naar: {bij: 'drie', focus: [0.5, 0.5], zoom: 2, duur: 1, kring: 80}, ...venster}] as never;
  Object.assign(s.draaiboek[0], {op: 'twee'});
  return a;
};

test('een accent begint op het frame van zijn beeldactie en schuift mee met het spreektempo', () => {
  const invoer = metGeluid([{soort: 'woosh', bij: 'drie', actie: 'camera'}, {soort: 'tik', bij: 'twee', actie: 'venster'}, {soort: 'tik', bij: 'drie', actie: 'detail', volume: 0.1}, {soort: 'puls', bij: 'vier', actie: 'cijfer'}, {soort: 'puls', bij: 'vier'}]);
  assert.equal(fouten(invoer), '');
  const a = afleveringSchema.parse(invoer);
  const frames = (tempo: number) => planGeluid(a, lijn(tempo)).accenten.map((x) => x.frame);
  const f = (s: number) => Math.round(s * 30);
  assert.deepEqual(frames(1), [f(5.5), f(4.75) - 3, f(5.5) + f(0.55), f(6.25) - 6, f(6.25)]);
  assert.deepEqual(frames(2), [f(11), f(9.5) - 3, f(11) + f(0.55), f(12.5) - 6, f(12.5)]);
  assert.deepEqual(planGeluid(a, lijn()).accenten.map((x) => x.volume), [EFFECTEN.woosh.volume, EFFECTEN.tik.volume, 0.1, EFFECTEN.puls.volume, EFFECTEN.puls.volume]);
});

test('een accent zonder echte beeldactie en een oud geluid in een nieuwe aflevering worden geweigerd', () => {
  assert.match(fouten(metGeluid([{soort: 'puls', bij: 'twee', actie: 'cijfer'}])), /begint geen cijfer/);
  assert.match(fouten(metGeluid([{soort: 'overgang', bij: 'twee'}])), /woosh, tik en puls/);
  assert.notEqual(fouten(metGeluid([{soort: 'tik', bij: 'twee', volume: 2}])), '');
});

test('de vaste geluiden staan in de repository en het mengen raakt de stem zelf niet', () => {
  const inGit = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'public/geluid']).toString();
  mkdirSync(`public/werk/${NAAM}`, {recursive: true});
  const stem = new Float32Array(17 * 48000).fill(0.1);
  schrijfWav(`public/werk/${NAAM}/voice-over.wav`, stem);
  for (const e of Object.values(EFFECTEN)) assert.match(inGit, new RegExp(e.pad.split('/')[1]));
  const los = afleveringSchema.parse(metGeluid([]));
  assert.equal(mengGeluid(NAAM, los, lijn()), `werk/${NAAM}/voice-over.wav`);
  const pad = mengGeluid(NAAM, afleveringSchema.parse(metGeluid([{soort: 'puls', bij: 'vier'}])), lijn());
  const uit = leesWav(`public/${pad}`);
  const begin = Math.round(6.25 * 30) * 1600;
  assert.ok(uit.subarray(0, begin).every((v) => Math.abs(v - 0.1) < 1e-4));
  assert.ok(uit.subarray(begin, begin + 9600).some((v) => Math.abs(v - 0.1) > 0.02));
});

test('origineel clipgeluid krijgt ruimte, zakt onder de stem en verdraagt geen accent', () => {
  const venster = {tot: 'eind', bronGeluid: {volume: 0.8, onderStem: 0.1}};
  const beelden = {foto: {soort: 'video', breedte: 1, hoogte: 1, credit: 'c', pad: 'p', geluid: 'g.wav'}} as never;
  const [b] = planGeluid(afleveringSchema.parse(metGeluid([], venster)), lijn(), beelden).bronnen;
  assert.ok(Math.abs(clipVolume(b, 150) - 0.1) < 1e-9);
  assert.ok(Math.abs(clipVolume(b, 222) - 0.8) < 1e-9);
  assert.throws(() => planGeluid(afleveringSchema.parse(metGeluid([{soort: 'puls', bij: 'vier'}], venster)), lijn(), beelden), /originele geluid/);
});

test('de redactie mag een vlag kiezen, maar een nee van de gebruiker gaat voor', () => {
  const met = (objecten: unknown[], extra: Record<string, unknown> = {}) => {
    const a = maak(4, extra);
    (a.scenes[0] as {objecten?: unknown[]}).objecten = [...((a.scenes[0] as {objecten?: unknown[]}).objecten ?? []), ...objecten];
    return fouten(a);
  };
  const vlag = {soort: 'vlag', land: 'Oekraïne', bij: 'twee'};
  assert.equal(met([vlag]), '');
  assert.match(met([vlag], {vlaggen: false}), /geen vlaggen/);
  assert.equal(met([vlag], {vlaggen: true}), '');
  assert.match(met([{...vlag, land: 'Atlantis'}], {vlaggen: true}), /nog geen vlag getekend/);
  const front = {soort: 'front', bij: 'twee', bijschrift: 'Schematisch'};
  assert.match(met([front]), /niet allebei/);
  assert.match(met([{...front, punten: [[37, 48], [36, 47]]}]), /"bron" met datum/);
  assert.equal(met([{...front, tussen: ['Oekraïne', 'Rusland']}]), '');
});

test('elke vlag hoort bij een land op de kaart en de landgrens komt uit de kaart zelf', () => {
  const {landen} = JSON.parse(readFileSync('public/kaart/wereld.json', 'utf8')) as {landen: Record<string, number[][][]>};
  for (const land of metVlag) assert.ok(landen[land], land);
  const grens = gedeeldeGrens(landen['Oekraïne'], landen['Rusland']);
  assert.ok(grens.length > 50);
  for (const [lon, lat] of grens) assert.ok(lon > 30 && lon < 41 && lat > 46 && lat < 53, `${lon}, ${lat}`);
  assert.deepEqual(gedeeldeGrens(landen['Nederland'], landen['Rusland']), []);
});

test('een vlag dooft als de camera echt inzoomt, bij een klein land later dan bij een groot', () => {
  assert.equal(vlagZicht(1300, 1050), 1);
  assert.equal(vlagZicht(1300, 150), 0);
  assert.equal(vlagZicht(260, 350), 1);
  assert.equal(vlagZicht(260, 60), 0);
});

const verhaalBericht = (i: number) => {
  const {draaiboek: _d, idee: _i, overgang: _o, ...rest} = bericht(i);
  return {...rest, zinnen: [{tekst: 'One two three four.'}], camera: [{op: 'begin', naar: {plaats: [7, 53], breedte: 300}, aankomst: true}],
    verhaal: {...rest.verhaal, antwoordBij: 'three'},
    objecten: [{soort: 'knal', plaats: [7, 53], bij: 'begin', maat: 0.1}, {soort: 'eenheden', vorm: 'jet', aantal: 3, beweging: 'cirkel', plaats: [7, 53], bij: 'two', maat: 0.1}],
    vensters: [{beeld: 'foto', bij: 'begin', titel: 'Test'}]};
};
const maakVerhaal = (aantal = 6, anders: Record<string, unknown> = {}) => {
  const {afsluiting: _a, ...rest} = maak(0);
  return {...rest, werkwijze: 3, taal: 'en', volg: {bij: 'four'}, opening: {bovenregel: 'Test', kop: 'TEST', tot: 'two'}, scenes: Array.from({length: aantal}, (_, i) => verhaalBericht(i + 1)), ...anders} as Record<string, unknown> & {scenes: ReturnType<typeof verhaalBericht>[]};
};
const verhaalLijn = (duur = 2.4): Tijdlijn => ({
  duur: 6 * duur, scenes: Array.from({length: 6}, (_, i) => ({id: `b${i + 1}`, begin: i * duur, eind: (i + 1) * duur,
    zinnen: [{tekst: '', begin: i * duur, eind: (i + 1) * duur, woorden: ['One', 'two', 'three', 'four.'].map((woord, j) => ({woord, begin: i * duur + (j * duur) / 4, eind: i * duur + ((j + 1) * duur) / 4}))}]})),
} as unknown as Tijdlijn);

test('het verhaaltemplate heeft zes Engelse berichten met een doorlopend kaartverhaal', () => {
  assert.equal(fouten(maakVerhaal()), '');
  for (const n of [4, 5, 7]) assert.match(fouten(maakVerhaal(n)), /precies 6 berichten/);
  const vijf = {selectie: {...(maakVerhaal().selectie as object), berichten: 5}};
  assert.equal(fouten(maakVerhaal(5, vijf)), '');
  assert.match(fouten(maakVerhaal(6, vijf)), /precies 5 berichten/);
  assert.notEqual(fouten(maakVerhaal(6, {taal: 'nl'})), '');
  const kaal = maakVerhaal();
  kaal.scenes[2].objecten = kaal.scenes[2].objecten.slice(0, 1);
  assert.match(fouten(kaal), /b3/);
  const zonderBeeld = maakVerhaal();
  zonderBeeld.scenes[3].vensters = [];
  assert.match(fouten(zonderBeeld), /b4/);
});

test('nieuws vanaf 2027 gebruikt het verhaaltemplate', () => {
  const dag = {datum: '2027-01-02', periode: {van: '2027-01-01', tot: '2027-01-02'}, selectie: {soort: 'dag', peildatum: '2027-01-02', opdracht: 'test'}};
  assert.match(fouten(maak(4, dag)), /werkwijze/);
});

test('de ritmecontrole wijst stilstand aan', () => {
  assert.deepEqual(controleerRitme(afleveringSchema.parse(maakVerhaal()), verhaalLijn()), []);
  const a = maakVerhaal();
  Object.assign(a.scenes[1].vensters[0], {tot: 'two'});
  assert.match(controleerRitme(afleveringSchema.parse(a), verhaalLijn()).join(' '), /b2: .*geen tweede beeld/);
  const b = maakVerhaal();
  b.scenes[1].objecten = b.scenes[1].objecten.map((o) => ({...o, bij: 'begin', tot: 'two'}) as never);
  assert.match(controleerRitme(afleveringSchema.parse(b), verhaalLijn()).join(' '), /geen animatie/);
  assert.match(controleerRitme(afleveringSchema.parse(maakVerhaal()), verhaalLijn(8)).join(' '), /niets nieuws/);
});
