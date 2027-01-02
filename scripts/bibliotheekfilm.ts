/**
 * Rendert een demonstratie uit de grafische bibliotheek. Staat los van de afleveringen.
 *
 *   node scripts/bibliotheekfilm.ts --lijst                       (alle demonstraties)
 *   node scripts/bibliotheekfilm.ts kaart --beelden 0,2.5         (stilstaande beelden, tijd in seconden)
 *   node scripts/bibliotheekfilm.ts kaart --van 2 --tot 4         (een fragment)
 *   node scripts/bibliotheekfilm.ts kaart                         (de hele film)
 */
import {execFileSync} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {cpus, tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {bundle} from '@remotion/bundler';
import {getCompositions, openBrowser, renderFrames, renderStill} from '@remotion/renderer';

const {positionals, values: v} = parseArgs({allowPositionals: true, options: {lijst: {type: 'boolean', default: false}, beelden: {type: 'string'}, van: {type: 'string'}, tot: {type: 'string'}, schaal: {type: 'string', default: '1'}, uit: {type: 'string', default: 'uitvoer/bibliotheek'}, browsers: {type: 'string'}}});
mkdirSync(v.uit, {recursive: true});
const begin = Date.now();
const tijd = () => `${((Date.now() - begin) / 1000).toFixed(0)} s`;
// Alleen de kaart gaat mee in de bundel, niet heel public/.
const leeg = mkdtempSync(join(tmpdir(), 'bieb-public-'));
const serveUrl = await bundle({entryPoint: 'src/library/demos/index.tsx', publicDir: leeg});
process.on('exit', () => { for (const m of [serveUrl, leeg]) rmSync(m, {recursive: true, force: true}); });
mkdirSync(join(serveUrl, 'public/kaart'), {recursive: true});
cpSync('public/kaart/atlas.json', join(serveUrl, 'public/kaart/atlas.json'));
const basis = {chromiumOptions: {gl: 'swangle' as const}, browserExecutable: process.env.REMOTION_BROWSER ?? null, timeoutInMilliseconds: 120000};
const browser = await openBrowser('chrome', basis);
const alle = await getCompositions(serveUrl, {puppeteerInstance: browser, ...basis});
if (v.lijst || !positionals.length) {
  for (const c of alle) console.log(`${c.id.padEnd(18)} ${(c.durationInFrames / c.fps).toFixed(1).padStart(5)} s  ${c.width} x ${c.height}`);
  await browser.close({silent: true});
  process.exit(0);
}
const meld = ({text, type}: {text: string; type: string}) => { if (type === 'error') console.log(`BROWSER ${text}`); };
const aantal = (n: number) => Math.min(n, Number(v.browsers) || Math.min(4, cpus().length));
for (const id of positionals) {
  const composition = alle.find((c) => c.id === id);
  if (!composition) throw new Error(`Geen demonstratie "${id}". Kies uit ${alle.map((c) => c.id).join(', ')}.`);
  if (v.beelden || composition.durationInFrames === 1) {
    const rij = (v.beelden ?? '0').split(',').map(Number);
    let volgende = 0;
    await Promise.all(Array.from({length: aantal(rij.length)}, async (_, i) => {
      const eigen = i ? await openBrowser('chrome', basis) : browser;
      for (let n = volgende++; n < rij.length; n = volgende++) {
        const uit = composition.durationInFrames === 1 ? `${v.uit}/${id}.png` : `${v.uit}/${id}-${rij[n].toFixed(2).padStart(5, '0')}.png`;
        await renderStill({serveUrl, composition, frame: Math.min(composition.durationInFrames - 1, Math.round(rij[n] * composition.fps)), output: uit, puppeteerInstance: eigen, scale: Number(v.schaal), onBrowserLog: meld, ...basis});
        console.log(`${uit} na ${tijd()}`);
      }
      if (i) await eigen.close({silent: true});
    }));
    continue;
  }
  const eerste = Math.round(Number(v.van ?? 0) * composition.fps);
  const totaal = Math.min(composition.durationInFrames, Math.round(Number(v.tot ?? 1e6) * composition.fps)) - eerste;
  const n = aantal(totaal), map = mkdtempSync(join(tmpdir(), 'bieb-')), start = Date.now();
  // Korte blokken in een wachtrij, want een druk shot kost meer dan een rustig. Zo wacht er geen browser op een andere.
  const BLOK = 30; let klaar = 0, volgend = 0;
  await Promise.all(Array.from({length: n}, async (_, i) => {
    const eigen = i ? await openBrowser('chrome', basis) : browser;
    for (let b0 = volgend; b0 < totaal; b0 = volgend) { volgend = b0 + BLOK; await renderFrames({
      serveUrl, composition, inputProps: {}, puppeteerInstance: eigen, ...basis, concurrency: 1, imageFormat: 'jpeg', jpegQuality: 95, scale: Number(v.schaal), muted: true, outputDir: null,
      frameRange: [eerste + b0, eerste + Math.min(totaal, b0 + BLOK) - 1], onStart: () => undefined, onBrowserLog: meld,
      onFrameBuffer: (b, f) => writeFileSync(join(map, `${String(f - eerste).padStart(5, '0')}.jpg`), b),
      onFrameUpdate: () => { if (++klaar % 90 === 0) console.log(`${id}: ${klaar} van ${totaal} frames na ${tijd()}`); },
    }); }
    if (i) await eigen.close({silent: true});
  }));
  if (readdirSync(map).length !== totaal) throw new Error(`Er ontbreken frames in ${map}.`);
  const uit = `${v.uit}/${id}.mp4`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(composition.fps), '-i', join(map, '%05d.jpg'), '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', uit], {stdio: 'inherit'});
  rmSync(map, {recursive: true});
  console.log(`${uit}, ${totaal} frames in ${((Date.now() - start) / 1000).toFixed(0)} s, ${((Date.now() - start) / totaal).toFixed(0)} ms per frame met ${n} browsers`);
}
await browser.close({silent: true});
