/** De bestanden die scripts/geodata.py maakt. */
export type Gebied = {naam: string; midden: [number, number]; ringen: [number, number][][]; open?: boolean};
export type Pand = {id: string; hoofd: boolean; punten: number[]; driehoeken: number[]};
export type Geo =
  | {soort: 'luchtfoto'; bestand: string; pad: string; vak: [number, number, number, number]; bron: string; /** Hetzelfde beeld van dezelfde dag, ruimer en grover. Ligt eronder zodat de camera bij het in- en uitzoomen langer satellietbeeld ziet. */ ruim?: {bestand: string; vak: [number, number, number, number]}}
  | {soort: 'gebouwen'; adres: string; panden: Pand[]; bron: string}
  | {soort: 'gebieden'; gebieden: Gebied[]; bron: string}
  | {soort: 'punten'; punten: [number, number][]; bron: string}
  | {soort: 'route'; punten: [number, number][]; stations: Record<string, [number, number]>; bron: string};
export type GeoVan<S extends Geo['soort']> = Extract<Geo, {soort: S}>;

/** Vast toeval, zodat elk frame en elke render hetzelfde beeld geeft. */
export const toeval = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const klem = (v: number) => Math.min(1, Math.max(0, v));
/** Loopt vloeiend van 0 naar 1 tussen de frames a en b. */
export const verloop = (f: number, a: number, b: number) => {
  const p = klem((f - a) / (b - a));
  return p * p * (3 - 2 * p);
};
