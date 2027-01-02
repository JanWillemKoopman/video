import type {ModelId} from '../drie.ts';
import type {KaartId} from '../geography/modellen.ts';
/** De vijf referentieobjecten, met hun naam in beeld. */
export const VIJF: {id: KaartId & ModelId; naam: string; maat: string}[] = [
  {id: 'oil-tanker', naam: 'Oil tanker', maat: '333 m long, 60 m wide'},
  {id: 'container-ship', naam: 'Container ship', maat: '366 m long, 51 m wide'},
  {id: 'passenger-aircraft', naam: 'Passenger aircraft', maat: '37.6 m long, 35.8 m wingspan'},
  {id: 'offshore-platform', naam: 'Offshore platform', maat: 'Three decks, derrick 84 m above sea'},
  {id: 'harbour-crane', naam: 'Harbour crane', maat: '66 m outreach over the water'},
];
