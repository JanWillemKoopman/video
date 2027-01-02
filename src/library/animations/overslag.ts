import {HAVENKRAAN} from '../objects/infrastructure/harbour-crane.maten.ts';

/**
 * De overslag van één container door de havenkraan, als rekenwerk zonder three. Dezelfde tijd geeft altijd dezelfde stand.
 * Alle maten zijn meters in het stelsel van de kraan: x naar het water, y vanaf de kade.
 */
export type Overslagplan = {
  /** Voet van de container op het schip. */ van: [x: number, y: number];
  /** Voet van de container op zijn nieuwe plek. */ naar: [x: number, y: number];
  /** Waar de kar begint, standaard boven de kade. */ start?: number;
  /** Zo hoog moet de voet van de container zijn voordat de kar rijdt. Kies dit boven de hoogste stapel. */ veilig?: number;
};
export const CONTAINERHOOGTE = 2.59;
export const FASEN = [
  {naam: 'kar naar container', duur: 2}, {naam: 'grijper omlaag', duur: 1.8}, {naam: 'vastpakken', duur: 0.7}, {naam: 'omhoog', duur: 1.8},
  {naam: 'kar naar kade', duur: 3}, {naam: 'neerzetten', duur: 2.4}, {naam: 'loskoppelen', duur: 0.7}, {naam: 'grijper omhoog', duur: 1.6},
] as const;
/** Lengte van de hele beweging in seconden bij gewone snelheid. */
export const OVERSLAG_DUUR = FASEN.reduce((s, f) => s + f.duur, 0);
const klem = (x: number) => Math.min(1, Math.max(0, x)), zacht = (x: number) => { const u = klem(x); return u ** 3 * (u * (u * 6 - 15) + 10); };
const meng = (a: number, b: number, u: number) => a + (b - a) * u;

const stand = (t: number, {van, naar, start = -8, veilig = HAVENKRAAN.HIJS_MAX - CONTAINERHOOGTE}: Overslagplan) => {
  const u: number[] = []; let op = 0;
  for (const f of FASEN) { u.push(zacht((t - op) / f.duur)); op += f.duur; }
  const hoog = veilig + CONTAINERHOOGTE, op_ = van[1] + CONTAINERHOOGTE, neer = naar[1] + CONTAINERHOOGTE;
  // De grijper begint op de veilige hoogte, daalt naar de container, hijst, rijdt en zet neer.
  const hijs = u[7] > 0 ? meng(neer, hoog, u[7]) : u[5] > 0 ? meng(hoog, neer, u[5]) : u[3] > 0 ? meng(op_, hoog, u[3]) : meng(hoog, op_, u[1]);
  return {kar: u[4] > 0 ? meng(van[0], naar[0], u[4]) : meng(start, van[0], u[0]), hijs, klem: u[6] > 0 ? 1 - u[6] : u[2]};
};
export type Overslag = {/** Rechtstreeks door te geven aan `zet` van de havenkraan. */ kraan: {kar: number; hijs: number; klem: number; slinger: number}; /** Voet van de container. */ container: [x: number, y: number]; los: boolean; fase: number};
export const overslag = (t: number, plan: Overslagplan): Overslag => {
  const q = Math.min(OVERSLAG_DUUR, Math.max(0, t)), s = stand(q, plan), e = 0.25;
  // De last blijft iets achter als de kar optrekt en schiet iets door als hij remt. Aan het begin en eind van elke rit is dat nul.
  const a = (stand(q + e, plan).kar - 2 * s.kar + stand(q - e, plan).kar) / e ** 2, slinger = Math.max(-0.9, Math.min(0.9, -a * 0.022));
  let fase = 0; for (let op = 0; fase < FASEN.length - 1 && q >= op + FASEN[fase].duur; fase++) op += FASEN[fase].duur;
  const gepakt = fase >= 3 && fase <= 5, rij = fase === 4 ? slinger : 0;
  return {kraan: {...s, slinger: rij}, los: !gepakt, fase, container: fase < 3 ? plan.van : gepakt ? [s.kar + rij, s.hijs - CONTAINERHOOGTE] : plan.naar};
};
