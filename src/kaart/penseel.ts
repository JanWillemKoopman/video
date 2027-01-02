import {kleur, letter} from '../thema.ts';
import type {Lens} from './projectie.ts';

type Doek = CanvasRenderingContext2D;
export type Laag = {x: Doek; lens: Lens; f: number};
/**
 * De kleuren en materialen waarmee alles op de kaart wordt getekend. De plek, de beweging en de timing van een
 * voorwerp staan in de gedeelde tekencode. Een thema kiest hier alleen hoe het eruitziet.
 */
export type Penseel = {
  kleur: {creme: string; inkt: string; oranje: string; /** Tekst op een vlak in de accentkleur. */ opAccent: string};
  letter: {kop: string; tekst: string};
  /** Losse kanalen, zodat de tekencode zelf de dekking kan kiezen. */
  rgb: {licht: string; accent: string; dof: string; schokgolf: string; schaduw: string};
  tint: Record<'rood' | 'licht' | 'groen' | 'blauw' | 'oranje', string>;
  spoor: {lucht: string; water: string; baan: string; kern: string; /** Gloed en kern van een vallende ster. */ meteoor: [string, string]};
  /** Materiaal van een voorwerp: geeft bij elke vlakkleur de kleur voor dit thema. */
  materiaal: (kleur: string) => string;
  /** Sterkte van lichtgloed. Op een lichte kaart is dat nul. */
  gloed: number;
  /** Dekking van de slagschaduw van voorwerpen. */
  schaduw: number;
  /** Rand om een voorwerp, van buiten naar binnen: breedte als deel van de gewone rand, en kleur. */
  rand: [number, string][];
  /** Fijne tekenwijze, vanaf versie 9 van het format: een dunne rand, een zachte schaduw van het voorwerp zelf en rustig verschijnen. */
  fijn?: boolean;
  /** De tekening van de voorwerpen. Vanaf versie 10 van het format is dat 2, met een herkenbare auto en een scheepswerf zonder grondplaat. */
  vormen?: number;
  /** Rand om de grotere, uitgewerkte voorwerpen. */
  contour: [number, string][];
  /** Rook: eerst de donkere wolk, dan de lichte bovenkant. */
  rook: [string, number][];
  /** Eigen tekening voor een heel soort object. De gedeelde tekening vervalt dan. */
  eigen: Record<string, (laag: Laag, object: never) => void>;
};
export const STANDAARD: Penseel = {
  kleur: {creme: kleur.creme, inkt: kleur.inkt, oranje: kleur.oranje, opAccent: kleur.inkt}, letter,
  rgb: {licht: '255,243,223', accent: '255,122,31', dof: '92,108,122', schokgolf: '255,255,255', schaduw: '3,9,16'},
  tint: {rood: '255,64,52', licht: '236,246,255', groen: '92,224,138', blauw: '92,168,255', oranje: '255,122,31'},
  spoor: {lucht: '240,248,255', water: '240,248,255', baan: '255,122,60', kern: '255,244,222', meteoor: ['130,200,255', '255,255,255']},
  materiaal: (k) => k,
  gloed: 1,
  schaduw: 0.34,
  rand: [[2, 'rgba(6,14,22,.88)']],
  contour: [[13, kleur.creme], [6, kleur.inkt]],
  rook: [['58,62,68', 0.85], ['176,182,188', 0.6]],
  eigen: {},
};
/** Het penseel van dit moment. `Kaartobjecten` zet het vlak voor het tekenen, en tekenen loopt in één keer door. */
export let penseel = STANDAARD;
export const pakPenseel = (p: Penseel) => {
  penseel = p;
};
