/** Bewaakt de regie vanaf versie 3 van het format: de opening met de wereldbol, de vensters, de vluchten en de rollen van de kaart. */
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, keurRegie, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {HUIDIG} from '../src/format.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {OPENINGEN, openingVan, STREEK_MAX, weekpunten} from '../src/opening.ts';
import {maatVanVlak} from '../src/regiemeting.ts';
import {doosVan, standIn, vensterIn} from '../src/visuals/composities.ts';
import {controleerCompositie, opKlok, vensterloop, type Beelden} from '../src/visuals/kaartruimte.ts';
import {schuifdeel} from '../src/geo/rekenen.ts';
import {MAATNAMEN, PLEKNAMEN, vensterregels} from '../src/vensters.ts';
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
  assert.equal(n.formaat, HUIDIG.versie);
  assert.equal(HUIDIG.opening, 'titel', 'de gebruiker koos opening A');
  assert.ok(HUIDIG.versie >= 4 && Object.keys((HUIDIG as {openingen?: object}).openingen!).join() === 'titel');
  assert.equal((n.intro as {opening?: string}).opening, HUIDIG.opening);
  assert.ok(!('direct' in n.intro));
});

test('een venster houdt zich aan zijn maat en een staande clip bedekt niet meer dan een liggende', () => {
  const vak = VAKKEN.NOS;
  const vlak = (r: number, m: (typeof MAATNAMEN)[number]) => { const q = vensterIn(vak, r, m, 'middenonder'); return q.b * (q.h - q.balk); };
  for (const m of MAATNAMEN) {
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

// Vanaf versie 4 van het format: één stabiel venster per bericht.
const NIEUW = '2026-12-17-wereldweek-mvp5-1';
const b = afleveringSchema.parse(lees(`afleveringen/${NIEUW}.json`));
const tb = lees(`opname/${NIEUW}/tijdlijn.json`) as Tijdlijn;
// De kopieën van de clips staan niet in git. Alleen hun vorm telt hier.
const MAAT: Record<string, [number, number]> = {radio: [640, 590], mooni: [404, 718], dek: [720, 1280], scherm: [608, 690], vuurbal: [600, 600]};
const maten = Object.fromEntries(Object.keys(lees(`public/beeld/${NIEUW}/beeld.json`)).map((id) => { const [breedte, hoogte] = MAAT[id] ?? [1920, 1080]; return [id, {breedte, hoogte}]; })) as unknown as Beelden;
const vak = VAKKEN.NOS;
const regel = (x: Aflevering) => controleerCompositie(x, tb, vak, maten).join(' ');
const met = (doe: (x: Aflevering) => void) => { const x = structuredClone(b); doe(x); return x; };
const clip = (x: Aflevering, i: number, n = 0) => x.scenes[i].visuals.filter((v) => v.soort === 'video')[n] as unknown as {beeld: string; tot?: string; knippen?: {bij: string; beeld: string}[]; compositie: Record<string, unknown>};

test('zonder keuze staat een liggende clip middenonder op 72 procent, en de vier maten zijn de afgesproken maten', () => {
  const r = vensterregels(HUIDIG.versie);
  assert.deepEqual([r.maat, r.plek, r.breedte.standard], ['standard', 'middenonder', 0.72]);
  assert.ok(r.breedte.compact >= 0.6 && r.breedte.compact <= 0.65 && r.breedte.large >= 0.8 && r.breedte.large <= 0.85 && r.breedte.hero <= 0.9);
  const video = {soort: 'video', beeld: 'x', bij: 'begin'} as never;
  const q = standIn({v: video, beelden: {x: {breedte: 1920, hoogte: 1080}} as unknown as Beelden}, {vorm: 'venster', spiegel: false, formaat: HUIDIG.versie} as never, 'hoofd', vak);
  const d = doosVan(q);
  assert.ok(Math.abs((d[2] - d[0]) / 1080 - 0.72) < 0.005, String((d[2] - d[0]) / 1080));
  // Boven het beeld staat de titelbalk met CONCEPT. Die gaat niet van het beeld af.
  assert.ok(Math.abs((q.h - q.balk) / q.w - 9 / 16) < 0.01);
  for (const m of MAATNAMEN) {
    const w = vensterIn(vak, 9 / 16, m, 'middenonder', HUIDIG.versie);
    assert.ok(w.h - w.balk <= r.hoogte! * 1920 + 1, `${m} is te hoog`);
    // De meting noemt elke maat bij haar eigen naam, liggend, vierkant en staand.
    for (const vorm of [16 / 9, 1]) { const x = vensterIn(vak, vorm, m, 'middenonder', HUIDIG.versie); assert.equal(maatVanVlak(x.b, x.h - x.balk, HUIDIG.versie), m, `${m} ${vorm}`); }
  }
});

test('versie 3 houdt haar eigen maten, zodat de film van MVP 5 niet verandert', () => {
  assert.deepEqual(vensterregels(3).breedte, {compact: 0.5, standard: 0.65, large: 0.76, hero: 0.86});
  assert.equal(vensterregels(3).perBericht, undefined);
  assert.equal(vensterregels(3).titelbalk, undefined);
});

test('clips van één reeks wisselen met een snede in hetzelfde venster, zonder dat het beweegt', () => {
  const loop = b.scenes.flatMap((_, i) => vensterloop(b, tb, i, maten, vak));
  assert.equal(loop.filter((x) => x.soort === 'maat' || x.soort === 'plek' || x.soort === 'opnieuw').length, 0);
  assert.ok(loop.filter((x) => x.soort === 'snede').length >= 6);
  assert.equal(regel(b), '');
});

test('de controle stopt een venster dat onnodig beweegt, opnieuw opent of verspringt', () => {
  const stap = (bij: string, maat: string) => ({bij, vorm: 'venster', maat, plek: 'middenonder', waarom: 'Alleen om de controle te proberen'});
  const een = met((x) => { clip(x, 2).compositie.dan = [stap('At least', 'standard')]; });
  const twee = met((x) => { clip(x, 2).compositie.dan = [stap('At least', 'standard'), stap('The whole', 'large')]; });
  assert.doesNotMatch(regel(een), /bewegend van maat/, 'één bewuste wissel mag');
  assert.match(regel(twee), /2 keer bewegend van maat/);
  const uitzondering = structuredClone(twee); clip(uitzondering, 2).compositie.uitzondering = 'Het detail van de brand heeft maar even ruimte nodig';
  assert.doesNotMatch(regel(uitzondering), /bewegend van maat/);
  const los = (maat?: string) => met((x) => {
    const [v, n] = [clip(x, 0), {...structuredClone(clip(x, 0))}];
    n.beeld = v.knippen![0].beeld; (n as unknown as {bij: string}).bij = 'went'; n.tot = v.tot; delete n.knippen; delete v.knippen; v.tot = 'went';
    if (maat) n.compositie = {...n.compositie, maat};
    x.scenes[0].visuals.splice(1, 0, n as never);
  });
  assert.match(regel(los()), /hetzelfde venster opnieuw/);
  assert.match(regel(los('large')), /in een ander venster/);
});

test('een opening die de gebruiker heeft laten vallen, kan niet meer in een nieuwe aflevering', () => {
  const x = lees(`afleveringen/${NIEUW}.json`); x.intro.opening = 'punten';
  assert.match(klachten(x), /kent geen opening "punten"/);
});

test('de scheidingslijn loopt over het scherm, ook als het satellietbeeld veel breder is', () => {
  const x = (p: number) => -4000 + 9000 * schuifdeel(-4000, 5000, p);
  assert.ok(Math.abs(x(0.001)) < 10 && Math.abs(x(0.999) - 1080) < 10 && x(0.5) > 400 && x(0.5) < 680);
});
