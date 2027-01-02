/** Bewaakt de visualbibliotheek: gegevens, rekenwerk, terugval, planning en de doorlopende kaart. Rendert niets. */
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {build} from 'esbuild';
import {test} from 'node:test';
import {afleveringSchema, type Tijdlijn} from '../src/aflevering.ts';
import {controleerRitme} from '../src/ritme.ts';
import {beeldenVan, keur, leestijd, linksVan, procentVan, REGISTER, resterend, SOORTEN, terugval, toon, visualSchema, type Soort, type Visual} from '../src/visuals/soorten.ts';
import {raster, visualstijl, zone} from '../src/themas/nos/tokens.ts';
import {RANDGEVALLEN, VOORBEELDEN} from '../scripts/visuals-voorbeelden.ts';

// Node leest geen tsx. De echte planning en tekenhulpen worden daarom eerst gebundeld, met dezelfde bouwer als de render.
const map = mkdtempSync(resolve('node_modules/.visualtest-'));
const uit = join(map, 'plan.mjs');
await build({stdin: {contents: "export * from './src/plan.ts'; export * from './src/visuals/plan.ts'; export {groepen, streepjes} from './src/visuals/Visuals.tsx';", resolveDir: process.cwd()}, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: uit, logLevel: 'error'});
const {maakPlan, maakVisuals, RUST, groepen, streepjes} = await import(uit) as typeof import('../src/plan.ts') & typeof import('../src/visuals/plan.ts') & Pick<typeof import('../src/visuals/Visuals.tsx'), 'groepen' | 'streepjes'>;
rmSync(map, {recursive: true, force: true});

const lees = (naam: string) => JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8'));
const NAAM = '2026-12-30-dag-v2';
const vast = {bij: 'begin', waarom: 'Voorbeeld om de gegevens te toetsen'};
const maak = (v: object) => visualSchema.parse({...vast, ...v}) as Visual;
const van = (s: Soort) => VOORBEELDEN.find((v) => v.soort === s)!;
const tijdlijn = JSON.parse(readFileSync(`opname/${NAAM}/tijdlijn.json`, 'utf8')) as Tijdlijn;

test('het register heeft de 37 ontwerpen, elk met een nummer, een gebruik en een voorbeeld', () => {
  assert.deepEqual(SOORTEN.map((s) => REGISTER[s].nr).sort((a, b) => a - b), Array.from({length: 37}, (_, i) => i + 1));
  for (const s of SOORTEN) assert.ok(REGISTER[s].gebruik && REGISTER[s].nodig && van(s), s);
  const tekening = readFileSync('src/visuals/Visuals.tsx', 'utf8');
  const uitleg = readFileSync('docs/visuals.md', 'utf8');
  for (const s of SOORTEN) {
    assert.match(tekening, new RegExp(`\\b${s}: `), `${s} heeft een tekening`);
    assert.match(uitleg, new RegExp(`\\| ${REGISTER[s].nr} \\| \`${s}\``), `${s} staat in docs/visuals.md`);
  }
});

test('alle voorbeelden en randgevallen zijn geldig en kloppen met zichzelf', () => {
  for (const v of [...VOORBEELDEN, ...RANDGEVALLEN]) assert.deepEqual(keur(maak(v)), [], v.soort);
});

test('een verplicht gegeven kan niet stilletjes ontbreken en een onbekend veld wordt geweigerd', () => {
  for (const v of VOORBEELDEN) {
    const {bron: _, ...zonder} = v as {bron?: string};
    if ('bron' in v) assert.equal(visualSchema.safeParse({...vast, ...zonder}).success, false, `${v.soort} zonder bron`);
    assert.equal(visualSchema.safeParse({...vast, ...v, kleurtje: 'groen'}).success, false);
    assert.equal(visualSchema.safeParse({...vast, ...v, waarom: 'mooi'}).success, false);
  }
});

test('cijfers die niet kloppen met zichzelf worden geweigerd', () => {
  const fout = (s: Soort, anders: object) => assert.ok(keur(maak({...van(s), ...anders})).length, s);
  fout('ring', {totaal: 90});
  fout('geldstromen', {totaal: 120});
  fout('waterval', {eind: {naam: 'Now', waarde: 90}});
  fout('ranglijst', {rijen: [{naam: 'A', waarde: 1}, {naam: 'B', waarde: 2}]});
  fout('aandeel', {deel: 9, totaal: 5});
  fout('groei', {begin: 0, eind: 10});
  fout('groei', {procent: 50});
  fout('raming', {raming: 9999});
  fout('positie', {nu: ['Team C', 'Team A', 'Team X']});
  fout('intensiteit', {kolommen: ['08', '12']});
  fout('deadline', {deadline: '2026-12-29T17:00:00+01:00'});
  fout('omleiding', {om: 10});
  fout('quote', {markeer: 'niet gezegd'});
  fout('quote', {ingekort: true});
  fout('artikel', {markeer: 'staat er niet'});
  fout('object', {beeld: 'foto'});
});

test('rekenwerk: procenten, resterende tijd en getallen in beeld', () => {
  assert.equal(procentVan(maak(van('groei')) as never), 50);
  assert.equal(procentVan(maak({...van('groei'), begin: 40, eind: 0}) as never), -100);
  assert.deepEqual(resterend({peiltijd: '2026-12-30T09:18:00+01:00', deadline: '2026-12-31T17:00:00+01:00'}), {dagen: 1, uren: 7, minuten: 42, totaal: 1902});
  // Ander tijdvak, zelfde moment.
  assert.equal(resterend({peiltijd: '2026-12-30T08:18:00Z', deadline: '2026-12-31T17:00:00+01:00'}).totaal, 1902);
  assert.equal(toon(-1234.5, {voor: '€', decimalen: 1}), '−€1,234.5');
  assert.equal(toon(0), '0');
});

test('een as is rond en omvat alle waarden, en elke meting krijgt precies één stip', () => {
  for (const [a, b] of [[1200, 1700], [0.26, 1.24], [-3, 8], [0, 1]]) {
    const as = streepjes(a, b);
    assert.ok(as[0] <= a && as.at(-1)! >= b && as.length <= 7, `${a} tot ${b}: ${as}`);
    assert.equal(new Set(as.slice(1).map((x, i) => (x - as[i]).toFixed(6))).size, 1);
  }
  const g = groepen([11, 16, 17, 21, 36], 5);
  assert.deepEqual(g.map((x) => x.aantal), [1, 2, 1, 0, 0, 1]);
  assert.deepEqual(g.map((x) => x.van), [10, 15, 20, 25, 30, 35]);
});

test('de terugval loopt altijd af, ook als er niets kan of soorten naar elkaar verwijzen', () => {
  for (const s of SOORTEN) {
    assert.equal(terugval(s, () => false), 'kaart');
    assert.equal(terugval(s, () => true), s);
  }
  assert.equal(terugval('duo', (s) => s === 'kerncijfer'), 'kerncijfer');
  assert.equal(terugval('trend', (s) => s === 'versus'), 'versus');
});

test('een langere tekst vraagt meer tijd en elke visual heeft een leestijd die in een bericht past', () => {
  for (const v of [...VOORBEELDEN, ...RANDGEVALLEN]) assert.ok(leestijd(maak(v)) >= 1.2 && leestijd(maak(v)) < 11, v.soort);
  assert.ok(leestijd(maak({...van('quote'), citaat: 'a b c d e f g h i j k l m n o p', markeer: undefined})) > leestijd(maak(van('quote'))));
});

test('visuals volgen elkaar op met een moment kaart ertussen en vallen op hun gesproken woord', () => {
  const plan = maakPlan(afleveringSchema.parse(lees(NAAM)), tijdlijn, {}, {});
  const rij = maakVisuals(plan, false);
  assert.ok(rij.length > 12);
  rij.forEach((h, i) => { if (rij[i + 1]) assert.ok(h.tot + RUST <= rij[i + 1].van, `${h.v.soort} en ${rij[i + 1].v.soort}`); });
  const quote = rij.find((h) => h.v.soort === 'quote')!;
  assert.ok(Math.abs(quote.van / 30 - (5.6 - quote.v.eerder)) < 0.12);
});

test('een oudere aflevering met vensters en kaartjes krijgt dezelfde losse visuals', () => {
  const naam = '2026-12-30-dag';
  const t = JSON.parse(readFileSync(`opname/${naam}/tijdlijn.json`, 'utf8')) as Tijdlijn;
  const plan = maakPlan(afleveringSchema.parse(lees(naam)), t, new Proxy({}, {get: () => ({soort: 'foto', breedte: 1600, hoogte: 1000, credit: 'Test', pad: 'x.jpg'})}), {});
  assert.equal(maakVisuals(plan, false).length, 0);
  const rij = maakVisuals(plan, true);
  assert.ok(new Set(rij.map((h) => h.v.soort)).size >= 3);
  rij.forEach((h, i) => { if (rij[i + 1]) assert.ok(h.tot <= rij[i + 1].van); });
});

test('nieuwe afleveringen kiezen uit de bibliotheek, met de bron bij het bericht en hooguit één grote foto', () => {
  const a = lees(NAAM);
  assert.ok(afleveringSchema.safeParse(a).success);
  const fout = (wijzig: (x: typeof a) => void) => {
    const kopie = structuredClone(a);
    wijzig(kopie);
    return (afleveringSchema.safeParse(kopie).error?.issues ?? []).map((i) => i.message).join(' ');
  };
  assert.ok(fout((x) => { x.scenes[0].visuals[2].url = 'https://elders.example/'; }));
  assert.ok(fout((x) => { x.scenes[1].visuals[0].groot = true; }));
  assert.ok(fout((x) => { x.scenes[0].vensters = lees('2026-12-30-dag').scenes[0].vensters; }));
});

test('te korte leestijd wordt gemeld vóór de render', () => {
  const a = lees(NAAM);
  a.scenes[0].visuals[2].tot = 'missile expert';
  assert.match(controleerRitme(afleveringSchema.parse(a), tijdlijn).join(' '), /artikel" is .* leesbaar en vraagt ongeveer/);
});

test('beelden en links van een visual zijn bekend voor toestemming en bronnenlijst', () => {
  assert.equal(beeldenVan(maak(van('duo'))).length, 2);
  assert.equal(beeldenVan(maak(van('audio')))[0].bronGeluid?.volume, 0.8);
  assert.equal(linksVan(maak(van('bronnen'))).length, 3);
});

test('de kaart houdt ruimte rond elke visual en niets vult de onderkant', () => {
  const {links, breed, onder, hoogst} = visualstijl.vak;
  assert.ok(links >= 54 && 1080 - links - breed >= 54, 'vijf procent aan beide kanten');
  assert.ok(1920 - onder >= zone.onder && raster.ondertitel > onder);
  assert.ok(hoogst <= 1920 / 3, 'een visual is hooguit een derde van het scherm');
  const code = readdirSync('src/visuals').concat().map((f) => readFileSync(`src/visuals/${f}`, 'utf8')).join('\n');
  assert.doesNotMatch(code, /AbsoluteFill style=\{\{[^}]*background/, 'geen schermvullend vlak');
  assert.doesNotMatch(code, /Math\.random|Date\.now|new Date\(\)|@keyframes|transition:/, 'animatie komt uit het framenummer');
});
