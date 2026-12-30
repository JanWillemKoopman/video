/** Bewaakt de keuze van de ontwerpstijl en de indeling van het thema NOS. Rendert niets. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Tijdlijn} from '../src/aflevering.ts';
import {STANDAARD} from '../src/kaart/penseel.ts';
import {ENKEL, maakOndertitels} from '../src/ondertitels.ts';
import type {Plan} from '../src/plan.ts';
import {kiesThema, leesThema, THEMANAMEN, uitvoernaam} from '../src/themas/namen.ts';
import {codeVan, landVan, stuk, type Atlas} from '../src/themas/nos/atlas.ts';
import {EU} from '../src/themas/nos/nadruk.ts';
import {penseel} from '../src/themas/nos/objecten.ts';
import {kiesOpzet, maakRegie, ONDER_ARTIKEL, smalheid, vakVan} from '../src/themas/nos/regie.ts';
import {kaart, kleuren, letter, maten, raster, zone} from '../src/themas/nos/tokens.ts';
import {maakBronnenlijst} from '../scripts/bronnenlijst.ts';

const lees = (naam: string) => JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8'));
const DAG = '2026-12-30-dag';

test('zonder keuze is het thema default, en de keuze bij het renderen gaat voor', () => {
  assert.equal(kiesThema(undefined, {}), 'default');
  assert.equal(kiesThema(undefined, {theme: 'NOS'}), 'NOS');
  assert.equal(kiesThema('default', {theme: 'NOS'}), 'default');
  assert.equal(kiesThema('nos', {}), 'NOS');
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

test('alle bestaande afleveringen blijven geldig en vallen terug op default', () => {
  for (const f of readdirSync('afleveringen').filter((x) => x.endsWith('.json'))) {
    const a = afleveringSchema.parse(lees(f.replace('.json', '')));
    if (!a.theme) assert.equal(kiesThema(undefined, a), 'default');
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
  assert.ok(letter.familie.includes('Figtree') && maten.ondertitel >= 56 && maten.bron >= 26 && maten.context >= 26);
  assert.ok(zone.onder >= 320 && raster.links >= 64);
  const licht = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a: string, b: string) => (Math.max(licht(a), licht(b)) + 0.05) / (Math.min(licht(a), licht(b)) + 0.05);
  for (const [a, b] of [[kleuren.tekst, kleuren.wit], [kleuren.wit, kleuren.rood], [kleuren.tekst2, kleuren.wit], [kleuren.wit, kleuren.donker]]) assert.ok(contrast(a, b) >= 4.5, `${a} op ${b}`);
});

const venster = (van: number, tot: number, titel: string, label?: string) => ({van, tot, titel, label, bron: {breedte: 1600, hoogte: 900}});
const kop = (van: number, tot: number) => ({van, tot, kaart: {soort: 'headline'}, punten: []});
const cijfer = (van: number, tot: number) => ({van, tot, kaart: {soort: 'cijfer'}, punten: []});
const plan = (vensters: unknown[], kaartjes: unknown[]) => ({volgVan: 900, scenes: [{id: 'a', eind: 900, vensters, kaartjes, markeringen: []}]}) as unknown as Plan;

test('er staat nooit meer dan één hoofdbeeld tegelijk in beeld', () => {
  const {hoofd} = maakRegie(plan([venster(0, 100, 'A'), venster(90, 200, 'B')], [cijfer(195, 300)]));
  assert.equal(hoofd.length, 3);
  hoofd.forEach((h, i) => { if (hoofd[i + 1]) assert.ok(h.tot <= hoofd[i + 1].van); });
});

test('een artikel krijgt een eigen plek onder het beeld en raakt het nooit', () => {
  const {hoofd, artikelen, vlak} = maakRegie(plan([venster(0, 300, 'A')], [kop(100, 200)]));
  assert.ok(artikelen[0].onder);
  for (let f = 107; f < 200; f++) {
    const v = vakVan(hoofd[0], f);
    assert.ok(v.top + v.height <= ONDER_ARTIKEL);
  }
  assert.equal(smalheid(hoofd[0], 50), 0);
  assert.deepEqual(vlak, [[100, 200]]);
});

test('de indeling volgt vorm en aard van het beeld, en archief vult nooit het scherm', () => {
  const v = {breedte: 1600, hoogte: 900, duur: 120, artikel: false, plek: false};
  assert.equal(kiesOpzet(v), 'breed');
  assert.notEqual(kiesOpzet({...v, label: 'File'}), 'breed');
  assert.equal(kiesOpzet({...v, breedte: 900, hoogte: 1600}), 'staand');
  assert.equal(kiesOpzet({...v, label: 'File', plek: true}), 'plek');
  assert.equal(kiesOpzet({...v, label: 'File', duur: 30}), 'standaard');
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
  for (const f of readdirSync('src/themas/nos').filter((x) => x.endsWith('.tsx'))) assert.doesNotMatch(readFileSync(`src/themas/nos/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace("naam: 'NOS'", ''), /\bNOS\b/);
});
