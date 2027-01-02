/** Bewaakt dat The World This Week en The World Explained naast elkaar blijven werken, zonder dat het ene format het andere ongemerkt verandert. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {raamwerkFilm} from '../scripts/explainer.ts';
import {raamwerk} from '../scripts/nieuw.ts';
import {BRANDING} from '../src/branding.ts';
import {FILM} from '../src/atelier/filmkeuring.ts';
import {HUIDIG} from '../src/format.ts';
import {legFormatVast} from '../src/formatkeuze.ts';
import {UITLEG_VANAF} from '../src/formaten.ts';
import {kaart, kleuren, letter, maten, zone} from '../src/themas/nos/tokens.ts';

const lees = (p: string) => readFileSync(p, 'utf8');
/** Uit de tekst van het register, want Node laadt geen .tsx. */
const FILMS = [...lees('src/atelier/films/register.ts').matchAll(/id: '([\w-]+)', component/g)].map((m) => ({id: m[1]}));
/** Alle bestanden in de werkmap onder een map, zonder git, zodat ook een nieuw bestand meetelt. */
const bestanden = (map: string): string[] => readdirSync(map, {withFileTypes: true}).flatMap((d) => (d.isDirectory() ? bestanden(`${map}/${d.name}`) : [`${map}/${d.name}`]));
/** Wat een ingang samen met alles wat hij importeert in de bundel zet. */
const bundel = (ingang: string, gezien = new Set<string>()): Set<string> => {
  if (gezien.has(ingang) || !/\.tsx?$/.test(ingang)) return gezien;
  gezien.add(ingang);
  for (const [, pad] of lees(ingang).matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) {
    if (pad.startsWith('.')) bundel(new URL(pad, `file:///${ingang}`).pathname.slice(1), gezien); else gezien.add(pad);
  }
  return gezien;
};

/**
 * De merkwaarden die beide formats delen. Verandert er hier een, dan verandert elke nieuwe film van The World This Week én The World Explained.
 * Dat mag alleen bewust: vergelijk beelden van beide formats, vraag de gebruiker om akkoord en pas dan deze lijst aan.
 */
test('een gedeelde merkwaarde verandert nooit ongemerkt', () => {
  assert.deepEqual(kleuren, {
    achtergrond: '#F7F8F9', wit: '#FFFFFF', vlak: '#ECEFF1', lijn: '#C7CDD2', tekst: '#181A1D', tekst2: '#52606B', donker: '#293036',
    rood: '#DF0019', donkerrood: '#B00014', zachtrood: '#FFDADD', blauw: '#245673', lichtblauw: '#DCEAF3', groen: '#1B7F4F', context: '#B9C3CC',
  });
  assert.deepEqual(letter, {familie: '"Inter Variable", sans-serif', kop: 750, sterk: 650, gewoon: 500, spatie: '-0.022em'});
  assert.deepEqual(zone, {boven: 150, onder: 320, links: 64, rechts: 150});
  assert.deepEqual([maten.ondertitel, kaart.water, kaart.diep, kaart.land, kaart.kust, kaart.hoofd.vlak, kaart.tweede.vlak], [56, '#A8CBE4', '#97BEDC', '#FBFAF8', '#7FA9C9', '#F2766D', '#7391AB']);
});

test('de bundel van het nieuws bevat niets van de explainerfilms en geen three.js', () => {
  const nieuws = [...bundel('src/index.ts')];
  assert.ok(nieuws.length > 40);
  assert.deepEqual(nieuws.filter((p) => p.startsWith('src/atelier') || /^three(\/|$)/.test(p)), []);
  const explainer = [...bundel('src/atelier/index.tsx')];
  assert.ok(explainer.includes('src/themas/nos/tokens.ts') && explainer.includes('three'), 'de explainer leest het gedeelde merk');
});

test('buiten zijn eigen code leest niets van het nieuws de films of de filminstellingen', () => {
  const eigen = /^scripts\/(atelier|film|explainer|flitsen)|^src\/atelier\//;
  for (const p of [...bestanden('src'), ...bestanden('scripts')].filter((x) => /\.(tsx?|py)$/.test(x) && !eigen.test(x))) assert.doesNotMatch(lees(p), /atelier\/|filmkeuring|raamwerkFilm/, p);
});

test('beide formats klinken als hetzelfde merk met dezelfde vaste stemmen', () => {
  const nieuws = raamwerk('2031-01-08');
  const film = JSON.parse(Object.entries(raamwerkFilm('proef', {vraag: 'How does a tide work?', opdracht: 'Maak een explainer over eb en vloed'}, legFormatVast('explainer', 'Maak een explainer over eb en vloed'))).find(([p]) => p.includes('/stem-'))![1]);
  assert.equal((nieuws.stem as {stem: string}).stem, 'am_fenrir');
  assert.deepEqual(film.stem, FILM.stem.man);
  assert.equal((nieuws as {audiobranding?: string}).audiobranding, 'orbit-1'); assert.equal(BRANDING.actief, 'orbit-1');
  // De klanken zijn goedgekeurd. Een nieuw geluid is een nieuwe versie en nooit een ander bestand onder dezelfde naam.
  const som = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
  const klanken = [...JSON.stringify(BRANDING.versies['orbit-1']).matchAll(/"(?:pad|bestand)":"([^"]+)"[^{}]*?"sha256":"([0-9a-f]{64})"/g)];
  assert.ok(klanken.length >= 2); for (const [, pad, sha] of klanken) assert.equal(som(`public/${pad}`), sha, pad);
});

test('de volgorde van producties maakt niet uit', () => {
  const nieuws = () => JSON.stringify(raamwerk('2031-01-08', HUIDIG, undefined, 'Maak een nieuwe aflevering van The World This Week.'));
  const wens = {vraag: 'How does a nuclear plant work?', opdracht: 'Maak een aflevering van The World Explained over hoe een kerncentrale werkt.'};
  const uitleg = () => JSON.stringify(raamwerkFilm('kerncentrale', wens, legFormatVast('explainer', wens.opdracht)));
  const [n1, e1] = [nieuws(), uitleg()]; const [e2, n2] = [uitleg(), nieuws()];
  assert.equal(n1, n2); assert.equal(e1, e2);
  assert.doesNotMatch(n1, /Explained|B3|hoofdstuk/); assert.doesNotMatch(e1, /This Week|nieuwe-aflevering|ranglijst/);
  // Ze schrijven nooit in elkaars bestanden.
  assert.ok(Object.keys(raamwerkFilm('kerncentrale', wens, legFormatVast('explainer', wens.opdracht))).every((p) => !p.startsWith('afleveringen/')));
});

test('namen botsen niet tussen de formats', () => {
  const afleveringen = new Set(readdirSync('afleveringen').map((f) => f.replace('.json', '')));
  for (const f of FILMS) { assert.ok(!afleveringen.has(f.id), f.id); assert.match(f.id, /^explainer-/); }
  assert.equal(new Set(FILMS.map((f) => f.id)).size, FILMS.length, 'elke film staat één keer in het register');
  const ids = [...lees('src/Root.tsx').matchAll(/id="([\w-]+)"/g), ...lees('src/atelier/index.tsx').matchAll(/id="([\w-]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'een compositie heeft een eigen naam');
});

test('de nieuwste nieuwsaflevering is nooit een explainer', () => {
  // De render op GitHub en de skill zoeken op soort. Versie 101 heeft ook soort nieuws, dus beide moeten het format meewegen.
  for (const p of ['.github/workflows/video.yml', '.claude/skills/nieuwe-aflevering/SKILL.md']) {
    const regels = lees(p).split('\n').filter((l) => l.includes('.soort == "nieuws"'));
    assert.ok(regels.length, p);
    for (const l of regels) assert.match(l, new RegExp(`\\(\\.formaat // 0\\) < ${UITLEG_VANAF}`), p);
  }
});

test('beide formats weigeren publicatie zolang er iets openstaat', () => {
  const film = FILMS.at(-1)!.id;
  const r = spawnSync(process.execPath, ['scripts/atelier.ts', film, '--publicatie'], {encoding: 'utf8'});
  assert.notEqual(r.status, 0); assert.match(r.stdout + r.stderr, /Geen publicatieversie/);
  const open = JSON.parse(lees('public/beeld/2027-01-01-wereldweek-mvp6-3/beeld.json')) as Record<string, {toestemming?: {status: string}}>;
  assert.ok(Object.values(open).some((b) => b.toestemming?.status !== 'verleend'));
  assert.ok(existsSync('scripts/voorbereiden.ts') && /publicatie/.test(lees('scripts/render.ts')));
});

test('er staat geen conflictmarkering in de repository', () => {
  const r = spawnSync('git', ['grep', '-lE', '^(<{7} |>{7} |\\|{7} )'], {encoding: 'utf8'});
  assert.equal(r.stdout, '');
});

test('beide skills installeren alle pakketten die hun scripts nodig hebben', () => {
  const lijsten = readdirSync('.').filter((f) => /^requirements.*\.txt$/.test(f));
  for (const s of ['nieuwe-aflevering', 'nieuwe-explainer']) for (const l of lijsten) assert.ok(lees(`.claude/skills/${s}/SKILL.md`).includes(`-r ${l}`), `${s} mist ${l}`);
});
