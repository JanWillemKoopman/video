/** Wat de proefbank van de visuals en die van de effecten delen: bestanden klaarzetten, renderen en een blad maken. */
import {execFileSync} from 'node:child_process';
import {rmSync, writeFileSync} from 'node:fs';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import type {Aflevering, Beeld, Tijdlijn, Woord} from '../src/aflevering.ts';
import type {Themanaam} from '../src/themas/namen.ts';

export const ff = (...a: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);

/** Zet een gemaakte aflevering klaar in public/werk, zoals voorbereiden.ts dat voor een echte doet. */
export const zetKlaar = (naam: string, aflevering: Aflevering, tijdlijn: Tijdlijn, beelden: Record<string, Beeld>) => {
  for (const [soort, d] of Object.entries({aflevering, tijdlijn, beeld: beelden})) writeFileSync(`public/werk/${naam}/${soort}.json`, JSON.stringify(d));
};

/** Een klok zonder stem: elk woord duurt een derde seconde. De laatste scène eindigt met het volgscherm. */
export const maakKlok = (naam: string, rij: {nr: string; zin: string; na?: number}[], /** Seconden voor de vlucht naar het volgende voorbeeld. */ aanloop = 0.5): Tijdlijn => {
  const WOORD = 0.33;
  let klok = 0;
  const scenes = rij.map((d, i) => {
    const begin = klok;
    const zeg = (tekst: string, na: number) => {
      const van = klok + aanloop * Number(klok === begin);
      const w = tekst.split(' ');
      klok = van + w.length * WOORD + na;
      return {tekst, begin: van, eind: klok, woorden: w.map((woord, k): Woord => ({woord, begin: van + k * WOORD, eind: van + (k + 1) * WOORD - 0.04}))};
    };
    const zinnen = [zeg(d.zin, d.na ?? 0.8), ...(i === rij.length - 1 ? [zeg('Follow', 0.6)] : [])];
    return {id: d.nr.toLowerCase(), begin, eind: klok, zinnen};
  });
  return {aflevering: naam, stem: 'geen', audio: `werk/${naam}/stil.wav`, duur: klok + 1, scenes};
};
/** Het opschrift hoort bij een demonstratie, dus het komt er pas achteraf op. */
export const opschrift = (kop: string, onder = 'Technical demo', tijd = '') => {
  const vlak = (tekst: string, y: number, maat: number, kleur: string) => `drawtext=text='${tekst.replaceAll("'", '’').replaceAll(':', '\\:').replaceAll(',', '\\,')}':x=60:y=${y}:fontsize=${maat}:fontcolor=white:box=1:boxcolor=${kleur}:boxborderw=14${tijd}`;
  return [vlak(kop, 60, kop.length > 31 ? 36 : 44, '0x16202A'), ...(onder ? [vlak(onder, 136, 27, '0x4A5A68')] : [])].join(',');
};

export const openProefbank = async ({naam, theme, zones = false, grond = 'kaart', ondertitel = true, diagnose = false}: {naam: string; theme: Themanaam; zones?: boolean; grond?: string; ondertitel?: boolean; diagnose?: boolean}) => {
  const chromiumOptions = {gl: 'swangle' as const};
  const browserExecutable = process.env.REMOTION_BROWSER ?? null;
  const serveUrl = await bundle({entryPoint: 'src/index.ts'});
  // De bundel is een kopie van heel public/. Zonder opruimen loopt de schijf vol.
  process.on('exit', () => rmSync(serveUrl, {recursive: true, force: true}));
  const inputProps = {naam, theme, zones, diagnose, meting: false, proef: {grond, ondertitel}, aflevering: null, tijdlijn: null, reeksen: {}, beelden: {}, geo: {}};
  const puppeteerInstance = await openBrowser('chrome', {chromiumOptions, browserExecutable});
  const gedeeld = {serveUrl, inputProps, puppeteerInstance, chromiumOptions, browserExecutable, timeoutInMilliseconds: 90000};
  const composition = await selectComposition({...gedeeld, id: 'Nieuwsaflevering'});
  return {
    beelden: async (rij: {uit: string; frame: number}[]) => {
      let volgende = 0;
      await Promise.all(Array.from({length: 4}, async () => {
        for (let i = volgende++; i < rij.length; i = volgende++) await renderStill({...gedeeld, composition, frame: rij[i].frame, output: rij[i].uit, imageFormat: 'png'});
      }));
    },
    /** Met `meting` komt naast de film een bestand waarin staat waar alles echt op het scherm stond, voor scripts/schermcontrole.py. */
    film: async (uit: string, frames: number, van = 0, {meting, scale = 1}: {meting?: string; scale?: number} = {}) => {
      const gemeten: Record<string, unknown> = {};
      await renderMedia({...gedeeld, inputProps: {...inputProps, meting: !!meting}, composition: {...composition, props: {...composition.props, meting: !!meting}}, codec: 'h264', crf: 20, concurrency: 4, scale, outputLocation: uit, frameRange: [van, van + frames - 1],
        onBrowserLog: ({text}) => { if (text.startsWith('MEET ')) { const [f, rij] = JSON.parse(text.slice(5)) as [number, unknown]; gemeten[f] = rij; } }});
      if (meting) writeFileSync(meting, JSON.stringify({naam, van, tot: van + frames, fps: composition.fps, bewust: [], frames: gemeten}));
    },
    sluit: async () => {
      await puppeteerInstance.close({silent: true});
      rmSync(`public/werk/${naam}`, {recursive: true, force: true});
    },
  };
};

/** Zet beelden in rijen naast elkaar op een wit blad. */
export const blad = (bestanden: string[], uit: string, per = 6) => {
  const naast = Math.min(per, bestanden.length);
  const plek = bestanden.map((_, i) => `${(i % naast) * 364}_${Math.floor(i / naast) * 644}`);
  ff(...bestanden.flatMap((b) => ['-i', b]), '-filter_complex', `${bestanden.map((_, i) => `[${i}:v]scale=360:640,format=rgb24,pad=364:644[v${i}];`).join('')}${bestanden.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${bestanden.length}:layout=${plek.join('|')}:fill=white`, '-frames:v', '1', '-q:v', '2', uit);
};
