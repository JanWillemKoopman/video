import {PALET as K} from '../../materials/palet.ts';
import {buis3, deel, huid, type Deel, type Kaartmodel, type V3} from '../../geography/lichaam.ts';

const VLEUGEL = '#B9C6D0';
/** Het passagiersvliegtuig op de kaart: een witte ronde romp, lichtgrijze vleugels met twee motoren en een donkere staart. */
const vleugel = (z: 1 | -1, kleur: string): Deel => {
  // Achterkant eerst dicht bij de romp, met een knik bij de motor en een klein opstaand puntje.
  const ring = (r: number, voor: number, achter: number, h: number, dik: number): V3[] => [[voor, z * r, h], [voor - (voor - achter) * 0.35, z * r, h + dik], [achter, z * r, h + dik * 0.3], [voor - (voor - achter) * 0.35, z * r, h - dik * 0.4]];
  return huid([ring(0.035, 0.145, -0.075, 0.035, 0.016), ring(0.17, 0.066, -0.062, 0.046, 0.01), ring(0.455, -0.095, -0.142, 0.068, 0.005)], kleur, {naam: 'vleugels'});
};
const vlakje = (p: V3[], n: V3, dik: number, kleur: string, naam: string) => huid([p.map((q) => q.map((c, i) => c - n[i] * dik) as V3), p.map((q) => q.map((c, i) => c + n[i] * dik) as V3)], kleur, {naam});
const R = 0.056;
const romp = buis3([[-0.5, 0.008, 0.03], [-0.42, 0.026, 0.02], [-0.3, 0.046, 0.007], [-0.2, R], [0.34, R], [0.41, 0.05, -0.002], [0.455, 0.038, -0.007], [0.485, 0.02, -0.012], [0.5, 0.005, -0.015]], 'v', [0, R], 12,
  // De neus heeft donkere cockpitramen aan de bovenkant, de buik is iets grijzer.
  (i, j) => (i === 5 && j >= 1 && j <= 4 ? K.glas : j >= 7 && j <= 10 ? K.blauw1 : K.wit), {naam: 'romp'});
const delen: Deel[] = [
  vleugel(1, VLEUGEL), vleugel(-1, VLEUGEL),
  ...[1, -1].flatMap((z) => [
    vlakje([[-0.098, z * 0.455, 0.068], [-0.142, z * 0.455, 0.068], [-0.172, z * 0.472, 0.112], [-0.15, z * 0.472, 0.112]], [0, 1, 0], 0.003, K.blauw3, 'vleugels'),
    buis3([[0.02, 0.018], [0.045, 0.029], [0.115, 0.03], [0.13, 0.026]], 'v', [z * 0.165, 0.014], 10, K.lichtgrijs, {naam: 'motoren'}, [K.blauw3, K.glas]),
    vlakje([[-0.385, z * 0.015, 0.075], [-0.45, z * 0.015, 0.075], [-0.492, z * 0.165, 0.085], [-0.46, z * 0.165, 0.085]], [0, 0, 1], 0.004, VLEUGEL, 'staart'),
  ]),
  romp,
  vlakje([[-0.335, 0, 0.1], [-0.455, 0, 0.09], [-0.515, 0, 0.245], [-0.46, 0, 0.245]], [0, 1, 0], 0.007, K.blauw3, 'staart'),
  // De raamlijn, alleen als het toestel groot genoeg is.
  ...[1, -1].map((z) => deel([[[[0.33, z * (R + 0.0006), 0.066], [-0.24, z * (R + 0.0006), 0.066], [-0.24, z * (R - 0.001), 0.076], [0.33, z * (R - 0.001), 0.076]], K.blauw3]], {naam: 'ramen', vanaf: 170})).map((d, i) => ({...d, zijden: d.zijden.map((q) => ({...q, n: [0, i ? -1 : 1, 0.12] as V3}))})),
];
export const kaart: Kaartmodel = {delen, omvang: [1.02, 0.95], hoogte: 0.245, waar: 'lucht'};
