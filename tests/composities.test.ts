import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {controleerRitme} from '../src/ritme.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import {aardVan, COMPOSITIES, doosVan, keurCompositie, LIJST, maakBanen, passend, standIn, standOp, VERPLAATS, VORMNAMEN, WACHT, zetOpRij, type Vorm} from '../src/visuals/composities.ts';
import {controleerCompositie, herhaling, mogelijkheden, type Beelden} from '../src/visuals/kaartruimte.ts';
import {leesvenster} from '../src/visuals/leesvenster.ts';
import {SOORTEN, visualSchema, type Visual} from '../src/visuals/soorten.ts';
import {VOORBEELDEN} from '../scripts/visuals-voorbeelden.ts';

const lees = (naam: string) => JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8'));
const tijd = (naam: string) => JSON.parse(readFileSync(`opname/${naam}/tijdlijn.json`, 'utf8')) as Tijdlijn;
const NIEUW = '2026-12-30-week-v2';
const OUD = '2026-12-30-week';
const beelden: Beelden = Object.fromEntries(Object.entries(JSON.parse(readFileSync(`public/beeld/${OUD}/beeld.json`, 'utf8')) as Record<string, {breedte: number; hoogte: number; vrijstaand?: {bestand: string; vak: [number, number, number, number]}}>).map(([id, b]) => [id, {breedte: b.breedte, hoogte: b.hoogte, vrij: b.vrijstaand && {pad: b.vrijstaand.bestand, vak: b.vrijstaand.vak}}]));
const maak = (soort: string): Visual => visualSchema.parse({bij: 'begin', waarom: 'Voorbeeld voor de test van de composities', ...VOORBEELDEN.find((v) => v.soort === soort)!});
const met = (n: number, h: number) => ({breedte: n, hoogte: h});
const alleBeelden = (v: Visual, r: number): Beelden => ('beeld' in v && v.beeld ? {[v.beeld]: met(1000 * r, 1000)} : v.soort === 'duo' ? {[v.links.beeld!]: met(1000 * r, 1000)} : {});
const rek = (f: (a: ReturnType<typeof lees>) => void) => { const a = lees(NIEUW); f(a); return afleveringSchema.parse(a) as Aflevering; };
const c = (vorm: Vorm, extra = {}) => ({vorm, waarom: 'Een reden die lang genoeg is voor de test', ...extra});

test('zestien composities, elk met een terugval en uitleg in de documentatie', () => {
  assert.deepEqual(LIJST.map((x) => x.nr), Array.from({length: 16}, (_, i) => `C${String(i + 1).padStart(2, '0')}`));
  const uitleg = readFileSync('docs/compositions.md', 'utf8');
  for (const x of LIJST) assert.match(uitleg, new RegExp(`^\\| ${x.nr} \\| ${x.naam} \\| \`${x.vorm}\` \\|`, 'm'), x.nr);
  for (const v of VORMNAMEN) for (const a of COMPOSITIES[v].hoofd) assert.ok(COMPOSITIES[COMPOSITIES[v].terugval].hoofd.includes(a), `${v} valt terug op iets dat ${a} aankan`);
  // Een uitspraakkaart heeft haar eigen vaste plek en mag nergens anders staan.
  for (const s of SOORTEN) assert.ok(passend(s).includes(s === 'uitspraak' ? 'kaartje' : 'laag'), `${s} kan altijd op de rustige plek onderin`);
  for (const v of VORMNAMEN) assert.equal(!!COMPOSITIES[v].bij, COMPOSITIES[v].tweede.length > 0, v);
});

test('elke visual blijft in elke passende compositie en in beide thema\'s in beeld, met kaart eromheen', () => {
  for (const vak of Object.values(VAKKEN)) for (const s of SOORTEN) for (const rol of ['hoofd', 'tweede'] as const) for (const vorm of passend(s, rol)) for (const spiegel of [false, true]) for (const r of [0.56, 0.8, 1, 1.5, 1.78, 2.4]) {
    const v = maak(s);
    const d = doosVan(standIn({v, beelden: alleBeelden(v, r)}, {vorm, spiegel}, rol, vak));
    const naam = `${s} ${rol} ${vorm} ${r} ${d.map(Math.round)}`;
    assert.ok(d[3] <= vak.onder + 1, `${naam} raakt de ondertitel`);
    assert.ok(d[1] >= 340, `${naam} laat te weinig kaart over`);
    // Alleen de schouder van een groot portret mag buiten beeld vallen.
    if (vorm !== 'portretcitaat' || rol === 'tweede') assert.ok(d[0] >= 8 && d[2] <= 1080 - 8, `${naam} valt buiten beeld`);
    if (aardVan(s) === 'tekst') assert.ok(d[0] >= 40 && d[2] <= vak.links + vak.breed + 26 + (spiegel ? 24 : 0), `${naam} komt bij de knoppen van de apps`);
  }
});

test('beeld en portretten groeien en tekst houdt haar lettergrootte', () => {
  const k0 = VAKKEN.NOS.breed / 458;
  for (const s of SOORTEN) for (const vorm of passend(s)) {
    const v = maak(s);
    const {k} = standIn({v, beelden: alleBeelden(v, 1.5)}, {vorm, spiegel: false}, 'hoofd', VAKKEN.NOS);
    if (['tekst', 'beeld', 'mens'].includes(aardVan(s))) assert.ok(Math.abs(k - k0) < 1e-9, `${s} in ${vorm}`);
    else assert.ok(k / k0 >= 0.9 && k / k0 <= 1.2, `${s} in ${vorm} schaalt te ver`);
  }
  const foto = maak('foto');
  const maat = (vorm: Vorm) => { const d = doosVan(standIn({v: foto, beelden: alleBeelden(foto, 1.5)}, {vorm, spiegel: false}, 'hoofd', VAKKEN.NOS)); return (d[2] - d[0]) * (d[3] - d[1]); };
  assert.ok(maat('groot') > 1.4 * maat('laag'));
  const held = standIn({v: maak('portret'), beelden: {}}, {vorm: 'held', spiegel: false}, 'hoofd', VAKKEN.NOS);
  assert.ok((held.h * held.k) / 1920 >= 0.45 && (held.h * held.k) / 1920 <= 0.65, 'een hoofdpersoon is 45 tot 65 procent van het scherm');
});

test('een verplaatsing loopt vloeiend door en eindigt precies op de nieuwe plek', () => {
  const v = maak('foto');
  const t = {v, beelden: alleBeelden(v, 1.5), baan: {rol: 'hoofd' as const, stappen: [{van: 0, vorm: 'groot' as Vorm, spiegel: false}, {van: 60, vorm: 'rechts' as Vorm, spiegel: false}, {van: 120, vorm: 'stapel' as Vorm, spiegel: false}]}};
  const doos = (f: number) => doosVan(standOp(t, f, VAKKEN.NOS));
  for (let f = 1; f < 160; f++) doos(f).forEach((x, i) => assert.ok(Math.abs(x - doos(f - 1)[i]) < 110, `sprong op frame ${f}`));
  assert.deepEqual(doos(60 + VERPLAATS), doos(119));
  assert.equal(standOp(t, 70, VAKKEN.NOS).rust < 1, true);
  assert.equal(standOp(t, 60 + VERPLAATS, VAKKEN.NOS).rust, 1);
  assert.deepEqual(standOp(t, 71, VAKKEN.NOS), standOp(t, 71, VAKKEN.NOS));
});

test('een tweede visual volgt de hoofdvisual en overleeft hem nooit', () => {
  const [h, q] = [{...maak('portret'), compositie: undefined}, {...maak('quote'), samen: true}] as Visual[];
  const hoofd = visualSchema.parse({...h, compositie: c('held', {dan: [{bij: 'nu', vorm: 'portretcitaat', waarom: 'Ruimte voor het citaat'}, {bij: 'weg', vorm: 'laag', waarom: 'Ruimte voor de kaart'}]})});
  const vrij = {[(hoofd as {beeld: string}).beeld]: {...met(1000, 1200), vrij: {pad: 'x.png'}}};
  const rij = zetOpRij([{v: hoofd, van: 0, tot: 300, beelden: vrij}, {v: q, van: 98, tot: 200, beelden: {}}], (x) => x.v.samen, 4);
  const op = (_: unknown, m: string) => ({nu: 100, weg: 200})[m]!;
  const [a, b] = maakBanen(rij, op);
  assert.deepEqual(a.baan!.stappen.map((s) => s.vorm), ['held', 'portretcitaat', 'laag']);
  assert.deepEqual(b.baan!.stappen.map((s) => s.vorm), ['portretcitaat']);
  assert.equal(b.van, 95 + WACHT, 'hij wacht tot het portret opzij is');
  assert.ok(b.tot <= 200, 'hij is weg voordat het portret vertrekt');
  assert.equal(maakBanen([{...rij[0], beelden: {x: met(1, 1)}}], op)[0].baan!.stappen[0].vorm, 'rechts', 'zonder uitknipsel geldt de terugval');
  assert.throws(() => maakBanen(rij.map((x) => ({...x, tot: 260})), op), /geen tweede vak/);
  assert.throws(() => maakBanen([{...rij[1], gast: -1}], op), /geen hoofdvisual/);
});

test('een compositie die niet bij de visual past, wordt geweigerd met een advies', () => {
  const keur = (soort: string, x: object) => keurCompositie(visualSchema.parse({...maak(soort), ...x})).join(' ');
  assert.match(keur('quote', {beeld: undefined, compositie: c('held')}), /kan niet in compositie held. Kies uit/);
  assert.match(keur('foto', {groot: true, compositie: c('groot')}), /oude vaste plek/);
  assert.match(keur('artikel', {compositie: c('laag', {dan: [{bij: 'x', vorm: 'links', waarom: 'Naar links voor de kaart'}]})}), /niet van breedte veranderen/);
  assert.equal(keur('foto', {bijschrift: undefined, groot: false, compositie: c('groot')}), '');
  const fout = (f: (a: ReturnType<typeof lees>) => void) => { const a = lees(NIEUW); f(a); return JSON.stringify(afleveringSchema.safeParse(a).error?.issues ?? []); };
  assert.match(fout((a) => { delete a.scenes[1].visuals[0].compositie; }), /hoofdvisual met een compositie/);
  assert.match(fout((a) => { a.scenes[0].visuals[0].compositie.waarom = 'mooi'; }), /waarom/);
  assert.match(fout((a) => { a.scenes[0].visuals[0].compositie.vorm = 'schermvullend'; }), /vorm/);
});

test('de controle ziet het als een visual iets op de kaart bedekt, ook na een camerabeweging', () => {
  const t = tijd(NIEUW);
  assert.deepEqual(controleerCompositie(rek(() => {}), t, VAKKEN.NOS, beelden), []);
  // Zonder de hogere camera staat de hoofdpersoon over het hoofdkantoor heen.
  const laag = controleerCompositie(rek((a) => { delete a.scenes[1].camera[0].naar.hoogte; }), t, VAKKEN.NOS, beelden).join(' ');
  assert.match(laag, /"Meta headquarters" op de kaart/);
  const bewust = controleerCompositie(rek((a) => { delete a.scenes[1].camera[0].naar.hoogte; a.scenes[1].visuals[0].compositie.magBedekken = ['Meta headquarters', 'San Francisco', 'bouwsel stad']; }), t, VAKKEN.NOS, beelden);
  assert.deepEqual(bewust, []);
  // De krater is later lang genoeg te zien, maar mag niet eerst seconden achter de clip zitten.
  const vroeg = controleerCompositie(rek((a) => { const c = a.scenes[0].visuals[0].compositie; c.vorm = 'groot'; c.dan.shift(); }), t, VAKKEN.NOS, beelden).join(' ');
  assert.match(vroeg, /"zone" op de kaart is .* pas na/);
  const kort = controleerCompositie(rek((a) => { a.scenes[0].visuals[0].compositie.dan.unshift({bij: 'the record', vorm: 'laag', waarom: 'Een plek die veel te kort duurt'}); }), t, VAKKEN.NOS, beelden).join(' ');
  assert.match(kort, /s stil in laag/);
  assert.ok(mogelijkheden(rek(() => {}), t, 0, VAKKEN.NOS, beelden)[0].vormen.length > 4);
});

test('herhaling is een vraag en verplaatsen telt niet als leestijd', () => {
  const rij = (n: number, vorm: Vorm) => ({scenes: Array.from({length: n}, () => ({visuals: [{...maak('foto'), compositie: c(vorm, {dan: []})}]}))}) as never;
  assert.match(herhaling(rij(3, 'groot')).join(' '), /Drie keer achter elkaar/);
  assert.deepEqual(herhaling(rek(() => {})), []);
  const v = maak('artikel');
  const [rustig, druk] = [leesvenster(v, 0, 6, () => 0), leesvenster(v, 0, 6, () => 0, VERPLAATS / 30)];
  assert.ok(druk.netto < rustig.netto - 0.5);
});

test('de nieuwe versie vertelt precies hetzelfde als de oorspronkelijke aflevering', () => {
  const [a, b] = [lees(OUD), lees(NIEUW)];
  a.scenes.forEach((s: Record<string, unknown>, i: number) => { for (const veld of ['id', 'zinnen', 'kop', 'kernclaim', 'bronnen', 'gebeurtenisdatum', 'keuze', 'geluiden']) assert.deepEqual(b.scenes[i][veld], s[veld], `${s.id} ${veld}`); });
  const {aflevering: _, ...oud} = JSON.parse(readFileSync(`opname/${OUD}/tijdlijn.json`, 'utf8'));
  const {aflevering: __, ...nieuw} = JSON.parse(readFileSync(`opname/${NIEUW}/tijdlijn.json`, 'utf8'));
  assert.deepEqual(nieuw.scenes, oud.scenes);
  const feiten = (x: typeof a) => x.scenes.map((s: {visuals: Record<string, unknown>[]}) => s.visuals.map((v) => [v.soort, v.waarde, v.eenheid, v.bron, v.citaat, v.bericht, v.url, v.soort === 'quote' ? undefined : v.beeld, (v.rijen as {waarde: number}[] | undefined)?.map((r) => r.waarde)]));
  assert.deepEqual(feiten(b), feiten(a));
  assert.deepEqual(controleerRitme(rek(() => {}), tijd(NIEUW)), []);
  // De oude aflevering kent geen composities en houdt dus haar vaste plek.
  assert.ok(a.scenes.every((s: {visuals: object[]}) => s.visuals.every((v) => !('compositie' in v) && !('samen' in v))));
});
