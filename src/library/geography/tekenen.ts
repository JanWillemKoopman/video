import {kader, type Kader, type Scherm, type Vlak} from '../../kaart/blok.ts';
import {bol, projecteer, type Lens} from '../../kaart/projectie.ts';
import {teken3d} from '../../kaart/vormen.ts';
import {schaalVan, type Schaalklasse} from '../../kaart/schaal.ts';
import {BREED} from '../../maten.ts';
import {koersOp, maakLijn, opLijn, type Lijn, type Plek} from '../../geo/rekenen.ts';
import {VARIANTEN, type Variant} from '../materials/palet.ts';
import {beeld, schaduwvlakken, type Kaartmodel, type Nadruk} from './lichaam.ts';
import {HOOFDKLEUR, kaartmodel, type KaartId, type KaartOpties} from './modellen.ts';

/** Eén voorwerp op de kaart. Alleen `id` en `plaats` zijn verplicht. */
export type Kaartobject<I extends KaartId = KaartId> = {
  id: I;
  plaats: Plek;
  /** Kompaskoers in graden: 0 is noord, 90 is oost. */
  koers?: number;
  /** Maatklasse uit config/format.json. Zonder klasse is dat `middel`. */
  klasse?: Schaalklasse;
  /** Eigen maat als deel van de schermbreedte per eenheid. Alleen als de klasse niet past. */
  maat?: number;
  variant?: Variant;
  opties?: KaartOpties[I];
  /** Hoogte boven de grond, in lengtes van het voorwerp. Een vliegtuig hangt vanzelf op 0,3. */
  hoogte?: number;
  /** Helling in een bocht, in graden. Positief is naar rechts. */
  helling?: number;
  nadruk?: Nadruk;
  /** Van 0 (weg) naar 1. */
  zicht?: number;
  /** De punten waar het schip net vandaan komt, van achter naar voor. `opRoute` vult dit in. */
  spoor?: Plek[];
};
/** Het formaat waarvan de goedgekeurde maatklassen gelden, uit MVP 6.2. */
const FORMAAT = 9;
/** Hoe lang één eenheid is, als deel van de schermbreedte. Zelfde regel als src/kaart/schaal.ts: het oog van elk voorwerp in een klasse is gelijk. */
export const maatVan = (m: Kaartmodel, klasse: Schaalklasse = 'middel', formaat = FORMAAT) => schaalVan(formaat)![klasse].gewoon / Math.sqrt(m.omvang[0] * m.omvang[1]);

const RAD = Math.PI / 180;
/** Helt het kader om de lengteas. */
const kantel = (k: Kader, graden: number): Kader => { if (!graden) return k; const [c, s] = [Math.cos(graden * RAD), Math.sin(graden * RAD)]; return (v, r, h = 0) => k(v, r * c + h * s, h * c - r * s); };
/** Vlak bij de rand van de wereldbol lost een voorwerp op, zodat het nooit plotseling verdwijnt. */
export const randzicht = (lens: Lens, p: Plek) => {
  const q = bol(...p), d = [0, 1, 2].map((i) => lens.oog[i] - q[i]);
  const cos = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / Math.hypot(...d);
  return Math.min(1, Math.max(0, (cos - 0.1) / 0.16));
};
/** Alles wat nodig is om één voorwerp te tekenen, zonder canvas. Ook de tests gebruiken dit. */
export const leg = (lens: Lens, o: Kaartobject) => {
  const m = kaartmodel(o.id, o.opties as never);
  const maat = o.maat ?? maatVan(m, o.klasse);
  const k = kader(lens, o.plaats, (90 - (o.koers ?? 90)) * RAD, maat * lens.stand.breedte);
  const hoogte = o.hoogte ?? (m.waar === 'lucht' ? 0.3 : 0);
  const variant = o.variant && VARIANTEN[o.variant];
  const scheef = kantel((v, r, h = 0) => k(v, r, h + hoogte), o.helling ?? 0);
  return {m, maat, k, hoogte, zicht: (o.zicht ?? 1) * randzicht(lens, o.plaats), vlakken: beeld(m, scheef, {nadruk: o.nadruk, kleuren: variant ? {[HOOFDKLEUR[o.id]]: variant} : {}}), schaduw: () => schaduwvlakken(m, k, hoogte)};
};
/** De rechthoek op het scherm waar het voorwerp in valt, als [links, boven, rechts, onder], of null als het niet te zien is. */
export const schermvak = (vlakken: Vlak[]): [number, number, number, number] | null => {
  const p = vlakken.flatMap((v) => v.punten);
  return p.length ? [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))] : null;
};

const rechtsom = (p: Scherm[]) => (p.reduce((s, [a, b], i) => s + a * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * b, 0) < 0 ? p.toReversed() : p);
/** De vervaagde schaduw. Het silhouet zelf valt buiten beeld, zoals bij `zachteSchaduw` van de bestaande voorwerpen. */
const schaduw = (x: CanvasRenderingContext2D, rij: Scherm[][], px: number, waar: Kaartmodel['waar']) => {
  const weg = 4000;
  x.save();
  x.shadowColor = `rgba(38,58,78,${{lucht: 0.2, water: 0.26, grond: 0.3}[waar]})`;
  x.shadowBlur = Math.max(3, px * {lucht: 0.05, water: 0.028, grond: 0.022}[waar]);
  x.shadowOffsetX = weg;
  x.translate(-weg, 0);
  x.beginPath();
  for (const v of rij) { rechtsom(v).forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); }
  x.fillStyle = '#000';
  x.fill();
  x.restore();
};
/** Een kort, licht kielzog dat naar achteren breder en lichter wordt. Het volgt de echte vaarlijn, dus in een bocht buigt het mee. */
const kielzog = (x: CanvasRenderingContext2D, lens: Lens, spoor: Plek[], px: number, zicht: number) => {
  const p = spoor.map((q) => projecteer(lens, bol(...q)));
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]];
    if (!a || !b) continue;
    const u = i / (p.length - 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    for (const z of [-1, 1]) {
      const af = (q: number) => px * (0.045 + 0.085 * (1 - q)) * z;
      const [v, w] = [af((i - 1) / (p.length - 1)), af(u)];
      x.beginPath(); x.moveTo(a[0] + nx * v, a[1] + ny * v); x.lineTo(b[0] + nx * w, b[1] + ny * w);
      x.strokeStyle = `rgba(255,255,255,${0.75 * zicht * u * u})`; x.lineWidth = Math.max(1.2, px * 0.011); x.stroke();
    }
  }
};
/** Tekent voorwerpen op een canvas van de kaart. Wie lager op het scherm staat, komt voor. Het penseel van de kaart moet al gekozen zijn. */
export const tekenObjecten = (x: CanvasRenderingContext2D, lens: Lens, objecten: Kaartobject[]) => {
  const rij = objecten.map((o) => ({o, ...leg(lens, o), y: projecteer(lens, bol(...o.plaats))?.[1] ?? -1e9})).filter((r) => r.zicht > 0.004 && r.vlakken.length).sort((a, b) => a.y - b.y);
  for (const r of rij) if (r.o.spoor) kielzog(x, lens, r.o.spoor, r.maat * BREED, r.zicht);
  for (const r of rij) {
    x.globalAlpha = r.zicht;
    schaduw(x, r.schaduw(), r.maat * BREED, r.m.waar);
  }
  for (const r of rij) {
    x.globalAlpha = r.zicht;
    teken3d(x, r.vlakken, r.maat * BREED);
  }
  x.globalAlpha = 1;
};

const lijnen = new WeakMap<Plek[], Lijn>();
/** Een vloeiende route door de opgegeven punten: de hoeken worden afgerond, zodat een schip een bocht vaart in plaats van knikt. */
export const maakRoute = (punten: Plek[], rond = 3): Lijn => {
  let l = lijnen.get(punten);
  if (!l) {
    let p = punten;
    for (let k = 0; k < rond; k++) p = p.flatMap((a, i): Plek[] => { if (i === p.length - 1) return [a]; const b = p[i + 1]; const m = (u: number): Plek => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; return i === 0 ? [a, m(0.75)] : i === p.length - 2 ? [m(0.25)] : [m(0.25), m(0.75)]; });
    lijnen.set(punten, (l = maakLijn(p)));
  }
  return l;
};
/**
 * Plek, koers en kielzog voor een voorwerp dat op deel `u` van een route is. `lengte` is de lengte van het voorwerp in kilometer, dus
 * maat maal de breedte van het beeld. Die bepaalt over welk stuk de koers wordt gemeten: een groot schip draait rustiger.
 */
export const opRoute = (route: Lijn, u: number, lengte: number): {plaats: Plek; koers: number; helling: number; spoor: Plek[]} => {
  const km = route.lengte * Math.min(1, Math.max(0, u)), ruim = Math.max(route.lengte * 0.006, lengte * 0.45);
  const koers = (q: number) => 90 - koersOp(route, Math.min(route.lengte - ruim * 0.5, Math.max(ruim * 0.5, q)), ruim) / RAD;
  const bocht = ((((koers(km + ruim) - koers(km - ruim)) % 360) + 540) % 360) - 180;
  return {plaats: opLijn(route, km), koers: koers(km), helling: Math.max(-14, Math.min(14, bocht * 0.35)), spoor: Array.from({length: 15}, (_, i) => opLijn(route, km - lengte * (1.5 - (1.1 * i) / 14)))};
};
