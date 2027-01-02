import type {Atlas, Lijnstuk} from '../kaart/atlas.ts';
import {codeVan} from '../kaart/atlas.ts';
import type {Geo as Geobestand} from '../kaart/geo.ts';
import {bol, type V3} from '../kaart/projectie.ts';
import type {Gegevens, Waarde} from './gegevens.ts';
import {heeftGegevens, type Geo, type VlakBron} from './soorten.ts';
import {cirkel, ligtIn, maakLijn, middenVan, type Lijn, type Plek} from './rekenen.ts';

/**
 * Zet een geo-effect uit de aflevering om naar iets dat elk frame te tekenen is: frames in plaats van woorden, en vormen in
 * plaats van namen. Alles wordt één keer uitgerekend. De controle gebruikt precies dezelfde vormen als de tekenlaag.
 */
export type Bestanden = Record<string, Geobestand>;
export type Focus = {deel: string; van: number; tot: number};
export type GeoGetimed = {g: Geo; van: number; tot: number; /** Frame van elk woord waarop er iets gebeurt. */ op: Record<string, number>; d?: Gegevens; focus: Focus[]; /** Staat er al sinds het vorige hoofdstuk en wordt daar getekend, zie src/doorloop.ts. */ vervolg?: boolean};
/** Een vlak of open lijn, met de coördinaten voor het rekenen en de punten op de bol voor het tekenen. */
export type Vorm = {ringen: Plek[][]; stukken: Lijnstuk[]; open: boolean; midden: Plek};
export type Post = {w: Waarde; code?: string; vorm?: Vorm; plaats: Plek; van: number};
export type Klaar = {
  /** Waarden met hun land en plek. */ posten: Post[];
  /** Eén vorm per stap, of de vlakken van een status of vergelijking. */ vormen: Vorm[];
  lijnen: Lijn[]; omleiding?: Lijn; punten: Plek[]; /** Frame van elke stap. */ stap: number[];
};

const RAD = Math.PI / 180;
export const stukVan = (ring: Plek[]): Lijnstuk => {
  const xyz = new Float64Array(ring.length * 3);
  const som: V3 = [0, 0, 0];
  ring.forEach((p, i) => bol(...p).forEach((v, k) => { xyz[3 * i + k] = v; som[k] += v; }));
  const l = Math.hypot(...som) || 1;
  const midden = som.map((v) => v / l) as V3;
  let min = 1;
  for (let i = 0; i < xyz.length; i += 3) min = Math.min(min, xyz[i] * midden[0] + xyz[i + 1] * midden[1] + xyz[i + 2] * midden[2]);
  return {ll: new Int32Array(0), xyz, midden, straal: Math.acos(Math.max(-1, min)), niveau: 0};
};
export const maakVorm = (ringen: Plek[][], open = false): Vorm => ({ringen, open, stukken: ringen.map(stukVan), midden: open ? ringen[0][ringen[0].length >> 1] : middenVan(ringen)});
const uitAtlas = (s: Lijnstuk): Plek[] => Array.from({length: s.ll.length / 2}, (_, i) => [s.ll[2 * i] / 1000, s.ll[2 * i + 1] / 1000]);
const landvormen = new WeakMap<Atlas, Map<string, Vorm>>();
/** Een land als vorm. Het grove net is genoeg om mee te rekenen, het fijne net wordt getekend. */
export const landVorm = (atlas: Atlas, code: string): Vorm | undefined => {
  if (!atlas.fijn.vlak[code]) return undefined;
  const al = landvormen.get(atlas) ?? new Map<string, Vorm>();
  landvormen.set(atlas, al);
  if (!al.has(code)) al.set(code, {ringen: (atlas.grof.vlak[code] ?? atlas.fijn.vlak[code]).map(uitAtlas), stukken: atlas.fijn.vlak[code], open: false, midden: atlas.landen[code]?.plek ?? [0, 0]});
  return al.get(code);
};
const vakken = new WeakMap<Atlas, {code: string; vak: [number, number, number, number]; ringen: Plek[][]}[]>();
const gevonden = new WeakMap<Atlas, Map<string, string | null>>();
/** In welk land een plek ligt, of null op zee. Op een twintigste graad nauwkeurig, want dit dient alleen om een naam te plaatsen. */
export const landOp = (atlas: Atlas, [lon, lat]: Plek): string | null => {
  if (!vakken.has(atlas)) {
    vakken.set(atlas, Object.keys(atlas.fijn.vlak).flatMap((code) => (landVorm(atlas, code)?.ringen ?? []).map((r) => ({code, ringen: [r], vak: [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))] as [number, number, number, number]}))));
    gevonden.set(atlas, new Map());
  }
  const al = gevonden.get(atlas)!;
  const sleutel = `${Math.round(lon * 20)},${Math.round(lat * 20)}`;
  if (!al.has(sleutel)) al.set(sleutel, vakken.get(atlas)!.find(({vak: [w, z, o, n], ringen}) => lon >= w && lon <= o && lat >= z && lat <= n && ligtIn([lon, lat], ringen))?.code ?? null);
  return al.get(sleutel)!;
};
export const landcode = (atlas: Atlas, naam: string) => (/^[A-Z]{3}$/.test(naam) && atlas.fijn.vlak[naam] ? naam : codeVan(atlas, naam));

const bestand = (geo: Bestanden, id: string): Geobestand => {
  if (!geo[id]) throw new Error(`Geobestand "${id}" ontbreekt in public/geo.`);
  return geo[id];
};
const uitBestand = (geo: Bestanden, id: string, naam?: string): Vorm => {
  const b = bestand(geo, id);
  if (b.soort === 'route') return maakVorm([b.punten], true);
  if (b.soort !== 'gebieden') throw new Error(`Geobestand "${id}" bevat ${b.soort} en geen vlak of lijn.`);
  const rij = b.gebieden.filter((q) => !naam || q.naam === naam);
  if (!rij.length) throw new Error(`"${naam}" staat niet in geobestand "${id}". Kies uit ${b.gebieden.map((q) => q.naam).join(', ')}.`);
  return maakVorm(rij.flatMap((q) => q.ringen), !!rij[0].open);
};
export const vlakVan = (v: VlakBron, atlas: Atlas, geo: Bestanden): Vorm => {
  if ('land' in v) {
    const code = landcode(atlas, v.land);
    const vorm = code && landVorm(atlas, code);
    if (!vorm) throw new Error(`Onbekend land "${v.land}". Gebruik de Engelse naam of de drieletterige code.`);
    return vorm;
  }
  if ('data' in v) return uitBestand(geo, v.data, v.naam);
  return maakVorm([cirkel(v.plaats, v.km)]);
};
const puntenVan = (t: {punten?: Plek[]; data?: string}, geo: Bestanden): Plek[] => {
  if (t.punten) return t.punten;
  const b = bestand(geo, t.data!);
  if (b.soort === 'route') return b.punten;
  if (b.soort === 'gebieden' && b.gebieden[0].open) return b.gebieden[0].ringen[0];
  throw new Error(`Geobestand "${t.data}" is geen route.`);
};

const klaargezet = new WeakMap<GeoGetimed, Klaar>();
/** Alle vormen van een effect. De uitkomst blijft bewaard, dus elk frame leest alleen. */
export const maakKlaar = (t: GeoGetimed, atlas: Atlas, geo: Bestanden): Klaar => {
  const al = klaargezet.get(t);
  if (al) return al;
  const uit: Klaar = {posten: [], vormen: [], lijnen: [], punten: [], stap: []};
  const {g, d, op} = t;
  if (heeftGegevens(g) && d) {
    uit.posten = d.waarden.map((w, i) => {
      const eigen = w.gebied && d.grenzen ? uitBestand(geo, d.grenzen, w.gebied) : undefined;
      const code = w.gebied && !d.grenzen ? landcode(atlas, w.gebied) : undefined;
      if (w.gebied && !eigen && !code) throw new Error(`Onbekend land "${w.gebied}" in gegevens "${d.id}".`);
      const vorm = eigen ?? (code ? landVorm(atlas, code) : undefined);
      return {w, code, vorm, plaats: w.plaats ?? vorm!.midden, van: w.bij ? op[w.bij] - 3 : t.van + (g.soort === 'stromen' ? i * 7 : Math.min(18, i * 2))};
    });
  }
  if (g.soort === 'reis') {
    // Een vlucht en een verbinding volgen de kortste weg over de bol. Over zee en land telt elk opgegeven punt.
    uit.lijnen = g.trajecten.map((q) => maakLijn(puntenVan(q, geo)));
    if (g.omleiding) uit.omleiding = maakLijn(puntenVan(g.omleiding, geo));
    uit.stap = g.trajecten.map((q, i) => (q.bij ? op[q.bij] : t.van + i * 5));
  }
  if (g.soort === 'ontwikkeling') {
    uit.vormen = g.stappen.map((s) => uitBestand(geo, s.data, s.naam));
    uit.stap = g.stappen.map((s) => op[s.bij]);
    if (g.vorm !== 'gebied') uit.lijnen = uit.vormen.flatMap((v) => v.ringen.slice(0, 1).map((r) => maakLijn(r)));
  }
  if (g.soort === 'satelliet') {
    uit.vormen = g.beelden.map((b) => {
      const q = bestand(geo, b.data);
      if (q.soort !== 'luchtfoto') throw new Error(`Geobestand "${b.data}" is geen satellietbeeld.`);
      const [w, z, o, n] = q.vak;
      return maakVorm([[[w, n], [o, n], [o, z], [w, z]]]);
    });
    uit.stap = g.beelden.map((b) => op[b.bij]);
  }
  if (g.soort === 'reconstructie') {
    uit.stap = g.stappen.map((s) => op[s.bij]);
    uit.punten = g.stappen.flatMap((s) => (s.plaats ? [s.plaats] : []));
  }
  if (g.soort === 'status') uit.vormen = [vlakVan(g.vlak, atlas, geo)];
  if (g.soort === 'vergelijk') uit.vormen = [vlakVan(g.van, atlas, geo)];
  if (g.soort === 'straal') uit.vormen = g.ringen.map((r) => maakVorm([cirkel(g.plaats, r.km)]));
  if (g.soort === 'dichtheid') {
    const b = bestand(geo, g.data);
    if (b.soort !== 'punten') throw new Error(`Geobestand "${g.data}" bevat geen losse punten.`);
    uit.punten = b.punten;
  }
  if (g.soort === 'stormbaan') uit.lijnen = [maakLijn(g.punten.map((p) => p.plaats))];
  if (g.soort === 'weerfront') uit.lijnen = [maakLijn(g.van), ...(g.naar ? [maakLijn(g.naar)] : [])];
  klaargezet.set(t, uit);
  return uit;
};
/** Welke stap er op dit frame geldt. Voor het eerste woord is dat de eerste. */
export const stapOp = (stap: number[], f: number) => Math.max(0, stap.findLastIndex((s) => f >= s));
/** Waarop de aandacht ligt: 1 voor alles als er geen focus is, anders alleen voor dat deel. */
export const helderheid = (t: GeoGetimed, naam: string, f: number): number => {
  let rust = 0;
  for (const q of t.focus) if (q.deel !== naam) rust = Math.max(rust, Math.min(1, Math.max(0, (f - q.van) / 8)) * Math.min(1, Math.max(0, (q.tot - f) / 8)) * (t.focus.some((p) => p.deel === naam && f >= p.van && f < p.tot) ? 0 : 1));
  return 1 - rust;
};
export const inFocus = (t: GeoGetimed, naam: string, f: number) => t.focus.some((q) => q.deel === naam && f >= q.van && f < q.tot);
export {RAD};
