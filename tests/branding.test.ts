import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {BRANDING, demping, keurBranding, meetBranding, merkmomenten, planBranding} from '../src/branding.ts';
import {DRUK, HUIDIG} from '../src/format.ts';
import {planGeluid} from '../src/geluid.ts';
import {leesMerk, mengMerk} from '../scripts/geluid.ts';
import {raamwerk} from '../scripts/nieuw.ts';

const NAAM = '2026-12-17-wereldweek-mvp5-3';
const ruw = (naam = NAAM) => JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8'));
const lees = (naam: string) => JSON.parse(readFileSync(`opname/${naam}/tijdlijn.json`, 'utf8')) as Tijdlijn;
const a = afleveringSchema.parse(ruw());
const t = lees(NAAM);
const b = BRANDING.versies[a.audiobranding!];
const klachten = (x: unknown) => afleveringSchema.safeParse(x).error?.issues.map((i) => i.message).join(' ') ?? '';

/** Dezelfde film met een ander einde: alles vanaf de slotzin schuift op en de slotzinnen worden sneller of trager gesproken. */
const anders = (duur: number, tempo = 1): Tijdlijn => {
  const n = structuredClone(t);
  const s = n.scenes.at(-1)!;
  const slot = s.zinnen.slice(-2);
  const [begin, weg] = [slot[0].begin, duur - t.duur];
  const op = (x: number) => begin + weg + (x - begin) * tempo;
  for (const z of slot) {
    [z.begin, z.eind] = [op(z.begin), op(z.eind)];
    for (const w of z.woorden) [w.begin, w.eind] = [op(w.begin), op(w.eind)];
  }
  s.eind += weg;
  n.duur = Math.max(duur, python(n));
  return n;
};
/** De lengte die scripts/spraak.py aan de film geeft, uit hetzelfde bestand als in het echt. */
const python = (n: Tijdlijn) => Number(execFileSync('python3', ['-c', 'import json,sys; sys.path.insert(0,"scripts"); from branding import einde; d=json.load(sys.stdin); print(einde(d["a"],d["s"]))'], {input: JSON.stringify({a: ruw(), s: n.scenes})}).toString());

test('een nieuwe weekaflevering krijgt vanzelf de actieve audio-identiteit en kan niet zonder', () => {
  const n = raamwerk('2027-01-06') as unknown as {audiobranding: string};
  assert.equal(n.audiobranding, BRANDING.actief);
  assert.equal(HUIDIG.audiobranding, true);
  const zonder = ruw();
  delete zonder.audiobranding;
  assert.match(klachten(zonder), /Zet "audiobranding" op "orbit-1"/);
  assert.match(klachten({...ruw(), audiobranding: 'orbit-9'}), /staat niet in config\/audio-branding.json/);
  assert.match(klachten({...ruw('2026-12-17-wereldweek-mvp5-2'), audiobranding: 'orbit-1'}), /haar eigen geluid/);
});

test('de bestanden van elke audio-identiteit staan in git en zijn niet veranderd', () => {
  for (const v of Object.values(BRANDING.versies)) for (const deel of ['intro', 'outro'] as const) {
    const d = v[deel];
    const [links, rechts] = leesMerk({deel, pad: d.bestand, sha256: d.sha256});
    assert.ok(Math.abs(links.length / 48000 - d.duur) < 0.001 && links.length === rechts.length);
    // git check-ignore geeft 1 als het bestand niet wordt genegeerd.
    assert.equal(spawnSync('git', ['check-ignore', '-q', '--no-index', `public/${d.bestand}`]).status, 1, d.bestand);
  }
});

test('een ontbrekend of verwisseld merkgeluid stopt de mix met een duidelijke melding', () => {
  assert.throws(() => leesMerk({deel: 'intro', pad: 'audio/branding/orbit/weg.wav', sha256: ''}), /Het merkgeluid voor de intro ontbreekt: public\/audio\/branding\/orbit\/weg.wav/);
  assert.throws(() => leesMerk({deel: 'intro', pad: b.outro.bestand, sha256: b.intro.sha256}), /niet het bestand dat in config\/audio-branding.json staat/);
});

test('de outro volgt de knop bij elke speelduur en elk spreektempo en wordt nooit afgekapt', () => {
  for (const [duur, tempo] of [[78, 1], [85, 0.85], [90, 1], [95, 1.2], [100, 0.85], [105, 1.2]]) {
    const n = anders(duur, tempo);
    const [intro, outro] = planBranding(a, n);
    assert.equal(intro.start, 0);
    assert.ok(Math.abs(outro.start + b.outro.ankerIn - merkmomenten(a, n).following) < 1e-9);
    assert.ok(Math.abs(merkmomenten(a, n).following - merkmomenten(a, n).follow - DRUK / 30) < 1e-9);
    assert.deepEqual(keurBranding(a, n), [], `${duur} s, tempo ${tempo}`);
    // Uitgeklonken, maar zonder lege seconden erachter.
    assert.ok(n.duur - outro.eind < 1, `${duur} s eindigt ${(n.duur - outro.eind).toFixed(2)} s na de muziek`);
  }
  const kort = structuredClone(t);
  kort.duur -= 0.4;
  assert.match(keurBranding(a, kort).join(' '), /outro wordt 0\.4\d s voor zijn einde afgekapt/);
});

test('de belangrijkste klanken vallen op hun beeld en de knop staat in de film op hetzelfde frame', () => {
  assert.equal(meetBranding(a, t).length, b.intro.momenten.length + b.outro.momenten.length);
  assert.deepEqual(meetBranding(a, t).filter((m) => !m.goed), []);
  assert.match(readFileSync('src/themas/nos/Lagen.tsx', 'utf8'), /druk=\{knopVan \+ DRUK\}/);
});

test('onder het merkgeluid klinkt geen tweede intro, outro of woosh', () => {
  const plan = planGeluid(a, t, {});
  for (const k of plan.branding!) assert.deepEqual(plan.accenten.filter((g) => g.frame / 30 >= k.start && g.frame / 30 < k.eind), []);
});

test('zonder audiobranding verandert er niets: geen merkgeluid en de eigen tonen blijven', () => {
  const oud = readdirSync('afleveringen').map((f) => f.replace('.json', '')).filter((f) => !ruw(f).audiobranding && existsSync(`opname/${f}/tijdlijn.json`));
  assert.ok(oud.length > 5);
  for (const f of oud) assert.equal(planGeluid(afleveringSchema.parse(ruw(f)) as Aflevering, lees(f), {}).branding, undefined, f);
  const vorige = '2026-12-17-wereldweek-mvp5-2';
  const plan = planGeluid(afleveringSchema.parse(ruw(vorige)), lees(vorige), {});
  assert.deepEqual([plan.accenten[0].soort, plan.accenten[0].frame], ['puls', 0]);
  assert.equal(plan.accenten.at(-1)!.bij, 'outro');
});

test('het merkgeluid zakt voor elk woord, blijft laag in een korte adem en komt zonder sprong terug', () => {
  const HZ = 48000;
  const stem = new Float32Array(3 * HZ);
  const praat = (van: number, tot: number) => { for (let i = van * HZ; i < tot * HZ; i++) stem[Math.round(i)] = 0.3 * Math.sin(i / 20); };
  praat(1, 1.4);
  praat(1.5, 2);
  const {stap, factor} = demping(stem, HZ, b.onderStem);
  const db = (s: number) => 20 * Math.log10(factor[Math.floor((s * HZ) / stap)]);
  assert.ok(Math.abs(db(0.5)) < 0.01 && Math.abs(db(2.6)) < 0.01);
  for (const s of [1.01, 1.2, 1.45, 1.9]) assert.ok(Math.abs(db(s) + b.onderStem.dempDb) < 0.05, `${s} s, ${db(s).toFixed(1)} dB`);
  for (let i = 1; i < factor.length; i++) assert.ok(Math.abs(20 * Math.log10(factor[i] / factor[i - 1])) < 1, `sprong op ${((i * stap) / HZ).toFixed(2)} s`);
});

test('op één luidspreker blijft het merkgeluid over en de mix raakt de originelen niet aan', () => {
  const stil = new Float32Array(Math.ceil(t.duur * 48000));
  const [l, r] = mengMerk(planBranding(a, t), a.audiobranding!, stil);
  const kracht = (f: (i: number) => number) => { let s = 0; for (let i = 0; i < l.length; i++) s += f(i) ** 2; return 10 * Math.log10(s); };
  const stereo = 10 * Math.log10((10 ** (kracht((i) => l[i]) / 10) + 10 ** (kracht((i) => r[i]) / 10)) / 2);
  assert.ok(stereo - kracht((i) => (l[i] + r[i]) / 2) < 2);
  // Zonder die omkering zou er op een telefoon ruim vijf decibel verdwijnen.
  assert.ok(stereo - kracht((i) => (l[i] - r[i]) / 2) > 5);
});
