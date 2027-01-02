import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {stand} from '../src/atelier/jaknikker.ts';
import {ondertiteling, type Montage} from '../src/atelier/plan.ts';
import {PLAN} from '../src/atelier/proefb-plan.ts';
import {opScherm, opTijd} from '../src/atelier/camera.ts';
import {aardePunt} from '../src/atelier/b3/aarde.ts';
import {BOOG, PLEKKEN, STAD, STADMIDDEN, T as TA, VRAAG} from '../src/atelier/b3/scene-a-plan.ts';
import {KAART, OLIE, PRODUCTIE, STUDIO, T as TB} from '../src/atelier/b3/scene-b-plan.ts';
import {LENS} from '../src/atelier/b3/olie.ts';
import {topVan} from '../src/atelier/b3/stad.ts';
import {reeksHoogte, reeksJaar} from '../src/atelier/b3/studio.ts';
import {kleuren} from '../src/themas/nos/tokens.ts';

const lees = (n: string) => JSON.parse(readFileSync(`src/atelier/inhoud/${n}.json`, 'utf8'));
const scenes = ['proef-a1', 'proef-a2', 'proef-b', 'b3-a', 'b3-b'].map((n) => lees(n) as Montage);

test('elke zin van een proefscène past in de scène en overlapt geen andere', () => {
  for (const m of scenes) {
    const opname = lees(`${m.stem.bestand}-tijdlijn`);
    const delen = m.stem.zinnen.map(({nr, op}) => { const z = opname.scenes[0].zinnen[nr]; return [op, op + z.eind - z.begin]; });
    if (m.citaat) delen.push([m.citaat.op, m.citaat.op + m.citaat.duur]);
    delen.sort((a, b) => a[0] - b[0]).forEach(([a, b], i) => { assert.ok(b <= m.duur, `${m.naam}: zin ${i} loopt door na het einde`); if (delen[i + 1]) assert.ok(b <= delen[i + 1][0], `${m.naam}: zin ${i} overlapt de volgende, ${a} tot ${b}`); });
    assert.ok(ondertiteling(m, opname).blokken.length > 0);
  }
});
test('elk fragment in een proefscène noemt zijn bron en valt binnen de scène', () => {
  for (const m of scenes) for (const c of m.beelden) { assert.match(c.bron, /^(Video|Photo): /); assert.ok(c.tot > c.op && c.tot <= m.duur); }
});
test('geluid en beeld van de nieuwsclips staan niet in git', () => {
  for (const p of ['public/beeld/atelier/prive/bron/x.mp4', 'public/atelier/geluid/proef-a1.wav']) assert.equal(execFileSync('git', ['check-ignore', p], {encoding: 'utf8'}).trim(), p);
});
test('de jaknikker draait rond en zijn stang gaat evenveel omhoog als omlaag', () => {
  const op = Array.from({length: 200}, (_, i) => stand((i / 200) * Math.PI * 2).op);
  assert.ok(Math.abs(stand(0).op - stand(Math.PI * 2).op) < 1e-9);
  assert.ok(Math.abs(Math.max(...op) + Math.min(...op)) < 0.1);
  for (let i = 1; i < op.length; i++) assert.ok(Math.abs(op[i] - op[i - 1]) < 0.06, 'de stang verspringt');
});
test('de vaten kloppen met de cijfers in beeld', () => { assert.equal(PLAN.voorraad.deel, 17); assert.equal(PLAN.productie.deel, 1); });

const inBeeld = ({x, y}: {x: number; y: number}, rand = 40) => x > rand && x < 1080 - rand && y > 140 && y < 1600;
test('B3: honderd vaten staan helemaal in beeld als het cijfer erbij staat, en het aandeel klopt', () => {
  assert.deepEqual(STUDIO.vaten!.map((v) => v.deel), [17, 1]);
  for (const [v, t] of [[0, TB.productie - 0.3], [1, TB.samen - 0.3]] as const) for (const i of [-4.5, 4.5]) for (const j of [-4.5, 4.5]) { const [x, z] = STUDIO.vaten![v].plek; assert.ok(inBeeld(opScherm(opTijd(STUDIO.camera, t), [x + i * 1.12, 0.6, z + j * 1.12]), 30), `vatengroep ${v} valt buiten beeld`); }
});
test('B3: de vergroting loopt op dezelfde plek en maat over in het deksel van een vat', () => {
  const a = opScherm(opTijd(OLIE.camera, TB.vaten), LENS.plek), a2 = opScherm(opTijd(OLIE.camera, TB.vaten), [LENS.plek[0] + LENS.rand, LENS.plek[1], LENS.plek[2]]);
  const s = opTijd(STUDIO.camera, TB.vaten); const b = opScherm(s, s.naar), b2 = opScherm(s, [s.naar[0] + 0.435, s.naar[1], s.naar[2]]);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 3); assert.ok(Math.abs((a2.x - a.x) - (b2.x - b.x)) < 6);
});
test('B3: de grafiek toont precies de jaarcijfers van de bron en staat stil bij 2025', () => {
  const r = STUDIO.reeks!; assert.equal(PRODUCTIE.length, 2025 - 1998 + 1); PRODUCTIE.forEach((p, i) => assert.ok(Math.abs(reeksHoogte(r, 1998 + i) / r.hoog - p / 1000) < 1e-9));
  assert.equal(reeksJaar(r, TB.vraag), 2025); assert.equal(r.torens!.aantal, 74); assert.equal(r.torens!.over, 32);
});
test('B3: de drie doelen, Caracas en New York zijn te zien als hun naam verschijnt', () => {
  PLEKKEN.forEach((p, i) => assert.ok(inBeeld(opScherm(opTijd(STAD.camera, TA.plekken[i] + 0.5), topVan(STADMIDDEN, {...p, op: 0}, p.grond)), 30), p.naam));
  assert.ok(inBeeld(aardePunt(VRAAG, TA.duik - 0.2, [-66, 8]))); assert.ok(inBeeld(aardePunt(BOOG, TA.boog + 0.6, [-66.9, 10.5]))); assert.ok(inBeeld(aardePunt(BOOG, TA.newyork - 0.1, [-74, 40.7]))); assert.ok(inBeeld(aardePunt(KAART, 2.5, [-64.6, 8.45])));
});
test('B3: een scène gebruikt de huisstijl: geen schaduw achter letters en rood alleen uit de tokens', () => {
  for (const f of ['tekst.tsx', 'scene-a.tsx', 'scene-b.tsx']) { const s = readFileSync(`src/atelier/b3/${f}`, 'utf8'); assert.doesNotMatch(s, /textShadow|SCHADUW/); assert.ok(!s.toUpperCase().includes(kleuren.rood), `${f} typt het rood zelf`); }
});
test('het nieuwsformat gebruikt niets uit het atelier', () => {
  const uit = spawnSync('git', ['grep', '-l', "atelier/", '--', 'src', ':!src/atelier'], {encoding: 'utf8'}).stdout.trim();
  assert.equal(uit, '');
});
