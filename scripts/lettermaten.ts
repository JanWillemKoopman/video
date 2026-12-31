/**
 * Meet hoe breed elke letter van Inter echt is en legt dat vast in src/lettermaten.json. Zo weten de camera, de plaatsing van
 * namen en de controle ook zonder browser precies hoeveel ruimte een tekst inneemt. Alleen opnieuw draaien bij een ander lettertype.
 *
 *   REMOTION_BROWSER=... node scripts/lettermaten.ts
 */
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const DIKTES = [500, 650, 700, 750];
const bereik = (a: number, b: number) => Array.from({length: b - a + 1}, (_, i) => String.fromCharCode(a + i));
const LETTERS = [...bereik(32, 126), ...bereik(160, 383), ...'ȘșȚțẞ–—‘’“”•…€−×'].filter((c) => c !== '\u00ad');
const PAREN = [...bereik(48, 57), ...bereik(65, 90), ...bereik(97, 122), ...' ,.-%’'];
const map = mkdtempSync(join(tmpdir(), 'letters-'));
const kant = (deel: string, rij: string) => `@font-face{font-family:Meet;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/inter/files/inter-${deel}-wght-normal.woff2`).toString('base64')});unicode-range:${rij}}`;
writeFileSync(join(map, 'meet.html'), `<!doctype html><meta charset=utf-8><style>${kant('latin-ext', 'U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF')}${kant('latin', 'U+0000-00FF,U+2000-206F,U+20AC,U+2212')}</style><pre id=uit>wacht</pre><script>
const D=${JSON.stringify(DIKTES)},L=${JSON.stringify(LETTERS)},P=${JSON.stringify(PAREN)};
(async()=>{const uit={};for(const d of D)await Promise.all([document.fonts.load(d+' 100px Meet','Aé'),document.fonts.load(d+' 100px Meet','ő')]);
const x=document.createElement('canvas').getContext('2d');
for(const d of D){x.font=d+' 1000px Meet';const m=t=>x.measureText(t).width,b={},k={};for(const c of L)b[c]=Math.round(m(c));
for(const p of P)for(const q of P){const v=Math.round(m(p+q)-m(p)-m(q));if(Math.abs(v)>=4)k[p+q]=v}
const s=document.createElement('span');s.style.cssText='position:absolute;white-space:pre;font:'+d+' 100px Meet;font-variant-numeric:tabular-nums';s.textContent='0'.repeat(100);document.body.append(s);
uit[d]={b,k,t:Math.round(s.getBoundingClientRect().width/10)}}
document.getElementById('uit').textContent=JSON.stringify(uit)})()</script>`);
const dom = execFileSync(process.env.REMOTION_BROWSER ?? 'chrome', ['--headless', '--no-sandbox', '--virtual-time-budget=60000', '--dump-dom', `file://${join(map, 'meet.html')}`], {maxBuffer: 5e7, stdio: ['ignore', 'pipe', 'ignore']}).toString();
rmSync(map, {recursive: true});
const tekst = dom.match(/<pre id="uit">([^]*?)<\/pre>/)![1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&');
const uit = JSON.parse(tekst) as Record<string, {b: Record<string, number>; k: Record<string, number>; t: number}>;
writeFileSync('src/lettermaten.json', `${JSON.stringify(uit)}\n`);
console.log(Object.entries(uit).map(([d, q]) => `${d}: ${Object.keys(q.b).length} letters, ${Object.keys(q.k).length} paren, cijfers in een kolom ${q.t}`).join('\n'));
