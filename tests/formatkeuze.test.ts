import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {raamwerkUitleg} from '../scripts/explainer.ts';
import {raamwerk} from '../scripts/nieuw.ts';
import {afleveringSchema} from '../src/aflevering.ts';
import {HUIDIG} from '../src/format.ts';
import {isUitleg, RIJEN, UITLEG_VANAF} from '../src/formaten.ts';
import {keurProductie, kiesFormat, legFormatVast} from '../src/formatkeuze.ts';
import nieuwsconfig from '../config/format.json' with {type: 'json'};
import tabel from '../config/formatkeuze.json' with {type: 'json'};

const lees = (pad: string) => JSON.parse(readFileSync(pad, 'utf8'));
const klachten = (a: unknown) => { const r = afleveringSchema.safeParse(a); return r.success ? '' : r.error.issues.map((i) => i.message).join('\n'); };

test('elke voorbeeldopdracht krijgt het goede format', () => {
  assert.ok(tabel.voorbeelden.length >= 15);
  for (const v of tabel.voorbeelden) { const k = kiesFormat(v.opdracht); assert.equal(k.format, v.format, `${v.opdracht} → ${k.waarom}`); }
  for (const f of ['news', 'explainer', 'vraag', 'geen']) assert.ok(tabel.voorbeelden.some((v) => v.format === f));
});

test('hoofdletters, leestekens en woorden in een link doen er niet toe', () => {
  for (const v of tabel.voorbeelden) assert.equal(kiesFormat(v.opdracht.toUpperCase().replace(/HTTPS\S+/g, 'https://x.example/explainer-news')).format, v.format, v.opdracht);
  assert.equal(kiesFormat('Maak een nieuwe aflevering https://x.example/the-world-explained').format, 'news');
});

test('een woord over nieuws of een periode verandert een gevraagde explainer niet', () => {
  for (const extra of ['over het nieuws van deze week', 'over het wereldnieuws van vandaag', 'about the news of the past week', 'van 1 tot en met 7 januari']) assert.equal(kiesFormat(`Maak een explainer ${extra}`).format, 'explainer', extra);
});

test('een dubbelzinnige opdracht geeft precies één korte vraag', () => {
  for (const v of tabel.voorbeelden.filter((x) => x.format === 'vraag')) { const k = kiesFormat(v.opdracht); assert.equal(k.vraag!.split('?').length, 2); assert.ok(k.vraag!.length < 130); }
});

test('elk script weigert de opdracht van het andere format en schrijft dan niets', () => {
  const voor = readdirSync('afleveringen').length;
  const draai = (...a: string[]) => spawnSync(process.execPath, a, {encoding: 'utf8'});
  const a = draai('scripts/nieuw.ts', '2031-01-06', '--opdracht', 'Maak een explainer over Taiwan');
  assert.notEqual(a.status, 0); assert.match(a.stderr, /nieuwe-explainer/);
  const b = draai('scripts/explainer.ts', 'proef', '--vraag', 'Why?', '--opdracht', 'Maak een nieuwe aflevering.');
  assert.notEqual(b.status, 0); assert.match(b.stderr, /nieuwe-aflevering/);
  const c = draai('scripts/explainer.ts', 'proef', '--vraag', 'Why?', '--opdracht', 'Maak een video over Venezuela');
  assert.notEqual(c.status, 0); assert.match(c.stderr, /één vraag/);
  assert.equal(readdirSync('afleveringen').length, voor);
  assert.equal(legFormatVast('explainer', 'Maak een video over Venezuela', 'de gebruiker koos na de vraag voor een explainer').format, 'explainer');
});

test('het format staat in elk nieuw bestand en past bij het versienummer', () => {
  const n = raamwerk('2027-01-06');
  const e = raamwerkUitleg('2027-01-06', {vraag: 'Why does China want Taiwan?', opdracht: 'Maak een explainer over waarom China Taiwan wil inlijven'});
  assert.equal(n.productie.format, 'news'); assert.equal(e.productie.format, 'explainer');
  assert.ok(n.productie.waarom.length >= 10);
});

test('van format wisselen tijdens de productie stopt', () => {
  const nieuws = lees('afleveringen/2026-12-17-wereldweek-mvp5-3.json');
  assert.equal(klachten(nieuws), '', 'een film van vóór de keuze blijft geldig');
  assert.equal(klachten({...nieuws, productie: {format: 'news', waarom: 'het nieuwsformat is de standaard'}}), '');
  assert.match(klachten({...nieuws, productie: {format: 'explainer', waarom: 'vergissing in het bestand'}}), /staat vast/);
  assert.match(klachten({...nieuws, formaat: UITLEG_VANAF, productie: {format: 'news', waarom: 'vergissing in het bestand'}}), /staat vast/);
  assert.match(keurProductie({formaat: UITLEG_VANAF}, true).join(), /legt het format vast/);
});

test('elke bewaarde aflevering heeft het format dat bij haar hoort', () => {
  for (const f of readdirSync('afleveringen')) {
    const a = lees(`afleveringen/${f}`);
    assert.deepEqual(keurProductie(a, isUitleg(a)), [], f);
    assert.equal(isUitleg(a), f.includes('-explainer-'), f);
  }
});

test('het nieuwsformat leest alleen zijn eigen configuratie', () => {
  assert.equal(HUIDIG, RIJEN.find((r) => r.versie === HUIDIG.versie));
  assert.deepEqual(HUIDIG, nieuwsconfig.wereld.at(-1));
  for (const r of nieuwsconfig.wereld) { assert.ok(r.versie < UITLEG_VANAF); assert.deepEqual(RIJEN.find((x) => x.versie === r.versie), r); }
  const n = raamwerk('2027-01-06') as any;
  assert.equal(n.uitleg, undefined); assert.equal(n.scenes.length, HUIDIG.berichten);
  assert.ok(n.scenes.every((s: any) => s.wissel.soort === undefined));
  assert.doesNotMatch(JSON.stringify(n), /Explained|uitleg|hoofdstuk/);
  // Alleen de explainer leest de regels van de explainer. Een nieuwe regel daar kan de nieuwsskill dus niet bereiken.
  assert.doesNotMatch(readFileSync('docs/format.md', 'utf8'), /explainer-(editorial|regie)|docs\/explainer/);
});

test('een onderdeel, een fout of een bestaande film start nooit een productie', () => {
  for (const v of tabel.voorbeelden.filter((x) => x.format === 'geen')) {
    assert.match(kiesFormat(v.opdracht).doe!, /geen (nieuwe )?film/, v.opdracht);
    for (const f of ['news', 'explainer'] as const) assert.throws(() => legFormatVast(f, v.opdracht), /vraagt geen nieuwe film/, v.opdracht);
  }
});

test('een onderwerp, een lengte of een stem verandert het format nooit', () => {
  const kern: [string, string][] = [['Maak een nieuwe aflevering', 'news'], ['Make a news video', 'news'], ['Maak een explainer', 'explainer'], ['Create an explainer', 'explainer'], ['Maak een video', 'vraag']];
  for (const [o, f] of kern) for (const extra of [' over Venezuela', ' over Taiwan van 75 seconden', ' van 90 seconden', ' van 120 seconden met een vrouwenstem', ' met een vrouwenstem', ' with a female voice']) assert.equal(kiesFormat(`${o}${extra}.`).format, f, o + extra);
});

test('de formatkeuze draait in een verse kopie, dus zonder geïnstalleerde pakketten', () => {
  for (const p of ['src/formatkeuze.ts', 'scripts/formatkeuze.ts']) for (const [, van] of readFileSync(p, 'utf8').matchAll(/from '([^']+)'/g)) assert.match(van, /^(\.\.?\/src\/|\.\/|node:)/, `${p} haalt ${van} op`);
});
