/**
 * Rendert een aflevering waarvan de voice-over al is gemaakt.
 *
 *   node scripts/render.ts 2026-12-30-wereldweek-v3           (altijd in de stijl NOS)
 *   node scripts/render.ts 2026-12-30-wereldweek-v3 --beelden 1.0,3.4,5.8   (alleen stilstaande beelden)
 *   node scripts/render.ts 2026-12-30-wereldweek-v3 --van 10 --tot 21       (alleen een fragment)
 *   node scripts/render.ts 2026-12-30-wereldweek-v3 --publicatie            (stopt als een beeld niet is vrijgegeven)
 *   node scripts/render.ts 2026-12-30-wereldweek-v3 --beelden 5 --zones (toont waar de knoppen van de apps komen)
 *   node scripts/render.ts 2027-01-01-explainer-venezuela --tot 10 --opening merk --uit uitvoer/opening-merk (een explainer met de andere opening)
 *   node scripts/render.ts 2026-12-30-wereldweek-v4 --beelden 5 --diagnose (toont waarom de camera zo staat)
 */
import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {cpus, tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderFrames, renderStill, selectComposition} from '@remotion/renderer';
import {afleveringSchema, geobestanden, formatVan, isStandaard, zoekMoment, type Tijdlijn} from '../src/aflevering.ts';
import {formaatVan, keurDuur, meetFormaat} from '../src/format.ts';
import {isUitleg} from '../src/formaten.ts';
import {keurTijden, meetTijden} from '../src/tijdsbudget.ts';
import {toetsvragen} from './gesproken.ts';
import {controleerRitme} from '../src/ritme.ts';
import {kiesThema, uitvoernaam} from '../src/themas/namen.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import {controleerCamera} from '../src/camera/controle.ts';
import {controleerLabels} from '../src/themas/nos/labelcontrole.ts';
import {maatVan, sleutelVan} from './camerasleutel.ts';
import {keurKaart, leesAtlas, leesGeo} from './geocontrole.ts';
import {controleerCompositie} from '../src/visuals/kaartruimte.ts';
import {keurDocumenten, maakBeeldverslag, maakBronnenlijst, maakStoryboard} from './bronnenlijst.ts';
import {mengGeluid} from './geluid.ts';
import {maakSrt} from './srt.ts';
import {knipVoor} from '../src/ondertitels.ts';
import {bereidBeeldenVoor, inBeeld, keuzefouten, leesBeelden, verdrongen} from './voorbereiden.ts';

const {positionals, values} = parseArgs({
  allowPositionals: true,
  options: {beelden: {type: 'string'}, schaal: {type: 'string', default: '1'}, uit: {type: 'string'}, browsers: {type: 'string'}, van: {type: 'string'}, tot: {type: 'string'}, publicatie: {type: 'boolean', default: false}, theme: {type: 'string'}, episode: {type: 'string'}, zones: {type: 'boolean', default: false}, diagnose: {type: 'boolean', default: false}, opening: {type: 'string'}},
});
const naam = positionals[0] ?? values.episode;
if (!naam || !/^[\w-]+$/.test(naam)) throw new Error('Geef de naam van een aflevering, bijvoorbeeld proefshot-eindhoven.');
const aflevering = afleveringSchema.parse(JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8')));
if (values.opening) {
  // Alleen een explainer heeft twee openingen naast elkaar. Het afleveringsbestand verandert niet en een hele film volgt altijd dat bestand.
  if (!isUitleg(aflevering)) throw new Error('--opening hoort bij een explainer. De opening van The World This Week ligt vast.');
  if (!values.beelden && !values.tot) throw new Error('--opening is een proef van de opening. Geef ook --tot of --beelden mee, of leg de opening vast in "intro".');
  const keus = Object.keys((formaatVan(aflevering.formaat) as {openingen?: object}).openingen ?? {});
  if (!keus.includes(values.opening)) throw new Error(`Die opening bestaat niet. Kies uit ${keus.join(', ')}.`);
  aflevering.intro!.opening = values.opening as 'merk' | 'vraag';
}
const proef = aflevering.soort === 'proefshot';
const thema = kiesThema(values.theme, aflevering);
if (thema !== 'default' && aflevering.werkwijze !== 3) throw new Error(`Thema ${thema} hoort bij het verhaaltemplate. ${naam} heeft werkwijze ${aflevering.werkwijze} en kan alleen in default.`);
if (!existsSync(`public/werk/${naam}/tijdlijn.json`)) throw new Error(`De stem van ${naam} staat hier nog niet klaar. Draai eerst python scripts/spraak.py afleveringen/${naam}.json. Die zet de vastgelegde opname terug en verandert niets.`);
const tijdlijn = JSON.parse(readFileSync(`public/werk/${naam}/tijdlijn.json`, 'utf8')) as Tijdlijn;
if (values.zones && !values.beelden) throw new Error('--zones is een hulpmiddel bij het ontwerpen en werkt alleen samen met --beelden.');
if (values.diagnose && (!values.beelden || values.publicatie)) throw new Error('--diagnose is een technische weergave en werkt alleen samen met --beelden. De film zelf blijft schoon.');
if (aflevering.cameravoering && !aflevering.cameravoering.sleutel) throw new Error(`De camera is nog niet uitgerekend. Draai node scripts/camera.ts ${naam}.`);
const bestand = uitvoernaam(naam, thema);
const uit = values.uit ?? `uitvoer/${bestand}`;
mkdirSync(uit, {recursive: true});

if (values.publicatie && (aflevering.proefscene || aflevering.soort === 'demo')) throw new Error('Een proefscène of demo kan geen publicatieversie worden.');
if (isStandaard(aflevering) && tijdlijn.duur > formatVan(aflevering).duur) throw new Error(`De voice-over duurt ${tijdlijn.duur.toFixed(1)} s en mag hooguit ${formatVan(aflevering).duur} s duren. Schrap tekst en draai scripts/spraak.py opnieuw.`);
const keuze = keuzefouten(naam, aflevering);
if (keuze.length) throw new Error(`De nieuwskeuze is niet rond. ${keuze.join('. ')}.`);
const gesproken = (a: {scenes: {id: string; zinnen: {tekst: string}[]}[]}) => JSON.stringify(a.scenes.map((s) => [s.id, s.zinnen.map((z) => z.tekst)]));
if (gesproken(aflevering) !== gesproken(tijdlijn)) throw new Error('De tekst is veranderd sinds de voice-over. Draai eerst scripts/spraak.py opnieuw.');
// De film leest deze kopie, zodat een later gekozen beeld of uitsnede altijd meekomt.
if (values.opening) writeFileSync(`public/werk/${naam}/aflevering.json`, JSON.stringify({...JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8')), intro: aflevering.intro}));
else copyFileSync(`afleveringen/${naam}.json`, `public/werk/${naam}/aflevering.json`);
if (values.publicatie && isStandaard(aflevering)) {
  const opname = `opname/${naam}/tijdlijn.json`;
  if (!existsSync(opname) || JSON.stringify((JSON.parse(readFileSync(opname, 'utf8')) as Tijdlijn).scenes) !== JSON.stringify(tijdlijn.scenes)) throw new Error('Leg eerst deze stem vast met scripts/spraak.py --vast, zodat de editie later gelijk blijft.');
}
if (aflevering.werkwijze === 3) {
  const gaten = controleerRitme(aflevering, tijdlijn);
  for (const g of gaten) console.log(`RITME ${g}`);
  if (gaten.length && !values.beelden && isStandaard(aflevering)) throw new Error('Het beeld valt ergens stil. Los eerst de regels met RITME op.');
}
// Richtlijnen uit config/format.json. Het verhaal gaat voor, dus vanaf versie 5 stopt ook de duur de render niet.
for (const v of toetsvragen(naam, aflevering.formaat)) console.log(`LET OP ${v}`);
const overDuur = keurDuur(aflevering, tijdlijn.duur);
const overTijd = keurTijden(aflevering, meetTijden(aflevering, tijdlijn)).map((m) => m.tekst);
for (const regel of overTijd.length ? overTijd : overDuur) console.log(regel);
for (const m of meetFormaat(aflevering, tijdlijn)) if (!m.goed && !(overDuur.length && m.deel === 'Hele film')) console.log(`LET OP ${m.deel} duurt ${m.waarde.toFixed(1)} s, de richtlijn is ${m.min} tot ${m.max} s. Is dat bewust?`);
const beelden = bereidBeeldenVoor(naam, aflevering, values.publicatie);
if (aflevering.werkwijze === 3) {
  const fouten = controleerCompositie(aflevering, tijdlijn, VAKKEN[thema], beelden);
  for (const m of fouten) console.log(`COMPOSITIE ${m}`);
  if (fouten.length && !values.beelden && isStandaard(aflevering)) throw new Error('Een visual staat niet goed ten opzichte van de kaart. Los eerst de regels met COMPOSITIE op.');
  if (aflevering.cameravoering) {
    const [maten, vormen] = [maatVan(naam, aflevering), leesGeo(naam, aflevering)];
    if (sleutelVan(aflevering, tijdlijn, maten, vormen) !== aflevering.cameravoering.sleutel) {
      const m = `De tekst, de stem of een beeld is veranderd sinds de camera is uitgerekend. Draai node scripts/camera.ts ${naam} opnieuw.`;
      if (!values.beelden) throw new Error(m);
      console.log(`CAMERA ${m}`);
    }
    const {uitslag} = controleerCamera({a: aflevering, t: tijdlijn, atlas: leesAtlas(), geo: vormen, vak: VAKKEN[thema], beelden: maten});
    for (const m of uitslag.fouten) console.log(`CAMERA ${m}`);
    for (const m of uitslag.waarschuwingen) console.log(`LET OP ${m}`);
    for (const m of uitslag.suggesties) console.log(`SUGGESTIE ${m}`);
    const namen = controleerLabels(aflevering, tijdlijn, leesAtlas(), vormen, maten);
    for (const m of namen?.fouten ?? []) console.log(`LABEL ${m}`);
    for (const m of namen?.waarschuwingen ?? []) console.log(`LET OP ${m}`);
    if (namen?.fouten.length && !values.beelden) throw new Error('Een belangrijke naam of een cijfer krijgt geen plek. Los eerst de regels met LABEL op, zie docs/camera.md.');
    if (uitslag.fouten.length && !values.beelden) throw new Error('De camera laat het onderwerp niet goed zien. Los eerst de regels met CAMERA op, zie docs/camera.md.');
  }
  const kaart = keurKaart(naam, aflevering, tijdlijn, VAKKEN[thema], beelden);
  for (const m of kaart.fouten) console.log(`KAART ${m}`);
  for (const m of kaart.vragen) console.log(`LET OP ${m}`);
  if (kaart.fouten.length && !values.beelden && isStandaard(aflevering)) throw new Error('Een geo-effect klopt niet of is niet goed te zien. Los eerst de regels met KAART op.');
}
// Eén keer uitgerekend uit de woordtijden en frames van nu, zodat een verschoven beeld ook zijn geluid meeneemt.
const spoor = mengGeluid(naam, aflevering, tijdlijn, beelden);
const lijst = leesBeelden(naam, aflevering.basis);
// Een verwijzing naar een geschrapt woord komt zo vóór de render aan het licht en niet erna.
if (aflevering.regie && !values.beelden) maakStoryboard(aflevering, tijdlijn, lijst);
const weg = aflevering.werkwijze >= 2 ? verdrongen(aflevering, lijst, naam) : [];
for (const w of weg) console.log(`LET OP, voorkeursbeeld niet in beeld. ${w}`);
if (aflevering.werkwijze >= 2) writeFileSync(`${uit}/${bestand}-beeldverslag.md`, maakBeeldverslag(aflevering, tijdlijn, lijst, beelden, values.publicatie, weg));
// Een proefscène toont het laatste stukje van het vorige bericht mee, zodat de overgang te beoordelen is.
const proefnr = aflevering.scenes.findIndex((s) => s.id === aflevering.proefscene?.scene);
const vanS = values.van ? Number(values.van) : proefnr >= 0 ? Math.max(0, tijdlijn.scenes[proefnr].begin - aflevering.proefscene!.aanloop) : 0;
const totS = values.tot ? Number(values.tot) : proefnr >= 0 ? tijdlijn.scenes[proefnr].eind : Infinity;
const start = Date.now();
const seconden = () => ((Date.now() - start) / 1000).toFixed(0);
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
// De bundel is een kopie van heel public/. Zonder opruimen loopt de schijf vol.
process.on('exit', () => rmSync(serveUrl, {recursive: true, force: true}));
const chromiumOptions = {gl: 'swangle' as const};
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
// De browser meet elk frame mee waar alles echt staat. Beeld en film veranderen daar niet door.
const meet = !!aflevering.cameravoering && !values.beelden;
const metingen: Record<string, unknown[]> = {};
const inputProps = {naam, theme: thema, zones: values.zones, diagnose: values.diagnose, meting: meet, aflevering: null, tijdlijn: null, reeksen: {}, beelden: {}, geo: {}};
const browser = await openBrowser('chrome', {chromiumOptions, browserExecutable});
const composition = await selectComposition({serveUrl, id: proef ? 'ProefshotEindhoven' : 'Nieuwsaflevering', inputProps, puppeteerInstance: browser, chromiumOptions, browserExecutable, timeoutInMilliseconds: 90000});
console.log(`Bundel klaar na ${seconden()} s, thema ${thema}, ${composition.durationInFrames} frames`);

const beeld = async (t: number, beeldnaam: string) => {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps));
  await renderStill({serveUrl, composition, inputProps, frame, output: `${uit}/${beeldnaam}.png`, puppeteerInstance: browser, chromiumOptions, browserExecutable, scale: Number(values.schaal), timeoutInMilliseconds: 90000});
  console.log(`${beeldnaam}.png (${t.toFixed(2)} s) na ${seconden()} s`);
};

if (values.beelden) {
  const rij = values.beelden.split(',').map(Number);
  for (let i = 0; i < rij.length; i += 3) await Promise.all(rij.slice(i, i + 3).map((t) => beeld(t, `beeld-${t.toFixed(2).padStart(5, '0')}`)));
} else {
  if (proef) {
    const scene = tijdlijn.scenes[0];
    await Promise.all([
      beeld(1, 'controle-1-opening'),
      beeld(zoekMoment(scene, 'Nederland') + 0.35, 'controle-2-overgang-nederland'),
      beeld(zoekMoment(scene, 'Eindhoven') + 0.5, 'controle-3-aankomst-eindhoven'),
    ]);
  }
  // Alle tabbladen van één browser delen één grafisch proces. Meer browsers naast elkaar,
  // elk met een eigen stuk van de video, benut wel alle processorkernen.
  const eerste = Math.max(0, Math.round(vanS * composition.fps));
  const totaal = Math.min(composition.durationInFrames, Math.round(totS * composition.fps)) - eerste;
  if (totaal < 1) throw new Error('Het fragment is leeg.');
  const aantal = Math.min(totaal, Number(values.browsers) || Math.max(1, Math.min(4, cpus().length)));
  const frames = mkdtempSync(join(tmpdir(), 'frames-'));
  const cijfers = String(totaal - 1).length;
  let klaar = 0;
  await Promise.all(Array.from({length: aantal}, async (_, i) => {
    const eigen = i === 0 ? browser : await openBrowser('chrome', {chromiumOptions, browserExecutable});
    await renderFrames({
      serveUrl, composition, inputProps, puppeteerInstance: eigen, chromiumOptions, browserExecutable, timeoutInMilliseconds: 90000,
      frameRange: [eerste + Math.floor((i * totaal) / aantal), eerste + Math.floor(((i + 1) * totaal) / aantal) - 1],
      concurrency: 2, imageFormat: 'jpeg', jpegQuality: 92, scale: Number(values.schaal), muted: true, outputDir: null,
      onFrameBuffer: (buffer, frame) => writeFileSync(join(frames, `${String(frame - eerste).padStart(cijfers, '0')}.jpg`), buffer),
      onStart: () => undefined,
      onBrowserLog: ({text}) => {
        if (!text.startsWith('MEET ')) return;
        const [frame, rij] = JSON.parse(text.slice(5)) as [number, unknown[]];
        metingen[frame] = rij;
      },
      onFrameUpdate: () => {
        if (++klaar % 150 === 0) console.log(`${klaar} van ${totaal} frames na ${seconden()} s`);
      },
    });
    if (i > 0) await eigen.close({silent: true});
  }));
  const ontbreekt = totaal - readdirSync(frames).length;
  if (ontbreekt) throw new Error(`Er ontbreken ${ontbreekt} frames.`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(composition.fps), '-i', join(frames, `%0${cijfers}d.jpg`), ...(eerste ? ['-ss', String(eerste / composition.fps)] : []), '-i', `public/${spoor}`,
    '-map', '0:v', '-map', '1:a', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-ar', '48000',
    '-t', String(totaal / composition.fps), '-movflags', '+faststart', `${uit}/${bestand}.mp4`], {stdio: 'inherit'});
  rmSync(frames, {recursive: true});
  if (eerste || totS < Infinity) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(eerste / composition.fps), '-t', String(totaal / composition.fps), '-i', `public/${tijdlijn.audio}`, '-c:a', 'pcm_s16le', `${uit}/${bestand}-voice-over.wav`]);
  else copyFileSync(`public/${tijdlijn.audio}`, `${uit}/${bestand}-voice-over.wav`);
  if (!proef) {
    writeFileSync(`${uit}/${bestand}.srt`, maakSrt(tijdlijn, vanS, totS, knipVoor(aflevering.formaat, aflevering.taal, 2)));
    if (aflevering.regie) {
      const storyboard = maakStoryboard(aflevering, tijdlijn, lijst);
      writeFileSync(`${uit}/${bestand}-storyboard.md`, storyboard);
      // Alleen een hele film heeft alle beelden. Het beeldverslag staat er dan al.
      if (!eerste && totS === Infinity) for (const m of keurDocumenten(aflevering, tijdlijn, lijst, storyboard, readFileSync(`${uit}/${bestand}-beeldverslag.md`, 'utf8'))) console.log(`DOCUMENT ${m}`);
    }
    const ids = [...new Set(inBeeld(aflevering).flatMap(geobestanden))];
    const geobronnen = [...new Set(ids.map((id) => JSON.parse(readFileSync([naam, aflevering.basis].map((m) => `public/geo/${m}/${id}.json`).find((p) => existsSync(p))!, 'utf8')).bron as string))];
    writeFileSync(`${uit}/${bestand}-bronnen.md`, maakBronnenlijst({...aflevering, scenes: inBeeld(aflevering)}, lijst, beelden, geobronnen, thema, tijdlijn.stem));
  }
  const bewust = aflevering.scenes.flatMap((s) => s.visuals.flatMap((v) => (v.compositie ? [v.compositie, ...v.compositie.dan].flatMap((c) => ('magBedekken' in c ? c.magBedekken : [])) : [])));
  if (meet) writeFileSync(`${uit}/${bestand}-meting.json`, JSON.stringify({naam, van: eerste, tot: eerste + totaal, fps: composition.fps, bewust: [...new Set(bewust)], frames: metingen}));
  console.log(`Klaar na ${seconden()} s: ${uit}/${bestand}.mp4`);
}
await browser.close({silent: true});
