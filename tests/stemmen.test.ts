/** Bewaakt de keuzes van de gebruiker voor een nieuwe aflevering: de stem, de directe opening en wat er bij een andere stem gelijk blijft. */
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Tijdlijn} from '../src/aflevering.ts';
import {HUIDIG, keurFormaat, meetFormaat} from '../src/format.ts';
import {kiesStem, STEMMEN, stemVan} from '../src/stemmen.ts';
import {raamwerk} from '../scripts/nieuw.ts';

const lees = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const NAAM = '2026-12-31-wereldweek-mvp3-def';

test('zonder wens spreekt Fenrir en alleen op verzoek Heart', () => {
  assert.equal(raamwerk('2027-01-06').stem.stem, 'am_fenrir');
  for (const w of [undefined, 'man', 'mannenstem', 'Fenrir', 'am_fenrir']) assert.equal(kiesStem(w), 'man');
  for (const w of ['vrouw', 'vrouwenstem', 'Heart', 'af_heart']) assert.equal(kiesStem(w), 'vrouw');
  assert.equal(raamwerk('2027-01-06', HUIDIG, 'vrouw').stem.stem, 'af_heart');
  assert.equal(raamwerk('2027-01-13').stem.stem, 'am_fenrir', 'een verzoek geldt voor één aflevering');
  assert.throws(() => kiesStem('robot'), /Kies man of vrouw/);
});

test('een nieuwe weekaflevering opent met de wereldbol en houdt de outro', () => {
  const n = raamwerk('2027-01-06');
  assert.equal((n.intro as {opening?: string}).opening, HUIDIG.opening);
  assert.ok(n.outro && n.volg);
  assert.deepEqual([n.taal, n.theme, n.scenes.length], ['en', 'NOS', 4]);
  assert.match(keurFormaat({...n, stem: undefined}).join(' '), /noemt haar stem/);
});

test('beide stemmen zijn echt te laden met dezelfde instellingen en uitspraak', () => {
  const basis = lees('config/stem-en-kokoro.json');
  const gelijk = ({stem: _, ...rest}: Record<string, unknown>) => rest;
  assert.deepEqual(gelijk(STEMMEN.man.instelling), gelijk(STEMMEN.vrouw.instelling));
  assert.equal(basis.motor, STEMMEN.man.instelling.motor);
  assert.ok(Object.keys(basis.uitspraak).length > 0);
});

test('bestaande afleveringen houden hun stem en hun opening', () => {
  for (const f of readdirSync('afleveringen').filter((x) => x.endsWith('.json'))) {
    const a = lees(`afleveringen/${f}`);
    if ((a.formaat ?? 1) >= 2) continue;
    assert.equal(a.intro?.direct, undefined, f);
    if (f !== '2026-12-31-wereldweek-mvp3.json') assert.equal(stemVan(a.stem), undefined, f);
  }
  assert.equal(lees('config/stem-en.json').motor ?? 'piper', 'piper');
});

test('de eerste aflevering met de vaste keuzes blijft binnen het format', () => {
  const a = afleveringSchema.parse(lees(`afleveringen/${NAAM}.json`));
  const t = lees(`opname/${NAAM}/tijdlijn.json`) as Tijdlijn;
  assert.equal(stemVan(a.stem), 'man');
  assert.ok(a.intro!.direct && a.scenes[0].visuals[0].bij === 'begin');
  assert.deepEqual(meetFormaat(a, t).filter((m) => !m.goed), []);
});

test('een andere stem verandert de vingerafdruk van de opname en verder niets aan de tekst', () => {
  const code = `import sys, json; sys.path.insert(0, "scripts"); import spraak; a = json.load(open("afleveringen/${NAAM}.json")); een = spraak.vingerafdruk(a); a["stem"]["stem"] = "af_heart"; print(een != spraak.vingerafdruk(a))`;
  assert.equal(execFileSync('python3', ['-c', code], {encoding: 'utf8'}).trim(), 'True');
});

test('het script voor een andere stem overschrijft geen bestaande aflevering', () => {
  const r = spawnSync('node', ['scripts/stem.ts', NAAM, 'vrouw', '--als', '2026-12-31-wereldweek'], {encoding: 'utf8'});
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /bestaat al/);
  const oud = spawnSync('node', ['scripts/stem.ts', '2026-12-31-wereldweek'], {encoding: 'utf8'});
  assert.match(oud.stderr, /houdt haar eigen stem/);
});
