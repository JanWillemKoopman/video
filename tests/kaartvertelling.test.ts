/** Bewaakt dat de kaart het nieuws helpt vertellen, vanaf versie 8 van het format, en dat oudere films en andere formats daar niets van merken. */
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, keurRegie, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {HUIDIG} from '../src/format.ts';
import {afstand} from '../src/geo/rekenen.ts';
import {VORMEN, GEBOUWEN} from '../src/kaart/verhaalsoorten.ts';
import {vultScherm} from '../src/kaart/satellietzicht.ts';
import {kaartmaten, keurVoorwerpen, voorwerpenOp} from '../src/objectcontrole.ts';
import {VERDELING, meetRegie} from '../src/regiemeting.ts';
import {VAKKEN} from '../src/themas/vakken.ts';

const [NU, OUD] = ['2027-01-01-wereldweek-mvp6-1', '2027-01-01-wereldweek'];
const lees = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const film = (n: string) => ({a: afleveringSchema.parse(lees(`afleveringen/${n}.json`)) as Aflevering, t: lees(`opname/${n}/tijdlijn.json`) as Tijdlijn});
const {a, t} = film(NU);
const kopie = () => structuredClone(a);
const klachten = (x: unknown) => afleveringSchema.safeParse(x).error?.issues.map((i) => i.message).join(' ') ?? '';

test('vanaf versie 8 zegt elk regieplan op welk niveau de kaart vertelt en wat de kijker anders mist', () => {
  assert.ok(kaartmaten(HUIDIG.versie), 'het nieuwste nieuwsformat heeft maten voor de kaart');
  assert.deepEqual(keurRegie(a), []);
  const zonder = kopie();
  const p = zonder.scenes[0].regieplan.find((x) => x.niveau === 3)!;
  delete p.mist;
  assert.match(keurRegie(zonder).join(' '), /mist/);
  delete p.niveau;
  assert.match(keurRegie(zonder).join(' '), /niveau/);
});

test('elk voorwerp op de kaart zegt in beeld hoe zeker het is', () => {
  const x = kopie();
  const o = x.scenes.flatMap((s) => s.objecten).find((v) => v.soort === 'eenheden')!;
  delete (o as {bijschrift?: string}).bijschrift;
  assert.match(keurRegie(x).join(' '), /bijschrift/);
});

test('oudere afleveringen en een format zonder kaartmaten krijgen deze eisen niet', () => {
  assert.equal(kaartmaten(7), undefined);
  assert.equal(kaartmaten(101), undefined);
  const x = kopie();
  for (const s of x.scenes) for (const p of s.regieplan) { delete p.niveau; delete p.mist; }
  for (const formaat of [7, 101]) assert.doesNotMatch(keurRegie({...x, formaat}).join(' '), /niveau|bijschrift/);
  const oud = film(OUD);
  assert.deepEqual(keurVoorwerpen(oud.a, oud.t, VAKKEN.NOS, {}), {fouten: [], vragen: []});
});

test('een voorwerp is groot genoeg en blijft lang genoeg vrij te zien', () => {
  assert.deepEqual(keurVoorwerpen(a, t, VAKKEN.NOS, {}).fouten, []);
  const klein = kopie();
  for (const s of klein.scenes) for (const o of s.objecten) if (o.soort === 'eenheden') o.maat = 0.05;
  assert.match(keurVoorwerpen(klein, t, VAKKEN.NOS, {}).fouten.join(' '), /te klein/);
  const weg = kopie();
  const o = weg.scenes[0].objecten.find((v) => v.soort === 'bouwsel')! as {plaats: [number, number]};
  o.plaats = [100, -30];
  assert.match(keurVoorwerpen(weg, t, VAKKEN.NOS, {}).fouten.join(' '), /vrij te zien/);
});

test('een voorwerp wacht tot de camera er is en hangt nooit over de draaiende bol', () => {
  const x = kopie();
  (x.scenes[0].objecten.find((v) => v.soort === 'bouwsel')! as {bij: string}).bij = 'begin';
  assert.match(keurVoorwerpen(x, t, VAKKEN.NOS, {}).fouten.join(' '), /nog onderweg/);
});

test('een aanval slaat in bij de genoemde plek', () => {
  const x = kopie();
  delete (x.scenes.flatMap((s) => s.objecten).find((v) => v.soort === 'aanval')! as {spreidingDoel?: number}).spreidingDoel;
  assert.match(keurVoorwerpen(x, t, VAKKEN.NOS, {}).fouten.join(' '), /naast de genoemde plek/);
});

test('een tanker die over land vaart stopt de render', () => {
  // Een route uit `geo` keurt src/geo/controle.ts al. Dit gaat over een los schip uit `objecten`.
  const x = kopie();
  const o = x.scenes.flatMap((s) => s.objecten).find((v) => v.soort === 'eenheden' && v.vorm === 'vleugeldrone')! as {vorm: string};
  o.vorm = 'tanker';
  const [lon, lat] = voorwerpenOp(x, t).find((v) => v.naam === 'eenheden tanker')!.plekken[0];
  const land = [[lon - 3, lat - 3], [lon + 3, lat - 3], [lon + 3, lat + 3], [lon - 3, lat + 3], [lon - 3, lat - 3]] as [number, number][];
  assert.match(keurVoorwerpen(x, t, VAKKEN.NOS, {}, [land]).fouten.join(' '), /vaart over land/);
});

test('het getal op een meetlijn klopt met de kaart', () => {
  const g = a.scenes.flatMap((s) => s.geo).find((x) => x.soort === 'straal')! as {plaats: [number, number]; naar?: [number, number]; ringen: {km: number}[]};
  assert.ok(Math.abs(afstand(g.plaats, g.naar!) - g.ringen[0].km) <= Math.max(1, g.ringen[0].km * 0.08));
  const x = kopie();
  (x.scenes.flatMap((s) => s.geo).find((v) => v.soort === 'straal') as unknown as typeof g).ringen[0].km = 40;
  assert.notEqual(klachten(x), '');
});

test('een satellietbeeld blijft staan als de camera schuin kijkt en het beeld ver genoeg doorloopt', () => {
  const stand = {lon: 35.501, lat: 33.843, breedte: 12.2, kanteling: 32, hoogte: 0.42, draaiing: 0};
  assert.equal(vultScherm(stand, [35.17, 33.45, 35.83, 34.15]), true);
  assert.equal(vultScherm(stand, [35.46, 33.82, 35.54, 33.87]), false, 'een krap beeld niet');
  assert.equal(vultScherm({...stand, breedte: 400}, [35.17, 33.45, 35.83, 34.15]), false);
});

test('de meting telt versiering niet als uitleg', () => {
  const m = meetRegie(a, t, {});
  assert.deepEqual(Object.keys(m.verdeling), Object.keys(VERDELING));
  const x = kopie();
  const s = x.scenes[0];
  s.markeringen.push({...s.markeringen[0], naam: 'Extra'});
  const n = meetRegie(x, t, {});
  assert.equal(n.verdeling.plek, m.verdeling.plek + 1);
  assert.equal(n.verdeling.animatie, m.verdeling.animatie);
  assert.equal(n.verdeling.voorwerp, m.verdeling.voorwerp);
});

test('elk voorwerp en gebouw staat in de bibliotheek, zodat een nieuwe sessie het vindt', () => {
  const uitleg = readFileSync('docs/kaartobjecten.md', 'utf8');
  for (const n of [...VORMEN, ...GEBOUWEN]) assert.ok(uitleg.includes(`\`${n}\``), n);
  for (const p of ['CLAUDE.md', '.claude/skills/nieuwe-aflevering/SKILL.md', 'docs/visual-direction.md']) assert.ok(readFileSync(p, 'utf8').includes('docs/kaartobjecten.md'), p);
});

test('alle bestaande afleveringen blijven geldig', () => {
  for (const f of readdirSync('afleveringen')) assert.equal(klachten(lees(`afleveringen/${f}`)), '', f);
  assert.ok(existsSync(`afleveringen/${OUD}.json`));
});
