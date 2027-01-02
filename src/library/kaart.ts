/**
 * Ingang voor de compacte kaartuitvoeringen. Gebruikt geen three, dus een nieuwsvideo wordt er niet zwaarder van.
 *
 *   import {Kaartlaag} from '../library/kaart.ts';
 *   <Kaartlaag lens={lens} objecten={[{id: 'oil-tanker', plaats: [56.4, 26.5], koers: 110}]} />
 */
export {Kaartlaag} from './geography/Kaartlaag.tsx';
export {leg, maakRoute, maatVan, opRoute, schermvak, tekenObjecten, type Kaartobject} from './geography/tekenen.ts';
export {kaartmodel, type KaartId, type KaartOpties} from './geography/modellen.ts';
