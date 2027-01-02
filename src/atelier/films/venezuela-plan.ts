import type {AardeRegie} from '../b3/aarde.ts';
import {LENS, type OlieRegie} from '../b3/olie.ts';
import {maakBolletje, maakHandboeien, papier, sokkels, telveld, vloot, type Sokkel, type Telveld, type Vloot} from '../b3/onderdelen.ts';
import {PLEKKEN, STADMIDDEN} from '../b3/scene-a-plan.ts';
import {PRODUCTIE} from '../b3/scene-b-plan.ts';
import type {StadRegie} from '../b3/stad.ts';
import type {StudioRegie} from '../b3/studio.ts';
import {stof, B3} from '../b3/licht.ts';
import {vatMetDoppen} from '../b3/voorwerpen.ts';
import {vorm} from '../gereedschap.ts';
import tijden from '../inhoud/venezuela-tijden.json' with {type: 'json'};
import {boven} from '../wereldbol.ts';

/** De 3D-regie van Explainer 1.3. Alle tijden komen uit de stem, zie `momenten` in inhoud/film-venezuela.json. */
export const T = tijden.momenten; export const DUUR = tijden.duur;
export const CARACAS: [number, number] = [-66.9, 10.49], NEWYORK: [number, number] = [-74, 40.7]; const KM = 10 / 6371;
const vakken: AardeRegie['vakken'] = [{lon: [-90, -55], lat: [5, 47], breed: 5120, grens: 2.4, rand: 3.4, fijn: true}, {lon: [-76, -58], lat: [0, 14], breed: 6144, grens: 3, rand: 4.4, fijn: true}];

/** Van de bol naar de stad: het land springt eruit, en op "American bombs" valt de camera in een seconde naar Caracas. */
export const DUIK: AardeRegie = {
  land: 'VEN', plaat: [{op: T.duik + 0.15, weg: [T.stad - 0.75, T.stad - 0.25]}], stad: {map: 'caracas-b3', vak: [-67.25, 10.30, -66.62, 10.68]}, vakken, punten: [{plek: CARACAS, op: T.duik + 1.0, tot: T.stad - 0.5}],
  camera: [boven(T.duik - 0.1, [-58, 4], 44, 32), boven(T.duik + 1.15, [-66.2, 8.6], 13, 32, 14), boven(T.stad - 1.05, [-66.3, 8.9], 12.2, 32, 14, 0, true), boven(T.stad, STADMIDDEN, 64 * KM, 32)],
};
export const PLEK = PLEKKEN.map((p, i) => ({...p, op: [T.plek1, T.plek2, T.plek3][i]}));
export const STAD: StadRegie = {
  map: 'caracas-b3', midden: STADMIDDEN, reliëf: [T.stad - 0.35, T.stad + 0.35], bouw: [T.stad - 0.1, T.stad + 0.6], plekken: PLEK.map(({vlak, plek, steel, op}) => ({vlak, plek, steel, op})),
  camera: [{t: T.stad, van: [0, 64, 0.06], naar: [0, 0, 0], hoek: 32}, {t: T.stad + 1.15, van: [-1, 33, 36], naar: [2.3, 0, 0.9], hoek: 34}, {t: T.stad + 3.2, van: [1.4, 30, 33.4], naar: [2.5, 0, 1.2], hoek: 34, lijn: true}],
};
export const BOOG: AardeRegie = {
  land: 'VEN', plaat: [{op: T.boog - 2}], tweede: {land: 'USA', op: T.boog + 0.1}, vakken, punten: [{plek: CARACAS, op: T.boog - 1}, {plek: NEWYORK, op: T.newyork - 0.25}],
  vlucht: {van: CARACAS, naar: NEWYORK, begin: T.boog, eind: T.newyork, hoogte: 0.05, maat: 0.62},
  camera: [boven(T.boog - 0.05, [-69.5, 16], 13.5, 32, 24), boven(T.newyork, [-72.4, 33.5], 9, 32, 26), boven(T.newyork + 2, [-72.6, 34.5], 8.4, 32, 26, 0, true)],
};
/** Twee documenten. Eerst de aanklacht, later het oordeel van het VN-kantoor. Elke zin is letterlijk, de balken zijn weggelaten tekst. */
export const PAPIER: StudioRegie = {
  grond: '#B9CAD7',
  extra: [
    papier({plek: [0, 0, 0], draai: 0.07, op: T.papier, van: [1.5, 5, 9], kop: 'United States v.\nNicolás Maduro Moros', sub: 'Superseding indictment, unsealed January 3, 2026', balken: [3, 5], regels: ['“… corrupted once-', 'legitimate institutions', 'to import *tons of cocaine*', 'into the United States.”'], stift: T.stift1, maat: 88, voet: 'An accusation. Not tested in court.'}),
    papier({plek: [12, 0, 0], draai: -0.06, op: T.vnblad, van: [-1, 5, 8], kop: 'UN Human Rights Office', sub: 'On the US operation in Venezuela, January 6, 2026', balken: [3, 5], regels: ['“… *violates the*', '*fundamental principle*', '*of international law* …”'], stift: T.stift2, stiftDuur: 0.8, maat: 92, voet: 'A statement. Not a court ruling.'})],
  camera: [
    {t: T.papier, van: [-3, 23, 14], naar: [0, 0, -0.5], hoek: 32}, {t: T.papier + 0.8, van: [0.5, 20, 8], naar: [0, 0, -0.75], hoek: 32}, {t: T.papier + 3.4, van: [0.8, 18.6, 7.2], naar: [0, 0, -0.6], hoek: 32, lijn: true},
    {t: T.vnblad - 0.01, van: [15, 23, 14], naar: [12, 0, -0.5], hoek: 32, lijn: true}, {t: T.vnblad + 0.8, van: [11.6, 20, 8], naar: [12, 0, -0.75], hoek: 32}, {t: T.trumpin + 0.3, van: [11.2, 18.6, 7.2], naar: [12, 0, -0.6], hoek: 32, lijn: true}],
};
/** Honderd vaten voor alle gerapporteerde reserves, en daarachter honderd voor alle olie die in 2025 is opgepompt. */
const VER = 29; export const RESERVES: Telveld = {plek: [0, 0], kolommen: 10, rijen: 10, op: T.vaten - 0.4, rood: T.rood17, deel: 17, roodDuur: 0.75, schim: {op: T.schim, over: 6}};
export const POMPT: Telveld = {plek: [0, VER], kolommen: 10, rijen: 10, op: 0, rood: T.rood1, deel: 1};
export const VATEN: StudioRegie = {
  extra: [telveld(RESERVES), telveld(POMPT)],
  camera: [
    {t: T.vaten, van: [-9, 20, 26], naar: [0, 0, -0.6], hoek: 32}, {t: T.vaten + 0.95, van: [-3, 31.5, 28], naar: [0.15, 0, -0.9], hoek: 32}, {t: T.groep2, van: [-2, 30.6, 27.4], naar: [0.15, 0, -0.9], hoek: 32, lijn: true},
    {t: T.groep2 + 0.95, van: [-2.6, 31.5, 28 + VER], naar: [0.15, 0, VER - 0.9], hoek: 32}, {t: T.samen, van: [-2, 30.6, 27.4 + VER], naar: [0.15, 0, VER - 0.9], hoek: 32, lijn: true}, {t: T.samen + 0.1, van: [-2, 30.5, 27.3 + VER], naar: [0.15, 0, VER - 0.9], hoek: 32, lijn: true}],
};
/** Dezelfde twee velden dicht bij elkaar, voor de vergelijking. Ze staan er al en veranderen niet meer. */
const B2 = 15.5; export const SAMEN: StudioRegie = {ver: 110, extra: [telveld({...RESERVES, op: 0, rood: 0.01, schim: undefined}), telveld({...POMPT, plek: [0, B2], rood: 0.01})], camera: [{t: T.samen, van: [-1, 64, 52], naar: [4.4, 0, 10.4], hoek: 32}, {t: T.samen + 0.5, van: [1.6, 62, 47], naar: [4.4, 0, 10.4], hoek: 32}, {t: T.samen + 3, van: [2.4, 60.5, 46], naar: [4.4, 0, 10.4], hoek: 32, lijn: true}]};
/** Terug naar dezelfde zeventien vaten, nu van dichtbij. Twee derde wordt een schim. */
export const TWIJFEL: StudioRegie = {extra: VATEN.extra!.slice(0, 1), camera: [{t: T.terug, van: [-9, 13, 29], naar: [0, 0.2, 2.2], hoek: 32}, {t: T.terug + 0.7, van: [-5.5, 20, 36.5], naar: [0.3, 0, 1.2], hoek: 32}, {t: T.terug + 4, van: [-3.5, 20, 35.6], naar: [0.3, 0, 1.2], hoek: 32, lijn: true}]};

/** De put. De eerste stand past precies op het laatste beeld van de clip. */
export const OLIE: OlieRegie = {slag: 1.4, fase: 4.0 - 1.4 * T.veld, lens: T.lens, omgeving: true, camera: [
  {t: T.veld - 0.01, van: [4.7, 2.3, 28.8], naar: [4.7, 1.3, 0], hoek: 32}, {t: T.veld + 0.2, van: [4.2, 2.6, 29], naar: [4.6, 1.3, 0], hoek: 32, lijn: true},
  {t: T.lens + 0.3, van: [-2.8, -17.6, 23.6], naar: [1.8, -19.9, 0.7], hoek: 32}, {t: T.omhoog + 0.05, van: [-1.6, -18.2, 22.6], naar: [1.9, -20, 1], hoek: 32, lijn: true},
  {t: T.geld + 0.15, van: [-9.5, 5.6, 41], naar: [3, 1.4, 0], hoek: 32}, {t: T.reeks + 0.1, van: [-11, 6, 40], naar: [3, 1.4, 0], hoek: 32, lijn: true}]};
export const LENSPLEK = LENS.plek;

/** De productie als landschap, met op de vloer wat er bij dat jaar gebeurde. Gelijktijdig is nog geen oorzaak, dat staat in beeld. */
const M = 1, H = 3.4; export const X = (jaar: number) => (jaar - 1998) * M;
export const REEKS: StudioRegie = {
  ver: 130,
  reeks: {x: 0, z: 0, begin: 1998, waarden: PRODUCTIE.map((x) => x / 1000), maat: M, hoog: H, asOp: T.overzicht + 0.3, as: [[1, '1 million'], [2, '2 million'], [3, '3 million']],
    loop: [[T.reeks, 2000], [T.ontslag + 0.35, 2004.5], [T.torens + 0.25, 2017.5], [T.sancties + 0.35, 2021], [T.overzicht + 0.7, 2025]],
    ploeg: {jaar: 2003, aantal: 20, weg: T.ontslag + 0.05, fijn: true, tempo: 1.5}, torens: {jaar: 2014.5, aantal: 74, over: 32, weg: T.torens + 0.1, tempo: 2, rijen: 6, maat: 0.8}, schip: {jaar: 2020.5, dicht: T.sancties + 0.3, z: 14.5}},
  camera: [
    {t: T.reeks, van: [X(1992), 8, 30], naar: [X(2003), 5.6, 0], hoek: 34}, {t: T.ontslag - 0.1, van: [X(1996), 12, 36], naar: [X(2004.4), 4.1, 1], hoek: 34}, {t: T.ontslag + 0.7, van: [X(1996.6), 12, 35.4], naar: [X(2004.5), 4.1, 1], hoek: 34, lijn: true},
    {t: T.torens + 0.1, van: [X(2007), 19, 38], naar: [X(2014), 2.6, 2], hoek: 34}, {t: T.torens + 0.55, van: [X(2007.4), 19, 37.4], naar: [X(2014.1), 2.6, 2], hoek: 34, lijn: true},
    {t: T.sancties + 0.1, van: [X(2030), 18, 49], naar: [X(2020.4), 2.5, 6], hoek: 34}, {t: T.overzicht, van: [X(2030.4), 18, 48.4], naar: [X(2020.5), 2.5, 6], hoek: 34, lijn: true},
    {t: T.overzicht + 0.9, van: [X(2016), 44, 84], naar: [X(2011.6), 3.2, 3], hoek: 34}, {t: T.terug, van: [X(2015), 43, 82.5], naar: [X(2011.6), 3.2, 3], hoek: 34, lijn: true}],
};
export const SCHEPEN: Vloot = {plek: [0, 0], aantal: 4, deel: 3, kleur: T.schepen, draai: T.schepen + 0.5, snelheid: 2.6};
export const VLOOT: StudioRegie = {ver: 110, extra: [vloot(SCHEPEN)], camera: [{t: T.vloot, van: [-38, 13, 8], naar: [-3, 0, -0.3], hoek: 34}, {t: T.schepen + 0.2, van: [-29, 32, 2.6], naar: [3.2, 0, -0.5], hoek: 34}, {t: T.vloot + 5.5, van: [-22, 33, 1.6], naar: [10, 0, -0.5], hoek: 34, lijn: true}]};
/** Drie verklaringen, even hoog. De volgorde is omstreden en wordt dus niet getekend. */
const vat = () => vorm(vatMetDoppen(), stof(B3.blauw2, 'lak'));
export const SOKKELS: Sokkel[] = [{x: -2, z: 4.7, op: T.sokkel1, maak: maakHandboeien, schaal: 1.45, weg: T.kenners + 0.1}, {x: 2.2, z: 0, op: T.sokkel2, maak: vat, schaal: 1.75}, {x: -2, z: -4.7, op: T.sokkel3, maak: () => maakBolletje(-75, ['USA']), schaal: 1.4}];
export const SLOT: StudioRegie = {extra: [sokkels(SOKKELS)], camera: [{t: T.slotvraag, van: [-3, 19, 29], naar: [0, 1, 1], hoek: 32}, {t: T.sokkel1 + 0.4, van: [-1.5, 22, 28.5], naar: [0, 1, 0.1], hoek: 32}, {t: T.kenners, van: [1, 21.8, 28], naar: [0, 1, 0.1], hoek: 32, lijn: true}, {t: T.kenners + 0.6, van: [0.8, 16.8, 21], naar: [0, 1.2, -3.5], hoek: 32}, {t: T.kenners + 4, van: [2, 16.3, 20.3], naar: [0, 1.2, -3.5], hoek: 32, lijn: true}]};
export const MERK: AardeRegie = {land: 'VEN', plaat: [{op: T.bol - 2}], vakken: [vakken[1]], schuif: [[0, 300]], camera: [boven(T.bol, [-66, 8], 15, 32), boven(T.bol + 1.1, [-56, 9], 45, 32), boven(DUUR, [-50, 10], 46, 32, 0, 0, true)]};
