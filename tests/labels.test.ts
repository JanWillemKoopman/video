import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {afleveringSchema, type Tijdlijn} from '../src/aflevering.ts';
import {labelmaat, strookDoos, type Doos} from '../src/geo/labels.ts';
import {LUCHT, plaats, raakt, STAP, type Stuk} from '../src/geo/plaatsing.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {maakSatellietzicht, vultScherm} from '../src/kaart/satellietzicht.ts';
import {controleerLabels} from '../src/themas/nos/labelcontrole.ts';
import {LABELVOORBEELDEN} from '../scripts/camerademo-voorbeelden.ts';
import {maakDemo} from '../scripts/camerademo.ts';
import {maatVan} from '../scripts/camerasleutel.ts';
import {leesAtlas, leesGeo} from '../scripts/geocontrole.ts';

const lees = (pad: string) => JSON.parse(readFileSync(pad, 'utf8'));
const NAAM = '2026-12-30-wereldweek-v5';
const VORIG = '2026-12-30-wereldweek-v4';
const demo = maakDemo('test', LABELVOORBEELDEN, {toscane: {breedte: 1280, hoogte: 854}} as never);
const film = (naam: string) => {
  const a = afleveringSchema.parse(lees(`afleveringen/${naam}.json`));
  const t = lees(`opname/${naam}/tijdlijn.json`) as Tijdlijn;
  return {a, t, labels: controleerLabels(a, t, leesAtlas(), leesGeo(naam, a), maatVan(naam, a))};
};
const nieuw = film(NAAM);

/** Elk paar labels dat tegelijk in beeld is, gemeten aan de plek die de film krijgt. */
const botsingen = (verslag: NonNullable<typeof nieuw.labels>['plan']['verslag']) => {
  const uit: string[] = [];
  verslag.forEach((p, i) => verslag.slice(i + 1).forEach((q) => {
    p.dozen.forEach((d, k) => { const e = q.dozen[k]; if (d && e && raakt(d, e, 0)) uit.push(`${p.stuk.naam} en ${q.stuk.naam} op ${(k * STAP) / 30} s`); });
  }));
  return uit;
};
const blok = (id: string, x: number, y: number, rang: 0 | 1 | 2 | 3 = 1, deel: Partial<Stuk> = {}): Stuk => ({
  id, naam: id, rang, van: 0, tot: 90, kanten: [{d: [0, 0]}, {d: [0, 80]}, {d: [0, -80]}, {d: [200, 0], lijn: true}],
  doos: (_, {d}) => [x + d[0] - 80, y + d[1] - 25, x + d[0] + 80, y + d[1] + 25], ...deel,
});
const leeg = (n = 30, hard: Doos[] = []) => Array.from({length: n}, (_, i) => ({f: i * STAP, hard, zacht: []}));

test('de rekenmaat van een label is die van de browser', () => {
  // Gemeten met getBoundingClientRect in de film van 30 december. Wijkt dit af, draai dan scripts/lettermaten.ts of kijk of de opmaak is veranderd.
  for (const [tekst, b, h] of [['350 Ukrainians', 290.2, 52.3], ['350 Russians', 262.7, 52.3]] as const) {
    const m = labelmaat({tekst});
    assert.ok(Math.abs(m[0] - b) < 3 && Math.abs(m[1] - h) < 1, `${tekst} ${m}`);
  }
  const s = strookDoos({titel: 'Prisoner swap via Belarus', regel: 'Link, not a route', bron: 'Source: BBC News'} as never, 158, true);
  assert.ok(Math.abs(s[2] - s[0] - 455.5) < 3 && Math.abs(s[3] - s[1] - 131.1) < 2, String(s));
});

test('twee labels op dezelfde plek gaan uit elkaar en houden een vaste kant', () => {
  const uit = plaats([blok('a', 500, 700), blok('b', 510, 705)], leeg());
  assert.deepEqual(botsingen(uit), []);
  for (const p of uit) assert.deepEqual(p.beurten, [[0, 90]]);
  assert.ok(uit.every((p, i) => uit.every((q, k) => i === k || !raakt(p.dozen[5]!, q.dozen[5]!, LUCHT))));
});

test('bij te weinig ruimte wijkt het minst belangrijke en komt er nooit iets over een beeld', () => {
  const krap = {kanten: [{d: [0, 0]}]} as Partial<Stuk>;
  const uit = plaats([blok('extra', 500, 700, 2, krap), blok('kern', 510, 705, 0, krap)], leeg());
  assert.deepEqual(uit.find((p) => p.stuk.id === 'kern')!.beurten, [[0, 90]]);
  assert.deepEqual(uit.find((p) => p.stuk.id === 'extra')!.beurten, []);
  assert.deepEqual(uit.find((p) => p.stuk.id === 'extra')!.door, ['kern']);
  assert.deepEqual(plaats([blok('kern', 500, 700, 0, krap)], leeg(30, [[0, 600, 1080, 900]]))[0].beurten, []);
});

test('een lijn loopt nooit achter een ander label door', () => {
  const alleenLijn = blok('ver', 500, 700, 1, {kanten: [{d: [0, -140], lijn: true}, {d: [0, 140], lijn: true}]});
  const boven = blok('boven', 500, 625, 0, {kanten: [{d: [0, 0]}]});
  assert.equal(plaats([alleenLijn, boven], leeg()).find((p) => p.stuk.id === 'ver')!.nr, 1);
});

test('een label houdt stippen en de einden van een lijn vrij', () => {
  const m = leeg().map((x) => ({...x, einden: [[500, 700]] as [number, number][]}));
  const [p] = plaats([blok('a', 500, 700)], m);
  assert.ok(!raakt(p.dozen[5]!, [490, 690, 510, 710], 0));
});

test('dezelfde naam die meteen opnieuw begint, houdt zijn kant', () => {
  // Alleen zou de tweede liever op zijn eerste kant staan.
  const naam = {naam: 'Kyiv'} as Partial<Stuk>;
  const uit = plaats([blok('een', 500, 700, 1, {...naam, tot: 45}), blok('twee', 500, 700, 1, {...naam, van: 45})], leeg(15, [[480, 640, 700, 720]]).concat(leeg(30).slice(15)));
  assert.equal(uit[0].nr, 1);
  assert.equal(uit[1].nr, 1);
});

test('in tien moeilijke situaties raakt geen enkel label een ander', () => {
  assert.equal(LABELVOORBEELDEN.length, 10);
  assert.deepEqual(demo.controle.uitslag.fouten, []);
  assert.deepEqual(demo.labels.fouten, []);
  assert.deepEqual(botsingen(demo.labels.plan.verslag), []);
  // Drie cijfers bij dezelfde plek staan er alle drie, en van twaalf steden valt er hooguit een deel weg.
  const staat = (naam: string) => demo.labels.plan.verslag.find((p) => p.stuk.naam === naam)!.staat;
  for (const n of ['1,200 tons of food', '85 tons of medicine', '40,000 liters of fuel', 'Bosnia and Herzegovina', 'Montenegro', 'Kosovo', 'Valletta', 'Naples', '950 people', 'Dortmund']) assert.ok(staat(n) > 1, `${n} ${staat(n)}`);
});

test('de weekaflevering heeft geen botsende labels en alles wat genoemd wordt is te lezen', () => {
  assert.deepEqual(nieuw.labels!.fouten, []);
  assert.deepEqual(botsingen(nieuw.labels!.plan.verslag), []);
  assert.equal(film(VORIG).labels, null, 'een film met een eerdere camera houdt zijn eigen labels');
});

test('de nieuwe versie vertelt precies hetzelfde als v4, zonder een stand met de hand', () => {
  const kaal = (naam: string) => { const x = lees(`afleveringen/${naam}.json`); delete x.cameravoering; x.selectie.opdracht = ''; for (const s of x.scenes) delete s.camera; return x; };
  assert.deepEqual(kaal(NAAM), kaal(VORIG));
  assert.ok(readFileSync(`opname/${NAAM}/voice-over.flac`).equals(readFileSync(`opname/${VORIG}/voice-over.flac`)));
  assert.ok(nieuw.a.scenes.every((s) => s.camera.length && s.camera.every((c) => c.berekend?.zelf && !c.handmatig && !c.toon)));
});

test('een satellietbeeld is nergens te zien zonder dat het het hele scherm vult', () => {
  for (const {a, t} of [nieuw, {a: demo.aflevering, t: demo.tijdlijn}]) {
    const {stand} = maakCamerapad(a, t);
    const geo = a.basis ? leesGeo(NAAM, a) : {'maas-2025': lees('public/geo/2026-12-29-v3/maas-2025.json')};
    for (const g of Object.values(geo)) if (g.soort === 'luchtfoto') for (const vak of [g.vak, ...(g.ruim ? [g.ruim.vak] : [])]) {
      const zicht = maakSatellietzicht(stand, vak);
      let [vorig, best] = [zicht(0), 0];
      for (let f = 0; f < t.duur * 30; f++) {
        const z = zicht(f);
        if (z > 0) assert.ok(vultScherm(stand(f / 30), vak), `frame ${f}`);
        assert.ok(Math.abs(z - vorig) < 0.15, `sprong op frame ${f}`);
        [vorig, best] = [z, Math.max(best, z)];
      }
      assert.equal(best, 1);
    }
  }
});

test('de controle op het scherm vindt fouten in metingen die niet van ons eigen rekenwerk komen', () => {
  const map = mkdtempSync(join(tmpdir(), 'meting-'));
  const keur = (maak: (f: number) => unknown[], bewust: string[] = []) => {
    const pad = join(map, 'm.json');
    writeFileSync(pad, JSON.stringify({naam: 'x', van: 0, tot: 60, fps: 30, bewust, frames: Object.fromEntries(Array.from({length: 60}, (_, f) => [f, maak(f)]))}));
    const r = spawnSync('python3', ['scripts/schermcontrole.py', '--meting', pad], {encoding: 'utf8'});
    return {uit: r.stdout, goed: r.status === 0};
  };
  const a = ['naam', 'A', 100, 700, 300, 750, 1];
  assert.ok(keur(() => [a, ['naam', 'B', 100, 780, 300, 830, 1]]).goed);
  assert.match(keur(() => [a, ['getal', 'B', 280, 740, 500, 800, 1]]).uit, /FOUT.*"A" en "B" lopen over elkaar|FOUT.*"B" en "A" lopen over elkaar/);
  assert.match(keur(() => [a, ['naam', 'B', 100, 755, 300, 800, 1]]).uit, /WAARSCHUWING.*bijna tegen elkaar/);
  assert.match(keur(() => [a, ['visual', 'foto', 60, 720, 900, 1200, 1]], ['A']).uit, /BEWUST/);
  assert.match(keur(() => [['naam', 'A', 960, 700, 1120, 750, 1]]).uit, /FOUT.*buiten beeld/);
  assert.match(keur(() => [[...a, 1]]).uit, /FOUT.*afgesneden/);
  assert.match(keur((f) => [f < 30 ? a : ['naam', 'A', 100, 780, 300, 830, 1]]).uit, /FOUT.*verspringt/);
  assert.match(keur((f) => (f > 20 && f < 28 ? [] : [a])).uit, /WAARSCHUWING.*knippert/);
  assert.match(keur(() => [a, ['stip', 'A', 90, 1000, 108, 1018, 1], ['visual', 'foto', 60, 900, 900, 1200, 1]]).uit, /WAARSCHUWING.*de plek van "A" ligt achter/);
  const gat = join(map, 'gat.json');
  writeFileSync(gat, JSON.stringify({naam: 'x', van: 0, tot: 60, fps: 30, bewust: [], frames: {0: [a]}}));
  assert.match(spawnSync('python3', ['scripts/schermcontrole.py', '--meting', gat], {encoding: 'utf8'}).stdout, /FOUT.*59 frames zijn niet gemeten/);
  // Een vloeiende beweging is geen sprong.
  assert.ok(keur((f) => [['naam', 'A', 100 + f * f * 0.2, 700, 300 + f * f * 0.2, 750, 1]]).goed);
});

test('de schermcontrole herkent de rand van een satellietbeeld en laat een rood land en een stempel met rust', () => {
  const code = `
import sys; sys.path.insert(0, 'scripts')
import numpy as np
from schermcontrole import blokken, zwevend, W, H, BLOK
kaart = np.full((H, W, 3), (250, 250, 249), np.float32)
vrij = np.ones((H // BLOK, W // BLOK), bool)
rng = np.random.default_rng(1)
def met(vul):
    b = kaart.copy(); b[90:390, 50:220] = vul; return bool(zwevend(blokken(b), vrij))
ruis = rng.normal(0, 12, (300, 170, 1))
grens = np.zeros((300, 170, 1)); grens[::12] = -70
print(met(np.array([70, 85, 60]) + ruis), met(np.array([165, 125, 95]) + ruis), met(np.array([243, 124, 115]) + grens), met(kaart[0, 0]))
# Een groen stempel van twee blokken hoog, met een visual die bijna het hele midden bedekt.
dicht = vrij.copy(); dicht[14:, 3:24] = False
def strook(tot):
    b = kaart.copy(); b[100:tot, 50:220] = (81, 155, 121); b[100:tot:4, 50:220] -= 40; return bool(zwevend(blokken(b), dicht))
print(strook(120), strook(140))`;
  assert.equal(spawnSync('python3', ['-c', code], {encoding: 'utf8'}).stdout.trim(), 'True True False False\nFalse True');
});
