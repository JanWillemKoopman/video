import {BREED, FPS, HOOG} from '../thema.ts';
import {penseel} from './penseel.ts';
import {blok, gloed, kader, pad, rechthoek, tekenVlakken, type Doek, type Kader, type Plat, type Scherm, type Vlak} from './blok.ts';
import {klem, toeval, verloop, type GeoVan} from './geo.ts';
import {bol, bolHoog, projecteer, type Lens} from './projectie.ts';
import {front, vlag, type FrontObject, type VlagObject} from './vlag.ts';

type Duur = {van: number; tot: number};
type Pijl = {naam: string; onderregel?: string; kleur: 'oranje' | 'groen'; raakVan: number; valtVan: number; plek: Plat};
/** Grafische handelingen op de plek van het nieuws, met frames in plaats van gesproken woorden. */
export type Actie =
  | (Duur & {soort: 'controle'; geo: GeoVan<'route'>; post: number; grens?: number; maat: number; snelheid: number; stopVan: number; buitVan: number})
  | (Duur & {soort: 'politie'; plaats: Plat; richting: number; maat: number})
  | (Duur & {soort: 'dozen'; plaats: Plat; aantal: number; maat: number; duur: number; naam?: string; onderregel?: string})
  | (Duur & {soort: 'rit'; geo: GeoVan<'route'>; maat: number; duur: number; bijschrift: string})
  | (Duur & {soort: 'val'; plaats: Plat; maat: number; dichtVan: number})
  | (Duur & {soort: 'munten'; plaats: Plat; hoogte: number; duur: number; naar: Plat})
  | (Duur & {soort: 'inslag'; plaats: Plat; maat: number})
  | (Duur & {soort: 'oordeel'; plaats: Plat; naam?: string; teken: 'kruis' | 'vink'})
  | (Duur & {soort: 'dartbord'; plaats: Plat; maat: number; pijlen: Pijl[]})
  | (Duur & {soort: 'sterretje'; plaats: Plat})
  | VlagObject
  | FrontObject;
type Teken = {x: Doek; lens: Lens; f: number};

const ROOD = '#E4342B';
const BLAUW = '#1F4FB5';
const BLAUWLICHT = '70,140,255';
const KM = 111.2;
const RAD = Math.PI / 180;
/** Snel op, een klein beetje door en dan stil. */
const plof = (t: number, duur = 10) => {
  const p = klem(t / duur);
  return p >= 1 ? 1 : 1 + 2.3 * (p - 1) ** 3 + 1.3 * (p - 1) ** 2;
};
/** Val met twee kleine stuiters, van 1 naar 0. */
const stuiter = (t: number, duur: number) => {
  const p = klem(t / duur);
  if (p < 0.6) return 1 - (p / 0.6) ** 2;
  if (p < 0.85) return 0.16 * (1 - ((p - 0.725) / 0.125) ** 2);
  return 0.04 * (1 - ((p - 0.925) / 0.075) ** 2);
};
/** Naambordje in dezelfde stijl als een plaatsnaam op de kaart. */
const bordje = (x: Doek, naam: string, onderregel: string | undefined, [a, b]: Scherm, op: number, vol = false) => {
  if (op <= 0) return;
  x.save();
  x.globalAlpha = klem(op);
  x.translate(a, b);
  x.scale(0.7 + 0.3 * op, 0.7 + 0.3 * op);
  x.font = `800 60px ${penseel.letter.kop}`;
  const w1 = x.measureText(naam).width;
  x.font = `700 32px ${penseel.letter.tekst}`;
  const w = Math.max(w1, onderregel ? x.measureText(onderregel).width : 0) + 44;
  const h = onderregel ? 116 : 76;
  x.shadowColor = 'rgba(3,9,16,.55)';
  x.shadowBlur = 24;
  x.fillStyle = vol ? penseel.kleur.oranje : penseel.kleur.creme;
  x.beginPath();
  x.roundRect(-w / 2, 0, w, h, 12);
  x.fill();
  x.shadowBlur = 0;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = vol ? penseel.kleur.opAccent : penseel.kleur.inkt;
  x.font = `800 60px ${penseel.letter.kop}`;
  x.fillText(naam, 0, 38);
  if (onderregel) {
    x.font = `700 32px ${penseel.letter.tekst}`;
    x.fillText(onderregel, 0, 88);
  }
  x.restore();
};

/** Een punt op een route, met de rijrichting in radialen vanaf het oosten. */
const wegen = new WeakMap<object, (d: number) => {plaats: Plat; richting: number}>();
const weglengte = new WeakMap<object, number>();
const opWeg = (geo: GeoVan<'route'>) => {
  const klaar = wegen.get(geo);
  if (klaar) return klaar;
  const pts = geo.punten;
  const cos = Math.cos(pts[0][1] * RAD);
  const som = [0];
  for (let i = 1; i < pts.length; i++) som.push(som[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * KM * Math.cos(pts[i][1] * RAD), (pts[i][1] - pts[i - 1][1]) * KM));
  const totaal = som[som.length - 1];
  weglengte.set(geo, totaal);
  const punt = (d: number): Plat => {
    const s = Math.min(totaal, Math.max(0, d));
    let i = 1;
    while (i < som.length - 1 && som[i] < s) i++;
    const p = (s - som[i - 1]) / Math.max(1e-9, som[i] - som[i - 1]);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * p, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * p];
  };
  const vind = (d: number) => {
    const marge = Math.min(0.35, totaal / 40);
    const [a, b] = [punt(Math.max(0, d - marge)), punt(Math.min(totaal, d + marge))];
    return {plaats: punt(d), richting: Math.atan2(b[1] - a[1], (b[0] - a[0]) * (totaal > 100 ? Math.cos(a[1] * RAD) : cos))};
  };
  wegen.set(geo, vind);
  return vind;
};

const wielen = (k: Kader, breed: number, rijen: number[], zwart = '#12181F'): Vlak[] =>
  rijen.flatMap((v) => [-1, 1].flatMap((z) => blok(k, rechthoek(v - 0.09, v + 0.09, 0.08, z * (breed / 2 - 0.02)), 0, 0.17, {boven: zwart, zij: zwart})));

/** Een auto van één lengte-eenheid. Met politie krijgt hij strepen en een zwaailicht. */
const auto = ({x, f}: Teken, k: Kader, px: number, tint: {dak: string; zij: string}, politie = false, fase = 0) => {
  const dik = klem(px / 130) * 0.75 + 0.25;
  const strepen = (zijde: number, q: (u: number, v: number) => Scherm) => {
    if (zijde % 2) return;
    for (let i = 0; i < 9; i++) {
      const u = 0.04 + i * 0.105;
      pad(x, [q(u, 0.12), q(u + 0.07, 0.12), q(u + 0.11, 0.66), q(u + 0.04, 0.66)]);
      x.fillStyle = i % 2 ? '#F0562B' : BLAUW;
      x.fill();
    }
  };
  const vlakken = [
    ...wielen(k, 0.46, [-0.3, 0.3]),
    ...blok(k, rechthoek(-0.5, 0.5, 0.46), 0.08, 0.27, {boven: tint.dak, zij: tint.zij, voor: tint.zij}, rechthoek(-0.48, 0.47, 0.43), politie ? strepen : undefined),
    ...blok(k, rechthoek(-0.4, 0.2, 0.41), 0.27, 0.45, {boven: tint.dak, zij: '#223344', voor: '#2E4559'}, rechthoek(-0.31, 0.05, 0.34)),
  ];
  tekenVlakken(x, vlakken, dik);
  for (const z of [-0.15, 0.15]) {
    gloed(x, k(0.49, z, 0.18), px * 0.17, '255,246,214', 0.85);
    gloed(x, k(-0.49, z, 0.18), px * 0.1, '255,60,40', 0.8);
  }
  if (politie) {
    const links = Math.floor((f + fase) / 5) % 2 === 0;
    tekenVlakken(x, blok(k, rechthoek(-0.19, -0.07, 0.32), 0.45, 0.52, {boven: '#3C7BFF', zij: '#2358D0'}), dik * 0.6);
    gloed(x, k(-0.13, links ? -0.12 : 0.12, 0.52), px * 0.62, BLAUWLICHT, 0.95);
    gloed(x, k(-0.13, links ? 0.12 : -0.12, 0.52), px * 0.22, BLAUWLICHT, 0.5);
  }
};
/** Motoragent met geel hesje en blauw licht. */
const motor = ({x, f}: Teken, k: Kader, px: number) => {
  const dik = klem(px / 130) * 0.6 + 0.2;
  tekenVlakken(x, [
    ...wielen(k, 0.1, [-0.2, 0.2]).slice(0, 99),
    ...blok(k, rechthoek(-0.27, 0.27, 0.15), 0.08, 0.24, {boven: '#F4F6F8', zij: '#DDE3E8', voor: '#DDE3E8'}, rechthoek(-0.22, 0.2, 0.12)),
    ...blok(k, rechthoek(-0.12, 0.06, 0.19), 0.24, 0.45, {boven: '#D9EE3C', zij: '#C4DB2B', voor: '#C4DB2B'}, rechthoek(-0.08, 0.05, 0.16)),
    ...blok(k, rechthoek(-0.06, 0.06, 0.12), 0.45, 0.57, {boven: '#FFFFFF', zij: '#E6EAEE', voor: '#22303C'}, rechthoek(-0.04, 0.04, 0.09)),
  ], dik);
  gloed(x, k(0.27, 0, 0.2), px * 0.16, '255,246,214', 0.9);
  gloed(x, k(-0.24, 0, 0.32), px * 0.42, BLAUWLICHT, Math.floor(f / 5) % 2 ? 0.95 : 0.2);
};

const DOOS = [['#7A35C9', '#5E22A6'], ['#D8312B', '#AF2019'], ['#1F63C8', '#154A9C'], ['#E2572B', '#B9401A'], ['#1E9A62', '#127448'], ['#C22A83', '#981C64']];
const doos = (x: Doek, k: Kader, v: number, r: number, z: number, i: number, dik: number) => {
  const [licht, donker] = DOOS[i % DOOS.length];
  const vorm = rechthoek(v - 0.44, v + 0.44, 0.88, r);
  tekenVlakken(x, blok(k, vorm, z, z + 0.74, {boven: licht, zij: donker, voor: donker}, vorm, (_, q) => {
    // Een ster van vuurwerk op elke zijkant.
    x.strokeStyle = '#FFD75E';
    x.lineWidth = Math.max(1.5, 5 * dik);
    for (let n = 0; n < 8; n++) {
      const h = (n * Math.PI) / 4;
      x.beginPath();
      x.moveTo(...q(0.5 + 0.1 * Math.cos(h), 0.5 + 0.12 * Math.sin(h)));
      x.lineTo(...q(0.5 + 0.3 * Math.cos(h), 0.5 + 0.36 * Math.sin(h)));
      x.stroke();
    }
  }), dik);
  const band = [k(v - 0.09, r - 0.44, z + 0.74), k(v + 0.09, r - 0.44, z + 0.74), k(v + 0.09, r + 0.44, z + 0.74), k(v - 0.09, r + 0.44, z + 0.74)];
  if (band.every(Boolean)) {
    pad(x, band as Scherm[]);
    x.fillStyle = penseel.kleur.creme;
    x.fill();
  }
};
/** Een stapel met hooguit drie dozen onderin. */
const stapelplek = (i: number): [number, number] => {
  const rij = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]][i % 6];
  return [rij[0] * 0.96, rij[1] * 0.76];
};
const dozen = ({x, lens, f}: Teken, o: Extract<Actie, {soort: 'dozen'}>) => {
  const k = kader(lens, o.plaats, 0, o.maat);
  const px = (o.maat * BREED) / lens.stand.breedte;
  const stap = (o.duur * FPS) / o.aantal;
  for (let i = 0; i < o.aantal; i++) {
    const t = f - o.van - i * stap;
    if (t < 0) break;
    const [v, z] = stapelplek(i);
    x.globalAlpha = klem(t / 3);
    doos(x, k, v, 0, z + 3.2 * stuiter(t, 15), i, klem(px / 90) * 0.7 + 0.2);
  }
  x.globalAlpha = 1;
  const zij = k(-1.55, 0, 0);
  if (o.naam && zij) bordje(x, o.naam, o.onderregel, [zij[0] - 118, zij[1] - 88], plof(f - o.van - 6, 12));
};

const controle = (laag: Teken, o: Extract<Actie, {soort: 'controle'}>) => {
  const {x, lens, f} = laag;
  const vind = opWeg(o.geo);
  const totaal = weglengte.get(o.geo)!;
  const px = (o.maat * BREED) / lens.stand.breedte;
  const pxKm = BREED / lens.stand.breedte;
  // De weg krijgt asfalt met een streep, zodat hij op een telefoon meteen als snelweg leest.
  const as: Scherm[] = [];
  for (let d = 0; d <= totaal; d += 0.1) {
    const s = projecteer(lens, bol(...vind(d).plaats));
    if (s) as.push(s);
  }
  for (const [breed, tint, streep] of [[0.62, `rgba(${penseel.rgb.licht},.95)`, 0], [0.54, '#2B343D', 0], [0.035, 'rgba(255,255,255,.9)', 0.22]] as const) {
    x.beginPath();
    as.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
    x.strokeStyle = tint;
    x.lineWidth = Math.max(1.5, breed * pxKm * o.maat);
    if (streep) x.setLineDash([streep * pxKm * o.maat, streep * pxKm * o.maat]);
    x.lineCap = streep ? 'butt' : 'round';
    x.stroke();
    x.setLineDash([]);
  }
  /** Plek op d kilometer langs de weg en zij kilometer naar rechts van de rijrichting. */
  const naast = (d: number, zij: number, draai = 0) => {
    const {plaats: [lon, lat], richting} = vind(d);
    const p: Plat = [lon + (Math.sin(richting) * zij) / KM / Math.cos(lat * RAD), lat - (Math.cos(richting) * zij) / KM];
    return {plek: p, k: kader(lens, p, richting + draai, o.maat)};
  };
  if (o.grens) {
    // De streep staat dwars op de weg, op de plek waar de weg de grens over gaat.
    const [a, b] = [-1.5, 1.5].map((z) => projecteer(lens, bol(...naast(o.grens!, z * o.maat).plek)));
    if (a && b) for (const [breed, tint] of [[16, 'rgba(4,11,20,.7)'], [9, penseel.kleur.oranje]] as const) {
      x.beginPath();
      x.moveTo(...a);
      x.lineTo(...b);
      x.setLineDash([26, 20]);
      x.strokeStyle = tint;
      x.lineWidth = breed;
      x.stroke();
      x.setLineDash([]);
    }
  }
  const stukken: {lat: number; teken: () => void}[] = [];
  const zet = (n: {plek: Plat; k: Kader}, teken: (k: Kader) => void) => stukken.push({lat: n.plek[1], teken: () => teken(n.k)});
  const m = o.maat;
  // Rem in ruim een seconde af en sla voor de post af naar de controleplaats.
  const rem = 1.5;
  const rest = (o.stopVan - f) / FPS;
  const afstand = rest > rem ? o.snelheid * (rest - rem / 2) : rest > 0 ? (o.snelheid * rest * rest) / (2 * rem) : 0;
  const doel = o.post - 0.2 * m;
  const zijpad = 1.0 * m;
  const uitrit = (d: number) => zijpad * verloop(d, o.post - 2.3 * m, o.post - 0.5 * m) + 0.13 * m;
  const plekAuto = (d: number) => {
    const helling = Math.atan((uitrit(d + 0.05) - uitrit(d - 0.05)) / 0.1);
    return naast(d, uitrit(d), -helling);
  };
  const d = doel - afstand;
  zet(plekAuto(d), (k) => auto(laag, k, px, {dak: '#E8543A', zij: '#B93A24'}));
  const dMotor = d + 1.3 * m;
  zet(naast(dMotor, uitrit(dMotor - 0.45 * m)), (k) => motor(laag, k, px));
  // De rest van het verkeer rijdt door.
  const verkeer = [{plus: -2.5, t: {dak: '#C9D2DA', zij: '#9AA6B1'}}, {plus: 2.9, t: {dak: '#3F86C9', zij: '#2B649B'}}, {plus: -5.0, t: {dak: '#F1C84B', zij: '#C79F2B'}}];
  const gereden = ((f - o.stopVan) / FPS) * o.snelheid;
  for (const v of verkeer) {
    const s = doel + v.plus * m + gereden;
    if (s > 0.4 && s < totaal - 0.4) zet(naast(s, -0.13 * m), (k) => auto(laag, k, px, v.t));
  }
  zet(naast(o.post + 2.3 * m, 0.95 * m, -0.15), (k) => auto(laag, k, px, {dak: '#FFFFFF', zij: '#F2F5F7'}, true));
  zet(naast(o.post + 1.55 * m, 2.35 * m, 0.1), (k) => auto(laag, k, px, {dak: '#FFFFFF', zij: '#F2F5F7'}, true, 5));
  // Het vuurwerk komt uit de auto en landt ernaast.
  const buit = naast(doel + 0.15 * m, zijpad + 1.15 * m);
  for (let i = 0; i < 3; i++) {
    const t = f - o.buitVan - i * 5;
    if (t < 0) break;
    const p = klem(t / 13);
    const doosK = kader(lens, buit.plek, 0, m * 0.42);
    const [v, z] = stapelplek([0, 1, 3][i]);
    stukken.push({lat: buit.plek[1] - 1e-5 * i, teken: () => doos(x, doosK, v + (1 - p) * 2, 0, z + Math.sin(p * Math.PI) * 2.4, i, klem(px / 200) * 0.6 + 0.2)});
  }
  stukken.sort((a, b) => b.lat - a.lat).forEach((s) => s.teken());
};

const politie = (laag: Teken, o: Extract<Actie, {soort: 'politie'}>) => {
  const p = plof(laag.f - o.van, 11);
  auto(laag, kader(laag.lens, o.plaats, o.richting * RAD, o.maat * Math.max(0.05, p)), (o.maat * p * BREED) / laag.lens.stand.breedte, {dak: '#FFFFFF', zij: '#F2F5F7'}, true, Math.round(o.plaats[1] * 100) % 10);
};

const rit = (laag: Teken, o: Extract<Actie, {soort: 'rit'}>) => {
  const {x, lens, f} = laag;
  const vind = opWeg(o.geo);
  const totaal = weglengte.get(o.geo)!;
  const p = verloop(f, o.van, o.van + o.duur * FPS);
  const punten = Array.from({length: 61}, (_, i) => projecteer(lens, bol(...vind((totaal * i) / 60).plaats)));
  if (punten.some((q) => !q)) return;
  const lijn = (tot: number, tint: string, dik: number, streep: number[]) => {
    x.beginPath();
    (punten as Scherm[]).slice(0, Math.max(2, Math.ceil(61 * tot))).forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
    x.setLineDash(streep);
    x.strokeStyle = tint;
    x.lineWidth = dik;
    x.stroke();
    x.setLineDash([]);
  };
  lijn(1, 'rgba(4,11,20,.6)', 16, []);
  lijn(1, `rgba(${penseel.rgb.licht},.75)`, 7, [4, 20]);
  lijn(p, penseel.kleur.oranje, 10, []);
  for (const [i, q] of [[0, punten[0]], [1, punten[60]]] as const) {
    x.beginPath();
    x.arc(...(q as Scherm), i && p >= 1 ? 22 : 16, 0, 7);
    x.fillStyle = i && p < 1 ? penseel.kleur.creme : penseel.kleur.oranje;
    x.strokeStyle = penseel.kleur.inkt;
    x.lineWidth = 6;
    x.stroke();
    x.fill();
  }
  const {plaats, richting} = vind(totaal * Math.min(0.97, 0.03 + p * 0.94));
  auto(laag, kader(lens, plaats, richting, o.maat), (o.maat * BREED) / lens.stand.breedte, {dak: '#FFFFFF', zij: '#F2F5F7'}, true);
};

/** Een klem met tanden om een reiskoffer. Symbolisch, dus zonder mensen. */
const val = ({x, lens, f}: Teken, o: Extract<Actie, {soort: 'val'}>) => {
  const op = plof(f - o.van, 12);
  if (op <= 0) return;
  const t = f - o.dichtVan;
  const schok = t > 0 ? Math.exp(-t / 5) * Math.sin(t * 2.4) * 0.05 : 0;
  // Daarna rammelt de klem af en toe nog even.
  const ril = t > 24 ? Math.sin(t * 1.5) * 0.012 * klem(Math.sin(t / 9)) : 0;
  const k0 = kader(lens, o.plaats, Math.PI / 2, o.maat * op);
  const k: Kader = (v, r, h = 0) => k0(v, r + schok + ril, h);
  const px = (o.maat * op * BREED) / lens.stand.breedte;
  const hoek = (6 + 74 * klem((t + 3) / 4)) * RAD;
  // Schaduw en voet.
  const voet = Array.from({length: 32}, (_, i) => k(Math.sin((i * Math.PI) / 16) * 1.16, Math.cos((i * Math.PI) / 16) * 1.16, 0));
  if (voet.some((p) => !p)) return;
  pad(x, voet as Scherm[]);
  x.fillStyle = 'rgba(4,11,20,.5)';
  x.fill();
  if (t >= 0 && t < 22) {
    // Stofring op het moment van dichtklappen.
    const ring = Array.from({length: 40}, (_, i) => k(Math.sin((i * Math.PI) / 20) * (1.1 + t * 0.06), Math.cos((i * Math.PI) / 20) * (1.1 + t * 0.06), 0));
    if (ring.every(Boolean)) {
      pad(x, ring as Scherm[]);
      x.strokeStyle = `rgba(${penseel.rgb.licht},${0.9 * (1 - t / 22)})`;
      x.lineWidth = 14 * (1 - t / 22) + 2;
      x.stroke();
    }
  }
  const kaak = (kant: 1 | -1) => {
    const boog = (h: number, uit = 0): Scherm => {
      const straal = Math.sin(h);
      return k(kant * (straal * Math.cos(hoek) - uit * Math.sin(hoek)), Math.cos(h), straal * Math.sin(hoek) + uit * Math.cos(hoek)) ?? [0, 0];
    };
    const rand = Array.from({length: 33}, (_, i) => boog((i * Math.PI) / 32));
    const tanden = Array.from({length: 9}, (_, i) => {
      const m = ((i + 1) * Math.PI) / 10;
      return [boog(m - 0.1), boog(m, 0.27), boog(m + 0.1)];
    });
    const omtrek = (dik: number, tint: string) => {
      x.strokeStyle = tint;
      x.fillStyle = tint;
      x.lineWidth = dik;
      x.beginPath();
      rand.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
      x.stroke();
    };
    for (const tand of tanden) {
      pad(x, tand);
      x.strokeStyle = penseel.kleur.creme;
      x.lineWidth = 12;
      x.stroke();
    }
    omtrek(px * 0.17 + 14, penseel.kleur.creme);
    omtrek(px * 0.17 + 5, penseel.kleur.inkt);
    for (const tand of tanden) {
      pad(x, tand);
      x.strokeStyle = penseel.kleur.inkt;
      x.lineWidth = 5;
      x.stroke();
      x.fillStyle = '#C6D0D9';
      x.fill();
    }
    omtrek(px * 0.17, '#8B99A6');
    omtrek(px * 0.05, '#C6D0D9');
  };
  kaak(1);
  const koffer = blok(k, rechthoek(-0.17, 0.17, 0.86), 0.04, 0.62, {boven: '#F2A33A', zij: '#D9821E', voor: '#D9821E'}, undefined, (_, q) => {
    x.strokeStyle = '#8A4E0C';
    x.lineWidth = Math.max(2, px * 0.03);
    for (const u of [0.25, 0.75]) {
      x.beginPath();
      x.moveTo(...q(u, 0));
      x.lineTo(...q(u, 1));
      x.stroke();
    }
  });
  const greep = [k(0, -0.16, 0.62), k(0, -0.16, 0.76), k(0, 0.16, 0.76), k(0, 0.16, 0.62)];
  if (greep.every(Boolean)) for (const [dik, tint] of [[px * 0.05 + 12, penseel.kleur.creme], [px * 0.05 + 5, penseel.kleur.inkt], [px * 0.05, '#8A4E0C']] as const) {
    x.beginPath();
    (greep as Scherm[]).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
    x.strokeStyle = tint;
    x.lineWidth = dik;
    x.stroke();
  }
  tekenVlakken(x, koffer);
  kaak(-1);
};

/** Munten zonder merk, want de bronnen noemen niet welke crypto het was. */
const munten = ({x, lens, f}: Teken, o: Extract<Actie, {soort: 'munten'}>) => {
  const bron = projecteer(lens, bolHoog(...o.plaats, o.hoogte));
  if (!bron) return;
  const doel: Scherm = [o.naar[0] * BREED, o.naar[1] * HOOG];
  const leven = 26;
  const aantal = Math.round((o.duur * FPS) / 2.2);
  for (let i = 0; i < aantal; i++) {
    const t = f - o.van - i * 2.2;
    if (t < 0 || t > leven) continue;
    const p = t / leven;
    const q = p * p * (3 - 2 * p);
    const zwaai = (toeval(i) - 0.5) * 260;
    const px = bron[0] + (doel[0] + (toeval(i + 40) - 0.5) * 200 - bron[0]) * q + Math.sin(p * Math.PI) * zwaai;
    const py = bron[1] + (doel[1] - bron[1]) * p - Math.sin(p * Math.PI) * 130;
    const r = 34 * (0.55 + 0.45 * Math.sin(Math.min(1, p * 1.6) * Math.PI * 0.5));
    const plat = 0.18 + 0.82 * Math.abs(Math.cos(t * 0.32 + i));
    x.globalAlpha = klem(t / 3) * klem((leven - t) / 5);
    x.save();
    x.translate(px, py);
    x.rotate((toeval(i + 9) - 0.5) * 0.7);
    x.scale(plat, 1);
    for (const [straal, tint] of [[r + 7, penseel.kleur.creme], [r + 3, penseel.kleur.inkt], [r, '#F7B52C'], [r * 0.76, '#D98F12'], [r * 0.66, '#FFCE57']] as const) {
      x.beginPath();
      x.arc(0, 0, straal, 0, 7);
      x.fillStyle = tint;
      x.fill();
    }
    x.fillStyle = '#A8650A';
    pad(x, [[0, -r * 0.36], [r * 0.32, 0], [0, r * 0.36], [-r * 0.32, 0]]);
    x.fill();
    x.restore();
  }
  x.globalAlpha = 1;
};

const inslag = ({x, lens, f}: Teken, o: Extract<Actie, {soort: 'inslag'}>) => {
  const p = projecteer(lens, bol(...o.plaats));
  if (!p) return;
  const t = f - o.van;
  const r = (o.maat * BREED) / lens.stand.breedte;
  if (t < 7) {
    // Een korte streep van boven, daarna de lichtflits.
    const s = t / 7;
    const kop: Scherm = [p[0] + 250 * (1 - s), p[1] - 560 * (1 - s)];
    const staart: Scherm = [kop[0] + 85, kop[1] - 190];
    const g = x.createLinearGradient(...kop, ...staart);
    g.addColorStop(0, `rgba(${penseel.rgb.licht},1)`);
    g.addColorStop(1, `rgba(${penseel.rgb.licht},0)`);
    x.strokeStyle = g;
    x.lineWidth = 13;
    x.beginPath();
    x.moveTo(...kop);
    x.lineTo(...staart);
    x.stroke();
    return;
  }
  const n = t - 7;
  gloed(x, p, r * 2.6, '255,214,140', Math.exp(-n / 6));
  gloed(x, p, r * 1.1, '255,122,31', 0.55 + 0.45 * Math.exp(-n / 14));
  for (const start of [0, 9, 20]) {
    const q = (n - start) / 26;
    if (q < 0 || q > 1) continue;
    const ring = Array.from({length: 48}, (_, i) => kader(lens, o.plaats, 0, o.maat * 1.9 * q + 1)(Math.cos((i * Math.PI) / 24), Math.sin((i * Math.PI) / 24)));
    if (!ring.every(Boolean)) continue;
    pad(x, ring as Scherm[]);
    x.strokeStyle = `rgba(${penseel.rgb.accent},${1 - q})`;
    x.lineWidth = 16 * (1 - q) + 3;
    x.stroke();
  }
};

/** Stempel op een land. Rood kruis is kritiek, groen vinkje is steun. */
const oordeel = ({x, lens, f}: Teken, o: Extract<Actie, {soort: 'oordeel'}>) => {
  const p = projecteer(lens, bol(...o.plaats));
  const t = f - o.van;
  if (!p || t < 0) return;
  const s = t < 7 ? 2.3 - 1.42 * (t / 7) : 0.88 + 0.12 * plof(t - 7, 7);
  x.save();
  x.globalAlpha = klem(t / 4) * klem((o.tot - f) / 8);
  if (t >= 7 && t < 24) {
    x.beginPath();
    x.arc(p[0], p[1], 62 + (t - 7) * 5, 0, 7);
    x.strokeStyle = `rgba(${penseel.rgb.licht},${1 - (t - 7) / 17})`;
    x.lineWidth = 8;
    x.stroke();
  }
  x.translate(...p);
  x.scale(s, s);
  x.rotate(-0.14);
  for (const [r, tint] of [[62, penseel.kleur.creme], [54, o.teken === 'kruis' ? ROOD : '#26A257']] as const) {
    x.beginPath();
    x.arc(0, 0, r, 0, 7);
    x.fillStyle = tint;
    x.fill();
  }
  x.strokeStyle = '#FFFFFF';
  x.lineWidth = 17;
  x.beginPath();
  if (o.teken === 'kruis') {
    x.moveTo(-23, -23);
    x.lineTo(23, 23);
    x.moveTo(23, -23);
    x.lineTo(-23, 23);
  } else {
    x.moveTo(-27, 2);
    x.lineTo(-8, 22);
    x.lineTo(27, -20);
  }
  x.stroke();
  x.restore();
  if (o.naam) {
    x.save();
    x.translate(p[0], p[1] + 72);
    x.scale(0.82, 0.82);
    bordje(x, o.naam, undefined, [0, 0], plof(t - 3, 10) * klem((o.tot - f) / 8));
    x.restore();
  }
};

const pijltje = (x: Doek, [a, b]: Scherm, r: number, hoek: number, tint: string, sterkte = 1) => {
  x.save();
  x.globalAlpha *= sterkte;
  x.translate(a, b);
  x.rotate(hoek);
  const [L, d] = [r * 0.95, r * 0.05];
  const vormen: [Plat[], string][] = [
    [[[0, 0], [L * 0.2, -d * 0.35], [L * 0.2, d * 0.35]], '#DDE4EA'],
    [[[L * 0.18, -d], [L * 0.52, -d], [L * 0.52, d], [L * 0.18, d]], '#9FAAB5'],
    [[[L * 0.5, -d * 0.55], [L * 0.78, -d * 0.55], [L * 0.78, d * 0.55], [L * 0.5, d * 0.55]], '#2A3440'],
    [[[L * 0.72, 0], [L * 0.82, -r * 0.17], [L * 1.06, -r * 0.17], [L, 0]], tint],
    [[[L * 0.72, 0], [L * 0.82, r * 0.17], [L * 1.06, r * 0.17], [L, 0]], tint],
  ];
  for (const [breed, lijn] of [[14, penseel.kleur.creme], [7, penseel.kleur.inkt]] as const) for (const [v] of vormen) {
    pad(x, v);
    x.strokeStyle = lijn;
    x.lineWidth = breed;
    x.stroke();
  }
  for (const [v, vul] of vormen) {
    pad(x, v);
    x.fillStyle = vul;
    x.fill();
  }
  x.restore();
};
/** Een dartbord op een paal, met pijlen die blijven steken of er weer uit vallen. */
const dartbord = ({x, lens, f}: Teken, o: Extract<Actie, {soort: 'dartbord'}>) => {
  const voet = projecteer(lens, bol(...o.plaats));
  if (!voet) return;
  const op = plof(f - o.van, 14);
  const r = ((o.maat * BREED) / lens.stand.breedte) * Math.max(0.01, op);
  const treffers = o.pijlen.map((p) => f - p.raakVan).filter((t) => t >= 0);
  const tril = Math.min(...treffers, 99);
  const [mx, my]: Scherm = [voet[0] + Math.exp(-tril / 4) * Math.sin(tril * 2.2) * 9, voet[1] - r * 1.45];
  for (const [dik, tint] of [[30, penseel.kleur.creme], [18, penseel.kleur.inkt]] as const) {
    x.strokeStyle = tint;
    x.lineWidth = dik;
    x.beginPath();
    x.moveTo(...voet);
    x.lineTo(mx, my);
    x.stroke();
  }
  gloed(x, voet, 70, '255,122,31', 0.8);
  const cirkel = (straal: number, tint: string) => {
    x.beginPath();
    x.arc(mx, my, straal, 0, 7);
    x.fillStyle = tint;
    x.fill();
  };
  cirkel(r * 1.06, penseel.kleur.creme);
  cirkel(r * 1.03, '#11161C');
  const vakje = (i: number, van: number, tot: number, tint: string) => {
    const [a, b] = [((i - 0.5) * Math.PI) / 10 - Math.PI / 2, ((i + 0.5) * Math.PI) / 10 - Math.PI / 2];
    x.beginPath();
    x.arc(mx, my, r * tot, a, b);
    x.arc(mx, my, r * van, b, a, true);
    x.closePath();
    x.fillStyle = tint;
    x.fill();
  };
  for (let i = 0; i < 20; i++) {
    const even = i % 2 === 0;
    vakje(i, 0.09, 0.84, even ? '#1B2128' : '#F1E3C4');
    vakje(i, 0.77, 0.84, even ? '#D0302A' : '#1F8B55');
    vakje(i, 0.46, 0.53, even ? '#D0302A' : '#1F8B55');
  }
  cirkel(r * 0.09, '#1F8B55');
  cirkel(r * 0.045, '#D0302A');
  const cijfers = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  if (r > 60) cijfers.forEach((c, i) => {
    const h = (i * Math.PI) / 10 - Math.PI / 2;
    x.font = `800 ${r * 0.12}px ${penseel.letter.kop}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#F4F1E8';
    x.fillText(String(c), mx + Math.cos(h) * r * 0.935, my + Math.sin(h) * r * 0.935);
  });
  for (const p of o.pijlen) {
    const t = f - p.raakVan;
    if (t < -7) continue;
    const raak: Scherm = [mx + p.plek[0] * r, my + p.plek[1] * r];
    const kant = p.plek[0] < 0 ? -1 : 1;
    const rust = kant > 0 ? -0.5 : Math.PI + 0.5;
    const tint = p.kleur === 'oranje' ? penseel.kleur.oranje : '#46C36B';
    const v = f - p.valtVan;
    if (t < 0) {
      // De pijl komt van dichtbij de kaart in.
      const s = -t / 7;
      pijltje(x, [raak[0] + kant * 620 * s, raak[1] - 420 * s], r * (1 + 1.3 * s), rust, tint, 1 - s * 0.5);
      continue;
    }
    const natril = Math.exp(-t / 6) * Math.sin(t * 1.9) * 0.16;
    if (v < 0) {
      // Vlak voor de val zakt de pijl al iets.
      const los = klem((v + 14) / 14);
      pijltje(x, raak, r, rust + natril + kant * 0.5 * los * los, tint);
    } else {
      const grond = voet[1] - 45;
      const val_ = Math.min(1, v / 13);
      const na = klem((v - 13) / 8);
      const y = raak[1] + (grond - raak[1]) * val_ * val_ - Math.sin(na * Math.PI) * 46;
      pijltje(x, [raak[0] + kant * r * (0.12 * val_ + 0.1 * na), y], r, rust + kant * (0.5 + 0.35 * val_), tint);
    }
    bordje(x, p.naam, p.onderregel, [Math.min(BREED - 300, Math.max(230, mx + kant * r * 1.2)), my + r * 0.62], plof(t - 4, 10), p.kleur === 'oranje');
  }
};

const sterretje = ({x, lens, f}: Teken, o: Extract<Actie, {soort: 'sterretje'}>) => {
  const p = projecteer(lens, bol(...o.plaats));
  if (!p) return;
  const t = f - o.van;
  const op = klem(t / 5) * klem((o.tot - f) / 8);
  x.save();
  x.globalAlpha = op;
  const [L, zwaai] = [360, Math.sin(t / 9) * 0.12];
  x.translate(...p);
  x.rotate(zwaai);
  const brand = 0.86 - 0.004 * t;
  for (const [dik, tint] of [[20, penseel.kleur.creme], [11, penseel.kleur.inkt], [6, '#AEB8C1']] as const) {
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(0, -L * brand);
    x.strokeStyle = tint;
    x.lineWidth = dik;
    x.stroke();
  }
  const kop: Scherm = [0, -L * brand];
  gloed(x, kop, 190, '255,214,120', 0.9 + 0.1 * Math.sin(f * 1.7));
  for (let i = 0; i < 46; i++) {
    // Elke vonk leeft tien frames en krijgt daarna een nieuwe richting.
    const leeftijd = (f + toeval(i) * 10) % 10;
    const ronde = Math.floor((f + toeval(i) * 10) / 10);
    const h = toeval(i * 7.3 + ronde * 3.1) * Math.PI * 2;
    const ver = (70 + 120 * toeval(i + ronde * 5.7)) * (leeftijd / 10);
    const [a, b] = [ver, ver + 30 * (1 - leeftijd / 10)];
    x.strokeStyle = `rgba(${toeval(i + 3) > 0.4 ? '255,236,170' : '255,170,70'},${1 - leeftijd / 11})`;
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(Math.cos(h) * a, kop[1] + Math.sin(h) * a + leeftijd * leeftijd * 0.25);
    x.lineTo(Math.cos(h) * b, kop[1] + Math.sin(h) * b + leeftijd * leeftijd * 0.25);
    x.stroke();
  }
  x.restore();
};

export const isActie = (o: {soort: string}): o is Actie => ['controle', 'politie', 'dozen', 'rit', 'val', 'munten', 'inslag', 'oordeel', 'dartbord', 'sterretje', 'vlag', 'front'].includes(o.soort);
export const tekenActie = (laag: Teken, o: Actie) => {
  // Alles verdwijnt vloeiend, behalve wat tot het einde van de film blijft staan.
  laag.x.globalAlpha = klem((o.tot - laag.f) / 6);
  if (o.soort === 'controle') controle(laag, o);
  else if (o.soort === 'politie') politie(laag, o);
  else if (o.soort === 'dozen') dozen(laag, o);
  else if (o.soort === 'rit') rit(laag, o);
  else if (o.soort === 'val') val(laag, o);
  else if (o.soort === 'munten') munten(laag, o);
  else if (o.soort === 'inslag') inslag(laag, o);
  else if (o.soort === 'oordeel') oordeel(laag, o);
  else if (o.soort === 'dartbord') dartbord(laag, o);
  else if (o.soort === 'vlag') vlag(laag, o);
  else if (o.soort === 'front') front(laag, o);
  else sterretje(laag, o);
};
