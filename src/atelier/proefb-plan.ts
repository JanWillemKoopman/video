import type {Regie} from './olieveld.ts';
import {boven, type BolRegie} from './wereldbol.ts';
/** De Orinocogordel bij benadering, naar de kaart van de USGS (2009). In beeld staat dat de grens bij benadering is. */
export const GORDEL: [number, number][] = [[-67.3, 7.75], [-66.2, 7.65], [-65, 7.85], [-64, 8.05], [-63, 8.35], [-62.3, 8.75], [-62.5, 9.1], [-63.4, 9.05], [-64.4, 8.95], [-65.5, 8.75], [-66.5, 8.6], [-67.3, 8.45]];
export const BOL: BolRegie = {land: 'VEN', dag: 1, kleur: [-1, -0.5], gebied: {ring: GORDEL, van: 0.6}, camera: [boven(0, [-70, 9], 17, 30, 4), boven(1.5, [-65, 7.9], 7, 30, 10), boven(4, [-65, 7.9], 5.6, 30, 12, 0, true)]};
/** Het tijdplan van proefscène B, in seconden vanaf het begin van de scène. De woorden staan in inhoud/proef-b.json. */
export const PLAN: Regie = {
  camera: [
    {t: 3.2, van: [-7.2, 3.6, 26.5], naar: [4.7, 6.6, 0], hoek: 32},
    {t: 4.5, van: [-9.5, 3.9, 25.5], naar: [4.1, 4.3, 0], hoek: 32, lijn: true},
    {t: 6.7, van: [-5.5, -12.5, 56], naar: [1.9, -13.2, 3], hoek: 34},
    {t: 10, van: [-1.5, -13, 53], naar: [2.3, -13.2, 3], hoek: 34, lijn: true},
    {t: 12, van: [-31.5, 17, 24], naar: [-9.7, 2.7, -3.6], hoek: 34},
    {t: 14.6, van: [-29.5, 15.6, 23], naar: [-9.9, 2.6, -3.6], hoek: 34, lijn: true},
    {t: 16.1, van: [0.4, -11.2, 35.5], naar: [2.6, -11.9, 9], hoek: 34},
    {t: 18.3, van: [1.4, -11.4, 34], naar: [2.6, -12, 9], hoek: 34, lijn: true},
    {t: 20, van: [-13, 6.4, 27], naar: [1.6, 8.8, -12], hoek: 38},
    {t: 22.9, van: [-11.6, 6.2, 25.6], naar: [1.9, 8.7, -12], hoek: 38, lijn: true},
    {t: 24.4, van: [0.5, -2.5, 67], naar: [3.4, -4.1, 0], hoek: 34},
    {t: 29, van: [1.3, -2.8, 64.5], naar: [3.4, -4, 0], hoek: 34, lijn: true},
  ],
  voorraad: {op: 5.4, kleur: 7.85, weg: 10.1, deel: 17, terug: 23.7},
  productie: {op: 10.9, kleur: 13.5, weg: 15.2, deel: 1},
  buizen: {op: 14.9, stroom: 16, weg: 18.3},
  stil: 21, hoofdStil: 25.6, slag: 1.9, fase: 2.36,
};
