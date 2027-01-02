/** Bewaakt The World Explained: het herkennen van het format, de eigen regels en dat het nieuws er niets van merkt. */
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, formatVan, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {isVervolg, vervolgVan} from '../src/doorloop.ts';
import {HUIDIG, keurDuur, UITLEG, formaatVan} from '../src/format.ts';
import {isUitleg, UITLEG_VANAF, uitlegformaat} from '../src/formaten.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {DOOR, openingVan, UITLEGOPENINGEN} from '../src/opening.ts';
import {keurTijden} from '../src/tijdsbudget.ts';
import {keurUitleg, vraagregels} from '../src/uitleg.ts';
import {kopkaarten} from '../src/wissel.ts';
import {raamwerkUitleg} from '../scripts/explainer.ts';
import {toetsvragen, UITLEGTOETSEN} from '../scripts/gesproken.ts';
import {raamwerk} from '../scripts/nieuw.ts';

const lees = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
/** De nieuwste vastgelegde explainer. De test kent geen onderwerp, zodat elke latere film hem ook mag dragen. */
const NAAM = readdirSync('afleveringen').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((n) => isUitleg(lees(`afleveringen/${n}.json`)) && existsSync(`opname/${n}/tijdlijn.json`)).sort().at(-1)!;
const ruw = () => lees(`afleveringen/${NAAM}.json`);
const klachten = (x: unknown) => afleveringSchema.safeParse(x).error?.issues.map((i) => i.message).join(' ') ?? '';
const wens = {vraag: 'How does a tsunami form?', opdracht: 'Maak een explainer over hoe een tsunami ontstaat'};

test('de twee formats zijn te onderscheiden en delen geen versienummer', () => {
  assert.ok(HUIDIG.versie < UITLEG_VANAF && UITLEG.versie >= UITLEG_VANAF);
  assert.ok(!isUitleg(raamwerk('2027-01-06')) && isUitleg(raamwerkUitleg('2027-01-06', wens)));
  assert.equal(formaatVan(HUIDIG.versie)!.serie.join(' '), 'The World This Week');
  assert.equal(formaatVan(UITLEG.versie)!.serie.join(' '), 'The World Explained');
  const nieuws = raamwerk('2027-01-06');
  assert.ok(!JSON.stringify(nieuws).includes('xplained') && nieuws.scenes.length === 4);
});

test('een nieuwe explainer volgt de wens van de gebruiker en anders de standaard', () => {
  const gewoon = raamwerkUitleg('2027-01-06', wens);
  assert.equal((gewoon.stem as {stem: string}).stem, 'am_fenrir');
  assert.equal(gewoon.scenes[0].zinnen[0].tekst, wens.vraag);
  assert.ok(!('duur' in gewoon.selectie) && gewoon.scenes.slice(1).every((s) => s.wissel.soort === DOOR));
  assert.equal(gewoon.scenes.at(-1)!.zinnen.at(-2)!.tekst, UITLEG.slotzin);
  const eigen = raamwerkUitleg('2027-01-06', {...wens, duur: 65, stem: 'vrouw', wens: 'Voor wie aan zee woont', bronnen: ['https://voorbeeld.nl/a']});
  assert.equal((eigen.stem as {stem: string}).stem, 'af_heart');
  assert.equal(eigen.selectie.duur, 65);
  assert.equal(eigen.uitleg.omvang, 'eenvoudig');
  assert.equal(eigen.uitleg.invalshoek, 'Voor wie aan zee woont');
  assert.deepEqual(eigen.scenes[0].keuze.aangeleverd, ['https://voorbeeld.nl/a']);
});

test('de duur volgt de omvang of de wens en keurt nooit een film af', () => {
  const a = (omvang: string, duur?: number) => ({formaat: UITLEG.versie, uitleg: {omvang}, selectie: {duur}}) as never;
  assert.deepEqual(keurDuur(a('complex'), 108), []);
  assert.ok(keurDuur(a('eenvoudig'), 108).length);
  assert.ok(keurDuur(a('complex'), 130).some((m) => m.startsWith('WAARSCHUWING')));
  assert.deepEqual(keurDuur(a('complex', 75), 77), []);
  assert.ok(keurDuur(a('complex', 75), 95).length);
});

test('de vraag breekt in hooguit drie regels zonder een woord te verliezen', () => {
  for (const vraag of ['Why did Rome fall?', 'How does a tsunami form?', 'Why is the Strait of Hormuz so important?', 'How does inflation affect your money?']) {
    const r = vraagregels({vraag});
    assert.ok(r.length <= 3 && r.join(' ') === vraag && r.every((x) => x.length <= 20), r.join(' | '));
  }
});

test('de vastgelegde explainer klopt met alle regels', () => {
  assert.equal(klachten(ruw()), '');
  const a = afleveringSchema.parse(ruw()) as Aflevering;
  assert.equal(formatVan(a).berichten, a.scenes.length);
  assert.deepEqual(keurTijden(a).filter((m) => m.stopt), []);
});

test('een explainer zonder vraag, antwoord of onderbouwing wordt geweigerd', () => {
  const fout = (pas: (x: any) => void) => { const x = ruw(); pas(x); return klachten(x); };
  assert.match(fout((x) => { delete x.uitleg; }), /"uitleg" nodig/);
  assert.match(fout((x) => { x.scenes[0].zinnen[0].tekst = 'This is something else.'; }), /begint met de centrale vraag/);
  assert.match(fout((x) => { x.uitleg.beweringen[0].bronnen = ['https://elders.example/']; }), /geen enkel hoofdstuk als bron/);
  assert.match(fout((x) => { x.uitleg.deelvragen[0].hoofdstuk = 'weg'; }), /dat niet bestaat/);
  assert.match(fout((x) => { x.uitleg.antwoordBij = 'pannenkoek'; }), /laatste hoofdstuk/);
  assert.match(fout((x) => { x.scenes.slice(1).forEach((s: any) => { s.wissel.soort = 'bol'; }); }), /één verhaal/);
  assert.match(fout((x) => { x.scenes = x.scenes.slice(0, 2); }), /hoofdstukken/);
  assert.match(fout((x) => { x.scenes[1].bronnen = []; }), /bron/);
  const u = ruw();
  const enkel = u.scenes.flatMap((s: any) => s.bronnen).find((b: any) => b.soort !== 'primair').url;
  u.uitleg.beweringen[0] = {...u.uitleg.beweringen[0], hardheid: 'bevestigd', bronnen: [enkel]};
  assert.ok(keurUitleg(u).some((m) => /Zoek een tweede/.test(m)), 'één nieuwsbron is geen bevestiging');
});

test('een nieuwsfilm kan de onderdelen van de explainer niet gebruiken', () => {
  const nieuws = () => lees('afleveringen/2026-12-17-wereldweek-mvp5-3.json');
  assert.equal(klachten(nieuws()), '');
  const a = nieuws(); a.scenes[1].wissel.soort = DOOR;
  assert.match(klachten(a), /horen bij een explainer/);
  const b = nieuws(); b.intro.opening = UITLEGOPENINGEN[1];
  assert.match(klachten(b), /horen bij een explainer/);
});

test('beide openingen delen één opname en houden het beeld vrij', () => {
  const o = uitlegformaat(UITLEG.versie)!.openingen;
  assert.equal(new Set(UITLEGOPENINGEN.map((n) => o[n].stem)).size, 1);
  for (const opening of UITLEGOPENINGEN) {
    const a = afleveringSchema.parse({...ruw(), intro: {...ruw().intro, opening}}) as Aflevering;
    const t = lees(`opname/${NAAM}/tijdlijn.json`) as Tijdlijn;
    const vraag = kopkaarten(a, t)[0];
    assert.equal(vraag.soort, 'vraag');
    assert.ok(vraag.van / 30 <= 1.5, 'de vraag is heel vroeg te lezen');
    assert.ok(openingVan(a)!.venster >= 3, 'geen venster op de wereldbol');
    assert.ok(t.scenes[0].zinnen[0].begin < 1.9, 'de stem stelt de vraag meteen');
  }
});

test('tussen hoofdstukken vliegt de camera niet en blijft de kaart staan', () => {
  const a = afleveringSchema.parse(ruw()) as Aflevering;
  const t = lees(`opname/${NAAM}/tijdlijn.json`) as Tijdlijn;
  const pad = maakCamerapad(a, t);
  a.scenes.forEach((s, i) => {
    if (!i || s.wissel!.soort !== DOOR) return;
    const f = Math.round(t.scenes[i].begin * 30);
    const grens = Math.max(pad.stand(f - 20).breedte, pad.stand(f + 75).breedte) * 1.35;
    for (let x = f - 20; x < f + 75; x += 5) assert.ok(pad.stand(x).breedte <= grens, `${s.id} zoomt niet uit naar de wereld`);
  });
  const s = (soort: string | undefined, bij: string) => ({wissel: {soort}, markeringen: [{naam: 'Hier', plaats: [1, 2], bij}]});
  const rij = [s(undefined, 'begin'), s(DOOR, 'begin'), s(DOOR, 'later')] as never as Aflevering['scenes'];
  assert.ok(isVervolg(rij, 1, 'markeringen', rij[1].markeringen[0]) && !isVervolg(rij, 2, 'markeringen', rij[2].markeringen[0]));
  assert.equal(vervolgVan(rij, 0, 'markeringen', rij[0].markeringen[0]).i, 1);
});

test('een explainer krijgt vier redactionele toetsen', () => {
  assert.deepEqual([...UITLEGTOETSEN], ['Alleen luisteren', 'Alleen kijken', 'Visuele meerwaarde', 'De centrale vraag']);
  assert.equal(toetsvragen('bestaat-niet', UITLEG.versie).length, 4);
  assert.equal(toetsvragen('bestaat-niet', HUIDIG.versie).length, 2);
});

test('het format noemt nergens het onderwerp van één film', () => {
  const plekken = ['config/explainer.json', 'src/uitleg.ts', 'src/doorloop.ts', 'src/formaten.ts', 'src/themas/nos/Uitleg.tsx', 'scripts/explainer.ts', '.claude/skills/nieuwe-explainer/SKILL.md'];
  for (const p of plekken) assert.doesNotMatch(readFileSync(p, 'utf8'), /venezuela|maduro|caracas/i, p);
});
