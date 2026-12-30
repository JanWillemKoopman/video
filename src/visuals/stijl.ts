import {createContext, useContext} from 'react';

/**
 * Alles wat een thema aan de visuals mag veranderen. De bouw is voor elk thema gelijk en staat in Visuals.tsx.
 * De maten van de onderdelen zijn die van het ontwerp, op een kaart van 458 breed. Het vak zet ze om naar beeldpixels.
 */
export type Stijl = {
  letter: {familie: string; kop: number; sterk: number; gewoon: number; spatie: number};
  kleur: {
    vlak: string; tekst: string; tekst2: string; lijn: string; baan: string;
    /** Hoofdrol, tweede en derde waarde in een grafiek. */ accent: string; tweede: string; derde: string; rest: string;
    markering: string; label: string; opAccent: string; opTweede: string; opLabel: string; blauwvlak: string; kader: string;
  };
  radius: number; schaduw: string; objectschaduw: string;
  /** Het vak in beeldpixels: linkerkant, breedte en de vaste onderkant. Een visual groeit van daar naar boven. */
  vak: Vak;
};
export type Vak = {links: number; breed: number; onder: number; hoogst: number; /** Bovenkant van de strook bij een geo-effect. Default heeft de ondertitel bovenin staan. */ strook: number};
export const StijlContext = createContext<Stijl | null>(null);
export const useStijl = () => {
  const s = useContext(StijlContext);
  if (!s) throw new Error('Een visual heeft de stijl van een thema nodig.');
  return s;
};
/** Breedte van een kaart in het ontwerp. */
export const KAART = 458;
