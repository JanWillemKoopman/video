import {Easing} from 'remotion';
import type {Stijl} from '../../visuals/stijl.ts';
import {VAKKEN} from '../vakken.ts';

/**
 * Alle ontwerpwaarden van het thema NOS. Pas kleur, letter, kaart en beweging hier aan, nergens anders.
 * De waarden zijn een eigen ontwerp, afgeleid van publieke voorbeelden. Het zijn geen officiële huisstijlwaarden.
 */
export const kleuren = {
  achtergrond: '#F7F8F9', wit: '#FFFFFF', vlak: '#ECEFF1', lijn: '#C7CDD2',
  tekst: '#181A1D', tekst2: '#52606B', donker: '#293036',
  rood: '#DF0019', donkerrood: '#B00014', zachtrood: '#FFDADD',
  blauw: '#245673', lichtblauw: '#DCEAF3', groen: '#1B7F4F', context: '#B9C3CC',
};
export const letter = {familie: '"Inter Variable", sans-serif', kop: 750, sterk: 650, gewoon: 500, spatie: '-0.022em'};
export const maten = {
  kop: 136, kopMin: 76, ondertitel: 56, land: 38, stad: 34, context: 28,
};
export const vorm = {radius: 6, rand: `2px solid ${kleuren.lijn}`, schaduw: '0 6px 22px rgba(32,44,56,.16)', lucht: 28};
/** Ruimte voor de knoppen en teksten van TikTok, Reels en Shorts. */
export const zone = {boven: 150, onder: 320, links: 64, rechts: 150};
/**
 * De kaart vult altijd het hele scherm. Daarboven staat links één vaste lijn. Een visual rust op `visual` en groeit omhoog,
 * de ondertitel staat er los onder. `namen` is de laagste plek voor een naam op de kaart.
 */
export const raster = {links: VAKKEN.NOS.links, breed: VAKKEN.NOS.breed, visual: VAKKEN.NOS.onder, hoogst: VAKKEN.NOS.hoogst, ondertitel: 1490, namen: 930};
/** Duur in frames bij dertig beelden per seconde. */
export const beweging = {
  klein: 6, kop: 8, venster: 11, kaart: 9, land: 12, cijfer: 16, uit: 6, weg: 22,
  in: Easing.bezier(0.22, 1, 0.36, 1), wissel: Easing.bezier(0.4, 0, 0.2, 1),
};
export const kaart = {
  water: '#A8CBE4', diep: '#97BEDC', land: '#FBFAF8', kust: '#7FA9C9', grens: '#8D969F', regio: '#D5D8DB',
  rivier: '#A8CBE4', weg: '#DEDBD6', stad: '#E9E6E1', aardrand: '#FFFFFF',
  /** Van ver een volle kleur, van dichtbij een lichte tint, zodat een land nooit het hele scherm rood maakt. */
  hoofd: {vlak: '#F2766D', dicht: '#F9CFCB', grens: '#DF0019'}, tweede: {vlak: '#7391AB', dicht: '#BCCBD8', grens: '#245673'}, eu: {vlak: '#CBD8F2', dicht: '#DCE5F7', grens: '#7F97C9'},
  naam: '#7C858E',
  /** Lijndikte in schermpixels, van ver (wereld) naar dichtbij (land). */
  lijn: {ver: 1.2, dicht: 2.8, actief: 4, kust: 1.4},
};
export type Rol = 'hoofd' | 'tweede' | 'eu';
/** De visuals in deze stijl. Kleuren, letter en schaduw komen uit het aangeleverde ontwerp. */
export const visualstijl: Stijl = {
  letter: {familie: letter.familie, kop: letter.kop, sterk: letter.sterk, gewoon: letter.gewoon, spatie: -0.03},
  kleur: {
    vlak: kleuren.wit, tekst: kleuren.tekst, tekst2: kleuren.tekst2, lijn: '#DFE4E7', baan: '#E4E8EB',
    accent: kleuren.rood, tweede: kleuren.blauw, derde: '#89A6B8', rest: '#C6CFD6',
    markering: kleuren.zachtrood, label: kleuren.donker, opAccent: kleuren.wit, opTweede: kleuren.wit, opLabel: kleuren.wit, blauwvlak: '#EDF2F6', kader: kleuren.wit,
  },
  radius: 5, schaduw: '0 6px 14px rgba(36,56,72,.17), 0 1px 3px rgba(22,35,52,.12)', objectschaduw: 'drop-shadow(0 4px 6px rgba(36,56,72,.24))',
  vak: VAKKEN.NOS,
};
