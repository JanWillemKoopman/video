import type {Stand} from '../camera.ts';
import {boven} from '../wereldbol.ts';
import {GORDEL} from '../proefb-plan.ts';
import type {AardeRegie} from './aarde.ts';
import {LENS, type OlieRegie} from './olie.ts';
import {STAP, type StudioRegie} from './studio.ts';

/** Het tijdplan van de oliescène in B3, in seconden. De woorden en clips staan in inhoud/b3-b.json. */
export const T = {clip: 4.3, veld: 5.6, lens: 8.7, vaten: 10.25, productie: 14.6, samen: 20.2, glazen: 22.5, reeks: 27.5, einde: 41.1, vraag: 44.4, duur: 49.4};
export const KAART: AardeRegie = {
  land: 'VEN', plaat: [{op: 0.35}], gebied: {ring: GORDEL, op: 1.7},
  vakken: [{lon: [-82, -50], lat: [-6, 22], breed: 6144, grens: 2.6, rand: 3.6, fijn: true}],
  camera: [boven(0, [-62, 10], 34, 32, 4), boven(1.5, [-66, 7.4], 9.2, 32, 18), boven(4.5, [-65.6, 7.7], 7.6, 32, 22, 0, true)],
};
export const SLOT: AardeRegie = {land: 'VEN', plaat: [{op: T.vraag + 0.2}], vakken: KAART.vakken, schuif: [[0, 330]], camera: [boven(T.vraag - 0.3, [-70, 6], 41, 32), boven(T.vraag + 2, [-62, 9], 44, 32), boven(T.duur, [-58, 9.5], 44.5, 32, 0, 0, true)]};
const lensVer = 11.2, vatVer = (lensVer * 0.435) / LENS.rand;
export const OLIE: OlieRegie = {slag: 1.4, fase: 4.0 - 1.4 * T.veld, lens: T.lens, camera: [
  {t: T.veld - 0.01, van: [4.7, 2.3, 28.8], naar: [4.7, 1.3, 0], hoek: 32},
  {t: T.veld + 1.5, van: [-7.4, 5.4, 31.5], naar: [3.7, 1.6, 0], hoek: 32},
  {t: T.lens + 0.3, van: [-3.2, -17.2, 24], naar: [1.7, -19.9, 0.5], hoek: 32},
  {t: T.lens + 0.75, van: [-2.2, -18, 23.2], naar: [1.9, -20, 1], hoek: 32, lijn: true},
  {t: T.vaten, van: [LENS.plek[0], LENS.plek[1], LENS.plek[2] + lensVer], naar: LENS.plek, hoek: 32},
]};
/** Productie van ruwe olie met condensaat in duizend vaten per dag, 1998 tot en met 2025. Bron: EIA. 2011 tot en met 2014 zijn afgeronde schattingen van de EIA. */
export const PRODUCTIE = [3119, 2785, 2894, 2807, 2435, 2303, 2564, 2840, 2785, 2820, 2510, 2520, 2410, 2500, 2500, 2500, 2500, 2489, 2254, 1997, 1486, 878, 527, 595, 724, 771, 863, 973];
const RX = 36, M = 2; export const X = (jaar: number) => RX + (jaar - 1998) * M;
export const EERSTE: [number, number] = [4, 5]; const eerste: [number, number, number] = [(EERSTE[0] - 4.5) * STAP, 1.3, (EERSTE[1] - 4.5) * STAP];
const P2 = 29;
export const STUDIO: StudioRegie = {
  vaten: [{plek: [0, 0], op: T.vaten, eerste: EERSTE, kleur: 12.75, deel: 17}, {plek: [0, P2], op: T.productie + 0.5, kleur: 18.45, deel: 1}],
  glazen: {x: 22, z: 22, op: T.glazen + 0.95},
  reeks: {x: RX, z: 0, begin: 1998, waarden: PRODUCTIE.map((x) => x / 1000), maat: M, hoog: 2.1,
    loop: [[T.reeks + 0.6, 1999], [T.reeks + 2.9, 2003.2], [T.reeks + 4.9, 2005], [T.reeks + 7, 2013], [T.reeks + 9.4, 2018], [T.reeks + 12.2, 2020], [T.einde + 1.2, 2025]],
    ploeg: {jaar: 2003, aantal: 20, weg: 31.9}, torens: {jaar: 2015.2, aantal: 74, over: 32, weg: 35.1}, schip: {jaar: 2021.1, dicht: 39.2}, pomp: {jaar: 2026.4, op: 0}},
  camera: [
    {t: T.vaten, van: [eerste[0], eerste[1] + vatVer, eerste[2] + 0.005], naar: eerste, hoek: 32},
    {t: T.vaten + 1.7, van: [-2.6, 31.5, 28], naar: [0.15, 0, -0.9], hoek: 32},
    {t: T.productie, van: [-2, 31, 27.8], naar: [0.15, 0, -0.9], hoek: 32, lijn: true},
    {t: T.productie + 1.7, van: [-2.6, 31.5, 28 + P2], naar: [0.15, 0, P2 - 0.9], hoek: 32},
    {t: T.samen, van: [-2, 31, 27.8 + P2], naar: [0.15, 0, P2 - 0.9], hoek: 32, lijn: true},
    {t: T.samen + 1.2, van: [2.6, 65, 48.5], naar: [4.1, 0, P2 / 2 + 0.4], hoek: 32},
    {t: T.glazen, van: [2.9, 64.6, 48.3], naar: [4.1, 0, P2 / 2 + 0.4], hoek: 32, lijn: true},
    {t: T.glazen + 1.15, van: [20.6, 5.9, 43.6], naar: [22, 3.25, 22], hoek: 32},
    {t: T.reeks, van: [21.3, 5.7, 42.9], naar: [22, 3.2, 22], hoek: 32, lijn: true},
    {t: T.reeks + 1.8, van: [X(1999.6), 8.6, 25.5], naar: [X(2002.2), 2.7, 1], hoek: 34},
    {t: T.reeks + 5.2, van: [X(2000.2), 8.4, 24.6], naar: [X(2002.8), 2.7, 1], hoek: 34, lijn: true},
    {t: T.reeks + 7.4, van: [X(2010.8), 14, 29], naar: [X(2014.9), 1, 1.5], hoek: 34},
    {t: T.reeks + 9.3, van: [X(2011.2), 13.8, 28.6], naar: [X(2015.2), 1, 1.5], hoek: 34, lijn: true},
    {t: T.reeks + 11, van: [X(2031), 13, 33], naar: [X(2021.6), 0.6, 1.5], hoek: 34},
    {t: T.einde, van: [X(2031.6), 12.8, 32.4], naar: [X(2021.8), 0.6, 1.5], hoek: 34, lijn: true},
    {t: T.einde + 1.9, van: [X(2039.5), 18, 38], naar: [X(2022.4), 0.4, 0], hoek: 36},
    {t: T.vraag + 1, van: [X(2039.9), 17.6, 37.4], naar: [X(2022.6), 0.4, 0], hoek: 36, lijn: true},
  ] as Stand[],
};
