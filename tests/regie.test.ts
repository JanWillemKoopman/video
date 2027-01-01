/** Bewaakt de regie vanaf versie 3 van het format: de opening met de wereldbol, de vensters, de vluchten en de rollen van de kaart. */
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, keurRegie, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {HUIDIG} from '../src/format.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {OPENINGEN, openingVan, STREEK_MAX, weekpunten} from '../src/opening.ts';
import {maatVanVlak} from '../src/regiemeting.ts';
import {vensterIn, VENSTERMATEN, PLEKNAMEN, type Venstermaat} from '../src/visuals/composities.ts';
import {opKlok} from '../src/visuals/kaartruimte.ts';
import {kopkaarten} from '../src/wissel.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import {raamwerk} from '../scripts/nieuw.ts';

const NAAM = '2026-12-17-wereldweek-mvp5';
const lees = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const ruw = () => lees(`afleveringen/${NAAM}.json`);
const a = afleveringSchema.parse(ruw());
const t = lees(`opname/${NAAM}/tijdlijn.json`) as Tijdlijn;
const klachten = (x: unknown) => afleveringSchema.safeParse(x).error?.issues.map((i) => i.message).join(' ') ?? '';

test('in de eerste tellen staat er geen venster, foto of kaart over de wereldbol', () => {
  const o = openingVan(a)!;
  assert.ok(o.venster >= HUIDIG.vensterVrij!);
  for (const r of opKlok(a, t, 0, {})) assert.ok(r.van / 30 >= o.venster - 0.01, `${r.v.soort} begint op ${r.van / 30}`);
  // De regel geldt voor alle drie de openingen, niet alleen voor de gekozen.
  for (const naam of OPENINGEN) {
    const x = openingVan({...a, intro: {...a.intro!, opening: naam}} as Aflevering)!;
    assert.ok(x.venster >= HUIDIG.vensterVrij! && x.titel <= x.kop + 0.01 && x.kop < x.venster, naam);
  }
});

test('de hele bol staat in beeld en draait, en de camera is op tijd bij het eerste bericht', () => {
  const o = openingVan(a)!;
  const pad = maakCamerapad(a, t);
  assert.ok(pad.stand(0).breedte > 13000);
  assert.ok(Math.abs(pad.stand(0).lon - pad.stand(o.van).lon) > 5, 'de bol draait');
  const eerste = a.scenes[0].camera[0].naar as {breedte: number};
  assert.ok(Math.abs(pad.stand(o.tot + 0.15).breedte / eerste.breedte - 1) < 0.05, 'aangekomen');
  assert.ok(o.tot <= o.venster, 'de plek is te zien voordat het beeld komt');
  assert.ok(t.scenes[0].zinnen[0].begin <= HUIDIG.nieuws.max);
  assert.ok(kopkaarten(a, t)[0]!.van / 30 >= o.titel - 0.01, 'de kop wacht op de serietitel');
  assert.equal(weekpunten(a).length, a.scenes.length);
});

test('een nieuwe aflevering krijgt vanzelf de nieuwe opening en het nieuwe format', () => {
  const n = raamwerk('2027-01-06');
  assert.equal(n.formaat, 3);
  assert.equal((n.intro as {opening?: string}).opening, HUIDIG.opening);
  assert.ok(!('direct' in n.intro));
});

test('een venster houdt zich aan zijn maat en een staande clip bedekt niet meer dan een liggende', () => {
  const vak = VAKKEN.NOS;
  const vlak = (r: number, m: Venstermaat) => { const q = vensterIn(vak, r, m, 'middenonder'); return q.b * q.h; };
  for (const m of Object.keys(VENSTERMATEN) as Venstermaat[]) {
    assert.equal(maatVanVlak(vlak(16 / 9, m)), m);
    for (const r of [9 / 16, 4 / 5, 1]) assert.ok(vlak(r, m) <= 1.45 * vlak(16 / 9, m), `${m} ${r}`);
  }
  assert.equal(PLEKNAMEN.length, 5);
});

test('de regels wijzen een aflevering zonder regie af', () => {
  const vorm = ruw(); vorm.scenes[0].visuals[0].compositie = {vorm: 'groot', waarom: 'De oude vorm die bijna het hele scherm vult'};
  assert.match(klachten(vorm), /niet in compositie venster/);
  const plan = ruw(); plan.scenes[1].regieplan = [];
  assert.match(klachten(plan), /geen regieplan/);
  const soort = ruw(); delete soort.scenes[1].wissel.soort;
  assert.match(klachten(soort), /noemt in "wissel" geen "soort"/);
  const gelijk = ruw(); for (const s of gelijk.scenes.slice(1)) s.wissel.soort = 'uit';
  assert.match(klachten(gelijk), /derde van dezelfde soort/);
  const ver = ruw(); ver.scenes[1].wissel.soort = 'streek';
  assert.match(klachten(ver), /laag over de kaart/);
  assert.ok(STREEK_MAX < 9000);
  const zonder = ruw(); delete zonder.intro.opening;
  assert.notEqual(klachten(zonder), '');
  assert.deepEqual(keurRegie(a), []);
});

test('een afstand en zwaarte geven een eigen vlucht, met een eigen duur', () => {
  const duur = HUIDIG.overgang.soorten!;
  assert.ok(duur.streek < duur.uit && duur.uit < duur.bol && duur.bol < duur.rustig);
  assert.ok(new Set(a.scenes.slice(1).map((s) => s.wissel!.soort)).size >= 2);
});

test('eerdere afleveringen houden hun opening, vensters en regels', () => {
  for (const f of readdirSync('afleveringen').filter((x) => x.endsWith('.json'))) {
    const oud = lees(`afleveringen/${f}`);
    if ((oud.formaat ?? 0) >= 3) continue;
    assert.equal(openingVan(oud), undefined, f);
    assert.doesNotMatch(klachten(oud), /regieplan|compositie venster|derde van dezelfde/, f);
  }
});
