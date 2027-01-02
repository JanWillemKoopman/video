import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {meetBeeld} from '../src/beeldverdeling.ts';
import {beeldkeuze, meetKijktijd} from '../src/kijktijd.ts';
import {berichtduur, bewerkingVan, keurDocumenten, maakBeeldverslag, maakStoryboard, schermkop} from '../scripts/bronnenlijst.ts';

const NAAM = '2027-01-01-wereldweek-mvp6-3';
const lees = (n = NAAM) => JSON.parse(readFileSync(`afleveringen/${n}.json`, 'utf8'));
const t = JSON.parse(readFileSync(`opname/${NAAM}/tijdlijn.json`, 'utf8')) as Tijdlijn;
const lijst = JSON.parse(readFileSync(`public/beeld/${NAAM}/beeld.json`, 'utf8'));
const maten = Object.fromEntries(Object.entries(lijst as Record<string, {breedte?: number; hoogte?: number; concept?: {breedte: number; hoogte: number}}>).map(([k, b]) => [k, {breedte: b.concept?.breedte ?? b.breedte ?? 1600, hoogte: b.concept?.hoogte ?? b.hoogte ?? 900}]));
const met = (f?: (a: ReturnType<typeof lees>) => void) => { const a = lees(); f?.(a); return afleveringSchema.parse(a) as Aflevering; };
const vragen = (a: Aflevering) => beeldkeuze(a, t, meetBeeld(a, t, maten), lijst).join('\n');
type Clip = {soort: string; mens?: string; tafereel?: string; knippen?: {tafereel?: string}[]};
const clips = (a: {scenes: {visuals: Clip[]}[]}) => a.scenes.flatMap((s) => s.visuals.filter((v) => v.soort === 'video'));

test('de soorten kijktijd overlappen, en wat boven de uitleg staat niet', () => {
  const k = meetKijktijd(met(), t, maten);
  assert.ok(Object.values(k.seconden).every((x) => x >= 0 && x <= k.nieuws + 0.05));
  assert.ok(Object.values(k.seconden).reduce((p, q) => p + q, 0) > k.nieuws, 'samen meer dan de film, dus nooit optellen');
  assert.ok(Math.abs(Object.values(k.kaartMet).reduce((p, q) => p + q, 0) - k.seconden.kaart) < 0.05, 'de vier delen van de kaart zijn samen wel precies de kaart');
  assert.ok(Math.abs(k.kaartMet.nieuwsbeeld - k.seconden.samen) < 0.05);
});

test('twee fragmenten van hetzelfde tafereel tellen als één beeld', () => {
  assert.match(vragen(met()), /2 fragmenten hetzelfde: Araghchi/);
  const anders = met((a) => { for (const [i, v] of clips(a).entries()) { v.tafereel = `beeld ${i}`; v.knippen?.forEach((k, j) => { k.tafereel = `beeld ${i}-${j}`; }); } });
  assert.doesNotMatch(vragen(anders), /fragmenten hetzelfde/);
  assert.match(vragen(met((a) => { delete clips(a)[0].tafereel; })), /Zet "tafereel"/);
});

test('een menselijk moment wordt gevraagd en niet afgedwongen', () => {
  assert.doesNotMatch(vragen(met()), /menselijk/);
  assert.match(vragen(met((a) => { for (const v of clips(a)) delete v.mens; })), /Geen clip is een menselijk moment/);
});

test('een format zonder beeld.keuze krijgt deze vragen niet', () => {
  assert.equal(vragen(met((a) => { a.formaat = 9; })), '');
});

test('de duur per bericht telt de vlucht mee en de outro niet', () => {
  const a = met();
  const d = berichtduur(a, t);
  assert.equal(d.length, 4);
  assert.ok(d.reduce((p, q) => p + q, 0) < t.duur - 3, 'de outro staat apart');
  assert.ok(d.reduce((p, q) => p + q, 0) > t.duur - 6, 'de intro en de vluchten tellen mee');
});

test('de documenten noemen de kop uit de film en elke bewerking', () => {
  const a = met();
  const [s, b] = [maakStoryboard(a, t, lijst), maakBeeldverslag(a, t, lijst, {}, false)];
  for (const x of a.scenes) assert.ok(s.includes(schermkop(x)), schermkop(x));
  assert.match(b, /achtergrond is verwijderd/i, 'een vrijstaand portret is meer dan bijgesneden');
  assert.match(bewerkingVan({bewerking: 'Bijgesneden.', vrijstaand: {}} as never), /^Bijgesneden\. De achtergrond is verwijderd/);
  assert.deepEqual(keurDocumenten(a, t, lijst, s, b), []);
  assert.ok(keurDocumenten(a, t, lijst, s.replaceAll(schermkop(a.scenes[0]), 'Oude kop'), b).length > 0, 'een verouderd storyboard valt op');
});
