import {Easing} from 'remotion';

/**
 * Alle ontwerpwaarden van het thema NOS. Pas kleur, letter, kaart en beweging hier aan, nergens anders.
 * De waarden zijn een eigen ontwerp, afgeleid van publieke voorbeelden. Het zijn geen officiële huisstijlwaarden.
 */
export const kleuren = {
  achtergrond: '#F7F8F9', wit: '#FFFFFF', vlak: '#ECEFF1', lijn: '#C7CDD2',
  tekst: '#202124', tekst2: '#59636E', donker: '#343A40',
  rood: '#E30613', donkerrood: '#B80610', zachtrood: '#FBDAD9',
  blauw: '#275471', lichtblauw: '#DCEAF3', groen: '#1B7F4F', context: '#B9C3CC',
};
export const letter = {familie: '"Figtree Variable", sans-serif', kop: 800, sterk: 700, gewoon: 600, spatie: '-0.012em'};
export const maten = {
  kop: 136, kopMin: 76, cijfer: 214, cijferCompact: 128, kaartkop: 46, kaartkopMin: 34, ondertitel: 56,
  land: 38, stad: 34, context: 28, titel: 34, bron: 26, uitleg: 44,
};
export const vorm = {radius: 6, rand: `2px solid ${kleuren.lijn}`, schaduw: '0 6px 22px rgba(32,44,56,.16)', lucht: 28};
/** Ruimte voor de knoppen en teksten van TikTok, Reels en Shorts. */
export const zone = {boven: 150, onder: 320, links: 64, rechts: 150};
/** De indeling: links één vaste lijn, de ondertitel op de naad tussen kaart en beeld. */
export const raster = {links: 64, breed: 952, tekstbreed: 866, naad: 990, onderkant: 1600, boven: 1062};
/** Duur in frames bij dertig beelden per seconde. */
export const beweging = {
  klein: 6, kop: 8, venster: 11, kaart: 9, land: 12, cijfer: 16, uit: 6, weg: 22,
  in: Easing.bezier(0.22, 1, 0.36, 1), wissel: Easing.bezier(0.4, 0, 0.2, 1),
};
export const kaart = {
  water: '#A8CBE4', diep: '#97BEDC', land: '#FBFAF8', kust: '#7FA9C9', grens: '#8D969F', regio: '#D5D8DB',
  rivier: '#A8CBE4', weg: '#DEDBD6', stad: '#E9E6E1', aardrand: '#FFFFFF',
  /** Van ver een volle kleur, van dichtbij een lichte tint, zodat een land nooit het hele scherm rood maakt. */
  hoofd: {vlak: '#F2766D', dicht: '#F9CFCB', grens: '#E30613'}, tweede: {vlak: '#7391AB', dicht: '#BCCBD8', grens: '#275471'}, eu: {vlak: '#CBD8F2', dicht: '#DCE5F7', grens: '#7F97C9'},
  naam: '#7C858E',
  /** Lijndikte in schermpixels, van ver (wereld) naar dichtbij (land). */
  lijn: {ver: 1.2, dicht: 2.8, actief: 4, kust: 1.4},
};
export type Rol = 'hoofd' | 'tweede' | 'eu';
