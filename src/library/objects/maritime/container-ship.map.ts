import {CONTAINERS, loting, PALET as K} from '../../materials/palet.ts';
import {blok3, doos3, spiegel2, type Deel, type Kaartmodel, type Punt2} from '../../geography/lichaam.ts';

/** Het containerschip op de kaart: een scherpe boeg, rijen gekleurde stapels en twee smalle torens, de brug voor en de schoorsteen achter. */
const lijn: Punt2[] = [[0.5, 0], [0.475, 0.022], [0.43, 0.048], [0.37, 0.068], [0.29, 0.078], [-0.44, 0.078], [-0.49, 0.072]];
const onder: Punt2[] = [[0.45, 0], [0.43, 0.01], [0.38, 0.03], [0.31, 0.055], [0.22, 0.072], [-0.42, 0.074], [-0.47, 0.05]];
/** Plek van elke stapelgroep langs het schip, met de hoogte van een volle stapel. */
export const GROEPEN = [[0.335, 0.05], [0.262, 0.062], [0.112, 0.072], [0.039, 0.072], [-0.034, 0.072], [-0.107, 0.072], [-0.18, 0.072], [-0.342, 0.066], [-0.415, 0.054]] as const;
const TOP = 0.05;
/** `vulling` van 0 (leeg) tot 1 (vol). De stapels worden lager en daarna vallen er hele groepen weg. */
export const maakKaart = ({vulling = 0.9, zaad = 4}: {vulling?: number; zaad?: number} = {}): Kaartmodel => {
  const lot = loting(zaad);
  let vorig = 0;
  const lading = GROEPEN.flatMap(([v, hoog], g) => [-1, 0, 1].flatMap((r): Deel[] => {
    const a = lot(), b = lot();
    let kleur = Math.floor(a * CONTAINERS.length);
    if (kleur === vorig) kleur = (kleur + 3) % CONTAINERS.length;
    vorig = kleur;
    const breed = v > 0.3 ? 0.032 : 0.046;
    const vol = Math.min(1, Math.max(0, vulling * 1.25 - 0.25 * b));
    const h = Math.round(vol * hoog * (0.82 + 0.18 * b) / 0.012) * 0.012;
    return h < 0.01 ? [] : [doos3(v, r * (breed + 0.0025), TOP + 0.003, 0.064, breed, h, CONTAINERS[kleur], {naam: `lading-${g + 1}`})];
  }));
  const delen: Deel[] = [
    blok3(spiegel2(onder), 0, 0.012, K.menie, {naam: 'romp'}),
    blok3(spiegel2(onder), 0.012, TOP, K.blauw3, {boven: spiegel2(lijn), top: K.blauw1, naam: 'romp'}),
    blok3(spiegel2(lijn.map(([a, b]): Punt2 => [a * 0.975, b * 0.92])), TOP, TOP + 0.002, K.blauw2, {naam: 'dek'}),
    blok3(spiegel2([[0.49, 0], [0.468, 0.02], [0.43, 0.041], [0.395, 0.053]]), TOP + 0.002, TOP + 0.016, K.blauw3, {top: K.blauw1, naam: 'romp'}),
    doos3(0.45, 0, TOP + 0.016, 0.008, 0.008, 0.04, K.wit, {vanaf: 150}),
    ...lading,
    // Voorste toren met de brug.
    doos3(0.187, 0, TOP, 0.03, 0.118, 0.082, K.wit, {naam: 'opbouw'}),
    doos3(0.189, 0, TOP + 0.082, 0.028, 0.158, 0.011, K.glas, {naam: 'brug'}),
    doos3(0.187, 0, TOP + 0.093, 0.036, 0.162, 0.008, K.wit, {naam: 'brug'}),
    doos3(0.187, 0, TOP + 0.101, 0.01, 0.01, 0.028, K.wit, {vanaf: 130}),
    // Achterste toren met de schoorsteen.
    doos3(-0.261, 0, TOP, 0.05, 0.1, 0.062, K.wit, {naam: 'machinekamer'}),
    doos3(-0.261, 0, TOP + 0.062, 0.036, 0.05, 0.042, K.blauw3, {top: K.blauw4, naam: 'schoorsteen'}),
  ];
  return {delen, omvang: [1, 0.16], hoogte: 0.18, waar: 'water'};
};
