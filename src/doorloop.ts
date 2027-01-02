import type {Aflevering} from './aflevering.ts';
import {DOOR} from './opening.ts';

/**
 * In een explainer loopt de kaart door over de grens van een hoofdstuk. Staat hetzelfde land, dezelfde plek of hetzelfde geo-effect ook in
 * het volgende hoofdstuk op "begin", dan blijft het gewoon staan: het dooft niet en komt niet opnieuw op. Zo bouwt informatie zich op.
 * Tussen twee nieuwsberichten gebeurt dit nooit, want daar hoort de kaart leeg te zijn.
 */
type Scenes = Aflevering['scenes'];
export type Kaartlaag = 'uitlichten' | 'markeringen' | 'geo';
/** Alles behalve het moment en de reden. Zijn die delen gelijk, dan is het voor de kijker hetzelfde. */
const wat = ({bij, tot, eerder, waarom, onderregel, onderregelBij, ...rest}: Record<string, unknown>) => JSON.stringify(rest);
const zelfde = (a: object, b: object) => wat(a as Record<string, unknown>) === wat(b as Record<string, unknown>);
export const looptDoor = (scenes: Scenes, i: number): boolean => scenes[i + 1]?.wissel?.soort === DOOR;

/** Het hoofdstuk waarin een onderdeel van hoofdstuk `i` echt eindigt, met zijn laatste exemplaar. Zonder vervolg is dat hoofdstuk `i` zelf. */
export const vervolgVan = <K extends Kaartlaag>(scenes: Scenes, i: number, laag: K, o: Scenes[number][K][number]): {i: number; o: Scenes[number][K][number]} => {
  if (!looptDoor(scenes, i) || (o.tot && o.tot !== 'eind')) return {i, o};
  const v = (scenes[i + 1][laag] as Scenes[number][K][number][]).find((x) => x.bij === 'begin' && zelfde(x, o));
  return v ? vervolgVan(scenes, i + 1, laag, v) : {i, o};
};
/** Staat dit onderdeel er al sinds het vorige hoofdstuk? Dan tekent dat hoofdstuk het en mag het hier niet nog een keer opkomen. */
export const isVervolg = <K extends Kaartlaag>(scenes: Scenes, i: number, laag: K, o: Scenes[number][K][number]): boolean =>
  i > 0 && o.bij === 'begin' && looptDoor(scenes, i - 1) && (scenes[i - 1][laag] as Scenes[number][K][number][]).some((x) => (!x.tot || x.tot === 'eind') && zelfde(x, o));
