/**
 * Rendert een aflevering waarvan de voice-over al is gemaakt.
 *
 *   node scripts/render.ts proefshot-eindhoven
 *   node scripts/render.ts 2026-12-29 --beelden 1.0,3.4,5.8   (alleen stilstaande beelden)
 */
import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {cpus, tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderFrames, renderStill, selectComposition} from '@remotion/renderer';
import {afleveringSchema, zoekMoment, type Tijdlijn} from '../src/aflevering.ts';
import {maakBronnenlijst, maakStoryboard} from './bronnenlijst.ts';
import {maakSrt} from './srt.ts';
import {bereidBeeldenVoor, leesBeelden} from './voorbereiden.ts';

const {positionals, values} = parseArgs({
  allowPositionals: true,
  options: {beelden: {type: 'string'}, schaal: {type: 'string', default: '1'}, uit: {type: 'string'}, browsers: {type: 'string'}},
});
const naam = positionals[0];
if (!naam || !/^[\w-]+$/.test(naam)) throw new Error('Geef de naam van een aflevering, bijvoorbeeld proefshot-eindhoven.');
const aflevering = afleveringSchema.parse(JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8')));
const tijdlijn = JSON.parse(readFileSync(`public/werk/${naam}/tijdlijn.json`, 'utf8')) as Tijdlijn;
const proef = aflevering.soort === 'proefshot';
const uit = values.uit ?? `uitvoer/${naam}`;
mkdirSync(uit, {recursive: true});

bereidBeeldenVoor(naam, aflevering);
const start = Date.now();
const seconden = () => ((Date.now() - start) / 1000).toFixed(0);
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const chromiumOptions = {gl: 'swangle' as const};
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const inputProps = {naam, aflevering: null, tijdlijn: null, reeksen: {}, beelden: {}, geo: {}};
const browser = await openBrowser('chrome', {chromiumOptions, browserExecutable});
const composition = await selectComposition({serveUrl, id: proef ? 'ProefshotEindhoven' : 'Nieuwsaflevering', inputProps, puppeteerInstance: browser, chromiumOptions, browserExecutable, timeoutInMilliseconds: 90000});
console.log(`Bundel klaar na ${seconden()} s, ${composition.durationInFrames} frames`);

const beeld = async (t: number, bestand: string) => {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps));
  await renderStill({serveUrl, composition, inputProps, frame, output: `${uit}/${bestand}.png`, puppeteerInstance: browser, chromiumOptions, browserExecutable, scale: Number(values.schaal), timeoutInMilliseconds: 90000});
  console.log(`${bestand}.png (${t.toFixed(2)} s) na ${seconden()} s`);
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
  const totaal = composition.durationInFrames;
  const aantal = Math.min(totaal, Number(values.browsers) || Math.max(1, Math.min(4, cpus().length)));
  const beelden = mkdtempSync(join(tmpdir(), 'frames-'));
  const cijfers = String(totaal - 1).length;
  let klaar = 0;
  await Promise.all(Array.from({length: aantal}, async (_, i) => {
    const eigen = i === 0 ? browser : await openBrowser('chrome', {chromiumOptions, browserExecutable});
    await renderFrames({
      serveUrl, composition, inputProps, puppeteerInstance: eigen, chromiumOptions, browserExecutable, timeoutInMilliseconds: 90000,
      frameRange: [Math.floor((i * totaal) / aantal), Math.floor(((i + 1) * totaal) / aantal) - 1],
      concurrency: 2, imageFormat: 'jpeg', jpegQuality: 92, scale: Number(values.schaal), muted: true, outputDir: null,
      onFrameBuffer: (buffer, frame) => writeFileSync(join(beelden, `${String(frame).padStart(cijfers, '0')}.jpg`), buffer),
      onStart: () => undefined,
      onFrameUpdate: () => {
        if (++klaar % 150 === 0) console.log(`${klaar} van ${totaal} frames na ${seconden()} s`);
      },
    });
    if (i > 0) await eigen.close({silent: true});
  }));
  const ontbreekt = totaal - readdirSync(beelden).length;
  if (ontbreekt) throw new Error(`Er ontbreken ${ontbreekt} frames.`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(composition.fps), '-i', join(beelden, `%0${cijfers}d.jpg`), '-i', `public/${tijdlijn.audio}`,
    '-map', '0:v', '-map', '1:a', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-ar', '48000',
    '-t', String(totaal / composition.fps), '-movflags', '+faststart', `${uit}/${naam}.mp4`], {stdio: 'inherit'});
  rmSync(beelden, {recursive: true});
  copyFileSync(`public/${tijdlijn.audio}`, `${uit}/${naam}-voice-over.wav`);
  if (!proef) {
    writeFileSync(`${uit}/${naam}.srt`, maakSrt(tijdlijn));
    if (aflevering.regie) writeFileSync(`${uit}/${naam}-storyboard.md`, maakStoryboard(aflevering, tijdlijn));
    const ids = [...new Set(aflevering.scenes.flatMap((s) => s.objecten.flatMap((o) => ('data' in o ? [o.data] : []))))];
    const geobronnen = [...new Set(ids.map((id) => JSON.parse(readFileSync(`public/geo/${naam}/${id}.json`, 'utf8')).bron as string))];
    writeFileSync(`${uit}/${naam}-bronnen.md`, maakBronnenlijst(aflevering, leesBeelden(naam), JSON.parse(readFileSync(`public/werk/${naam}/beeld.json`, 'utf8')), geobronnen));
  }
  console.log(`Klaar na ${seconden()} s: ${uit}/${naam}.mp4`);
}
await browser.close({silent: true});
