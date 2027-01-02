import {maakVliegtuig} from './objects/aviation/passenger-aircraft.ts';
import {maakPlatform} from './objects/energy/offshore-platform.ts';
import {maakHavenkraan} from './objects/infrastructure/harbour-crane.ts';
import {maakContainerschip} from './objects/maritime/container-ship.ts';
import {maakContainer} from './objects/maritime/container.ts';
import {maakTanker} from './objects/maritime/oil-tanker.ts';
import type {Model} from './shared/model.ts';

/**
 * Ingang voor de gedetailleerde 3D-uitvoeringen. Gebruikt three. Een kaartvideo heeft alleen ./kaart.ts nodig.
 *
 *   import {maakModel} from '../library/drie.ts';
 *   const schip = maakModel('container-ship', {vulling: 0.9});
 *   scene.add(schip.groep); schip.zet({geladen: 0.5}); schip.nadruk({deel: 'lading-midden', u: 1});
 */
export const MAKERS = {
  'oil-tanker': maakTanker, 'container-ship': maakContainerschip, container: maakContainer, 'passenger-aircraft': maakVliegtuig,
  'offshore-platform': maakPlatform, 'harbour-crane': maakHavenkraan,
} as const;
export type ModelId = keyof typeof MAKERS;
export type Opties<I extends ModelId> = NonNullable<Parameters<(typeof MAKERS)[I]>[0]>;
export type Toestand<I extends ModelId> = NonNullable<Parameters<ReturnType<(typeof MAKERS)[I]>['zet']>[0]>;
export const maakModel = <I extends ModelId>(id: I, opties?: Opties<I>): ReturnType<(typeof MAKERS)[I]> => {
  const maak = MAKERS[id] as ((o?: object) => Model<never>) | undefined;
  if (!maak) throw new Error(`Geen 3D-uitvoering van "${id}". Kies uit ${Object.keys(MAKERS).join(', ')}.`);
  return maak(opties) as unknown as ReturnType<(typeof MAKERS)[I]>;
};
export {Voorwerp3d, type Kijk} from './shared/Voorwerp3d.tsx';
export {overslag, OVERSLAG_DUUR, FASEN} from './animations/overslag.ts';
export {verschijn, type Model, type Nadruk3d} from './shared/model.ts';
export {rond, studio, water, zeeblok, zog} from './shared/toneel.ts';
