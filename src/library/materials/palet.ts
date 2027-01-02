import {kaart, kleuren} from '../../themas/nos/tokens.ts';

/**
 * De kleuren van alle voorwerpen in de bibliotheek, voor de kaart én voor 3D. Wat in de huisstijl bestaat komt uit tokens.ts.
 * De blauwgrijze reeks is die van stijl B3. Er zit geen tekencode in, dus ook Node kan dit lezen.
 */
export const PALET = {
  rood: kleuren.rood, inkt: kleuren.tekst, studio: kleuren.achtergrond, water: kaart.water, diep: kaart.diep, land: kaart.land,
  wit: '#F4F6F8', lichtgrijs: '#DDE3E8', staal: '#C3CCD3', blauw1: '#C9D6E0', blauw2: '#8FA6B7', blauw3: '#4E687C', blauw4: '#2C4254',
  glas: '#33485A', rubber: '#2A2F34',
  // Industriële kleuren, gedempt zodat merkrood het enige felle accent blijft.
  menie: '#9A5A50', dek: '#A0837A', oker: '#D2A047', beton: '#D5D9DB', reddings: '#D98A4E',
} as const;
/** Containers: veel blauwgrijs en gebroken wit, een paar warme tinten. De volgorde bepaalt hoe vaak een kleur voorkomt. */
export const CONTAINERS = ['#5F7C92', '#B87F6A', '#E6E3DB', '#8FA6B7', '#47606F', '#CDB07C', '#A3B4BF', '#7F9C97'] as const;
/** Kleurvarianten: alleen het hoofdvlak verandert, de rest van het voorwerp blijft gelijk. */
export const VARIANTEN = {neutraal: null, licht: '#8FA6B7', donker: '#2C4254', warm: '#A06A5C', groen: '#5F8078'} as const;
export type Variant = keyof typeof VARIANTEN;

export type Rgb = [number, number, number];
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const mengRgb = (a: Rgb, b: Rgb, u: number): Rgb => a.map((v, i) => v + (b[i] - v) * u) as Rgb;
/** Vaste toevalsgetallen uit een zaadje. Dezelfde invoer geeft altijd dezelfde lading. */
export const loting = (zaad: number) => () => {
  zaad = (zaad + 0x6d2b79f5) | 0;
  let t = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
