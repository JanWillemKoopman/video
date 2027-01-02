/**
 * Rendert een zelfstandige scène uit src/atelier, los van de nieuwsafleveringen.
 *
 *   node scripts/atelier.ts ProefB --beelden 1,4.5,9        (stilstaande beelden)
 *   node scripts/atelier.ts ProefB --van 4 --tot 7          (een fragment)
 *   node scripts/atelier.ts ProefB                          (de hele scène)
 *   node scripts/atelier.ts explainer-venezuela --schaal .333 --schaal3d .333 --schaduw .25    (snelle voorvertoning)
 *   node scripts/atelier.ts explainer-venezuela --frames <map> --opnieuw 58-62,90-91           (alleen die passages opnieuw)
 *   node scripts/atelier.ts explainer-venezuela --publicatie                                   (weigert tot alles is vrijgegeven, en laat dan CONCEPT weg)
 */
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {cpus, tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderFrames, renderStill, selectComposition} from '@remotion/renderer';

const {positionals: [id], values: v} = parseArgs({allowPositionals: true, options: {beelden: {type: 'string'}, van: {type: 'string'}, tot: {type: 'string'}, schaal: {type: 'string', default: '1'}, uit: {type: 'string'}, browsers: {type: 'string'}, geluid: {type: 'string'}, schaal3d: {type: 'string', default: '1'}, schaduw: {type: 'string'}, frames: {type: 'string'}, opnieuw: {type: 'string'}, publicatie: {type: 'boolean'}}});
if (!id) throw new Error('Geef de naam van een scène, bijvoorbeeld ProefB.');
if (v.publicatie) {
  if (!id.startsWith('explainer-')) throw new Error('Alleen een film is te publiceren, een proefscène niet.');
  const r = spawnSync('node', ['scripts/ateliertijden.ts', id.slice(10), '--publicatie'], {stdio: 'inherit'}); if (r.status !== 0) { console.error('Geen publicatieversie: eerst moet alles hierboven geregeld zijn.'); process.exit(1); }
}
const uit = v.uit ?? `uitvoer/atelier/${id}`;
mkdirSync(uit, {recursive: true});
const begin = Date.now();
const inputProps = {schaal3d: Number(v.schaal3d), schaduw: Number(v.schaduw ?? (id?.startsWith('explainer-') ? 0.5 : 1)), ...(v.publicatie ? {publicatie: true} : {})};
const tijd = () => `${((Date.now() - begin) / 1000).toFixed(0)} s`;
const serveUrl = await bundle({entryPoint: 'src/atelier/index.tsx'});
process.on('exit', () => rmSync(serveUrl, {recursive: true, force: true}));
const basis = {chromiumOptions: {gl: 'swangle' as const}, browserExecutable: process.env.REMOTION_BROWSER ?? null, timeoutInMilliseconds: 120000};
const browser = await openBrowser('chrome', basis);
const composition = await selectComposition({serveUrl, id, inputProps, puppeteerInstance: browser, ...basis});
console.log(`Bundel klaar na ${tijd()}, ${composition.durationInFrames} frames`);
const meld = ({text, type}: {text: string; type: string}) => { if (type === 'error') console.log(`BROWSER ${text}`); };
if (v.beelden) {
  const rij = v.beelden.split(',').map(Number); let volgende = 0;
  await Promise.all(Array.from({length: Math.min(rij.length, Number(v.browsers) || 3)}, async (_, i) => {
    const eigen = i ? await openBrowser('chrome', basis) : browser;
    while (volgende < rij.length) {
      const t = rij[volgende++];
      await renderStill({serveUrl, composition, inputProps, frame: Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps)), output: `${uit}/beeld-${t.toFixed(2).padStart(5, '0')}.png`, puppeteerInstance: eigen, scale: Number(v.schaal), onBrowserLog: meld, ...basis});
      console.log(`beeld ${t} na ${tijd()}`);
    }
    if (i) await eigen.close({silent: true});
  }));
} else {
  const eerste = Math.round(Number(v.van ?? 0) * composition.fps);
  const totaal = Math.min(composition.durationInFrames, Math.round(Number(v.tot ?? 1e6) * composition.fps)) - eerste;
  const aantal = Math.min(totaal, Number(v.browsers) || Math.min(4, cpus().length));
  // Met --frames blijven de beelden staan. Een volgende keer worden alleen de ontbrekende gemaakt, plus de passages achter --opnieuw.
  const map = v.frames ?? mkdtempSync(join(tmpdir(), 'frames-')); mkdirSync(map, {recursive: true});
  const naamVan = (f: number) => join(map, `${String(f).padStart(5, '0')}.jpg`);
  for (const stuk of (v.opnieuw ?? '').split(',').filter(Boolean)) { const [a, b] = stuk.split('-').map((x) => Math.round(Number(x) * composition.fps)); for (let f = a; f < b; f++) rmSync(naamVan(f), {force: true}); }
  // Korte blokken in een wachtrij: 3D kost veel meer dan nieuwsbeeld, dus gelijke vierdelen zouden browsers laten wachten.
  const BLOK = 60; const blokken: [number, number][] = [];
  for (let f = eerste; f < eerste + totaal; f++) { if (existsSync(naamVan(f))) continue; const l = blokken.at(-1); if (l && l[1] === f - 1 && f - l[0] < BLOK) l[1] = f; else blokken.push([f, f]); }
  const nodig = blokken.reduce((n, [a, b]) => n + b - a + 1, 0); if (nodig < totaal) console.log(`${nodig} van ${totaal} frames te maken, de rest stond er al`);
  let klaar = 0; const perBlok: string[] = [];
  await Promise.all(Array.from({length: aantal}, async (_, i) => {
    const eigen = i ? await openBrowser('chrome', basis) : browser;
    for (let blok = blokken.shift(); blok; blok = blokken.shift()) {
      const start = Date.now();
      await renderFrames({
        serveUrl, composition, inputProps, puppeteerInstance: eigen, ...basis, concurrency: 1, imageFormat: 'jpeg', jpegQuality: 94, scale: Number(v.schaal), muted: true, outputDir: null,
        frameRange: blok, onStart: () => undefined, onBrowserLog: meld,
        onFrameBuffer: (b, f) => writeFileSync(naamVan(f), b),
        onFrameUpdate: () => { if (++klaar % 120 === 0) console.log(`${klaar} van ${nodig} frames na ${tijd()}`); },
      });
      perBlok.push(`${(blok[0] / composition.fps).toFixed(1)} ${((Date.now() - start) / 1000).toFixed(1)}`);
    }
    if (i) await eigen.close({silent: true});
  }));
  if (v.frames) writeFileSync(join(uit, 'rekentijd.txt'), perBlok.sort((a, b) => parseFloat(a) - parseFloat(b)).join('\n'));
  for (let f = eerste; f < eerste + totaal; f++) if (!existsSync(naamVan(f))) throw new Error(`Frame ${f} ontbreekt in ${map}.`);
  const spoor = v.geluid ?? `public/atelier/geluid/${id}.wav`;
  const metGeluid = existsSync(spoor);
  if (!metGeluid) console.log(`LET OP geen geluid, ${spoor} ontbreekt`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(composition.fps), '-start_number', String(eerste), '-i', join(map, '%05d.jpg'), ...(metGeluid ? ['-ss', String(eerste / composition.fps), '-i', spoor, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2'] : []),
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-t', String(totaal / composition.fps), '-movflags', '+faststart', `${uit}/${id}.mp4`], {stdio: 'inherit'});
  if (!v.frames) rmSync(map, {recursive: true});
  console.log(`Klaar na ${tijd()}: ${uit}/${id}.mp4`);
}
await browser.close({silent: true});
