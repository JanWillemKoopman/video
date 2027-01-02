import {BREED, FPS, HOOG} from '../maten.ts';
import type {Stand} from './camera.ts';
import {klem} from './geo.ts';
import {bol, maakLens, projecteer} from './projectie.ts';

/**
 * Een satellietbeeld is alleen te zien zolang het het hele scherm vult. Ruim voordat de camera zo ver weg is dat er een rand in
 * beeld komt, is het al opgelost in de gewone kaart. Bij het inzoomen komt het pas op als het scherm helemaal gevuld kan worden.
 * De kaart eronder is op elk moment compleet, dus er wordt niets uitgerekt en niets verzonnen.
 */
type VakGrens = [number, number, number, number];
/** De rand van het beeld zelf vervaagt over dit deel. Hij hoort nooit in beeld te komen, dit is alleen het vangnet. */
export const RAND = 0.035;
/** Zo lang duurt het oplossen. Kort genoeg om bij de vlucht te horen, lang genoeg om geen sprong in kleur te zijn. */
export const OPLOSSEN = Math.round(FPS * 0.45);

/** Vult het beeld op deze stand het hele scherm? Rekent met de echte projectie, dus ook gekanteld of dicht bij een pool. */
export const vultScherm = (s: Stand, [w, z, o, n]: VakGrens): boolean => {
  const [rx, ry] = [(o - w) * RAND, (n - z) * RAND];
  let [w1, z1, o1, n1] = [w + rx, z + ry, o - rx, n - ry];
  // Van ver is een vak van een stad een stip. Dan hoeft er niets nagerekend te worden.
  if (s.lon < w1 || s.lon > o1 || s.lat < z1 || s.lat > n1 || s.breedte > (n1 - z1) * 111.2 * 3) return false;
  // Kijkt de camera schuin, dan ligt een verre rand achter de camera en projecteert hij op een onzinnige plek. Een rand die verder weg
  // ligt dan het scherm ooit reikt, mag dichterbij worden gerekend.
  if (s.kanteling) {
    const [ns, ow] = [s.breedte / 111.2, s.breedte / (111.2 * Math.cos((s.lat * Math.PI) / 180))];
    [w1, z1, o1, n1] = [Math.max(w1, s.lon - 3 * ow), Math.max(z1, s.lat - 1.5 * ns), Math.min(o1, s.lon + 3 * ow), Math.min(n1, s.lat + 5 * ns)];
  }
  const lens = maakLens(s);
  const N = 16;
  const ring = [[w1, z1, o1, z1], [o1, z1, o1, n1], [o1, n1, w1, n1], [w1, n1, w1, z1]].flatMap(([a, b, c, d]) => Array.from({length: N}, (_, i) => projecteer(lens, bol(a + ((c - a) * i) / N, b + ((d - b) * i) / N))));
  if (ring.some((p) => !p)) return false;
  // Het middelpunt ligt binnen het vak. Loopt er dan geen stukje rand door het scherm, dan is het hele scherm gevuld.
  return ring.every((p, i) => !snijdt(p!, ring[(i + 1) % ring.length]!));
};
/** Komt een lijnstuk ergens binnen het scherm? */
const snijdt = (p: [number, number], q: [number, number]): boolean => {
  let [a, b] = [0, 1];
  for (const [van, naar, min, max] of [[p[0], q[0], 0, BREED], [p[1], q[1], 0, HOOG]]) {
    const d = naar - van;
    if (Math.abs(d) < 1e-9) { if (van < min || van > max) return false; continue; }
    const [x, y] = [(min - van) / d, (max - van) / d];
    a = Math.max(a, Math.min(x, y));
    b = Math.min(b, Math.max(x, y));
  }
  return a <= b;
};

/** Hoe sterk een satellietbeeld op elk frame te zien is, gerekend over de hele camerabaan. Kijkt vooruit en terug naar het eerste frame waarop het niet past. */
export const maakSatellietzicht = (stand: (t: number) => Stand, vak: VakGrens): ((f: number) => number) => {
  const al = new Map<number, boolean>();
  const past = (f: number) => {
    if (!al.has(f)) al.set(f, vultScherm(stand(Math.max(0, f) / FPS), vak));
    return al.get(f)!;
  };
  return (f) => {
    let ver = 0;
    while (ver < OPLOSSEN && past(f + ver) && past(f - ver)) ver++;
    const p = klem(ver / OPLOSSEN);
    return p * p * (3 - 2 * p);
  };
};
