import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {leesAtlas} from '../scripts/geocontrole.ts';
import {VOORBEELDEN, vulAan} from '../scripts/geoeffecten-voorbeelden.ts';
import {maakKlok} from '../scripts/proefbank.ts';
import {afleveringSchema, geobestanden, type Aflevering} from '../src/aflevering.ts';
import {controleerGeo, langsteFout} from '../src/geo/controle.ts';
import {gegevensSchema, keurGegevens, vulVisual} from '../src/geo/gegevens.ts';
import {geoOpKlok} from '../src/geo/klok.ts';
import {alleLabels, LETTER, strookDoos, strookVan} from '../src/geo/labels.ts';
import {landVorm, maakKlaar, type Bestanden} from '../src/geo/plan.ts';
import {afstand, cirkel, klasseVan, ligtIn, maakLijn, middenVan, oppervlakte, opLijn, rondom, stroomDikte, symboolStraal, tussen, verplaats, vulpunten, zeshoeken, type Plek} from '../src/geo/rekenen.ts';
import {GEOEFFECTEN, geoSchema, GEOSOORTEN, nummersVan} from '../src/geo/soorten.ts';
import {maakCamerapad} from '../src/kaart/camera.ts';
import {bol, maakLens, projecteer} from '../src/kaart/projectie.ts';
import {VAKKEN} from '../src/themas/vakken.ts';

vulAan((n) => JSON.parse(readFileSync(`public/geo/proef-geo/lijst-${n}.json`, 'utf8')) as never);
const atlas = leesAtlas();
const bijna = (a: number, b: number, marge: number, tekst = '') => assert.ok(Math.abs(a - b) <= marge, `${tekst} ${a} is geen ${b}`);
const geo = (id: string) => JSON.parse(readFileSync([`public/geo/proef-geo/${id}.json`, `public/geo/2026-12-30-week/${id}.json`].find((p) => existsSync(p))!, 'utf8'));
const klok = maakKlok('proef', VOORBEELDEN);
const film = (f: (a: Record<string, never[]>) => void = () => {}): Aflevering => {
  const a = {
    soort: 'demo', titel: 'Proef', regie: false, werkwijze: 3, taal: 'en', theme: 'NOS', aanloop: 0, volg: {bij: 'Follow'},
    scenes: structuredClone(VOORBEELDEN).map((d, i) => ({
      id: d.nr.toLowerCase(), zinnen: klok.scenes[i].zinnen.map(({tekst}) => ({tekst})),
      camera: d.camera.map(({op, hoogte, kanteling = 14, duur = op === 'begin' ? 0.9 : 1.2, ...naar}) => ({op, naar: {...naar, kanteling, draaiing: 0, ...(hoogte ? {hoogte} : {})}, duur, aankomst: false})),
      markeringen: (d.punten ?? []).map((p) => ({bij: 'begin', tot: 'eind', ...p})), objecten: [], gegevens: d.gegevens ?? [], geo: d.geo,
      visuals: (d.visuals ?? []).map((v) => ({waarom: 'Voorbeeld voor de test van de bibliotheek', ...v})), alleenKaart: d.visuals ? [] : [{bij: 'begin', waarom: 'De kaart vertelt dit voorbeeld zelf'}],
    })),
  };
  f(a as never);
  return afleveringSchema.parse(a) as Aflevering;
};
const bestanden = (a: Aflevering): Bestanden => Object.fromEntries([...new Set(a.scenes.flatMap(geobestanden))].map((id) => [id, geo(id)]));
const keur = (a: Aflevering) => controleerGeo(a, klok, atlas, bestanden(a), VAKKEN.NOS, {});
const scene = (a: {scenes?: unknown}, nr: string) => (a.scenes as {id: string; geo: any[]; gegevens: any[]; camera: any[]; visuals: any[]}[]).find((s) => s.id === nr.toLowerCase())!;

test('29 effecten in het register, elk met een voorbeeld en een eigen beschrijving in de documentatie', () => {
  assert.deepEqual(GEOEFFECTEN.map((g) => g.nr), Array.from({length: 29}, (_, i) => `G${String(i + 1).padStart(2, '0')}`));
  assert.deepEqual([...new Set(GEOEFFECTEN.map((g) => g.soort))].sort(), [...GEOSOORTEN].sort(), 'elke soort hoort bij minstens één nummer');
  const uitleg = readFileSync('docs/map-effects.md', 'utf8');
  const velden = ['Doel', 'Gebruik', 'Mijd', 'Gegevens', 'Instellingen', 'Schaal', 'Composities', 'Samen met', 'Journalistiek', 'Techniek', 'Voorbeeld', 'Status'];
  const deel = (nr: string) => uitleg.split(new RegExp(`^### ${nr} `, 'm'))[1]?.split(/^##/m)[0] ?? '';
  for (const g of GEOEFFECTEN) {
    assert.match(uitleg, new RegExp(`^\\| ${g.nr} \\| ${g.naam} \\| \`${g.soort}\` \\|`, 'm'), `${g.nr} staat in de tabel`);
    for (const v of velden) assert.match(deel(g.nr), new RegExp(`\\*\\*${v}\\.\\*\\*`), `${g.nr} beschrijft ${v}`);
    const d = VOORBEELDEN.find((x) => x.nr === g.nr);
    assert.ok(d, `${g.nr} heeft een voorbeeld`);
    // Bij G04 komt de focus uit de grafiek met dezelfde gegevens.
    if (g.nr !== 'G04') assert.ok(d.geo.some((x) => nummersVan(geoSchema.parse({waarom: 'Voorbeeld uit de demonstratie van de effecten', ...x} as never), g.nr === 'G14' ? 'krimp' : 'groei').includes(g.nr)), g.nr);
  }
});

test('afstand, cirkel en oppervlakte kloppen op de bol', () => {
  const [ams, ny]: Plek[] = [[4.9, 52.37], [-74.0, 40.71]];
  bijna(afstand(ams, ny), 5860, 25);
  for (const p of cirkel([4.9, 52.37], 500)) bijna(afstand(ams, p), 500, 0.5);
  bijna(oppervlakte([cirkel([10, 70], 100)]), Math.PI * 1e4, 150, 'cirkel bij de pool');
  bijna(oppervlakte(landVorm(atlas, 'NLD')!.ringen), 35500, 4500, 'Nederland');
  // Een vlak dat je verplaatst houdt zijn grootte, dat is het hele punt van een vergelijking.
  const groen = landVorm(atlas, 'GRL')!.ringen;
  const naar = verplaats(groen, [20, 5]);
  bijna(oppervlakte(naar) / oppervlakte(groen), 1, 0.02);
  bijna(middenVan(naar)[1], 5, 6);
});

test('routes lopen over de datumgrens en houden hun lengte', () => {
  const l = maakLijn([[170, 10], [-170, 12]]);
  bijna(l.lengte, afstand([170, 10], [-170, 12]), 1);
  assert.ok(l.lengte < 2300, 'de korte kant om');
  assert.ok(Math.abs(rondom(opLijn(l, l.lengte / 2)[0])) > 175);
  bijna(afstand(opLijn(l, -5), [170, 10]), 0, 0.01);
  bijna(afstand(tussen([4.9, 52.4], [139.7, 35.7], 0.5), [4.9, 52.4]), afstand([4.9, 52.4], [139.7, 35.7]) / 2, 1);
  // Een plek achter de horizon wordt niet getekend.
  const lens = maakLens({lon: 0, lat: 0, breedte: 9000, kanteling: 0, draaiing: 0, hoogte: 0.42} as never);
  assert.ok(projecteer(lens, bol(10, 10)));
  assert.equal(projecteer(lens, bol(170, 0)), null);
});

test('verhoudingen in beeld zijn de verhoudingen uit de bron', () => {
  bijna(symboolStraal(25, 100, 100), 50, 1e-9, 'een kwart van de waarde is een kwart van het vlak');
  assert.equal(symboolStraal(0, 100, 100), 0);
  bijna(stroomDikte(4.2, 28.4, 46) / stroomDikte(28.4, 28.4, 46), 4.2 / 28.4, 1e-9);
  assert.deepEqual([9.99, 10, 15, 26].map((w) => klasseVan(w, [10, 15, 20])), [0, 1, 2, 3]);
  const punten: Plek[] = geo('bevingen').punten;
  assert.equal(zeshoeken(punten, 600).reduce((s, v) => s + v.aantal, 0), punten.length, 'elke beving telt één keer');
});

test('nul, ontbrekend en een totaal dat niet klopt', () => {
  const maak = (waarden: object[], extra = {}) => gegevensSchema.parse({id: 'x', titel: 'Proef', soort: 'aantal', eenheid: 'people', periode: '2025', herkomst: {bron: 'Test', aard: 'gemeten', peildatum: '2025'}, waarden, ...extra});
  assert.deepEqual(keurGegevens(maak([{naam: 'A', gebied: 'FRA', waarde: 0}, {naam: 'B', gebied: 'DEU', waarde: null}])), []);
  assert.match(keurGegevens(maak([{naam: 'A', gebied: 'FRA', waarde: 3}], {totaal: 5})).join(), /samen 3 en niet 5/);
  assert.deepEqual(keurGegevens(maak([{naam: 'A', gebied: 'FRA', waarde: 3}], {totaal: 5, rest: true})), []);
  assert.throws(() => film((a) => { scene(a, 'G02').geo[0] = {...scene(a, 'G02').geo[0], vorm: 'vlak', grenzen: [100]}; }), /absoluut aantal/);
  assert.throws(() => film((a) => { scene(a, 'G04').visuals[0].rijen[0].waarde = 30; }), /toont Spain als 30/);
});

test('onware of onduidelijke kaartinformatie wordt geweigerd', () => {
  const fout = (nr: string, f: (g: any) => void, tekst: RegExp) => assert.throws(() => film((a) => f(scene(a, nr).geo[0])), tekst, nr);
  fout('G08', (g) => { g.weg = 'werkelijk'; }, /gemeten of vastgelegd/);
  fout('G12', (g) => { g.voertuig = 'schip'; }, /geen reis/);
  fout('G19', (g) => { g.partijen = ['Morocco']; }, /twee partijen/);
  fout('G19', (g) => { g.stand = 'vastgesteld'; }, /staat niet vast/);
  fout('G20', (g) => { g.stand = 'aanspraak'; }, /claim is geen controle/);
  fout('G21', (g) => { g.betekenis = 'getroffen'; }, /niet uit onze eigen cirkel/);
  fout('G28', (g) => { g.punten[0].verwacht = true; }, /eerst de gemeten punten/);
  fout('G16', (g) => { g.herkomst.aard = 'illustratief'; }, /opname/);
});

test('een schip vaart niet over land en een trein niet over zee', () => {
  const a = film();
  for (const m of keur(a).fouten) assert.fail(m);
  const over = keur(film((x) => { scene(x, 'G08').geo[0].trajecten = [{punten: [[-4, 5.25], [4.1, 52.4]]}]; })).fouten.join(' ');
  assert.match(over, /g08.*km over land/);
  assert.match(keur(film((x) => { const g = scene(x, 'G09').geo[0]; g.trajecten = [{punten: [[4.9, 52.4], [-1.5, 55]]}]; })).fouten.join(' '), /g09.*km over zee/);
  assert.match(keur(film((x) => { scene(x, 'G08').geo[0].voertuig = 'trein'; })).fouten.join(' '), /trein hoort niet bij wijze zee/);
  assert.match(keur(film((x) => { scene(x, 'G11').geo[0].dicht.plaats = [0, 0]; })).fouten.join(' '), /ligt niet op de route/);
  assert.equal(langsteFout(maakLijn([[0, 0], [1, 0]]), () => false).km, 0);
});

test('lijnen, vlakken, plekken en labels blijven in beeld en vrij van visuals', () => {
  const weg = keur(film((x) => { for (const c of scene(x, 'G08').camera) Object.assign(c, {plaats: [60, 20]}), c.naar && (c.naar.plaats = [60, 20]); })).fouten.join(' ');
  assert.match(weg, /g08.*in beeld/);
  // Dezelfde kaart met de camera zo laag dat de grafiek het zuiden van Europa bedekt.
  const laag = (magBedekken: string[]) => keur(film((x) => { const s = scene(x, 'X1'); for (const c of s.camera) c.naar.hoogte = 0.6; s.visuals[0].compositie.magBedekken = magBedekken; })).fouten.filter((m) => m.startsWith('x1')).join(' ');
  assert.match(laag([]), /geldstromen staat ervoor/);
  assert.doesNotMatch(laag(['Final EU recovery payments']), /van de lijn/, 'een bewuste uitzondering telt');
  assert.match(keur(film((x) => { delete scene(x, 'X1').visuals[0].compositie; })).fouten.join(' '), /geef elke visual een compositie/);
});

test('vulpunten liggen in het vlak, ook als dat uit losse stukken bestaat', () => {
  for (const code of ['IDN', 'NLD', 'USA']) {
    const {ringen} = landVorm(atlas, code)!;
    const p = vulpunten(ringen);
    assert.ok(p.length > 8, code);
    for (const q of p) assert.ok(ligtIn(q, ringen), code);
  }
});

test('elke meting is een echte vorm, groei en krimp volgen uit de oppervlakte', () => {
  const a = film();
  const g = bestanden(a);
  const vlakken = (nr: string) => { const i = a.scenes.findIndex((s) => s.id === nr); return maakKlaar(geoOpKlok(a, klok, i)[0], atlas, g).vormen.map((v) => oppervlakte(v.ringen)); };
  const [eiland, meer] = [vlakken('g13'), vlakken('g14')];
  assert.ok(eiland.every((v, i) => !i || v > eiland[i - 1]), eiland.join());
  assert.ok(meer.every((v, i) => !i || v < meer[i - 1]), meer.join());
});

test('labels vallen niet over elkaar of over de strook, en zijn op een telefoon te lezen', () => {
  for (const maat of Object.values(LETTER)) assert.ok(maat / 3 >= 9, `${maat} pixels is op 360 breed kleiner dan 9`);
  const a = film();
  const g = bestanden(a);
  const camera = maakCamerapad(a, klok);
  const raakt = (p: number[], q: number[]) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 24 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 4;
  a.scenes.forEach((s, i) => {
    const rij = geoOpKlok(a, klok, i);
    for (let f = rij[0].van; f < rij[0].tot; f += 10) {
      const labels = alleLabels(rij, f, maakLens(camera.stand(f / 30)), atlas, g, VAKKEN.NOS.strook);
      const strook = strookVan(rij, f);
      const dozen = [...(strook ? [strookDoos(strook, VAKKEN.NOS.strook)] : []), ...labels.map((l) => l.doos)];
      dozen.forEach((p, j) => dozen.slice(j + 1).forEach((q) => assert.ok(!raakt(p, q), `${s.id} op frame ${f}: ${labels.map((l) => l.tekst).join(', ')}`)));
    }
  });
});

test('de weekaflevering met geografische effecten houdt tekst, stem, tijden en beelden van de vorige versie', () => {
  const lees = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
  const [oud, nieuw] = ['2026-12-30-week-v2', '2026-12-30-week-v3'].map((n) => ({a: lees(`afleveringen/${n}.json`), t: lees(`opname/${n}/tijdlijn.json`)}));
  assert.deepEqual(nieuw.t.scenes, oud.t.scenes);
  assert.deepEqual(nieuw.a.scenes.map((s: {id: string; zinnen: unknown; visuals: unknown}) => [s.id, s.zinnen, s.visuals]), oud.a.scenes.map((s: {id: string; zinnen: unknown; visuals: unknown}) => [s.id, s.zinnen, s.visuals]));
});

test('de documentatie noemt per geografisch effect precies de afleveringen waarin het zit', () => {
  const uitleg = readFileSync('docs/map-effects.md', 'utf8');
  const films = readdirSync('afleveringen').map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`afleveringen/${f}`, 'utf8'))]).filter(([, a]) => a.soort !== 'demo').map(([n, a]) => [n, new Set((a.scenes ?? []).flatMap((s: {geo?: unknown[]}) => (s.geo ?? []).flatMap((g) => nummersVan(geoSchema.parse(g)))))] as const);
  for (const g of GEOEFFECTEN) {
    const status = new RegExp(`### ${g.nr} [\\s\\S]*?\\*\\*Status\\.\\*\\* ([^\\n]*)`).exec(uitleg)?.[1] ?? '';
    const genoemd = [...status.matchAll(/`([\w-]+)`/g)].map((m) => m[1]).sort();
    // Wat er genoemd wordt, klopt. De volledige lijst staat niet in het document, anders botst elke nieuwe aflevering met een andere tak.
    const echt = films.filter(([, n]) => n.has(g.nr)).map(([n]) => n);
    assert.deepEqual(genoemd.filter((n) => !echt.includes(n)), [], `${g.nr} noemt een aflevering die het effect niet gebruikt. Gebruikt in: ${echt.join(', ') || 'geen'}`);
    assert.equal(/^In (een echte aflevering|echte afleveringen)/.test(status), echt.length > 0, `${g.nr}, gebruikt in: ${echt.join(', ') || 'geen'}`);
    assert.equal(genoemd.length > 0, echt.length > 0, `${g.nr} noemt minstens één voorbeeld`);
  }
});

test('een kerncijfer noemt de eenheid nooit twee keer', () => {
  const g = (soort: string, eenheid: string, maat: object) => ({titel: 'Total', soort, eenheid, periode: '28 Dec 2026', maat, totaal: 33.6, waarden: [], herkomst: {bron: 'Test'}});
  const onder = (...a: [string, string, object]) => vulVisual({soort: 'kerncijfer'}, g(...a)).eenheid;
  assert.equal(onder('bedrag', 'billion euros', {voor: '€', na: 'bn'}), '28 Dec 2026');
  assert.equal(onder('percentage', '% of the labour force', {na: '%'}), 'of the labour force');
  assert.equal(onder('aantal', 'children', {}), 'children');
});
