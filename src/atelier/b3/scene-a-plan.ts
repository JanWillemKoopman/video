import {boven} from '../wereldbol.ts';
import {CARACAS, NEWYORK} from '../proefa-plan.ts';
import type {AardeRegie} from './aarde.ts';
import type {StadRegie} from './stad.ts';

/** Het tijdplan van de openingsscène in B3, in seconden. */
export const T = {vraag: 4.1, duik: 6.35, stad: 8.5, plekken: [9.6, 9.95, 10.3], carlota: 12.3, boog: 13.6, newyork: 16.6, trump: 20.1, duur: 27.3};
export const STADMIDDEN: [number, number] = [-66.91, 10.515]; const KM = 10 / 6371;
const vakken: AardeRegie['vakken'] = [{lon: [-90, -55], lat: [5, 47], breed: 5120, grens: 2.4, rand: 3.4, fijn: true}, {lon: [-76, -58], lat: [0, 14], breed: 6144, grens: 3, rand: 4.4, fijn: true}];
/** De vraag boven de lichte bol, en daarna in één beweging naar Caracas. */
export const VRAAG: AardeRegie = {
  land: 'VEN', plaat: [{op: T.vraag + 0.55, weg: [T.duik + 0.55, T.duik + 1.2]}], stad: {map: 'caracas-b3', vak: [-67.25, 10.30, -66.62, 10.68]}, vakken, punten: [{plek: CARACAS, op: T.duik + 0.75, tot: T.stad - 0.45}],
  schuif: [[T.duik - 0.1, 395], [T.duik + 1.2, 0]],
  camera: [boven(T.vraag - 0.2, [-48, 7], 50, 32), boven(T.duik, [-66.6, 10.3], 47.5, 32, 0, 0, true), boven(T.stad, STADMIDDEN, 64 * KM, 32)],
};
/** Van Caracas naar New York. De bol staat schuin, zodat de afstand te voelen is. */
export const BOOG: AardeRegie = {
  land: 'VEN', plaat: [{op: T.boog - 2}], tweede: {land: 'USA', op: T.boog + 0.5}, vakken, punten: [{plek: CARACAS, op: T.boog - 1}, {plek: NEWYORK, op: T.boog + 0.9}],
  vlucht: {van: CARACAS, naar: NEWYORK, begin: T.boog + 0.35, eind: T.newyork + 0.05, hoogte: 0.05, maat: 0.62},
  camera: [boven(T.boog, [-69.5, 15.5], 13.5, 32, 24), boven(T.boog + 0.8, [-70, 18], 13, 32, 26, 0, true), boven(T.newyork + 0.1, [-72.6, 36], 7.4, 32, 26)],
};
/** Door CSIS en CNN op satellietbeeld bevestigde doelen. Het gekleurde vlak is het terrein uit de kaartdata, geen inslagpunt. */
export const PLEKKEN = [
  {naam: 'La Guaira', soort: 'Port', vlak: 'haven', plek: [-66.941, 10.6005] as [number, number], grond: 0.01, steel: 1.9},
  {naam: 'La Carlota', soort: 'Air base', vlak: 'Base Arérea La Carlota', plek: [-66.8423, 10.4855] as [number, number], grond: 0.84, steel: 2.1},
  {naam: 'Fuerte Tiuna', soort: 'Military base', vlak: 'Fuerte Tiuna', plek: [-66.9107, 10.437] as [number, number], grond: 0.95, steel: 2.1},
];
export const STAD: StadRegie = {
  map: 'caracas-b3', midden: STADMIDDEN, reliëf: [T.stad + 0.05, T.stad + 1.05], bouw: [T.stad + 0.7, T.stad + 1.7], plekken: PLEKKEN.map(({vlak, plek, steel}, i) => ({vlak, plek, steel, op: T.plekken[i]})),
  camera: [{t: T.stad, van: [0, 64, 0.06], naar: [0, 0, 0], hoek: 32}, {t: T.stad + 1.9, van: [-1, 33, 36], naar: [2.3, 0, 0.9], hoek: 34}, {t: T.carlota + 0.2, van: [0.4, 31.4, 34.6], naar: [2.4, 0, 1.1], hoek: 34, lijn: true}],
};
