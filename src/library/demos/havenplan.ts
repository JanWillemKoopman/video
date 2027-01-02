import {OVERSLAG_DUUR, type Overslagplan} from '../animations/overslag.ts';
import {loop} from '../shared/b3/gereedschap.ts';
import {plekOp, stuwplan} from '../objects/maritime/container-ship.ts';

/** Maten en tijden van de havenscène, los van het beeld, zodat ook de tests ermee kunnen rekenen. */
export const WATER = -4, KADE = 3, SCHIP_X = KADE + 1.6 + 25.5, SCHIP_Z = 30, DIEP = 13.24, BAAI = 8, RIJNR = 3, LAADPLEK = -13;
export const plan = stuwplan({}), LAAG = plan.hoogtes[BAAI][RIJNR] - 1, [px, py, pz] = plekOp(BAAI, RIJNR, LAAG, plan.hoogtes[BAAI].length);
/** Waar de container op het schip staat, in het stelsel van de kraan. */
export const OPSCHIP: [number, number] = [SCHIP_X - pz, WATER - DIEP + py];
export const KRAAN_Z = SCHIP_Z + px;
export const OVERSLAGPLAN = {van: OPSCHIP, naar: [LAADPLEK, 0] as [number, number], start: -4} satisfies Overslagplan;
/** De hoogste stapel in de baai, in het stelsel van de kraan. */
export const STAPELTOP = WATER - DIEP + plekOp(BAAI, 0, Math.max(...plan.hoogtes[BAAI]))[1];
export const T = {ligt: 5.2, neer: 7, start: 7.2, klaar: 7.2 + OVERSLAG_DUUR, eind: 7.2 + OVERSLAG_DUUR + 2.8};
/** Het schip remt af en komt langs de kade tot stilstand. */
export const schipZ = (t: number) => SCHIP_Z - 150 * (1 - Math.min(1, t / T.ligt)) ** 2;
/** De armen gaan pas omlaag als het schip stil ligt. */
export const giek = (t: number, na = 0) => 1 - loop(t, T.ligt - 0.3 + na, T.neer + na);
