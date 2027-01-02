import {PALET as K} from '../../materials/palet.ts';
import {blok3, buis3, doos3, spiegel2, type Deel, type Kaartmodel, type Punt2} from '../../geography/lichaam.ts';

/** De olietanker op de kaart: een volle boeg, een leeg dek met leidingen over het midden en de opbouw helemaal achterop. */
const lijn: Punt2[] = [[0.5, 0], [0.49, 0.03], [0.465, 0.058], [0.42, 0.08], [0.35, 0.09], [-0.4, 0.09], [-0.465, 0.082], [-0.495, 0.062]];
const schaal = (p: Punt2[], dv: number, f: number): Punt2[] => p.map(([a, b]) => [a > 0.3 ? 0.3 + (a - 0.3) * (1 + dv) : a * (1 + dv * 0.1), b * f]);
const water = spiegel2(schaal(lijn, -0.06, 0.95)), rand = spiegel2(lijn), dek = spiegel2(schaal(lijn, -0.045, 0.9));
const delen: Deel[] = [
  blok3(water, 0, 0.014, K.menie, {naam: 'romp'}),
  blok3(water, 0.014, 0.058, K.blauw4, {boven: rand, top: K.blauw1, naam: 'romp'}),
  blok3(dek, 0.058, 0.06, K.dek, {naam: 'dek'}),
  // Bak op de boeg met de ankerlieren.
  blok3(spiegel2([[0.478, 0], [0.465, 0.03], [0.44, 0.052], [0.4, 0.068]]), 0.06, 0.07, K.blauw4, {top: K.blauw2, naam: 'dek'}),
  doos3(0.43, 0, 0.07, 0.008, 0.008, 0.05, K.wit, {vanaf: 150}),
  // Leidingen over de lengte en het laadpunt midscheeps.
  ...[-0.018, 0, 0.018].map((r) => doos3(0.035, r, 0.063, 0.6, 0.008, 0.009, K.lichtgrijs, {naam: 'leidingen'})),
  doos3(0.04, 0, 0.0605, 0.045, 0.15, 0.011, K.staal, {top: K.wit, naam: 'laadpunt'}),
  ...[-1, 1].map((z) => doos3(0.075, z * 0.05, 0.06, 0.012, 0.012, 0.05, K.wit, {naam: 'laadpunt', vanaf: 130})),
  ...[-0.24, -0.13, 0.17, 0.28].flatMap((v) => [-1, 1].map((z) => buis3([[0.06, 0.011], [0.069, 0.011]], 'z', [v, z * 0.055], 8, K.blauw1, {naam: 'tanks', vanaf: 170}))),
  // Opbouw met een donkere ruitenstrook, brugvleugels over de volle breedte en een schoorsteen erachter.
  doos3(-0.375, 0, 0.06, 0.062, 0.122, 0.062, K.wit, {naam: 'opbouw'}),
  doos3(-0.368, 0, 0.122, 0.05, 0.17, 0.014, K.glas, {naam: 'brug'}),
  doos3(-0.37, 0, 0.136, 0.058, 0.176, 0.008, K.wit, {naam: 'brug'}),
  doos3(-0.377, 0, 0.144, 0.014, 0.014, 0.036, K.wit, {vanaf: 130}),
  doos3(-0.44, 0, 0.06, 0.045, 0.075, 0.03, K.wit, {naam: 'machinekamer'}),
  blok3([[-0.46, -0.022], [-0.425, -0.022], [-0.425, 0.022], [-0.46, 0.022]], 0.09, 0.15, K.blauw3, {top: K.blauw4, naam: 'schoorsteen'}),
];
export const kaart: Kaartmodel = {delen, omvang: [1, 0.18], hoogte: 0.18, waar: 'water'};
