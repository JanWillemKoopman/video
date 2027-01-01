/** Een geschatte klok voor een aflevering die nog geen stem heeft. Gedeeld door scripts/overzicht.ts en scripts/camera.ts. */
import {readFileSync} from 'node:fs';
import type {Aflevering, Tijdlijn, Woord} from '../src/aflevering.ts';
import {formaatVan} from '../src/format.ts';
import {openingVan} from '../src/opening.ts';

export type SchatZin = {tekst: string; uitspraak?: Record<string, string>; pauze?: number; voordracht?: string | number};
type Film = {taal?: string; formaat?: number; stem?: {tempo?: number; pauzeTussenZinnen?: number}; uitspraak?: Record<string, string>};
const lees = <T>(pad: string) => JSON.parse(readFileSync(pad, 'utf8')) as T;
const FACTOR: Record<string, number> = {vlot: 0.94, rustig: 1.05, gevolg: 1.07};

/** Seconden per zin, met de pauze erna. */
export const maakSchat = (a: Film) => {
  const staart = a.taal === 'en' ? '-en' : '';
  const stem = {...lees<{tempo: number; pauzeTussenZinnen: number}>(`config/stem${staart}.json`), ...a.stem};
  const uitspraak = {...lees<Record<string, string>>(`config/uitspraak${staart}.json`), ...a.uitspraak};
  /** Gemeten op de tweede en derde versie van 29 december: seconden spraak per uitgesproken letter bij tempo 1. */
  const PER_LETTER = a.taal === 'en' ? 0.0585 : 0.0685;
  return (z: SchatZin) => {
    const lijst = {...uitspraak, ...z.uitspraak};
    const klank = z.tekst.split(/\s+/).map((w) => lijst[w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')] ?? w).join(' ');
    return klank.replace(/\[\[|\]\]|[ˈˌː]/g, '').length * PER_LETTER * stem.tempo * (typeof z.voordracht === 'number' ? z.voordracht : (FACTOR[z.voordracht ?? ''] ?? 1)) + (z.pauze ?? stem.pauzeTussenZinnen);
  };
};

/** Rust en vlucht vóór een bericht. De stem rekent de vlucht uit de afstand, hier volstaat het midden. */
export const wisselduur = (a: Film, i: number) => {
  const vast = formaatVan(a.formaat);
  return vast ? (i ? vast.overgang.rust + (vast.overgang.min + vast.overgang.max) / 2 : vast.overgang.eerste) : 0;
};

/** Een tijdlijn met geschatte woordtijden. Goed genoeg om te plannen, nooit om te renderen. */
export const schatTijdlijn = (a: Aflevering): Tijdlijn => {
  const schat = maakSchat(a);
  const opening = openingVan(a);
  let nu = opening ? 0 : a.intro ? 1.7 : (a.aanloop ?? 0.6);
  const scenes = a.scenes.map((s, i) => {
    const begin = nu;
    // De rust hoort nog bij het vorige beeld, dus de scène zelf begint bij de vlucht.
    const vlucht = i ? wisselduur(a, i) - (formaatVan(a.formaat)?.overgang.rust ?? 0) : wisselduur(a, 0);
    const vast = formaatVan(a.formaat)?.overgang as {soorten?: Record<string, number>} | undefined;
    nu += !i && opening ? opening.stem : i && s.wissel?.soort && vast?.soorten ? vast.soorten[s.wissel.soort] : Math.max(vlucht, a.werkwijze === 3 && s.wissel ? 1.4 : 0);
    const zinnen = s.zinnen.map((z) => {
      const zin = {tekst: z.tekst, begin: nu, eind: nu, woorden: [] as Woord[]};
      const duur = schat(z);
      const stil = Math.min(duur * 0.3, z.pauze ?? 0.2);
      const woorden = z.tekst.split(/\s+/);
      const letters = woorden.reduce((n, w) => n + w.length + 1, 0);
      for (const w of woorden) { const d = ((duur - stil) * (w.length + 1)) / letters; zin.woorden.push({woord: w, begin: nu, eind: nu + d * 0.95}); nu += d; }
      zin.eind = nu;
      nu += stil;
      return zin;
    });
    nu += i < a.scenes.length - 1 ? formaatVan(a.formaat)?.overgang.rust ?? 0 : 0;
    return {id: s.id, begin, eind: nu, zinnen};
  });
  return {aflevering: 'schatting', stem: '', audio: '', duur: nu + (a.uitloop ?? 1.5), ...(opening ? {intro: {begin: 0, eind: 0, zinnen: [], venster: opening.venster}} : {}), scenes};
};
