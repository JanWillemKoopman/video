/**
 * Rendert een zelfstandige scène uit src/atelier, los van de nieuwsafleveringen.
 *
 *   node scripts/atelier.ts ProefB --beelden 1,4.5,9        (stilstaande beelden)
 *   node scripts/atelier.ts ProefB --van 4 --tot 7          (een fragment)
 *   node scripts/atelier.ts ProefB                          (de hele scène)
 */
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {cpus, tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderFrames, renderStill, selectComposition} from '@remotion/renderer';

const {positionals: [id], values: v} = parseArgs({allowPositionals: true, options: {beelden: {type: 'string'}, van: {type: 'string'}, tot: {type: 'string'}, schaal: {type: 'string', default: '1'}, uit: {type: 'string'}, browsers: {type: 'string'}, geluid: {type: 'string'}}});
if (!id) throw new Error('Geef de naam van een scène, bijvoorbeeld ProefB.');
const uit = v.uit ?? `uitvoer/atelier/${id}`;
mkdirSync(uit, {recursive: true});
const begin = Date.now();
const tijd = () => `${((Date.now() - begin) / 1000).toFixed(0)} s`;
const serveUrl = await bundle({entryPoint: 'src/atelier/index.tsx'});
process.on('exit', () => rmSync(serveUrl, {recursive: true, force: true}));
const basis = {chromiumOptions: {gl: 'swangle' as const}, browserExecutable: process.env.REMOTION_BROWSER ?? null, timeoutInMilliseconds: 120000};
const browser = await openBrowser('chrome', basis);
const composition = await selectComposition({serveUrl, id, inputProps: {}, puppeteerInstance: browser, ...basis});
console.log(`Bundel klaar na ${tijd()}, ${composition.durationInFrames} frames`);
const meld = ({text, type}: {text: string; type: string}) => { if (type === 'error') console.log(`BROWSER ${text}`); };
if (v.beelden) {
  const rij = v.beelden.split(',').map(Number); let volgende = 0;
  await Promise.all(Array.from({length: Math.min(rij.length, Number(v.browsers) || 3)}, async (_, i) => {
    const eigen = i ? await openBrowser('chrome', basis) : browser;
    while (volgende < rij.length) {
      const t = rij[volgende++];
      await renderStill({serveUrl, composition, frame: Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps)), output: `${uit}/beeld-${t.toFixed(2).padStart(5, '0')}.png`, puppeteerInstance: eigen, scale: Number(v.schaal), onBrowserLog: meld, ...basis});
      console.log(`beeld ${t} na ${tijd()}`);
    }
    if (i) await eigen.close({silent: true});
  }));
} else {
  const eerste = Math.round(Number(v.van ?? 0) * composition.fps);
  const totaal = Math.min(composition.durationInFrames, Math.round(Number(v.tot ?? 1e6) * composition.fps)) - eerste;
  const aantal = Math.min(totaal, Number(v.browsers) || Math.min(4, cpus().length));
  const map = mkdtempSync(join(tmpdir(), 'frames-'));
  let klaar = 0;
  await Promise.all(Array.from({length: aantal}, async (_, i) => {
    const eigen = i ? await openBrowser('chrome', basis) : browser;
    await renderFrames({
      serveUrl, composition, inputProps: {}, puppeteerInstance: eigen, ...basis, concurrency: 1, imageFormat: 'jpeg', jpegQuality: 94, scale: Number(v.schaal), muted: true, outputDir: null,
      frameRange: [eerste + Math.floor((i * totaal) / aantal), eerste + Math.floor(((i + 1) * totaal) / aantal) - 1], onStart: () => undefined, onBrowserLog: meld,
      onFrameBuffer: (b, f) => writeFileSync(join(map, `${String(f - eerste).padStart(5, '0')}.jpg`), b),
      onFrameUpdate: () => { if (++klaar % 60 === 0) console.log(`${klaar} van ${totaal} frames na ${tijd()}`); },
    });
    if (i) await eigen.close({silent: true});
  }));
  if (readdirSync(map).length !== totaal) throw new Error(`Er ontbreken frames in ${map}.`);
  const spoor = v.geluid ?? `public/atelier/geluid/${id}.wav`;
  const metGeluid = existsSync(spoor);
  if (!metGeluid) console.log(`LET OP geen geluid, ${spoor} ontbreekt`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(composition.fps), '-i', join(map, '%05d.jpg'), ...(metGeluid ? ['-ss', String(eerste / composition.fps), '-i', spoor, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2'] : []),
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-t', String(totaal / composition.fps), '-movflags', '+faststart', `${uit}/${id}.mp4`], {stdio: 'inherit'});
  rmSync(map, {recursive: true});
  console.log(`Klaar na ${tijd()}: ${uit}/${id}.mp4`);
}
await browser.close({silent: true});
