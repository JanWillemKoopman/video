import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {stand} from '../src/atelier/jaknikker.ts';
import {ondertiteling, type Montage} from '../src/atelier/plan.ts';
import {PLAN} from '../src/atelier/proefb-plan.ts';

const lees = (n: string) => JSON.parse(readFileSync(`src/atelier/inhoud/${n}.json`, 'utf8'));
const scenes = ['proef-a1', 'proef-a2', 'proef-b'].map((n) => lees(n) as Montage);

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
  for (const m of scenes) for (const c of m.beelden) { assert.match(c.bron, /^Video: /); assert.ok(c.tot > c.op && c.tot <= m.duur); }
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
