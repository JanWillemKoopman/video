import tabel from '../config/format.json' with {type: 'json'};
import {isUitleg, RIJEN} from './formaten.ts';

/**
 * De regels voor een nieuwsvenster. Ze staan per versie van het format in config/format.json, zodat een oudere film haar eigen
 * maten houdt. Het schema, de render, de controles en de meting lezen ze allemaal hier.
 */
export const MAATNAMEN = ['compact', 'standard', 'large', 'hero'] as const;
export type Venstermaat = (typeof MAATNAMEN)[number];
/** `links` en `rechts` hangen hoger, naast iets dat onder in de kaart gebeurt. */
export const PLEKNAMEN = ['linksonder', 'middenonder', 'rechtsonder', 'links', 'rechts'] as const;
export type Vensterplek = (typeof PLEKNAMEN)[number];
export type Vensterregels = {
  /** Breedte van een liggende clip als deel van het scherm. */ breedte: Record<Venstermaat, number>;
  /** Zo hoog mag een staande of vierkante clip hooguit worden, als deel van het scherm. */ hoogte?: number;
  /** De gewone maat en plek, als een compositie er geen noemt. */ maat?: Venstermaat; plek?: Vensterplek;
  /** Hoogte van de balk met titel en conceptmerk boven het beeld, in ontwerpmaat. Zonder balk staat de titel in het beeld. */ titelbalk?: number;
  /** Zo vaak mag een venster binnen een bericht bewegend van maat of plek veranderen. */ perBericht?: {maat: number; plek: number};
};
const regels = tabel.wereld.flatMap((f) => ('vensters' in f ? [[f.versie, f.vensters as Vensterregels] as const] : []));
/** Zonder versie gelden de regels van nu, bijvoorbeeld in een proefbank. Een versie van voor de vensters krijgt de eerste. */
export const vensterregels = (formaat?: number): Vensterregels => isUitleg({formaat}) ? (RIJEN.find((f) => f.versie === formaat) as unknown as {vensters: Vensterregels}).vensters : (regels.find(([v]) => v >= (formaat ?? Infinity)) ?? regels.at(-1)!)[1];
