/** Bewaakt de intro, de wissel tussen berichten, het rustpunt en de outro, op de vastgelegde stem van een echte aflevering. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, volgMoment, type Tijdlijn} from '../src/aflevering.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {ENKEL, maakOndertitels} from '../src/ondertitels.ts';
import {controleerRitme} from '../src/ritme.ts';
import {eersteStart} from '../src/visuals/leesvenster.ts';
import {FPS} from '../src/maten.ts';
import {geoOpKlok} from '../src/geo/klok.ts';
import {strookVan} from '../src/geo/labels.ts';
import {fotozicht} from '../src/geo/rekenen.ts';
import {bezetTot, filmdelen, kopkaarten} from '../src/wissel.ts';

const NAAM = '2026-12-30-wereldweek-v2';
const lees = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const ruw = () => lees(`afleveringen/${NAAM}.json`);
const a = afleveringSchema.parse(ruw());
const t = lees(`opname/${NAAM}/tijdlijn.json`) as Tijdlijn;
const fouten = (x: unknown) => afleveringSchema.safeParse(x).error?.issues.map((i) => i.message).join(' ') ?? '';

test('de film bestaat uit intro, om en om overgang en bericht, en een outro, zonder gaten', () => {
  const delen = filmdelen(a, t);
  assert.deepEqual(delen.map((d) => d.soort), ['intro', ...a.scenes.flatMap(() => ['overgang', 'bericht']), 'outro']);
  assert.equal(delen[0].van, 0);
  assert.equal(delen.at(-1)!.tot, t.duur);
  delen.forEach((d, i) => { if (i) assert.ok(Math.abs(d.van - delen[i - 1].tot) < 1e-6, d.naam); });
  assert.ok(t.duur >= 80 && t.duur <= 90);
});

test('elk bericht spreekt uit, rust en vliegt voordat de stem opnieuw begint', () => {
  t.scenes.forEach((s, i) => {
    const w = a.scenes[i].wissel!;
    assert.ok(s.zinnen[0].begin - s.begin >= (w.vlucht ?? 1.5) - 0.01, s.id);
    if (i) assert.ok(s.begin - t.scenes[i - 1].zinnen.at(-1)!.eind >= (w.rust ?? 0.6) - 0.01, s.id);
    // Het eerste beeld van een bericht komt nooit terwijl de camera nog bij het vorige is.
    assert.ok(eersteStart(t, i) / FPS >= s.zinnen[0].begin - 0.25, s.id);
  });
});

test('de camera verlaat het vorige bericht pas na het rustpunt en is er als de stem begint', () => {
  const pad = maakCamerapad(a, t);
  t.scenes.forEach((s, i) => {
    if (!i) return;
    const [slot, grens, stem] = [t.scenes[i - 1].zinnen.at(-1)!.eind, s.begin, s.zinnen[0].begin].map((x) => pad.stand(x));
    const ver = (x: {lon: number; lat: number}, y: {lon: number; lat: number}) => Math.hypot(((x.lon - y.lon + 540) % 360) - 180, x.lat - y.lat);
    assert.ok(ver(slot, grens) < 4, `${s.id} vertrekt te vroeg`);
    assert.ok(ver(grens, stem) > ver(slot, grens), `${s.id} is nog niet op weg`);
  });
});

test('elke kop is minstens twee seconden te lezen en staat er al voordat de stem begint', () => {
  const koppen = kopkaarten(a, t);
  assert.equal(koppen.length, a.scenes.length);
  koppen.forEach((k, i) => {
    assert.ok((k.tot - k.van) / FPS >= 2, k.kop);
    assert.ok(k.van / FPS <= t.scenes[i].zinnen[0].begin - 0.9, k.kop);
    assert.equal(k.nummer, i + 1);
  });
  assert.equal(bezetTot(koppen, 7, koppen[1].begin), koppen[1].tot);
  assert.equal(bezetTot([], 7, 3), 7);
});

test('de outro begint pas als het laatste bericht is uitgesproken', () => {
  const laatste = t.scenes.at(-1)!.zinnen;
  const volg = volgMoment(a, t);
  assert.ok(laatste.some((z) => z.eind <= volg && volg - z.eind < 1));
  assert.ok(t.duur - volg >= 4);
});

test('intro, wissel en outro horen bij elkaar en een nieuwe aflevering heeft ze', () => {
  assert.equal(fouten(ruw()), '');
  assert.match(fouten({...ruw(), outro: undefined}), /horen bij elkaar/);
  const zonder = ruw();
  delete zonder.scenes[1].wissel;
  assert.match(fouten(zonder), /horen bij elkaar/);
  assert.match(fouten({...ruw(), theme: 'default'}), /alleen in de stijl NOS/);
  const nieuw = {...lees('afleveringen/2026-12-30-wereldweek.json'), datum: '2027-01-06', peildatum: '2027-01-06'};
  assert.match(fouten(nieuw), /opent met "intro"/);
});

test('een rustpunt telt als gekozen stilte, maar alleen kort en met een beeld erbij', () => {
  assert.deepEqual(controleerRitme(a, t), []);
  const met = (f: (x: ReturnType<typeof ruw>) => void) => { const x = ruw(); f(x); return controleerRitme(afleveringSchema.parse(x), t).join(' '); };
  assert.match(met((x) => { x.scenes[2].rustpunten = []; }), /oekraine: .*geen animatie/);
  assert.match(met((x) => { x.scenes[2].rustpunten[0].tot = 'eind'; }), /rustpunt vanaf "war" duurt/);
  assert.match(met((x) => { x.scenes[1].rustpunten = [{bij: 'November', tot: 'month', waarom: 'Alleen voor de test, hier staat nog geen beeld'}]; }), /geen beeld dat de tijd vult/);
});

test('de ondertitel houdt This man en elk getal bij elkaar', () => {
  const blokken = maakOndertitels(t, ENKEL).map((b) => b.regels[0].map((w) => w.woord).join(' '));
  assert.ok(blokken.some((b) => b.startsWith('This man')));
  assert.ok(!blokken.includes('This'));
  assert.ok(blokken.some((b) => /350 prisoners/.test(b)));
});

test('een satellietbeeld dat al ligt, komt niet opnieuw op als een tweede effect het ook gebruikt', () => {
  assert.equal(fotozicht(undefined, 0.3), 0.3);
  assert.equal(fotozicht(1, 0), 1);
  assert.equal(fotozicht(0, 0.4), 0.4);
});

test('de strook van het nieuwe bericht komt nooit op voordat de kop weg is', () => {
  const koppen = kopkaarten(a, t);
  a.scenes.forEach((_, i) => {
    const rij = geoOpKlok(a, t, i);
    for (let f = koppen[i].begin; f < koppen[i].tot; f++) assert.equal(strookVan(rij, f, bezetTot(koppen, 0, f)), null, `${a.scenes[i].id} op frame ${f}`);
  });
});
