import {PALET as K} from '../../materials/palet.ts';
import {balk3, blok3, buis3, doos3, type Deel, type Kaartmodel, type Punt2, type V3} from '../../geography/lichaam.ts';

/** Het vaste productieplatform op de kaart: een vakwerk op poten, twee dekken, een boortoren, een helikopterdek en een fakkelarm. */
const acht = (v: number, r: number, s: number): Punt2[] => Array.from({length: 8}, (_, i) => { const h = ((i + 0.5) / 8) * 2 * Math.PI; return [v + Math.cos(h) * s, r + Math.sin(h) * s]; });
const poot = (v: number, r: number, u: number): V3 => [v * (1.12 - 0.12 * u), r * (1.14 - 0.14 * u), 0.3 * u];
const hoeken = [[-0.3, -0.2], [0.3, -0.2], [0.3, 0.2], [-0.3, 0.2]] as const;
const toren = (v: number, r: number, u: number): V3 => [-0.13 + v * (0.115 - 0.08 * u), r * (0.115 - 0.08 * u), 0.5 + 0.52 * u];
const ho = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
const delen: Deel[] = [
  ...hoeken.map(([v, r]) => balk3(poot(v, r, 0), poot(v, r, 1), 0.042, K.oker, {naam: 'draagconstructie'})),
  ...hoeken.flatMap(([v, r], i) => { const [v2, r2] = hoeken[(i + 1) % 4]; return [balk3(poot(v, r, 0.12), poot(v2, r2, 0.95), 0.02, K.oker, {naam: 'draagconstructie'}), balk3(poot(v2, r2, 0.12), poot(v, r, 0.95), 0.02, K.oker, {naam: 'draagconstructie'})]; }),
  doos3(0, 0, 0.3, 0.76, 0.54, 0.035, K.blauw3, {top: K.blauw1, naam: 'dekken'}),
  doos3(-0.02, 0, 0.335, 0.62, 0.42, 0.1, K.blauw2, {naam: 'installaties'}),
  ...[-0.24, -0.06, 0.12].flatMap((v) => [-1, 1].map((z) => doos3(v, z * 0.235, 0.335, 0.11, 0.05, 0.07, K.wit, {naam: 'installaties', vanaf: 110}))),
  doos3(0, 0, 0.435, 0.74, 0.52, 0.03, K.blauw3, {top: K.lichtgrijs, naam: 'dekken'}),
  // Boortoren met kruisverband.
  doos3(-0.13, 0, 0.465, 0.25, 0.25, 0.035, K.blauw3, {top: K.blauw2, naam: 'boortoren'}),
  ...ho.map(([v, r]) => balk3(toren(v, r, 0), toren(v, r, 1), 0.019, K.blauw3, {naam: 'boortoren'})),
  // Eén kruis en twee ringen per kant. Meer lijnen lopen op een telefoon dicht tot een donker vlak.
  ...ho.flatMap(([v, r], i) => { const [v2, r2] = ho[(i + 1) % 4]; return [balk3(toren(v, r, 0), toren(v2, r2, 0.5), 0.009, K.blauw3, {naam: 'boortoren'}), balk3(toren(v2, r2, 0), toren(v, r, 0.5), 0.009, K.blauw3, {naam: 'boortoren'}), balk3(toren(v, r, 0.5), toren(v2, r2, 0.5), 0.011, K.blauw3, {naam: 'boortoren'}), balk3(toren(v, r, 0.78), toren(v2, r2, 0.78), 0.01, K.blauw3, {naam: 'boortoren'})]; }),
  doos3(-0.13, 0, 1.02, 0.075, 0.075, 0.035, K.blauw4, {naam: 'boortoren'}),
  // Woonblok met daarop het helikopterdek, zo ver mogelijk van de boortoren.
  doos3(0.25, 0, 0.465, 0.2, 0.42, 0.15, K.wit, {naam: 'woonblok'}),
  doos3(0.25, 0, 0.52, 0.204, 0.424, 0.018, K.glas, {naam: 'woonblok', vanaf: 110}),
  blok3(acht(0.31, 0.02, 0.15), 0.635, 0.655, K.blauw3, {boven: acht(0.31, 0.02, 0.175), top: K.blauw3, naam: 'helidek'}),
  buis3([[0.655, 0.105], [0.657, 0.105]], 'z', [0.31, 0.02], 16, K.wit, {naam: 'helidek'}),
  buis3([[0.657, 0.08], [0.659, 0.08]], 'z', [0.31, 0.02], 16, K.blauw3, {naam: 'helidek'}),
  // Kraan en fakkelarm.
  buis3([[0.465, 0.03], [0.6, 0.03]], 'z', [0.06, -0.2], 8, K.oker, {naam: 'kraan'}),
  doos3(0.06, -0.2, 0.6, 0.08, 0.075, 0.055, K.oker, {naam: 'kraan'}),
  balk3([0.06, -0.22, 0.63], [0.12, -0.5, 0.82], 0.022, K.oker, {naam: 'kraan'}),
  balk3([-0.34, 0.08, 0.47], [-0.66, 0.2, 0.74], 0.024, K.blauw3, {naam: 'fakkel'}),
  doos3(-0.66, 0.2, 0.735, 0.045, 0.045, 0.03, K.blauw4, {naam: 'fakkel'}),
];
export const kaart: Kaartmodel = {delen, omvang: [1.1, 0.72], hoogte: 1.05, waar: 'water'};
