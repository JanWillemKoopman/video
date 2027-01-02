import type {Gebied, Punt} from './terrein.ts';
import type {Stand} from './camera.ts';
import {loop, meng} from './gereedschap.ts';
import {boven, type BolRegie} from './wereldbol.ts';
export const CARACAS: [number, number] = [-66.9, 10.48], NEWYORK: [number, number] = [-74.0, 40.7];
const GEO = 'geo/2027-01-01-explainer-venezuela';
export const DAL: Gebied = {hoogte: 'atelier/caracas-hoogte.png', hoogtevak: [-67.167, 10, -66.6101, 10.8425], beeld: `${GEO}/caracas-ruim.webp`, beeldvak: [-67.167, 9.8675, -66.6101, 10.8425], fijn: `${GEO}/caracas.webp`, fijnvak: [-67.1, 10.31, -66.7, 10.7], midden: [-66.9, 10.48]};
/** Door CSIS en CNN op satellietbeeld bevestigde doelen. De cirkel geeft het gebied aan, niet een inslagpunt. */
export const DOELEN = (op: number[]): (Punt & {naam: string; soort: string})[] => [
  {naam: 'La Guaira', soort: 'Port', plek: [-66.949, 10.599], hoog: 0.02, straal: 0.95, op: op[0]},
  {naam: 'La Carlota', soort: 'Air base', plek: [-66.8423, 10.4845], hoog: 0.84, straal: 0.95, op: op[1]},
  {naam: 'Fuerte Tiuna', soort: 'Military base', plek: [-66.9107, 10.437], hoog: 0.92, straal: 1.3, op: op[2]},
];
/** Vanuit de duik hangt de camera met het noorden boven. In één draai zakt hij naar zee, zodat de kaart nooit omklapt. */
export const spiraal = (t: number): Stand[] => Array.from({length: 41}, (_, i) => {
  const u = loop(i / 40, 0, 1); const a = Math.PI / 2 + 0.05 + u * 2.78, ver = meng(9, 34.5, u), hoog = meng(62, 15.5, u ** 0.8);
  return {t: t - 0.3 + (i / 40) * 2.5, van: [Math.cos(a) * ver, hoog, Math.sin(a) * ver], naar: [-0.9 * u, 0.2 * u, -4.6 * u], hoek: 40, lijn: true} as Stand;
}).concat({t: t + 6, van: [-7.5, 14.6, -32.5], naar: [-0.9, 0.2, -4.4], hoek: 40, lijn: true});
/** Na een snede staat de camera meteen schuin boven zee en zakt hij nog iets. */
export const vlucht = (t: number): Stand[] => [
  {t: t - 0.2, van: [-13, 19.5, -37.5], naar: [-0.9, 0.2, -5.2], hoek: 40},
  {t: t + 1.6, van: [-9.6, 15.8, -33.4], naar: [-0.9, 0.2, -4.6], hoek: 40},
  {t: t + 6, van: [-3.6, 14.4, -32], naar: [-0.9, 0.2, -4.4], hoek: 40, lijn: true},
];
export const BOLNACHT = (t: {titel: number; duik: number; boog: number}): BolRegie => ({
  land: 'VEN', dag: 0, kleur: [t.titel + 0.1, t.titel + 0.8],
  kleurWeg: [t.duik + 0.1, t.duik + 1.1, t.boog],
  camera: [boven(t.titel, [-79, 16], 34, 30, 0), boven(t.duik, [-73, 11], 30, 30, 4, 0, true), boven(t.duik + 1.6, CARACAS, 1.1, 34, 6), boven(t.boog - 0.01, CARACAS, 1.1, 34, 6), boven(t.boog, [-71, 23], 17, 36, 30, 16), boven(t.boog + 4, [-71.5, 25], 15.6, 36, 32, 20, true)],
  boog: {van: CARACAS, naar: NEWYORK, begin: t.boog + 0.25, eind: t.boog + 1.6, hoogte: 0.1},
});
