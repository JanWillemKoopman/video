import type {Aflevering, Tijdlijn} from '../aflevering.ts';
import {geoOpKlok} from '../geo/klok.ts';
import {naamkanten, strookDoos, strookVan} from '../geo/labels.ts';
import type {Stand} from '../kaart/camera.ts';
import {AARDSTRAAL, bol, maakLens, projecteer, type Lens, type V3} from '../kaart/projectie.ts';
import {BREED, HOOG} from '../maten.ts';
import {bezetting, type Beelden} from '../visuals/kaartruimte.ts';
import type {Vak} from '../visuals/stijl.ts';
import {bezetTot, kopkaarten} from '../wissel.ts';
import type {Onderwerp} from './onderwerpen.ts';
import {GRENS, type Doos, type Prioriteit} from './soorten.ts';

/**
 * De uitsnede: zoekt de camerastand waarin de onderwerpen zo groot mogelijk in de vrije ruimte van het scherm staan. Dit ene
 * rekenstuk dekt een land, een haven, een route en de hele bol. Wat er verschilt, zit in de onderwerpen.
 */
const RAD = Math.PI / 180;
const KM = 111.2;
const klem = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export type Bezet = {door: string; doos: Doos; /** Namen die hier bewust achter mogen verdwijnen. */ mag: string[]};

/** Alles wat er op een frame boven de kaart staat, met zijn echte maat op dat moment. */
export const maakBezet = (a: Aflevering, t: Tijdlijn, i: number, vak: Vak, beelden: Beelden) => {
  const visuals = bezetting(a, t, i, vak, beelden);
  const koppen = kopkaarten(a, t);
  const geo = geoOpKlok(a, t, i);
  const al = new Map<number, Bezet[]>();
  return (f: number): Bezet[] => {
    if (al.has(f)) return al.get(f)!;
    const uit: Bezet[] = visuals(f).map((v) => ({...v, doos: [v.doos[0] - GRENS.lucht, v.doos[1] - GRENS.lucht, v.doos[2] + GRENS.lucht, v.doos[3] + GRENS.lucht]}));
    const kop = koppen.find((k) => f >= k.van && f < k.tot);
    // Een kop van meer dan twintig tekens breekt af in twee regels.
    if (kop) uit.push({door: 'kop', doos: [40, 140, 980, kop.hoog ?? (kop.kop.length > 20 ? 596 : 392)], mag: []});
    const strook = strookVan(geo, f, bezetTot(koppen, 0, f));
    if (strook) uit.push({door: 'strook', doos: strookDoos(strook, vak.strook, (a.cameravoering?.versie ?? 0) >= 2), mag: []});
    al.set(f, uit);
    return uit;
  };
};

/** Alle grootste lege rechthoeken in het veld. Er staan hooguit een paar dingen tegelijk, dus alles proberen is snel genoeg. */
export const legeVakken = (bezet: Doos[], veld: Doos = GRENS.veld): Doos[] => {
  let rij: Doos[] = [veld];
  for (const b of bezet) rij = rij.flatMap((v): Doos[] => {
    if (b[0] >= v[2] || b[2] <= v[0] || b[1] >= v[3] || b[3] <= v[1]) return [v];
    return ([[v[0], v[1], v[2], b[1]], [v[0], b[3], v[2], v[3]], [v[0], v[1], b[0], v[3]], [b[2], v[1], v[2], v[3]]] as Doos[]).filter((d) => d[2] - d[0] >= 200 && d[3] - d[1] >= 130);
  });
  const binnen = (x: Doos, y: Doos) => x[0] >= y[0] && x[1] >= y[1] && x[2] <= y[2] && x[3] <= y[3];
  return rij.filter((v, k) => !rij.some((w, j) => j !== k && binnen(v, w) && (!binnen(w, v) || j < k))).sort((x, y) => (y[2] - y[0]) * (y[3] - y[1]) - (x[2] - x[0]) * (x[3] - x[1])).slice(0, 6);
};

/** Half zo breed als een satellietbeeld echt te gebruiken is, zonder zijn vervagende rand. */
const bruikbaar = (vak: NonNullable<Onderwerp['vak']>) => {
  const [w, z, o, n] = vak;
  const [rx, ry] = [(o - w) * GRENS.vakrand, (n - z) * GRENS.vakrand];
  return [w + rx, z + ry, o - rx, n - ry];
};
/** Schuift en zoomt tot het hele scherm binnen het satellietbeeld valt. Van zo dichtbij is de aarde vlak. */
/** Boven een satellietbeeld kan de camera alleen schuin kijken als het beeld ver genoeg doorloopt. Anders komt de rand in zicht en blijft hij recht. */
export const schuinOpFoto = (s: Stand, vak: NonNullable<Onderwerp['vak']>, kantel?: number): Stand => {
  if (!kantel) return s;
  const graad = 111.2;
  const [ns, ow] = [(s.breedte * 2.4) / graad, (s.breedte * 1.2) / (graad * Math.cos((s.lat * Math.PI) / 180))];
  return s.lat + ns < vak[3] && s.lat - ns / 2 > vak[1] && s.lon - ow > vak[0] && s.lon + ow < vak[2] ? {...s, kanteling: kantel} : s;
};
export const binnenVak = (s: Stand, vak: NonNullable<Onderwerp['vak']>): Stand => {
  const [w, z, o, n] = bruikbaar(vak);
  const c = Math.cos(((z + n) / 2) * RAD) * KM;
  const breedte = Math.min(s.breedte, (o - w) * c, ((n - z) * KM * BREED) / HOOG);
  const hoog = (breedte * HOOG) / BREED;
  return {...s, breedte, kanteling: 0, lon: klem(s.lon, w + breedte / 2 / c, o - breedte / 2 / c), lat: klem(s.lat, z + (hoog * (1 - s.hoogte)) / KM, n - (hoog * s.hoogte) / KM)};
};
/** Valt er een rand van het satellietbeeld binnen het scherm? */
export const randTeZien = (s: Stand, vak: NonNullable<Onderwerp['vak']>): boolean => {
  const [w, z, o, n] = vak;
  const c = Math.cos(((z + n) / 2) * RAD) * KM;
  const hoog = (s.breedte * HOOG) / BREED;
  return s.lon - s.breedte / 2 / c < w || s.lon + s.breedte / 2 / c > o || s.lat - (hoog * (1 - s.hoogte)) / KM < z || s.lat + (hoog * s.hoogte) / KM > n;
};

export const midden3 = (p: V3[]): V3 => {
  // Het midden van de grootste spreiding, dus een dichtbezette kust trekt de camera niet naar zich toe.
  const som = p.reduce((q, v) => [q[0] + v[0], q[1] + v[1], q[2] + v[2]] as V3, [0, 0, 0] as V3);
  const l = Math.hypot(...som) || 1;
  return som.map((v) => v / l) as V3;
};
/** Grootste hoek tot het midden, in radialen. */
const ver3 = (p: V3[]) => { const m = midden3(p); return Math.max(...p.map((q) => Math.acos(klem(q[0] * m[0] + q[1] * m[1] + q[2] * m[2], -1, 1)))); };
const naarPlek = (p: V3) => ({lon: Math.atan2(p[1], p[0]) / RAD, lat: Math.asin(klem(p[2], -1, 1)) / RAD});
const inEuropa = (lon: number, lat: number) => lon > -12 && lon < 42 && lat > 34 && lat < 72;

export type Pas = {rand: V3[]; om?: Onderwerp['om']}[];
/**
 * Past de punten in een rechthoek op het scherm. De camera wordt een paar keer bijgesteld met de echte projectie, zodat ook de
 * bolling, de kanteling en de vaste maat van namen meetellen. Links of rechts uitwijken gaat door de aarde te draaien.
 */
export const pas = (delen: Pas, kader: Doos, {kanteling = 0, min = GRENS.dichtst, max = GRENS.bol, marge = 26}: {kanteling?: number; min?: number; max?: number; marge?: number} = {}): Stand => {
  const alle = delen.flatMap((d) => d.rand);
  const m = naarPlek(midden3(alle));
  const ver = Math.max(...alle.map((p) => Math.acos(klem(p[0] * Math.cos(m.lat * RAD) * Math.cos(m.lon * RAD) + p[1] * Math.cos(m.lat * RAD) * Math.sin(m.lon * RAD) + p[2] * Math.sin(m.lat * RAD), -1, 1)))) * AARDSTRAAL;
  const [fx, fy] = [(kader[0] + kader[2]) / 2, (kader[1] + kader[3]) / 2];
  const [fw, fh] = [Math.max(60, kader[2] - kader[0] - 2 * marge), Math.max(60, kader[3] - kader[1] - 2 * marge)];
  let s: Stand = {...m, breedte: klem((2 * ver * BREED) / Math.min(fw, fh), min, max), kanteling, hoogte: klem(fy / HOOG, 0.08, 0.72), draaiing: 0};
  for (let k = 0; k < 36; k++) {
    const lens = maakLens(s);
    let [x0, y0, x1, y1, weg] = [Infinity, Infinity, -Infinity, -Infinity, 0];
    for (const d of delen) {
      const om = d.om ?? [10, 10, 10, 10];
      for (const p of d.rand) {
        const q = projecteer(lens, p);
        if (!q) { weg++; continue; }
        x0 = Math.min(x0, q[0] - om[0]); x1 = Math.max(x1, q[0] + om[2]); y0 = Math.min(y0, q[1] - om[1]); y1 = Math.max(y1, q[1] + om[3]);
      }
    }
    // Ligt er iets achter de horizon, dan eerst verder weg. Past het ook dan niet, dan telt wat er wel te zien is.
    if (weg && s.breedte < max * 0.995) { s = {...s, breedte: Math.min(max, s.breedte * 1.3)}; continue; }
    if (x1 < x0) break;
    const schaal = Math.max((x1 - x0) / fw, (y1 - y0) / fh);
    const kmpp = s.breedte / BREED;
    const demp = s.breedte > 5000 ? 0.55 : 0.85;
    const breedte = klem(s.breedte * klem(schaal, 0.45, 2.2) ** 0.85, min, max);
    const lat = klem(s.lat - (((y0 + y1) / 2 - fy) * kmpp * demp) / KM, -84, 84);
    s = {...s, breedte, lat, lon: s.lon + (((x0 + x1) / 2 - fx) * kmpp * demp) / (KM * Math.max(0.12, Math.cos(lat * RAD)))};
  }
  return {...s, lon: ((((s.lon + 180) % 360) + 360) % 360) - 180};
};

/** Een punt is 1 als het vrij in het veld staat. Vlak bij een rand telt het half, zodat een verschil van een pixel nooit beslist. */
const vrijheid = ([x, y]: [number, number], voor: Bezet[], naam: string): number => {
  const [a, b, c, d] = GRENS.veld;
  let v = klem((Math.min(x - a, c - x, y - b, d - y) + 12) / 24, 0, 1);
  for (const z of voor) if (!z.mag.includes(naam)) v = Math.min(v, klem((Math.max(z.doos[0] - x, x - z.doos[2], z.doos[1] - y, y - z.doos[3]) + 6) / 12, 0, 1));
  return v;
};
export type Meting = {naam: string; prio: Prioriteit; soort: Onderwerp['soort']; /** Deel dat vrij te zien is. */ zicht: number; /** Grootste maat op het scherm in pixels. */ maat: number; door: string[]};
/** Hoe een onderwerp er in een stand uitziet. De planning en de controle meten allebei hiermee. */
export const meet = (o: Onderwerp, prio: Prioriteit, s: Stand, voor: Bezet[], lens = maakLens(s)): Meting => {
  let som = 0;
  let achter = 0;
  const door = new Set<string>();
  for (const p of o.vul) {
    const q = projecteer(lens, p);
    if (!q) { door.add('horizon'); continue; }
    const v = vrijheid(q, voor, o.naam);
    som += v;
    if (v < 0.5) {
      const z = voor.find((b) => q[0] > b.doos[0] && q[0] < b.doos[2] && q[1] > b.doos[1] && q[1] < b.doos[3]);
      door.add(z?.door ?? 'rand');
      if (z) achter++;
    }
  }
  // Een groot land herkent de kijker ook als een portret er een stuk van bedekt: de omtrek loopt eromheen door. Buiten beeld is echt weg.
  let maat = 0;
  if (o.soort !== 'punt' || o.maat) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of o.rand) { const q = projecteer(lens, p); if (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } }
    if (x1 >= x0) maat = o.soort === 'lijn' ? Math.hypot(x1 - x0, y1 - y0) : Math.sqrt(Math.max(1, x1 - x0) * Math.max(1, y1 - y0));
  }
  const loopt = o.soort === 'land' || o.soort === 'vlak' ? 0.65 * klem((maat - GRENS.goed) / 400, 0, 1) : 0;
  return {naam: o.naam, prio, soort: o.soort, zicht: Math.min(1, (som + achter * loopt) / o.vul.length / (o.haalbaar ?? 1)), maat, door: [...door]};
};

/** Welke afstand past bij een plek zonder eigen vorm. */
export const puntband = (lon: number, lat: number) => (inEuropa(lon, lat) ? GRENS.punt.europa : GRENS.punt.wereld);
/** Van klein naar goed te herkennen, en daarna nog een beetje beter tot het onderwerp het beeld vult. */
const maatcijfer = (px: number) => 0.8 * klem((px - 45) / (GRENS.goed - 45), 0, 1) + 0.2 * klem((px - GRENS.goed) / 380, 0, 1);
const WEEG: Record<Prioriteit, number> = {1: 1, 2: 0.35, 3: 0.1, 4: 0};
/**
 * Hoeveel de namen over elkaar vallen, als deel van een naam. Vaste namen staan er eerst, daarna kiest elke plek zijn beste kant,
 * net als in de film. Zo ziet de camera dat een groep plekken van te ver af een onleesbare stapel wordt.
 */
export const drukte = (rij: Onderwerp[], lens: Lens): number => {
  const met = rij.filter((o) => o.naamvak).sort((x, y) => Number(!!y.naamvak!.vast) - Number(!!x.naamvak!.vast));
  const klaar: Doos[] = [];
  let som = 0;
  for (const o of met) {
    const n = o.naamvak!;
    const q = projecteer(lens, n.vast ?? bol(...o.midden));
    if (!q) continue;
    let beste: {d: Doos; deel: number} | undefined;
    for (const [dx, dy] of n.kanten ?? (n.vast ? [[0, n.dy ?? 0]] : naamkanten(n.land ? 'land' : 'stad', n.b, n.h))) {
      const d: Doos = [q[0] + dx - n.b / 2, q[1] + dy - n.h / 2, q[0] + dx + n.b / 2, q[1] + dy + n.h / 2];
      const deel = klaar.reduce((x, k) => x + Math.max(0, Math.min(d[2], k[2]) - Math.max(d[0], k[0])) * Math.max(0, Math.min(d[3], k[3]) - Math.max(d[1], k[1])), 0) / (n.b * n.h);
      if (!beste || deel < beste.deel) beste = {d, deel};
    }
    klaar.push(beste!.d);
    som += beste!.deel;
  }
  return som;
};
/** Van 0 tot 1: laat deze stand op dit moment zien wat er te zien moet zijn, en groot genoeg? */
export const oordeel = (rij: {o: Onderwerp; prio: Prioriteit}[], s: Stand, voor: Bezet[]): number => {
  const lens = maakLens(s);
  const telt = rij.filter((r) => r.o.soort !== 'foto' && WEEG[r.prio]);
  if (!telt.length) return 0.8;
  const los = (o: Onderwerp) => o.soort === 'punt' && !o.maat;
  const vormen = telt.some((r) => r.prio === 1 && !los(r.o));
  const punten = telt.filter((r) => r.prio === 1 && los(r.o)).map((r) => r.o);
  const foto = rij.some((r) => r.o.soort === 'foto');
  const [dicht, ver] = foto ? GRENS.foto[punten[0]?.stad ? 'stad' : 'plek'] : puntband(s.lon, s.lat);
  let nabij = s.breedte > ver ? 1 / (1 + Math.log(s.breedte / ver)) : s.breedte < dicht ? 1 / (1 + 0.8 * Math.log(dicht / s.breedte)) : 1;
  // Een paar plekken samen zijn ook een vorm. Staan ze op een kluitje, dan zegt hun ligging niets meer.
  if (punten.length > 1) {
    const op = punten.map((o) => projecteer(lens, bol(...o.midden))).filter((q) => !!q);
    const ver = Math.max(0, ...op.flatMap((p) => op.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
    if (ver > 20) nabij = Math.max(maatcijfer(ver), vormen ? 0 : Math.min(nabij, 0.8));
  }
  const gemeten = telt.map(({o, prio}) => ({o, prio, m: meet(o, prio, s, voor, lens)}));
  // Ligt een plek op een land dat de kijker in zijn geheel herkent, dan is dat de beste omgeving die er is.
  if (punten.length && gemeten.some(({o, prio, m}) => o.soort === 'land' && prio < 3 && m.zicht > 0.85 && m.maat >= GRENS.goed)) nabij = 1;
  const druk = drukte(rij.map((r) => r.o), lens);
  let [som, gewicht, slechtst] = [0, 0, 1];
  for (const {o, prio, m} of gemeten) {
    const maat = los(o) ? (vormen && punten.length < 2 ? 1 : nabij) : maatcijfer(m.maat);
    som += WEEG[prio] * m.zicht * (0.5 + 0.5 * maat);
    gewicht += WEEG[prio];
    if (prio === 1) slechtst = Math.min(slechtst, m.zicht);
  }
  return som / gewicht - Math.min(0.3, druk * 0.22) - 0.6 * Math.max(0, GRENS.zicht[1] - slechtst);
};
/** Rekent uit welk deel van een vlak of lijn binnen het satellietbeeld eronder te zien kan zijn. */
export const zetHaalbaar = (alle: Onderwerp[]): Onderwerp[] => alle.map((o) => {
  const foto = alle.find((x) => x.vak && x.van < o.tot && x.tot > o.van);
  if (!foto || o === foto || (o.soort !== 'vlak' && o.soort !== 'lijn')) return o;
  const [lon, lat] = foto.midden;
  const {zicht} = meet({...o, haalbaar: 1}, 1, binnenVak({lon, lat, breedte: 1e5, kanteling: 0, hoogte: 0.42, draaiing: 0}, foto.vak!), []);
  return zicht < 0.98 ? {...o, haalbaar: Math.max(0.2, zicht)} : o;
});
export type Gekozen = {stand: Stand; kader: Doos; /** 0 alles past, 3 alleen de kern. */ trap: number; score: number};

/** De plekken waar de camera uit kiest, van alles in beeld tot alleen de kern. */
export const kandidaten = (rij: {o: Onderwerp; prio: Prioriteit}[], bezet: Doos[][], {nabij, driedee = false, kantel}: {nabij?: [number, number]; driedee?: boolean; /** Uit `toon`: schuin genoeg om een voorwerp te herkennen. */ kantel?: number} = {}): Omit<Gekozen, 'score'>[] => {
  const foto = rij.find((r) => r.o.soort === 'foto')?.o;
  const vorm = rij.filter((r) => r.o.soort !== 'foto');
  const P = (n: number) => vorm.filter((r) => r.prio <= n);
  // Wat er het grootst is, bepaalt anders in zijn eentje de afstand. Daarom ook een trap met alleen het binnenste van de grote vormen.
  const kern = (r: typeof vorm): Pas => r.map(({o}) => ({rand: o.soort === 'land' || o.soort === 'vlak' ? o.vul : o.rand, om: o.om}));
  const heel = (r: typeof vorm): Pas => r.map(({o}) => ({rand: o.rand, om: o.om}));
  const trappen = [heel(P(3)), heel(P(2)), [...heel(P(1)), ...kern(P(2).filter((r) => r.prio === 2))], heel(P(1)), kern(P(1))].filter((r) => r.length);
  if (!trappen.length) trappen.push([{rand: [bol(...(foto ? foto.midden : [0, 0] as [number, number]))]}]);
  const uit: Omit<Gekozen, 'score'>[] = [];
  const gezien = new Set<string>();
  const vakken = bezet.flatMap((b) => legeVakken(b)).filter((v) => { const k = v.map(Math.round).join(); return !gezien.has(k) && gezien.add(k); });
  trappen.forEach((delen, trap) => {
    const alle = delen.flatMap((d) => d.rand);
    const m = naarPlek(midden3(alle));
    const los = alle.length === 1;
    const klein = alle.length > 1 && ver3(alle) * AARDSTRAAL < 3;
    const [dicht, ver] = nabij ?? (foto ? GRENS.foto[P(1)[0]?.o.stad ? 'stad' : 'plek'] : puntband(m.lon, m.lat));
    const fijnst = (BREED * GRENS.meterPerPixel) / 1000 / GRENS.vergroot;
    // Een land of vlak mag ook achter een visual doorlopen, dus voor een vorm telt het hele veld als plek om uit te kiezen.
    for (const kader of alle.length > 8 && !vakken.some((v) => v.every((x, k) => x === GRENS.veld[k])) ? [...vakken, GRENS.veld] : vakken) {
      const min = los || (foto && klein) ? Math.sqrt(dicht * ver) : foto ? fijnst : nabij ? dicht : GRENS.dichtst;
      const max = nabij && !foto ? Math.max(min, ver) : GRENS.bol;
      const vlak = pas(delen, kader, {min, max, marge: los ? 10 : 30});
      let stand = foto ? schuinOpFoto(binnenVak(vlak, foto.vak!), foto.vak!, kantel) : kantel !== undefined ? pas(delen, kader, {min, max, kanteling: kantel, marge: 30}) : driedee && vlak.breedte < 5000 ? pas(delen, kader, {min, max, kanteling: 12, marge: 30}) : vlak;
      if (foto && stand.breedte < fijnst) stand = {...stand, breedte: fijnst};
      uit.push({stand, kader, trap});
    }
  });
  return uit;
};
