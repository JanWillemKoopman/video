import {Easing, interpolate} from 'remotion';
import type {Beeld} from '../aflevering.ts';
import {FPS} from '../maten.ts';

const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export type Mediabeeld = {bron: Beeld; titel: string; label?: string; uitleg?: string; focus: [number, number]; zoom: number; naar?: {van: number; duur: number; focus: [number, number]; zoom: number; kring?: number}; van: number; tot: number; /** Frames waarin een clip stilstaat. Daarna loopt hij verder waar hij was. */ stil?: [number, number]; /** Een foto die niet vanzelf doorschuift, zodat iets anders de aandacht krijgt. */ rust?: boolean};
/** Plek van een foto of clip in een venster van elke maat: focus, zoom, de beweging en het juiste clipframe. */
export const uitsnede = ({bron, focus, zoom, naar, van, stil, rust}: Mediabeeld, breed: number, hoog: number, f: number) => {
  const p = naar ? interpolate(f, [naar.van, naar.van + naar.duur * FPS], [0, 1], {...vast, easing: Easing.bezier(0.45, 0, 0.2, 1)}) : 0;
  const mix = (a: number, b: number) => a + (b - a) * p;
  // Een foto schuift zichtbaar door, zodat ook dit deel van het scherm nooit stilstaat.
  const adem = bron.soort === 'video' || rust ? 1 : 1.02 + 0.035 * ((f - van) / FPS);
  const speel = f - van - (stil ? Math.max(0, Math.min(f, stil[1]) - stil[0]) : 0);
  const maat = Math.max(breed / bron.breedte, hoog / bron.hoogte) * (naar ? zoom * Math.pow(naar.zoom / zoom, p) : zoom) * adem;
  const [b, h] = [bron.breedte * maat, bron.hoogte * maat];
  const x = Math.min(0, Math.max(breed - b, breed / 2 - mix(focus[0], naar?.focus[0] ?? 0) * b));
  const y = Math.min(0, Math.max(hoog - h, hoog / 2 - mix(focus[1], naar?.focus[1] ?? 0) * h));
  const stijl: React.CSSProperties = {position: 'absolute', left: x, top: y, width: b, height: h, maxWidth: 'none'};
  const pad = bron.soort === 'video' ? `${bron.pad}/${String(Math.min(bron.frames ?? 1, speel + 1)).padStart(4, '0')}.jpg` : bron.pad;
  const kring = naar?.kring ? interpolate(f, [naar.van + 0.55 * naar.duur * FPS, naar.van + naar.duur * FPS + 6], [0, 1], vast) : 0;
  return {x, y, b, h, stijl, pad, kring};
};
