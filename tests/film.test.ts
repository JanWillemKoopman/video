/** Bewaakt de films van The World Explained in stijl B3: de standaard, de ankers, de keuring, de publicatieblokkade en de scheiding met het nieuws. */
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readdirSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import config from '../config/explainer.json' with {type: 'json'};
import stemmen from '../config/stemmen.json' with {type: 'json'};
import {reken, type Film} from '../src/atelier/anker.ts';
import {telNummer, telPlek, type Telveld} from '../src/atelier/b3/onderdelen.ts';
import {reeksHoogte, reeksJaar} from '../src/atelier/b3/studio.ts';
import {FILM, keurFilm, keurRedactie, meetFilm} from '../src/atelier/filmkeuring.ts';
import type {Montage} from '../src/atelier/plan.ts';
import type {Tijdlijn} from '../src/aflevering.ts';
import {kleuren} from '../src/themas/nos/tokens.ts';
import {filmpaden, inRegister, raamwerkFilm, REGISTER} from '../scripts/explainer.ts';
import {stemkenmerk} from '../scripts/film.ts';

const MAP = 'src/atelier/inhoud'; const lees = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
/** Elke film in de repository die een stem en tijden heeft. De test kent geen onderwerp. */
const FILMS = readdirSync(MAP).filter((f) => /^film-.*\.json$/.test(f)).map((f) => f.slice(5, -5)).filter((n) => existsSync(`${MAP}/${n}-tijden.json`));
const laad = (n: string) => { const f = lees(`${MAP}/film-${n}.json`) as Film; const o = lees(`${MAP}/${f.stem.bestand}-tijdlijn.json`) as Tijdlijn; return {f, o, m: reken(f, o) as Montage}; };
const wens = {vraag: 'How does a tsunami form?', opdracht: 'Maak een explainer over hoe een tsunami ontstaat'}; const productie = {format: 'explainer', waarom: 'test'} as never;

test('B3 is de vaste stijl, met de vaste stemmen en richtlijnen op één plek', () => {
  assert.equal(FILM.stijl, 'B3'); assert.ok(FILM.versie > 101);
  assert.equal(FILM.stem.man.stem, 'am_fenrir'); assert.equal(FILM.stem.vrouw.stem, 'af_heart'); assert.match(JSON.stringify(stemmen), /am_fenrir/);
  assert.deepEqual(FILM.tempo.woordenPerMinuut, [165, 185]); assert.ok(FILM.duur.max <= 120 && FILM.tempo.vraagBinnen <= 2.5);
  assert.doesNotMatch(readFileSync('docs/explainer-stijl.md', 'utf8'), /kandidaat/i);
});

test('een nieuwe film begint vanzelf in B3, met de stem en de namen uit de configuratie', () => {
  const r = raamwerkFilm('tsunami', wens, productie); const p = filmpaden('tsunami'); assert.deepEqual(Object.keys(r).sort(), Object.values(p).sort());
  const f = JSON.parse(r[p.film]) as Film; const s = JSON.parse(r[p.stem]);
  assert.equal(f.vraag, wens.vraag); assert.equal(s.stem.stem, 'am_fenrir'); assert.equal(s.scenes[0].zinnen[0].tekst, wens.vraag);
  assert.match(r[p.scene], /b3\/film/); assert.match(r[p.scene], /export const Tsunami/); assert.match(r[p.redactie], /Peildatum/);
  assert.equal(JSON.parse(raamwerkFilm('tsunami', {...wens, stem: 'vrouw', duur: 75, wens: 'Voor wie aan zee woont'}, productie)[p.stem]).stem.stem, 'af_heart');
  const eigen = JSON.parse(raamwerkFilm('tsunami', {...wens, duur: 75, wens: 'Voor wie aan zee woont'}, productie)[p.film]) as Film; assert.equal(eigen.lengte, 75); assert.equal(eigen.invalshoek, 'Voor wie aan zee woont');
});

test('een lege nieuwe film valt door de keuring tot antwoord er is, en stopt nooit op tempo alleen', () => {
  const f = JSON.parse(raamwerkFilm('tsunami', wens, productie)[filmpaden('tsunami').film]) as Film;
  const z = (tekst: string, begin: number, eind: number) => ({tekst, begin, eind, woorden: tekst.split(' ').map((woord, i, w) => ({woord, begin: begin + (i * (eind - begin)) / w.length, eind: begin + ((i + 1) * (eind - begin)) / w.length}))});
  const o = {scenes: [{begin: 0, eind: 6, zinnen: [z(wens.vraag, 0.2, 1.8), z("That's the world, explained.", 2.1, 3.6)]}], duur: 6} as never;
  const {fouten, meldingen} = keurFilm(reken(f, o) as Montage, o, {publicatie: false}); assert.deepEqual(fouten, ['Het antwoord op de centrale vraag ontbreekt.']); assert.ok(meldingen.length);
});

test('een proef of een leeg redactiebestand is nooit te publiceren, en het register blijft heel', () => {
  const leeg = raamwerkFilm('tsunami', wens, productie)[filmpaden('tsunami').redactie]; assert.ok(keurRedactie(leeg).length >= 4);
  const vol = 'Peildatum van de feiten: 2 januari 2027.\n## Beweringen\n| a | b | c | d |\n| - | - | - | - |\n| x | feit | [bron](https://x.nl) | 2026 |\n## Vier toetsen\ngedaan\n## Oordeel\ngoed\n'; assert.deepEqual(keurRedactie(vol), []);
  assert.match(keurRedactie(vol.replace('[bron](https://x.nl)', '')).join(' '), /geen bron/);
  const r = readFileSync(REGISTER, 'utf8'); const n = inRegister(r, 'zee-kabel'); assert.match(n, /ZeeKabel, duur: duurZeeKabel/); assert.equal(inRegister(n, 'zee-kabel'), n);
});

for (const naam of FILMS) {
  test(`film ${naam}: de keuring slaagt, de tijden kloppen met de stem en het tijdenbestand is bij`, () => {
    const {f, o, m} = laad(naam); assert.deepEqual(keurFilm(m, o, {publicatie: false}).fouten, []);
    assert.deepEqual(JSON.parse(JSON.stringify(m)), lees(`${MAP}/${naam}-tijden.json`)); assert.equal((o as {kenmerk?: string}).kenmerk, stemkenmerk(lees(`${MAP}/${f.stem.bestand}.json`)));
    assert.ok(readFileSync(REGISTER, 'utf8').includes(`'explainer-${naam}'`));
  });
  test(`film ${naam}: zonder toestemming geen publicatie, en geen nieuwsbeeld in git`, () => {
    const {o, m} = laad(naam); const open = m.beelden.filter((b) => b.herkomst?.toestemming !== 'vrijgegeven');
    assert.equal(keurFilm(m, o, {publicatie: true}).fouten.length, open.length + (m.proef ? 1 : 0));
    if (open.length) assert.equal(spawnSync('node', ['scripts/atelier.ts', `explainer-${naam}`, '--publicatie']).status, 1);
    for (const b of m.beelden) assert.equal(execFileSync('git', ['ls-files', `public/beeld/atelier/prive/bron/${b.bestand}`], {encoding: 'utf8'}), '');
  });
  test(`film ${naam}: de keuring vindt een ontbrekende herkomst, een spreker buiten beeld en dubbel spreken`, () => {
    const {o, m} = laad(naam); const k = (x: Montage) => keurFilm(x, o, {publicatie: false}).fouten.join(' '); const kopie = () => structuredClone(m);
    if (m.beelden.length) { const a = kopie(); a.beelden[0].herkomst!.maker = ''; assert.match(k(a), /mist in de herkomst: maker/); }
    const c = kopie(); c.stem.zinnen[1].op = c.stem.zinnen[0].op + 0.1; assert.match(k(c), /begint voordat/);
    if (m.citaten?.length) { const b = kopie(); const q = b.citaten![0]; b.beelden = b.beelden.filter((x) => !(x.op <= q.op && x.tot > q.op)); assert.match(k(b), /staat de spreker niet/); }
    const d = kopie(); d.onthullingen = []; assert.match(k(d), /storyboard/);
  });
  test(`film ${naam}: de vraag komt op tijd en ORBIT zit in opening en outro`, () => {
    const {o, m} = laad(naam); assert.ok(meetFilm(m, o).vraagUit <= FILM.tempo.vraagBinnen); assert.equal(m.orbit, 0); assert.ok(m.orbitUit! > m.duur - 9 && m.orbitUit! < m.duur);
  });
}

test('honderd voorwerpen zijn er honderd, en het deel begint vooraan', () => {
  const v = {plek: [0, 0], kolommen: 10, rijen: 10, op: 0, rood: 1, deel: 17} as Telveld; const alle = new Set<number>(); for (let k = 0; k < 10; k++) for (let j = 0; j < 10; j++) alle.add(telNummer(v, k, j));
  assert.equal(alle.size, 100); assert.equal([...alle].filter((n) => n < v.deel).length, 17); assert.ok(telPlek(v, 0, 9)[2] > telPlek(v, 0, 0)[2]);
});

test('een bewegende grafiek toont in elk jaar de echte waarde', () => {
  const q = {begin: 2000, waarden: [3, 2, 1], hoog: 2, maat: 1, x: 0, z: 0, loop: [[0, 2000], [1, 2002]]} as never;
  assert.equal(reeksHoogte(q, 2000), 6); assert.equal(reeksHoogte(q, 2002), 2); assert.equal(reeksJaar(q, 0), 2000); assert.equal(reeksJaar(q, 9), 2002);
});

test('de flitscontrole keurt een knipperend beeld af en een rustig beeld goed', () => {
  const map = mkdtempSync(join(tmpdir(), 'flits-')); const maak = (n: string, filter: string) => { const p = join(map, n); execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=black:s=72x128:r=30:d=2`, '-vf', filter, '-pix_fmt', 'yuv420p', p]); return p; };
  const keur = (p: string) => spawnSync('python3', ['scripts/flitsen.py', p]).status;
  assert.equal(keur(maak('knipper.mp4', "geq=lum='if(lt(mod(N,6),3),235,16)':cb=128:cr=128")), 1); assert.equal(keur(maak('rustig.mp4', "geq=lum='60+N':cb=128:cr=128")), 0);
});

test('de vaste onderdelen gebruiken de huisstijl en noemen geen onderwerp', () => {
  for (const f of ['film.tsx', 'onderdelen.ts', 'tekst.tsx', 'licht.ts', 'studio.ts']) { const s = readFileSync(`src/atelier/b3/${f}`, 'utf8'); assert.doesNotMatch(s, /venezuela|maduro|caracas/i, f); assert.ok(!s.toUpperCase().includes(kleuren.rood), `${f} typt het rood zelf`); assert.doesNotMatch(s, /textShadow/, f); }
  for (const f of ['scripts/film.ts', 'src/atelier/anker.ts', 'src/atelier/filmkeuring.ts']) assert.doesNotMatch(readFileSync(f, 'utf8').replace(/\/\*\*[\s\S]*?\*\//g, ''), /venezuela|maduro/i, f);
});

test('het tempo van de explainer raakt het nieuws niet', () => {
  const nieuws = readFileSync('config/format.json', 'utf8'); for (const w of ['woordenPerMinuut', 'onthulling', 'vraagBinnen', 'B3']) assert.ok(!nieuws.includes(w), w);
  assert.equal(spawnSync('git', ['grep', '-lE', '(config|explainer|UITLEG)\\.film\\b|filmkeuring|raamwerkFilm|atelier/', '--', 'src', 'scripts', ':!src/atelier', ':!scripts/atelier*', ':!scripts/film.ts', ':!scripts/explainer.ts', ':!scripts/filmoplevering.py'], {encoding: 'utf8'}).stdout, '', 'het nieuws leest de richtlijnen van de film');
  assert.ok(existsSync('config/explainer.json') && (config.uitleg as {versie: number}[]).some((v) => v.versie === 101));
});
