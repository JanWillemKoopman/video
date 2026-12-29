import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/800.css';

/** Alle vormgeving op één plek. Tekst en feiten staan in afleveringen/. */
export const kleur = {
  nacht: '#050B14',
  inkt: '#0A1724',
  creme: '#FFF3DF',
  oranje: '#FF7A1F',
  staal: '#9FB6C6',
};
export const letter = {
  kop: '"Barlow Condensed", sans-serif',
  tekst: 'Barlow, sans-serif',
};
export const BREED = 1080;
export const HOOG = 1920;
export const FPS = 30;
/**
 * Veilige zone voor Reels en Shorts: bovenin en onderin staat de interface van de app,
 * rechtsonder de knoppen. Ondertitels en plaatsnamen blijven hierbinnen.
 */
export const veilig = {links: 72, rechts: 140, boven: 210, onder: 430};
export type Plek = 'boven' | 'midden' | 'onder' | 'vol';
/** Ruimte voor vensters en kaarten: onder de kop, boven de ondertitels en links van de knoppen. */
export const vak: Record<Plek, {left: number; top: number; width: number; height: number}> = {
  boven: {left: 72, top: 500, width: 868, height: 480},
  midden: {left: 72, top: 520, width: 868, height: 770},
  vol: {left: 0, top: 0, width: BREED, height: HOOG},
  onder: {left: 72, top: 790, width: 868, height: 500},
};
export const schaduw = '0 2px 6px rgba(3,9,16,.75), 0 0 28px rgba(3,9,16,.55)';
