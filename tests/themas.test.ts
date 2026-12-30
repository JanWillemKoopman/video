/** Bewaakt de keuze van de ontwerpstijl en de indeling van het thema NOS. Rendert niets. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Tijdlijn} from '../src/aflevering.ts';
import {STANDAARD} from '../src/kaart/penseel.ts';
import {ENKEL, maakOndertitels} from '../src/ondertitels.ts';
import {kiesThema, leesThema, THEMANAMEN, uitvoernaam} from '../src/themas/namen.ts';
import {codeVan, landVan, stuk, type Atlas} from '../src/kaart/atlas.ts';
import {EU} from '../src/themas/nos/nadruk.ts';
import {penseel} from '../src/themas/nos/objecten.ts';
import {kaart, kleuren, letter, maten, raster, zone} from '../src/themas/nos/tokens.ts';
import {maakBronnenlijst} from '../scripts/bronnenlijst.ts';

const lees = (naam: string) => JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8'));
const DAG = '2026-12-30-dag';

test('NOS is vanzelf de stijl en default is alleen nog voor historische afleveringen', () => {
  for (const a of [undefined, null, {werkwijze: 3}, {theme: 'NOS', werkwijze: 3}]) assert.equal(kiesThema(undefined, a), 'NOS');
  assert.equal(kiesThema(undefined, {werkwijze: 2}), 'default');
  assert.equal(kiesThema('nos', {theme: 'default', werkwijze: 3}), 'NOS');
  assert.throws(() => kiesThema('default', {werkwijze: 3}), /gestopt/);
  // Deze lijst groeit nooit. Een nieuwe aflevering die hier opduikt, is in de verkeerde stijl gemaakt.
  const oud = readdirSync('afleveringen').map((f) => f.replace('.json', '')).filter((n) => kiesThema(undefined, lees(n)) === 'default');
  assert.deepEqual(oud.sort(), ['2026-12-29', '2026-12-29-dag', '2026-12-29-v2', '2026-12-29-v3', '2026-12-30-dag', 'proef-den-haag', 'proef-geluid', 'proef-verhaal', 'proef-vlaggen', 'proefshot-eindhoven'].sort());
  assert.match(afleveringSchema.safeParse({...lees('2026-12-30-wereldweek-v2'), theme: 'default', datum: '2027-01-06'}).error!.issues.map((i) => i.message).join(' '), /altijd in de stijl NOS/);
});

test('geen script of werkstroom biedt de stijl nog als keuze aan', () => {
  assert.doesNotMatch(readFileSync('.github/workflows/video.yml', 'utf8'), /--theme|thema:/);
  for (const s of ['visuals', 'composities', 'effecten', 'geoeffecten']) assert.doesNotMatch(readFileSync(`scripts/${s}.ts`, 'utf8'), /--theme|values\.theme/);
  // De Python-kant kiest hetzelfde als de render.
  for (const n of ['2026-12-30-wereldweek-v2', '2026-12-30-dag', '2026-12-29-dag']) {
    const py = spawnSync('python3', ['-c', `import sys; sys.path.insert(0, "scripts"); from thema import lees; print(lees(["${n}"])[1])`], {encoding: 'utf8'});
    assert.equal(py.stdout.trim(), kiesThema(undefined, lees(n)));
  }
});

test('een onbekend thema stopt met een duidelijke fout, in de code, het schema en op de opdrachtregel', () => {
  assert.throws(() => leesThema('RTL'), /Onbekend thema "RTL"\. Kies uit default of NOS\./);
  assert.match(afleveringSchema.safeParse({...lees(DAG), theme: 'RTL'}).error!.issues[0].message, /Onbekend thema/);
  for (const opdracht of [['node', 'scripts/render.ts'], ['python3', 'scripts/controle.py']]) {
    const r = spawnSync(opdracht[0], [opdracht[1], DAG, '--theme', 'RTL'], {encoding: 'utf8'});
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /Onbekend thema "RTL"|ENOENT/);
  }
});

test('NOS hoort bij het verhaaltemplate en wordt bij een oudere werkwijze geweigerd', () => {
  const oud = readdirSync('afleveringen').map((f) => lees(f.replace('.json', ''))).find((a) => a.werkwijze === 2 && a.soort === 'nieuws');
  assert.match(afleveringSchema.safeParse({...oud, theme: 'NOS'}).error!.issues.map((i) => i.message).join(' '), /werkwijze 3/);
});

test('alle bestaande afleveringen blijven geldig', () => {
  for (const f of readdirSync('afleveringen').filter((x) => x.endsWith('.json'))) {
    afleveringSchema.parse(lees(f.replace('.json', '')));
  }
});

test('elk thema schrijft naar een eigen bestand en default houdt de oude naam', () => {
  assert.equal(uitvoernaam(DAG, 'default'), DAG);
  assert.equal(uitvoernaam(DAG, 'NOS'), `${DAG}-NOS`);
  assert.equal(new Set(THEMANAMEN.map((t) => uitvoernaam(DAG, t))).size, THEMANAMEN.length);
  const py = spawnSync('python3', ['-c', 'import sys; sys.path.insert(0, "scripts"); from thema import lees; print(lees(["2026-12-30-dag", "--theme", "nos"])[2])'], {encoding: 'utf8'});
  assert.equal(py.stdout.trim(), `${DAG}-NOS`);
});

test('elk thema staat in het register en heeft dezelfde velden in zijn penseel', () => {
  const register = readFileSync('src/themas/register.ts', 'utf8');
  for (const t of THEMANAMEN) assert.match(register, new RegExp(`\\b${t}:`));
  const vorm = (o: object): string => Object.entries(o).filter(([k]) => k !== 'eigen').map(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? `${k}{${vorm(v)}}` : k)).sort().join();
  assert.equal(vorm(penseel), vorm(STANDAARD));
  assert.equal(Object.keys(STANDAARD.eigen).length, 0);
});

test('de ontwerpwaarden zijn compleet en leesbaar', () => {
  for (const k of Object.values(kleuren)) assert.match(k, /^#[0-9A-F]{6}$/i);
  for (const r of ['hoofd', 'tweede', 'eu'] as const) for (const k of ['vlak', 'dicht', 'grens'] as const) assert.match(kaart[r][k], /^#/);
  assert.ok(letter.familie.includes('Inter') && maten.ondertitel >= 56 && maten.context >= 26);
  assert.ok(zone.onder >= 320 && raster.links >= 64);
  const licht = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a: string, b: string) => (Math.max(licht(a), licht(b)) + 0.05) / (Math.min(licht(a), licht(b)) + 0.05);
  for (const [a, b] of [[kleuren.tekst, kleuren.wit], [kleuren.wit, kleuren.rood], [kleuren.tekst2, kleuren.wit], [kleuren.wit, kleuren.donker]]) assert.ok(contrast(a, b) >= 4.5, `${a} op ${b}`);
});

test('beide thema\'s gebruiken dezelfde woordtijden en laten geen woord weg', () => {
  const t = JSON.parse(readFileSync(`opname/${DAG}/tijdlijn.json`, 'utf8')) as Tijdlijn;
  const alle = t.scenes.flatMap((s) => s.zinnen.flatMap((z) => z.woorden));
  const blokken = maakOndertitels(t, ENKEL);
  assert.deepEqual(blokken.flatMap((b) => b.regels.flat()), alle);
  assert.ok(blokken.every((b) => b.regels.length === 1 && b.regels[0].map((w) => w.woord).join(' ').length <= 27));
  blokken.forEach((b, i) => { if (blokken[i + 1]) assert.ok(b.eind <= blokken[i + 1].begin); });
});

test('de vectorkaart is compleet en zet plaatsen in het juiste land', () => {
  assert.ok(existsSync('public/kaart/atlas.json'));
  const r = JSON.parse(readFileSync('public/kaart/atlas.json', 'utf8'));
  const atlas = {landen: r.landen, grof: {vlak: Object.fromEntries(Object.entries(r.grof.vlak as Record<string, number[][]>).map(([k, v]) => [k, v.map((q) => stuk(q, r.schaal))]))}} as unknown as Atlas;
  for (const c of EU) assert.ok(r.fijn.vlak[c] && r.grof.vlak[c] && r.landen[c], c);
  for (const [plek, land] of [[[24.94, 60.17], 'FIN'], [[33.4, 47.9], 'UKR'], [[34.1, 44.95], 'UKR'], [[5.47, 51.44], 'NLD'], [[-82.36, 23.11], 'CUB'], [[178.4, -18.1], 'FJI']] as const) assert.equal(landVan(atlas, plek as unknown as [number, number]), land);
  assert.equal(landVan(atlas, [-30, 40]), undefined);
  for (const [naam, code] of [['Türkiye', 'TUR'], ['Turkey', 'TUR'], ['Nederland', 'NLD'], ['United States', 'USA']]) assert.equal(codeVan(atlas, naam), code);
  assert.equal(codeVan(atlas, 'Kyiv'), undefined);
  // Geen lijn die in één stap de halve wereld oversteekt, zoals bij een fout rond de datumgrens.
  for (const l of [...r.fijn.grens, ...r.fijn.kust] as number[][]) for (let i = 2; i < l.length; i += 2) assert.ok(Math.abs(l[i]) < 60 * r.schaal);
});

test('de bronnenlijst noemt de kaart die echt in beeld is', () => {
  const a = afleveringSchema.parse(lees(DAG));
  assert.match(maakBronnenlijst(a), /Blue Marble/);
  const nos = maakBronnenlijst(a, {}, {}, [], 'NOS');
  assert.match(nos, /Natural Earth/);
  assert.doesNotMatch(nos, /Blue Marble|Sentinel/);
});

test('het thema gebruikt geen logo, naam of jingle van de NOS in beeld', () => {
  for (const map of ['src/themas/nos', 'src/visuals']) for (const f of readdirSync(map).filter((x) => x.endsWith('.tsx'))) assert.doesNotMatch(readFileSync(`${map}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace("naam: 'NOS'", ''), /\bNOS\b/);
});
