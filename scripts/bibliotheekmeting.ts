/**
 * Meet wat de voorwerpen kosten bij het renderen: tijd per frame, tekenopdrachten, driehoeken en geheugen, naast dezelfde scène zonder
 * voorwerpen. Eén browser, 1080 bij 1920. Draai dit alleen op een verder rustige machine.
 *
 *   node scripts/bibliotheekmeting.ts             (kaart en 3D)
 *   node scripts/bibliotheekmeting.ts kaart
 *   node scripts/bibliotheekmeting.ts oil-tanker   (elk deel van de naam van een scène)
 */
import {execSync} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, rmSync} from 'node:fs';
import {cpus, tmpdir, totalmem} from 'node:os';
import {join} from 'node:path';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderFrames, selectComposition} from '@remotion/renderer';
import {VIJF} from '../src/library/demos/objecten.ts';

const wat = process.argv[2], LENGTE = {kaart: 16, '3d': 8}, WARM = {kaart: 4, '3d': 2};
const leeg = mkdtempSync(join(tmpdir(), 'bieb-public-')), serveUrl = await bundle({entryPoint: 'src/library/demos/index.tsx', publicDir: leeg});
process.on('exit', () => { for (const m of [serveUrl, leeg]) rmSync(m, {recursive: true, force: true}); });
mkdirSync(join(serveUrl, 'public/kaart'), {recursive: true}); cpSync('public/kaart/atlas.json', join(serveUrl, 'public/kaart/atlas.json'));
const basis = {chromiumOptions: {gl: 'swangle' as const}, browserExecutable: process.env.REMOTION_BROWSER ?? null, timeoutInMilliseconds: 120000};
type Geval = {naam: string; wijze: 'kaart' | '3d'; aantal: number; id?: string; schaduw?: number};
const alle: Geval[] = [
  ...[0, 1, 5, 10, 25, 50].map((aantal): Geval => ({naam: `kaart, ${aantal}`, wijze: 'kaart', aantal})),
  ...[1024, 2048].map((schaduw): Geval => ({naam: `3D, oil-tanker, schaduwkaart ${schaduw}`, wijze: '3d', aantal: 1, id: 'oil-tanker', schaduw})),
  {naam: '3D, leeg', wijze: '3d', aantal: 0}, ...VIJF.map((v): Geval => ({naam: `3D, ${v.id}`, wijze: '3d', aantal: 1, id: v.id})), ...[5, 10].map((aantal): Geval => ({naam: `3D, ${aantal} door elkaar`, wijze: '3d', aantal})),
];
const gevallen = alle.filter((g) => !wat || g.wijze === wat || g.naam.includes(wat));
/** Het werkgeheugen van alle processen van deze browser. */
const geheugen = () => Number(execSync("ps -eo rss,args | grep chrome-headless-shell | grep -v grep | awk '{s+=$1} END {print s/1024}'").toString());
console.log(`${cpus().length} kernen ${cpus()[0].model.trim()}, ${(totalmem() / 2 ** 30).toFixed(0)} GB, zonder grafische kaart, 1080 x 1920, 12 frames per geval op de kaart en 6 in 3D, 1 browser\n`);
console.log(`| Scène | Ms per frame (mediaan) | S per seconde video | Tekenopdrachten | Driehoeken getekend | Geheugen browser |\n| --- | --- | --- | --- | --- | --- |`);
for (const g of gevallen) {
  const FRAMES = LENGTE[g.wijze], warm = WARM[g.wijze];
  const browser = await openBrowser('chrome', basis), inputProps = {wijze: g.wijze, aantal: g.aantal, id: g.id, schaduw: g.schaduw};
  const composition = await selectComposition({serveUrl, id: 'belasting', inputProps, puppeteerInstance: browser, ...basis});
  let info: Record<string, number> = {}, vorig = 0, top = 0; const tijd: number[] = [];
  await renderFrames({serveUrl, composition, inputProps, puppeteerInstance: browser, ...basis, concurrency: 1, imageFormat: 'jpeg', jpegQuality: 95, muted: true, outputDir: null, frameRange: [0, FRAMES - 1], onStart: () => undefined, onFrameBuffer: () => undefined,
    onBrowserLog: ({text}) => { if (text.startsWith('METING ')) info = JSON.parse(text.slice(7)); },
    onFrameUpdate: (n) => { const nu = performance.now(); if (n > warm) tijd.push(nu - vorig); vorig = nu; if (n === FRAMES) top = geheugen(); }});
  const m = tijd.toSorted((a, b) => a - b)[Math.floor(tijd.length / 2)];
  console.log(`| ${g.naam} | ${m.toFixed(0)} | ${((m * 30) / 1000).toFixed(1)} | ${info.tekenopdrachten ?? ''} | ${info.driehoeken?.toLocaleString('nl-NL') ?? ''} | ${top.toFixed(0)} MB |`);
  await browser.close({silent: true});
}
