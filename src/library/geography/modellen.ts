import {kaart as tanker} from '../objects/maritime/oil-tanker.map.ts';
import {maakKaart as containerschip} from '../objects/maritime/container-ship.map.ts';
import {kaart as vliegtuig} from '../objects/aviation/passenger-aircraft.map.ts';
import {kaart as platform} from '../objects/energy/offshore-platform.map.ts';
import {maakKaart as kraan} from '../objects/infrastructure/harbour-crane.map.ts';
import type {Kaartmodel} from './lichaam.ts';

/** Instellingen die per voorwerp verschillen. Laat ze weg voor de gewone uitvoering. */
export type KaartOpties = {
  'oil-tanker': Record<never, never>;
  'container-ship': {/** Hoe vol het schip is, van 0 tot 1. */ vulling?: number; zaad?: number};
  'passenger-aircraft': Record<never, never>;
  'offshore-platform': Record<never, never>;
  'harbour-crane': {/** Kar van 0 (kade) naar 1 (schip). */ slag?: number; /** Grijper van 0 (boven) naar 1 (beneden). */ hijs?: number; last?: boolean; kade?: boolean};
};
export type KaartId = keyof KaartOpties;
/** De kleur die met een variant verandert. */
export const HOOFDKLEUR: Record<KaartId, string> = {'oil-tanker': '#2C4254', 'container-ship': '#4E687C', 'passenger-aircraft': '#4E687C', 'offshore-platform': '#D2A047', 'harbour-crane': '#4E687C'};
const vast = new Map<string, Kaartmodel>();
/** Het model van een voorwerp. Dezelfde instellingen geven hetzelfde object terug, dus honderd schepen rekenen één model. */
export const kaartmodel = <I extends KaartId>(id: I, opties: KaartOpties[I] = {}): Kaartmodel => {
  const rond = Object.fromEntries(Object.entries(opties).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 500) / 500 : v]));
  const sleutel = `${id}|${JSON.stringify(rond)}`;
  let m = vast.get(sleutel);
  if (!m) {
    m = id === 'oil-tanker' ? tanker : id === 'container-ship' ? containerschip(rond) : id === 'passenger-aircraft' ? vliegtuig : id === 'offshore-platform' ? platform : id === 'harbour-crane' ? kraan(rond) : undefined;
    if (!m) throw new Error(`Geen kaartuitvoering van "${id}". Kijk met node scripts/bibliotheek.ts welke voorwerpen er zijn.`);
    if (vast.size > 600) vast.clear();
    vast.set(sleutel, m);
  }
  return m;
};
