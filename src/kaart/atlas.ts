import {staticFile} from 'remotion';
import type {V3} from './projectie.ts';

/** Leest public/kaart/atlas.json, gemaakt door scripts/atlas.py. */
export type Lijnstuk = {ll: Int32Array; xyz: Float64Array; midden: V3; straal: number; niveau: number};
type Net = {vlak: Record<string, Lijnstuk[]>; grens: Lijnstuk[]; kust: Lijnstuk[]};
export type Landnaam = {nl: string; en: string; plek: [number, number]; rang: number; maat: number};
export type Stad = {en: string; nl: string; plek: [number, number]; vanaf: number; hoofdstad: boolean; land: string};
export type Atlas = {landen: Record<string, Landnaam>; grof: Net; fijn: Net; meren: Lijnstuk[]; stad: Lijnstuk[]; rivieren: Lijnstuk[]; regio: Lijnstuk[]; wegen: Lijnstuk[]; plaatsen: Stad[]};

const RAD = Math.PI / 180;
/** Eén vlak of lijn: een punt en daarna stappen, in `schaal`-ste graden. */
export const stuk = (rij: number[], schaal: number, niveau = 0): Lijnstuk => {
  const n = rij.length / 2;
  const ll = new Int32Array(rij.length);
  const xyz = new Float64Array(n * 3);
  let [a, b] = [0, 0];
  const som: V3 = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    a += rij[2 * i];
    b += rij[2 * i + 1];
    ll[2 * i] = a;
    ll[2 * i + 1] = b;
    const [lon, lat] = [(a / schaal) * RAD, (b / schaal) * RAD];
    const c = Math.cos(lat);
    const p = [c * Math.cos(lon), c * Math.sin(lon), Math.sin(lat)];
    for (let k = 0; k < 3; k++) {
      xyz[3 * i + k] = p[k];
      som[k] += p[k];
    }
  }
  const l = Math.hypot(...som) || 1;
  const midden = som.map((v) => v / l) as V3;
  let min = 1;
  for (let i = 0; i < n; i++) min = Math.min(min, xyz[3 * i] * midden[0] + xyz[3 * i + 1] * midden[1] + xyz[3 * i + 2] * midden[2]);
  return {ll, xyz, midden, straal: Math.acos(Math.max(-1, min)), niveau};
};

export type Ruw = {schaal: number; landen: Atlas['landen']; plaatsen: [string, string, number, number, number, number, string][]} & Record<'grof' | 'fijn', {vlak: Record<string, number[][]>; grens: number[][]; kust: number[][]}> & Record<'meren' | 'stad' | 'rivieren' | 'regio' | 'wegen', Record<string, number[][]>>;
let klaar: Promise<Atlas> | undefined;
/** Eén keer ophalen en omrekenen per browser, daarna leest elk frame uit het geheugen. */
export const laadAtlas = () => (klaar ??= (async () => {
  const antwoord = await fetch(staticFile('kaart/atlas.json'));
  if (!antwoord.ok) throw new Error('public/kaart/atlas.json ontbreekt. Maak hem met scripts/atlas.py.');
  return maakAtlas((await antwoord.json()) as Ruw);
})());
/** Rekent het bestand om. Los van het ophalen, zodat de controles zonder browser dezelfde landen gebruiken. */
export const maakAtlas = (r: Ruw): Atlas => {
  const net = (n: Ruw['fijn']): Net => ({
    vlak: Object.fromEntries(Object.entries(n.vlak).map(([k, v]) => [k, v.map((q) => stuk(q, r.schaal))])),
    grens: n.grens.map((q) => stuk(q, r.schaal)), kust: n.kust.map((q) => stuk(q, r.schaal)),
  });
  const vlakken = (v: Record<string, number[][]>) => Object.values(v).flat().map((q) => stuk(q, r.schaal));
  const lijnen = (v: Record<string, number[][]>) => Object.values(v).flat().map((q) => stuk(q.slice(1), r.schaal, q[0]));
  return {
    landen: r.landen, grof: net(r.grof), fijn: net(r.fijn), meren: vlakken(r.meren), stad: vlakken(r.stad),
    rivieren: lijnen(r.rivieren), regio: lijnen(r.regio), wegen: lijnen(r.wegen),
    plaatsen: r.plaatsen.map(([en, nl, lon, lat, vanaf, h, land]) => ({en, nl, plek: [lon, lat], vanaf, hoofdstad: h === 1, land})),
  };
};

/** In welk land een punt ligt, of undefined op zee. */
export const landVan = (atlas: Atlas, [lon, lat]: [number, number]): string | undefined => {
  const [x, y] = [lon * 1000, lat * 1000];
  for (const [code, ringen] of Object.entries(atlas.grof.vlak)) {
    let binnen = false;
    for (const {ll} of ringen) for (let i = 0, j = ll.length - 2; i < ll.length; j = i, i += 2) {
      if (ll[i + 1] > y !== ll[j + 1] > y && x < ((ll[j] - ll[i]) * (y - ll[i + 1])) / (ll[j + 1] - ll[i + 1]) + ll[i]) binnen = !binnen;
    }
    if (binnen) return code;
  }
  return undefined;
};
const kaal = (s: string) => s.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase();
const ANDERS: Record<string, string> = {turkiye: 'TUR', uk: 'GBR', britain: 'GBR', us: 'USA', usa: 'USA', vs: 'USA', thenetherlands: 'NLD', czechrepublic: 'CZE', bosnia: 'BIH', palestine: 'PSX'};
/** Zoekt een land op zijn Engelse of Nederlandse naam. */
export const codeVan = (atlas: Atlas, naam: string): string | undefined => {
  const k = kaal(naam);
  return ANDERS[k] ?? Object.entries(atlas.landen).find(([, l]) => kaal(l.en) === k || kaal(l.nl) === k)?.[0];
};
