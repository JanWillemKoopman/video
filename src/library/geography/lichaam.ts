import type {Kader, Scherm, Vlak} from '../../kaart/blok.ts';
import {mengRgb, PALET, rgb, type Rgb} from '../materials/palet.ts';

/**
 * Het vormenstelsel van de kaartuitvoeringen. Een voorwerp is een lijst bolle delen in zijn eigen eenheden: vooruit, rechts en omhoog.
 * `beeld` zet die delen met het bestaande `Kader` van de kaart op het scherm, in de goede volgorde en met licht van linksboven.
 * Alles is rekenwerk zonder canvas, zodat de tests het in Node kunnen narekenen.
 */
export type V3 = [number, number, number];
export type Punt2 = [number, number];
export type Zijde = {p: V3[]; n: V3; kleur: string};
export type Deel = {naam?: string; zijden: Zijde[]; min: V3; max: V3; /** Zo breed moet het hele voorwerp ogen, in schermpixels per eenheid, voordat dit detail zichtbaar wordt. */ vanaf?: number};
export type Kaartmodel = {delen: Deel[]; /** Lengte en breedte in eenheden, zoals OMVANG in src/kaart/schaal.ts. */ omvang: [number, number]; hoogte: number; waar: 'water' | 'lucht' | 'grond'};
type Merk = {naam?: string; vanaf?: number};

const min3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kruis = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Maakt van losse vlakken één bol deel. De normaal wijst altijd van het midden af, dus de draairichting van de punten doet er niet toe. */
export const deel = (vlakken: [V3[], string][], merk: Merk = {}): Deel => {
  const alle = vlakken.flatMap(([p]) => p);
  const min = [0, 1, 2].map((i) => Math.min(...alle.map((p) => p[i]))) as V3, max = [0, 1, 2].map((i) => Math.max(...alle.map((p) => p[i]))) as V3;
  const hart = [0, 1, 2].map((i) => alle.reduce((s, p) => s + p[i], 0) / alle.length) as V3;
  const zijden = vlakken.flatMap(([p, kleur]): Zijde[] => {
    // Newell: klopt ook als twee punten samenvallen.
    let n: V3 = [0, 0, 0];
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])]; });
    if (Math.hypot(...n) < 1e-9) return [];
    n = norm(n);
    const m = [0, 1, 2].map((i) => p.reduce((s, q) => s + q[i], 0) / p.length) as V3;
    return [{p, n: dot(n, min3(m, hart)) < 0 ? [-n[0], -n[1], -n[2]] : n, kleur}];
  });
  return {...merk, zijden, min, max};
};
/** Een lichaam tussen twee of meer ringen met evenveel punten, met een vlak aan elk uiteinde. */
export const huid = (ringen: V3[][], kleur: string | ((ring: number, zijde: number) => string), merk?: Merk, kap: [string?, string?] = []): Deel => {
  const k = (i: number, j: number) => (typeof kleur === 'string' ? kleur : kleur(i, j));
  const n = ringen[0].length;
  return deel([[ringen[0], kap[0] ?? k(0, 0)], ...ringen.slice(1).flatMap((r, i) => r.map((_, j): [V3[], string] => [[ringen[i][j], ringen[i][(j + 1) % n], r[(j + 1) % n], r[j]], k(i, j)])), [ringen.at(-1)!, kap[1] ?? k(ringen.length - 2, 0)]], merk);
};
/** Staand blok op een plattegrond. `boven` mag een andere omtrek hebben, `top` een andere kleur. */
export const blok3 = (onder: Punt2[], z0: number, z1: number, kleur: string, {boven = onder, top = kleur, ...merk}: {boven?: Punt2[]; top?: string} & Merk = {}) =>
  huid([onder.map(([a, b]): V3 => [a, b, z0]), boven.map(([a, b]): V3 => [a, b, z1])], kleur, merk, [kleur, top]);
/** Rechthoekig blok met midden, lengte, breedte en hoogte. */
export const doos3 = (v: number, r: number, z: number, l: number, b: number, h: number, kleur: string, extra: {top?: string} & Merk = {}) => blok3([[v - l / 2, r - b / 2], [v + l / 2, r - b / 2], [v + l / 2, r + b / 2], [v - l / 2, r + b / 2]], z, z + h, kleur, extra);
/** Een rechte balk tussen twee punten, met een vierkante doorsnede. */
export const balk3 = (a: V3, b: V3, dik: number, kleur: string, merk?: Merk, hoog = dik) => {
  const as = norm(min3(b, a));
  const zij = norm(Math.abs(as[2]) > 0.95 ? kruis(as, [0, 1, 0]) : kruis(as, [0, 0, 1])), op = norm(kruis(zij, as));
  const ring = (p: V3): V3[] => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => [0, 1, 2].map((i) => p[i] + (zij[i] * s * dik) / 2 + (op[i] * t * hoog) / 2) as V3);
  return huid([ring(a), ring(b)], kleur, merk);
};
/** Ronde vorm langs een as, met per stap een plek en een straal. */
export const buis3 = (stappen: [plek: number, straal: number, zakt?: number][], as: 'v' | 'z', midden: Punt2, n: number, kleur: string | ((ring: number, zijde: number) => string), merk?: Merk, kap?: [string?, string?]) =>
  huid(stappen.map(([q, s, zakt = 0]) => Array.from({length: n}, (_, i): V3 => { const h = ((i + 0.5) / n) * 2 * Math.PI; const [c, d] = [Math.cos(h) * s, Math.sin(h) * s]; return as === 'v' ? [q, midden[0] + c, midden[1] + d + zakt] : [midden[0] + c, midden[1] + d, q]; })), kleur, merk, kap);
export const spiegel2 = (p: Punt2[]): Punt2[] => [...p, ...p.toReversed().filter(([, b]) => Math.abs(b) > 1e-9).map(([a, b]): Punt2 => [a, -b])];

/** Kijkrichting en schermassen, afgelezen uit het kader zelf. Zo werkt een voorwerp met elke camera en elke kaartstand. */
export const blik = (k: Kader, h = 0) => {
  const e = 0.25;
  const q = [k(e, 0, h), k(-e, 0, h), k(0, e, h), k(0, -e, h), k(0, 0, h + e), k(0, 0, h)];
  if (q.some((p) => !p)) return null;
  const [v1, v0, r1, r0, z1, z0] = q as Scherm[];
  const x: V3 = [(v1[0] - v0[0]) / (2 * e), (r1[0] - r0[0]) / (2 * e), (z1[0] - z0[0]) / e];
  const y: V3 = [(v1[1] - v0[1]) / (2 * e), (r1[1] - r0[1]) / (2 * e), (z1[1] - z0[1]) / e];
  const d = norm(kruis(x, y));
  return {naar: (d[2] < 0 ? [-d[0], -d[1], -d[2]] : d) as V3, rechts: norm(x), op: norm([-y[0], -y[1], -y[2]]), px: Math.hypot(...x)};
};
/** Licht van linksboven, vast op het scherm, net als de schaduwen van de bestaande voorwerpen. */
const LICHT = norm([-0.5, 0.52, 0.7]);
/** Zo valt elke kleur uit in de volle schaduw: donkerder en koeler, nooit zwart. */
const SCHADUW: V3 = [0.6, 0.72, 0.83];
export const belicht = (kleur: string, n: V3, b: {naar: V3; rechts: V3; op: V3}): Rgb => {
  const licht = Math.min(1, Math.max(0, dot(n, b.rechts) * LICHT[0] + dot(n, b.op) * LICHT[1] + dot(n, b.naar) * LICHT[2]) * 1.18);
  return rgb(kleur).map((c, i) => c * (1 + (SCHADUW[i] - 1) * 0.72 * (1 - licht))) as Rgb;
};

/** Tekenvolgorde van ver naar dichtbij. Twee delen die door een vlak te scheiden zijn, staan altijd goed. Alleen verstrengelde delen gaan op afstand. */
export const volgorde = (delen: Deel[], naar: V3): number[] => {
  const n = delen.length, E = 1e-4;
  const diep = delen.map((d) => dot([0, 1, 2].map((i) => (d.min[i] + d.max[i]) / 2) as V3, naar));
  /** 1 als a voor b ligt, -1 als hij erachter ligt, 0 als het niet uitmaakt of als ze niet te scheiden zijn. Dan beslist de afstand. */
  const voor = (a: number, b: number) => {
    let plus = false, min = false;
    for (let i = 0; i < 3; i++) {
      const s = delen[a].min[i] >= delen[b].max[i] - E ? 1 : delen[b].min[i] >= delen[a].max[i] - E ? -1 : 0;
      if (!s || Math.abs(naar[i]) < 1e-6) { if (s) return 0; continue; }
      if (s * naar[i] > 0) plus = true; else min = true;
    }
    return plus === min ? 0 : plus ? 1 : -1;
  };
  const wacht = new Array<number>(n).fill(0), na: number[][] = delen.map(() => []);
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const s = voor(a, b); if (s > 0) { na[b].push(a); wacht[a]++; } else if (s < 0) { na[a].push(b); wacht[b]++; } }
  const uit: number[] = [], klaar = new Array<boolean>(n).fill(false);
  while (uit.length < n) {
    let best = -1, vast = -1;
    for (let i = 0; i < n; i++) if (!klaar[i]) { if (vast < 0 || diep[i] < diep[vast]) vast = i; if (wacht[i] <= 0 && (best < 0 || diep[i] < diep[best])) best = i; }
    const i = best < 0 ? vast : best;
    klaar[i] = true; uit.push(i); for (const j of na[i]) wacht[j]--;
  }
  return uit;
};

export type Nadruk = {/** Naam van het onderdeel dat rood wordt. */ deel: string; /** Van 0 naar 1. */ u: number};
const klem = (x: number) => Math.min(1, Math.max(0, x));
/**
 * De zichtbare vlakken van een voorwerp, klaar voor `teken3d` en `zachteSchaduw` uit src/kaart/vormen.ts.
 * De kleur staat als rgba in het vlak, zodat het materiaalfilter van de oudere voorwerpen er niet nog een keer overheen gaat.
 */
export const beeld = (m: Kaartmodel, k: Kader, {hoogte = 0, kleuren = {}, nadruk}: {hoogte?: number; /** Vervangt een paletkleur door een andere. */ kleuren?: Record<string, string>; nadruk?: Nadruk} = {}): Vlak[] => {
  const b = blik(k, hoogte);
  if (!b) return [];
  const delen = m.delen.filter((d) => !d.vanaf || b.px > d.vanaf * 0.85);
  return volgorde(delen, b.naar).flatMap((i) => {
    const d = delen[i], dek = d.vanaf ? klem((b.px / d.vanaf - 0.85) / 0.3) : 1;
    return d.zijden.flatMap((z): Vlak[] => {
      if (dot(z.n, b.naar) <= 0.001) return [];
      const punten = z.p.map(([v, r, h]) => k(v, r, h + hoogte));
      if (punten.some((p) => !p)) return [];
      let c = belicht(kleuren[z.kleur] ?? z.kleur, z.n, b);
      if (nadruk && nadruk.u > 0) c = d.naam === nadruk.deel ? mengRgb(c, belicht(PALET.rood, z.n, b), nadruk.u) : mengRgb(c, [232, 236, 240], 0.45 * nadruk.u);
      return [{punten: punten as Scherm[], kleur: `rgba(${c.map(Math.round).join(',')},${Math.round(dek * 1000) / 1000})`}];
    });
  });
};
/** De schaduw op de grond: elk vlak langs het licht naar beneden geschoven. Zo zit hij vast aan de voet van het voorwerp, hoe hoog het ook is. */
export const schaduwvlakken = (m: Kaartmodel, k: Kader, hoogte = 0): Scherm[][] => {
  const b = blik(k);
  if (!b) return [];
  // Naar rechtsonder op het scherm, teruggerekend naar de grond.
  const g = (s: V3): Punt2 => { const l = Math.hypot(s[0], s[1]) || 1; return [s[0] / l, s[1] / l]; };
  const [re, om] = [g(b.rechts), g([-b.op[0], -b.op[1], 0])];
  const S = m.waar === 'lucht' ? 0.95 : 0.42;
  const [dv, dr] = [(re[0] * 0.75 + om[0] * 0.5) * S, (re[1] * 0.75 + om[1] * 0.5) * S];
  return m.delen.filter((d) => !d.vanaf).flatMap((d) => d.zijden.filter((z) => z.n[2] > 0.05 || Math.abs(z.n[2]) <= 0.05 && m.hoogte > 0.15).flatMap((z) => {
    const p = z.p.map(([v, r, h]) => k(v + (h + hoogte) * dv, r + (h + hoogte) * dr, 0));
    return p.some((q) => !q) ? [] : [p as Scherm[]];
  }));
};
