/** Bewaakt uitspraken van betrokkenen, de tweede stemgenerator, de directe opening en de tijden in het beeldverslag. */
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Tijdlijn} from '../src/aflevering.ts';
import {meetBeeld} from '../src/beeldverdeling.ts';
import {keurUitspraken, planGeluid} from '../src/geluid.ts';
import {FPS} from '../src/maten.ts';
import {ENKEL, maakOndertitels} from '../src/ondertitels.ts';
import {eersteStart} from '../src/visuals/leesvenster.ts';
import {DIRECT, kopkaarten} from '../src/wissel.ts';
import {opStem} from '../scripts/geluid.ts';

const NAAM = '2026-12-31-wereldweek-mvp3';
const lees = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const ruw = () => lees(`afleveringen/${NAAM}.json`);
const a = afleveringSchema.parse(ruw());
const t = lees(`opname/${NAAM}/tijdlijn.json`) as Tijdlijn;
const beelden = Object.fromEntries(Object.keys(lees(`public/beeld/${NAAM}/beeld.json`)).map((id) => [id, {soort: 'concept', bestand: 'x.mp4', geluid: 'x.wav'}])) as unknown as NonNullable<Parameters<typeof planGeluid>[2]>;
const bronnen = planGeluid(a, t, beelden).bronnen;
const uitspraken = a.scenes.flatMap((s, i) => s.zinnen.flatMap((z, k) => (z.origineel ? [{s, z, tijd: t.scenes[i].zinnen[k]}] : [])));

test('tijdens een uitspraak zwijgt de nieuwslezer en loopt de ondertitel gelijk met de clip', () => {
  assert.equal(uitspraken.length, 3);
  assert.deepEqual(keurUitspraken(a, t, bronnen, beelden), []);
  for (const {z, tijd} of uitspraken) {
    assert.equal(tijd.origineel?.beeld, z.origineel!.beeld);
    const b = bronnen.find((x) => x.beeld === z.origineel!.beeld)!;
    assert.ok(!b.stem.some(([van, tot]) => van < Math.round(tijd.eind * FPS) && tot > Math.round(tijd.begin * FPS)), 'niet weggedrukt onder een stem');
  }
});

test('een uitspraak zonder geluid, te vroeg afgekapt of naast de ondertitel houdt de render tegen', () => {
  const {s, z} = uitspraken[0];
  const met = (f: (b: (typeof bronnen)[number]) => object) => keurUitspraken(a, t, bronnen.map((b) => (b.scene === s.id && b.beeld === z.origineel!.beeld ? {...b, ...f(b)} : b)), beelden).join(' ');
  assert.match(keurUitspraken(a, t, bronnen.filter((b) => b.beeld !== z.origineel!.beeld), beelden).join(' '), /geen geluid/);
  assert.match(met((b) => ({tot: b.frame + 10})), /te vroeg/);
  assert.match(met((b) => ({frame: b.frame + 9})), /ondertitel loopt/);
});

test('de ondertitel van een uitspraak is herkenbaar en noemt een vertaling', () => {
  const zelf = maakOndertitels(t, ENKEL).filter((o) => o.zelf);
  assert.ok(zelf.length >= uitspraken.length);
  assert.equal(zelf.filter((o) => o.zelf!.eerste).length, uitspraken.length);
  assert.equal(zelf.filter((o) => o.zelf!.laatste).length, uitspraken.length);
  for (const {z, tijd} of uitspraken) assert.equal(tijd.origineel?.taal, z.origineel!.taal);
});

test('een uitspraak vraagt om de letterlijke woorden en de context', () => {
  const x = ruw();
  const o = x.scenes.flatMap((s: {zinnen: {origineel?: Record<string, unknown>}[]}) => s.zinnen).find((z: {origineel?: unknown}) => z.origineel).origineel;
  delete o.letterlijk;
  o.context = 'te kort';
  const wat = afleveringSchema.safeParse(x).error!.issues.map((i) => i.path.at(-1));
  assert.ok(wat.includes('letterlijk') && wat.includes('context'));
});

test('een zachte uitspraak komt op het niveau van de stem en een knal ervoor wordt niet harder', () => {
  const HZ = 48000;
  const x = new Float32Array(3 * HZ).map((_, i) => (i < HZ ? 0.5 : 0.02) * Math.sin(i / 20));
  const y = opStem(x, 1.5, 1);
  const rms = (z: Float32Array, van: number, tot: number) => Math.sqrt(z.slice(van * HZ, tot * HZ).reduce((n, v) => n + v * v, 0) / ((tot - van) * HZ));
  assert.ok(Math.abs(rms(y, 0, 1) - rms(x, 0, 1)) < 1e-6);
  assert.ok(rms(y, 1.6, 2.4) > 3.5 * rms(x, 1.6, 2.4), 'hooguit vier keer zo hard');
  assert.ok(y.every((v) => Math.abs(v) < 0.86));
});

test('de directe opening toont het nieuwsbeeld vanaf het eerste frame en daarna pas de kop', () => {
  const x = ruw();
  x.intro.direct = 0.95;
  const d = afleveringSchema.parse(x);
  const film = {...t, intro: {...t.intro!, eind: 0}} as Tijdlijn;
  assert.equal(eersteStart(film, 0), 0);
  assert.ok(eersteStart(t, 0) > 0, 'de gewone opening verandert niet');
  assert.equal(kopkaarten(d, film)[0].van, Math.round(DIRECT.titel * FPS));
  x.intro.direct = 3;
  assert.equal(afleveringSchema.safeParse(x).success, false);
});

test('het beeldverslag volgt de film, met elk beeld binnen zijn bericht en binnen de duur', () => {
  const maten = Object.fromEntries(Object.keys(beelden).map((k) => [k, {breedte: 1600, hoogte: 900}]));
  const m = meetBeeld(a, t, maten);
  assert.ok(m.beeldtijden.length >= 12);
  for (const b of m.beeldtijden) {
    const s = t.scenes[a.scenes.findIndex((x) => x.id === b.scene)];
    assert.ok(b.tot > b.van && b.van >= Math.floor(s.begin * FPS) && b.tot <= Math.ceil(s.eind * FPS) + 1, b.beeld);
    const f = m.fragmenten.find((x) => x.beeld === b.beeld && x.van === b.van);
    if (f) assert.equal(b.tot, f.tot);
  }
});

const kan = spawnSync('python3', ['-c', "import sys; sys.path.insert(0, 'scripts'); import kokoro"], {encoding: 'utf8'}).status === 0;
const kokoro = (code: string) => JSON.parse(execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'scripts'); from kokoro import *; print(json.dumps(${code}))`], {encoding: 'utf8'}));
test('Kokoro spreekt zinnen samen in, maar nooit over een uitspraak of een ander tempo heen', {skip: !kan && 'de pakketten uit requirements.txt ontbreken'}, () => {
  assert.deepEqual(kokoro('blokken([50, 50, 50], [1, 1, 1], 380)'), [[0, 1, 2]]);
  assert.deepEqual(kokoro('blokken([50, 1000000, 50], [1, 1, 1], 380)'), [[0], [1], [2]]);
  assert.deepEqual(kokoro('blokken([50, 50, 50], [1, .9, .9], 380)'), [[0], [1, 2]]);
  assert.deepEqual(kokoro('blokken([300, 300], [1, 1], 380)'), [[0], [1]]);
  // Elke klank die espeak voor Engels schrijft, moet het model kennen. Anders valt er stil iets weg.
  assert.deepEqual(kokoro('[k for k in omzetten("aɪ dʒ tʃ ɚ ɜː əʊ ˈʃɪpjɑːɹd") if k not in KLANKEN]'), []);
});
