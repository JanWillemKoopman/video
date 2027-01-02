import {BREED, FPS} from '../maten.ts';
import {gloed, kader, type Doek, type Plat, type Scherm} from './blok.ts';
import {klem, toeval, verloop} from './geo.ts';
import {penseel, type Laag} from './penseel.ts';
import {bol, bolHoog, projecteer, type Lens} from './projectie.ts';
import {VERHAAL} from './verhaalsoorten.ts';
import {gebouwVlakken, schaduwvlek, teken3d, VAART, vlakken, VLIEGT, type Bouwsel, type Vorm} from './vormen.ts';

/**
 * De animaties van het verhaaltemplate (werkwijze 3). Ze blijven allemaal doorlopen zolang ze in beeld zijn:
 * vliegtuigen draaien rondjes, schepen deinen, rook stijgt. Stil wordt het alleen als het nieuws dat zegt.
 */
type Duur = {van: number; tot: number; dooft?: boolean; /** Vaste regel linksboven, zie Bijschrift in src/themas/nos/index.tsx. */ bijschrift?: string};
export type Eenheden = Duur & {soort: 'eenheden'; vorm: Vorm; aantal: number; beweging: 'aankomst' | 'stroom' | 'cirkel' | 'opstelling'; plaats: Plat; vanaf?: Plat; duur: number; spreiding: number; maat: number; kleur?: string; hoogte: number; stopVan: number; richting?: number};
export type Aanval = Duur & {soort: 'aanval'; vorm: 'raket' | 'drone' | 'jet'; vanaf: Plat; plaats: Plat; aantal: number; onderschept: number; recht?: boolean; raakVan: number; spreiding: number; spreidingDoel?: number; maat: number; kleur?: string};
export type Knal = Duur & {soort: 'knal'; plaats: Plat; maat: number; rook: boolean};
export type Boog = Duur & {soort: 'boog'; vanaf: Plat; plaats: Plat; duur: number; tint: 'licht' | 'rood' | 'groen'; recht?: boolean; breekVan: number};
export type Zone = Duur & {soort: 'zone'; plaats: Plat; straal: number; tint: 'rood' | 'licht' | 'blauw' | 'oranje'; vulling: 'puls' | 'radar' | 'sneeuw' | 'regen' | 'ongeveer'};
export type Storm = Duur & {soort: 'storm'; plaats: Plat; naar?: Plat; duur: number; straal: number};
export type Bouw = Duur & {soort: 'bouwsel'; vorm: Bouwsel; plaats: Plat; maat: number; richting: number; brandVan: number; donkerVan: number};
export type Stempel = Duur & {soort: 'stempel'; plaats: Plat; tekst: string; wie?: string; tint: 'rood' | 'groen' | 'neutraal'; dy: number};
export type Meteoren = Duur & {soort: 'meteoren'; plaats: Plat; straal: number; aantal: number};
export type Sterren = Duur & {soort: 'sterren'; plaats: Plat; straal: number; vanStraal?: number; duur: number};
export type Verhaal = Sterren | Meteoren | Eenheden | Aanval | Knal | Boog | Zone | Storm | Bouw | Stempel;
export const isVerhaal = (o: {soort: string}): o is Verhaal => (VERHAAL as readonly string[]).includes(o.soort);
type Teken = Laag;

const KM = 111.2;
export const cos = (lat: number) => Math.max(0.05, Math.cos((lat * Math.PI) / 180));
/** Verschuift een plek, in kilometers naar het oosten en noorden. */
export const schuif = ([lon, lat]: Plat, oost: number, noord: number): Plat => [lon + oost / KM / cos(lat), lat + noord / KM];
export const km = (a: Plat, b: Plat) => Math.hypot((b[0] - a[0]) * KM * cos((a[1] + b[1]) / 2), (b[1] - a[1]) * KM);
export const koers = (a: Plat, b: Plat) => Math.atan2((b[1] - a[1]) * 1, (b[0] - a[0]) * cos((a[1] + b[1]) / 2));
/** Punt op de kortste weg over de bol, dus ook goed over de datumgrens. */
export const tussenpunt = (a: Plat, b: Plat, p: number): Plat => {
  const [u, v] = [bol(...a), bol(...b)];
  const hoek = Math.acos(Math.min(1, Math.max(-1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2])));
  if (hoek < 1e-6) return a;
  const [s, t] = [Math.sin((1 - p) * hoek) / Math.sin(hoek), Math.sin(p * hoek) / Math.sin(hoek)];
  const q = [0, 1, 2].map((i) => u[i] * s + v[i] * t);
  return [(Math.atan2(q[1], q[0]) * 180) / Math.PI, (Math.asin(Math.min(1, Math.max(-1, q[2]))) * 180) / Math.PI];
};
/** Een maat van bijvoorbeeld 0.1 is een tiende van de beeldbreedte, dus altijd even goed leesbaar op een telefoon. */
export const inKm = (lens: Lens, maat: number) => maat * lens.stand.breedte;
export const pxPerKm = (lens: Lens) => BREED / lens.stand.breedte;
export const kring = (x: Doek, lens: Lens, plaats: Plat, straal: number) => {
  x.beginPath();
  let open = false;
  for (let i = 0; i <= 56; i++) {
    const h = (i / 56) * 2 * Math.PI;
    const s = projecteer(lens, bol(...schuif(plaats, Math.cos(h) * straal, Math.sin(h) * straal)));
    if (!s) continue;
    open ? x.lineTo(...s) : x.moveTo(...s);
    open = true;
  }
};
export const wolk = (x: Doek, [a, b]: Scherm, r: number, rgb: string, sterkte: number) => {
  if (sterkte <= 0 || r <= 0) return;
  const g = x.createRadialGradient(a, b, 0, a, b, r);
  g.addColorStop(0, `rgba(${rgb},${sterkte})`);
  g.addColorStop(0.55, `rgba(${rgb},${sterkte * 0.72})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g;
  x.beginPath();
  x.arc(a, b, r, 0, 7);
  x.fill();
};
/** Rookpluim die blijft stijgen. Bolle wolken met een lichte bovenkant, zodat hij op zee en op zand te zien is. */
export const pluim = (x: Doek, [a, b]: Scherm, r: number, t: number, aan: number, zaad = 0) => {
  const N = 13;
  const LEVEN = 78;
  const rij = Array.from({length: N}, (_, i) => ({i, oud: (t + (i * LEVEN) / N) % LEVEN})).filter(({oud}) => oud <= t).sort((p, q) => q.oud - p.oud);
  for (const {i, oud} of rij) {
    const p = oud / LEVEN;
    const [dx, dy] = [(0.5 * p + (toeval(i + zaad) - 0.5) * 0.5 * (0.3 + p)) * r, -1.7 * p * r];
    const straal = r * (0.2 + 0.36 * p);
    const zicht = aan * Math.min(1, p * 9) * (1 - p) ** 0.8;
    wolk(x, [a + dx, b + dy], straal, penseel.rook[0][0], penseel.rook[0][1] * zicht);
    wolk(x, [a + dx - straal * 0.2, b + dy - straal * 0.26], straal * 0.62, penseel.rook[1][0], penseel.rook[1][1] * zicht);
  }
};
/** Flits, vuurbal en schokgolf. Schematisch, dus zonder slachtoffers of brokstukken. */
export const vuurbal = (x: Doek, lens: Lens, plaats: Plat, t: number, straal: number, zaad = 0) => {
  const s = projecteer(lens, bol(...plaats));
  if (!s || t < 0) return;
  const r = straal * pxPerKm(lens);
  if (t < 26) {
    const p = t / 26;
    kring(x, lens, plaats, straal * (0.3 + 2 * Math.sqrt(p)));
    x.strokeStyle = `rgba(${penseel.rgb.schokgolf},${0.85 * (1 - p)})`;
    x.lineWidth = 9 * (1 - p) + 1;
    x.stroke();
  }
  if (t < 40) for (let i = 0; i < 8; i++) {
    const p = t / 40;
    const h = i * 0.785 + toeval(i + zaad);
    const d = r * 0.42 * Math.sqrt(p) * (0.4 + toeval(i + 9 + zaad));
    wolk(x, [s[0] + Math.cos(h) * d, s[1] - r * 0.3 * p + Math.sin(h) * d * 0.7], r * (0.26 + 0.2 * p), i % 2 ? '255,122,31' : '255,190,74', 0.95 * (1 - p) ** 1.2);
  }
  gloed(x, s, r * 1.6, '255,214,140', 1.1 * Math.exp(-t / 5));
};

export const spoor = (x: Doek, punten: (Scherm | null)[], dik: number, rgb: string, sterkte: number) => {
  const n = punten.length - 1;
  x.lineCap = 'butt';
  for (let i = 0; i < n; i++) {
    const [a, b] = [punten[i], punten[i + 1]];
    if (!a || !b) continue;
    x.strokeStyle = `rgba(${rgb},${sterkte * (1 - i / n)})`;
    x.lineWidth = dik * (1 - (0.7 * i) / n);
    x.beginPath();
    x.moveTo(...a);
    x.lineTo(...b);
    x.stroke();
  }
  x.lineCap = 'round';
};

const ORDE = (n: number) => Math.ceil(Math.sqrt(n * 1.6));
/** Plek in de formatie, in eenheden van één voorwerp. Vliegtuigen in een wig, de rest in rijen. */
const formatie = (vorm: Vorm, i: number, n: number): Plat => {
  if (VLIEGT.includes(vorm) && n <= 7) return [-Math.ceil(i / 2) * 0.85, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.05];
  const per = ORDE(n);
  const rij = Math.floor(i / per);
  const inRij = Math.min(per, n - rij * per);
  return [-rij * 1.25 + (Math.ceil(n / per) - 1) * 0.6, ((i % per) - (inRij - 1) / 2) * (VAART.includes(vorm) ? 0.62 : 1.12)];
};

const eenheden = ({x, lens, f}: Teken, o: Eenheden) => {
  const maat = inKm(lens, o.maat);
  const px = o.maat * BREED;
  const t = f - o.van;
  // Na `stopVan` staat alles stil: dat is dan het nieuws. Anders loopt de klok door.
  const loop = Math.min(f, o.stopVan) - o.van;
  const vliegt = VLIEGT.includes(o.vorm);
  const vaart = VAART.includes(o.vorm);
  const ruim = maat * o.spreiding;
  const rij: {plaats: Plat; r: number; h: number; zicht: number; i: number; spoor: Scherm[]}[] = [];
  const op = (plaats: Plat, h: number) => projecteer(lens, bolHoog(...plaats, h * maat));
  for (let i = 0; i < o.aantal; i++) {
    const deint = vaart ? Math.sin(f / 16 + i * 2) * 0.02 : vliegt ? Math.sin(f / 14 + i * 1.7) * 0.07 : 0;
    let waar: (q: number) => {plaats: Plat; r: number; h: number};
    let zicht = 1;
    if (o.beweging === 'cirkel') {
      waar = (q) => {
        const h = (i / o.aantal) * 2 * Math.PI - q * 0.022;
        return {plaats: schuif(o.plaats, Math.cos(h) * ruim, Math.sin(h) * ruim * 0.8), r: h - Math.PI / 2, h: o.hoogte + deint};
      };
      zicht = klem((t - i * 3) / 10);
    } else if (o.beweging === 'stroom') {
      const [a, b] = [o.vanaf!, o.plaats];
      const lang = Math.max(1, o.duur * FPS);
      waar = (q) => {
        const p = (((q / lang + i / o.aantal) % 1) + 1) % 1;
        const [u, v] = [tussenpunt(a, b, Math.max(0, p - 0.01)), tussenpunt(a, b, Math.min(1, p + 0.01))];
        return {plaats: tussenpunt(a, b, p), r: koers(u, v), h: vliegt ? o.hoogte * (0.4 + 2.4 * Math.sin(p * Math.PI)) + deint : 0};
      };
      const p = (loop / lang + i / o.aantal) % 1;
      zicht = klem(p * 12) * klem((1 - p) * 12) * klem(t / 10);
    } else {
      const [v, z] = formatie(o.vorm, i, o.aantal);
      const a = o.vanaf ?? o.plaats;
      const r = o.richting !== undefined ? (o.richting * Math.PI) / 180 : o.vanaf ? koers(a, o.plaats) : 0;
      const zet = (c: Plat, hoek: number): Plat => schuif(c, (v * Math.cos(hoek) + z * Math.sin(hoek)) * ruim, (v * Math.sin(hoek) - z * Math.cos(hoek)) * ruim);
      waar = (q) => {
        if (o.beweging === 'opstelling' || !o.vanaf) return {plaats: schuif(zet(o.plaats, r), Math.cos(r) * maat * 0.1 * Math.sin(q / 20 + i), Math.sin(r) * maat * 0.1 * Math.sin(q / 20 + i)), r, h: (vliegt ? o.hoogte : 0) + deint};
        const duur = o.duur * FPS;
        const p = klem(q / duur);
        const zacht = 1 - (1 - p) ** 2.2;
        // Na aankomst schuift de formatie langzaam verder, want echte vliegtuigen en schepen hangen niet stil.
        const na = Math.max(0, q - duur) * (vliegt ? 0.006 : 0.0022) * maat;
        const plek = schuif(tussenpunt(a, o.plaats, zacht), Math.cos(r) * na, Math.sin(r) * na);
        return {plaats: zet(plek, r), r, h: (vliegt ? o.hoogte : 0) + deint};
      };
      zicht = o.beweging === 'opstelling' ? klem((t - (i * o.duur * FPS) / o.aantal) / 6) : klem((t - i * 1.5) / 9);
    }
    if (zicht <= 0) continue;
    const nu = waar(loop);
    const staart: Scherm[] = [];
    if ((vliegt && o.vorm !== 'helikopter') || vaart) for (let q = 0; q <= 12; q++) {
      const w = waar(Math.max(0, loop - q * (vaart ? 3 : 1.6)));
      const s = op(schuif(w.plaats, -Math.cos(w.r) * maat * 0.45, -Math.sin(w.r) * maat * 0.45), w.h + 0.04);
      if (s) staart.push(s);
    }
    rij.push({...nu, zicht: zicht * (1 - klem((f - o.tot + 8) / 8)), i, spoor: staart});
  }
  // Wat verder weg staat eerst, zodat voorwerpen elkaar goed bedekken.
  rij.sort((a, b) => b.plaats[1] - a.plaats[1]);
  for (const e of rij) {
    x.globalAlpha = e.zicht;
    if (loop >= t || !vaart) spoor(x, e.spoor, vaart ? px * 0.13 : Math.max(3, px * 0.05), vaart ? penseel.spoor.water : penseel.spoor.lucht, vaart ? 0.45 : 0.75);
    schaduwvlek(x, lens, e.plaats, e.r, maat, o.vorm, e.h);
  }
  for (const e of rij) {
    x.globalAlpha = e.zicht;
    const groei = penseel.fijn ? 0.9 + 0.1 * klem(e.zicht) : 0.5 + 0.5 * klem(e.zicht);
    teken3d(x, vlakken(o.vorm, kader(lens, e.plaats, e.r, maat * groei), e.h, loop, e.i, o.kleur), px);
  }
  x.globalAlpha = 1;
};

const aanval = ({x, lens, f}: Teken, o: Aanval) => {
  const maat = inKm(lens, o.maat);
  const afstand = km(o.vanaf, o.plaats);
  const top = o.recht ? 0 : afstand * (o.vorm === 'raket' ? 0.26 : 0.1);
  const straal = maat * 0.85;
  const vlucht = Math.max(10, o.raakVan - o.van);
  const banen = Array.from({length: o.aantal}, (_, i) => {
    const los = (n: number) => maat * (n ? o.spreidingDoel ?? o.spreiding : o.spreiding) * (i ? 1 : 0);
    const [a, b] = [0, 1].map((n) => schuif(n ? o.plaats : o.vanaf, (toeval(i * 5 + n * 17) - 0.5) * los(n), (toeval(i * 9 + n * 31) - 0.5) * los(n)));
    // De eerste raakt precies op het woord, de rest volgt kort daarna.
    const na = o.raakVan + (i * Math.min(26, 60 / o.aantal));
    const eind = i >= o.aantal - o.onderschept ? 0.72 + 0.12 * toeval(i) : 1;
    return {a, b, raak: na, eind, weg: eind < 1};
  });
  const bij = (b: (typeof banen)[number], p: number) => {
    const q = tussenpunt(b.a, b.b, p);
    return {q, h: Math.sin(p * Math.PI) * top};
  };
  for (const [i, b] of banen.entries()) {
    const na = f - b.raak;
    if (na < 0) continue;
    const {q, h} = bij(b, b.eind);
    const s = projecteer(lens, bolHoog(...q, b.weg ? h : 0));
    if (!s) continue;
    const r = straal * pxPerKm(lens);
    if (b.weg) {
      wolk(x, s, r * (0.3 + 0.012 * na), '196,202,208', 0.8 * klem(1.4 - na / 34));
      gloed(x, s, r, '255,236,190', 1.2 * Math.exp(-na / 5));
    } else {
      pluim(x, s, r * 1.2, na, klem(na / 8) * (i < 6 ? 1 : 0.6), i * 13);
      vuurbal(x, lens, q, na, straal * (o.aantal > 6 ? 0.7 : 1), i);
      gloed(x, s, r * 0.5, '255,122,31', 0.5 + 0.2 * Math.sin(f / 4 + i));
    }
  }
  for (const [i, b] of banen.entries()) {
    const start = b.raak - vlucht;
    const p = ((f - start) / vlucht) * b.eind;
    if (p <= 0 || f >= b.raak + 10) continue;
    const nu = Math.min(p, b.eind);
    const punten = Array.from({length: 22}, (_, n) => {
      const {q, h} = bij(b, Math.max(0, nu - (n / 21) * 0.42));
      return projecteer(lens, bolHoog(...q, h));
    });
    const dooft = klem(1 - (f - b.raak) / 10);
    const dun = penseel.fijn ? 0.6 : 1;
    spoor(x, punten, 11 * dun, penseel.spoor.baan, 0.55 * dooft);
    spoor(x, punten, 5 * dun, penseel.spoor.kern, 0.95 * dooft * (penseel.fijn ? 0.8 : 1));
    if (f >= b.raak) continue;
    const {q, h} = bij(b, nu);
    const [u, v] = [bij(b, Math.max(0, nu - 0.02)).q, bij(b, Math.min(1, nu + 0.02)).q];
    if (penseel.fijn) {
      // In de fijne tekenwijze klopt de maat met die van andere toestellen en krijgt ook een naderende drone zijn schaduw.
      x.globalAlpha = klem(p * 12);
      schaduwvlek(x, lens, q, koers(u, v), maat, o.vorm, h / maat);
      teken3d(x, vlakken(o.vorm, kader(lens, q, koers(u, v), maat), h / maat, f, i, o.kleur), o.maat * BREED);
      x.globalAlpha = 1;
    } else teken3d(x, vlakken(o.vorm, kader(lens, q, koers(u, v), maat * 0.8), h / (maat * 0.8), f, i, o.kleur), o.maat * BREED);
    gloed(x, punten[1] ?? null, 26, '255,190,110', 0.9);
  }
};

const knal = ({x, lens, f}: Teken, o: Knal) => {
  const s = projecteer(lens, bol(...o.plaats));
  if (!s) return;
  const straal = inKm(lens, o.maat);
  const uit = 1 - klem((f - o.tot + 8) / 8);
  if (o.rook) pluim(x, s, straal * pxPerKm(lens) * 1.3, f - o.van, uit, 3);
  gloed(x, s, straal * pxPerKm(lens) * 0.6, '255,122,31', (0.45 + 0.2 * Math.sin(f / 4)) * uit);
  vuurbal(x, lens, o.plaats, f - o.van, straal);
};

const boog = ({x, lens, f}: Teken, o: Boog) => {
  const afstand = km(o.vanaf, o.plaats);
  const p = verloop(f, o.van, o.van + o.duur * FPS);
  const uit = 1 - klem((f - o.tot + 10) / 10);
  const rgb = penseel.tint[o.tint];
  const punt = (q: number) => projecteer(lens, bolHoog(...tussenpunt(o.vanaf, o.plaats, q), o.recht ? 0 : Math.sin(q * Math.PI) * Math.min(1100, afstand * 0.17)));
  const N = 70;
  const stuk = f >= o.breekVan;
  for (const [dik, a] of [[20, 0.2], [10, 0.4], [4.5, 1]] as const) {
    x.beginPath();
    let open = false;
    for (let i = 0; i <= N; i++) {
      const q = i / N;
      const gat = stuk && Math.abs(q - 0.5) < 0.1 * klem((f - o.breekVan) / 8);
      const s = q <= p && !gat ? punt(q) : null;
      if (!s) open = false;
      else {
        open ? x.lineTo(...s) : x.moveTo(...s);
        open = true;
      }
    }
    x.strokeStyle = `rgba(${dik < 5 ? (o.tint === 'licht' ? '255,255,255' : rgb) : rgb},${a * uit})`;
    x.lineWidth = dik;
    x.stroke();
  }
  if (!stuk) for (let k = 0; k < 3; k++) {
    // Er blijft licht over de lijn lopen, ook als hij er al ligt.
    const q = (f / 42 + k / 3) % 1;
    if (q < p) gloed(x, punt(q), 34, rgb, 0.95 * uit);
  }
  if (p < 1) gloed(x, punt(p), 60, '255,255,255', 1);
  else if (stuk) {
    const m = punt(0.5);
    if (m) {
      const r = 34 * verloop(f, o.breekVan, o.breekVan + 9);
      x.strokeStyle = `rgba(255,255,255,${uit})`;
      for (const [dik, tint] of [[22, `rgba(255,255,255,${uit})`], [13, `rgba(${penseel.tint.rood},${uit})`]] as const) for (const z of [1, -1]) {
        x.beginPath();
        x.moveTo(m[0] - r, m[1] - r * z);
        x.lineTo(m[0] + r, m[1] + r * z);
        x.strokeStyle = tint;
        x.lineWidth = dik;
        x.stroke();
      }
    }
  }
};

const zone = ({x, lens, f}: Teken, o: Zone) => {
  const t = f - o.van;
  const p = verloop(t, 0, 16) * (1 - klem((f - o.tot + 8) / 8));
  const rgb = penseel.tint[o.tint];
  kring(x, lens, o.plaats, o.straal * (0.4 + 0.6 * verloop(t, 0, 16)));
  x.fillStyle = `rgba(${rgb},${(0.26 + 0.07 * Math.sin(f / 9)) * p})`;
  x.fill();
  x.strokeStyle = `rgba(${rgb},${0.95 * p})`;
  x.lineWidth = 5;
  x.setLineDash([22, 14]);
  x.lineDashOffset = -f * 1.4;
  x.stroke();
  x.setLineDash([]);
  if (o.vulling === 'puls') for (const k of [0, 0.5]) {
    const q = (t / 50 + k) % 1;
    kring(x, lens, o.plaats, o.straal * q);
    x.strokeStyle = `rgba(${rgb},${0.8 * (1 - q) * p})`;
    x.lineWidth = 5;
    x.stroke();
  } else if (o.vulling === 'radar') {
    for (let i = 0; i < 16; i++) {
      const h = -f * 0.075 + i * 0.05;
      const m = projecteer(lens, bol(...o.plaats));
      const [a, b] = [h, h + 0.055].map((g) => projecteer(lens, bol(...schuif(o.plaats, Math.cos(g) * o.straal, Math.sin(g) * o.straal))));
      if (!m || !a || !b) continue;
      x.fillStyle = `rgba(${rgb},${0.5 * (1 - i / 16) * p})`;
      x.beginPath();
      x.moveTo(...m);
      x.lineTo(...a);
      x.lineTo(...b);
      x.fill();
    }
  } else for (let i = 0; i < 170; i++) {
    const h = toeval(i) * 6.283;
    const ver = Math.sqrt(toeval(i + 400)) * o.straal * 0.96;
    const val = (toeval(i + 77) + (f / FPS) * (o.vulling === 'regen' ? 1.5 : 0.45)) % 1;
    const s = projecteer(lens, bolHoog(...schuif(o.plaats, Math.cos(h) * ver, Math.sin(h) * ver), o.straal * 0.4 * (1 - val)));
    if (!s) continue;
    x.globalAlpha = p * Math.min(1, val * 5, (1 - val) * 6);
    x.fillStyle = '#FFFFFF';
    if (o.vulling === 'regen') x.fillRect(s[0], s[1] - 24, 3, 24);
    else {
      x.beginPath();
      x.arc(...s, 2.5 + 3.5 * toeval(i + 5), 0, 7);
      x.fill();
    }
  }
  x.globalAlpha = 1;
};

const storm = ({x, lens, f}: Teken, o: Storm) => {
  const t = f - o.van;
  const p = verloop(t, 0, 20) * (1 - klem((f - o.tot + 8) / 8));
  const midden = o.naar ? tussenpunt(o.plaats, o.naar, verloop(t, 0, o.duur * FPS)) : o.plaats;
  for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 34; i++) {
    const q = i / 34;
    const h = arm * (Math.PI / 2) + q * 3.6 + f * 0.05;
    const ver = o.straal * (0.13 + 0.87 * q);
    const s = projecteer(lens, bolHoog(...schuif(midden, Math.cos(h) * ver, Math.sin(h) * ver), o.straal * 0.06));
    if (!s) continue;
    const r = o.straal * pxPerKm(lens) * (0.1 + 0.11 * Math.sin(q * Math.PI)) * (0.8 + 0.4 * toeval(i + arm * 40));
    wolk(x, [s[0] + 5, s[1] + 9], r, '20,34,48', 0.24 * p);
    wolk(x, s, r, '240,246,252', 0.62 * p * (1 - 0.5 * q));
  }
};

const bouw = ({x, lens, f}: Teken, o: Bouw) => {
  const maat = inKm(lens, o.maat);
  const t = (f - o.van) / FPS;
  const op = Math.min(1.08, 1 - Math.exp(-6 * t) * Math.cos(9 * t));
  x.globalAlpha = klem((f - o.van) / 6) * (1 - klem((f - o.tot + 8) / 8));
  const k = kader(lens, o.plaats, (o.richting * Math.PI) / 180, maat);
  const v = vlakken('doos', k, 0, f);
  if (!v.length) return;
  const s = projecteer(lens, bol(...o.plaats));
  if (s) wolk(x, [s[0] + 12, s[1] + 10], o.maat * BREED * 0.72, '3,9,16', 0.5);
  teken3d(x, gebouwVlakken(o.vorm, k, Math.max(0.02, op)), o.maat * BREED);
  if (f >= o.donkerVan && s) {
    // De stroom valt uit: het gebouw wordt donker, met af en toe een flikkering.
    const uit = klem((f - o.donkerVan) / 5) * (toeval(Math.floor(f / 3)) > 0.93 && f < o.donkerVan + 50 ? 0.4 : 1);
    wolk(x, [s[0], s[1] - o.maat * BREED * 0.12], o.maat * BREED * 0.8, '3,9,16', 0.72 * uit);
  }
  if (f >= o.brandVan) {
    const top = k(0, 0, 0.3);
    if (top) {
      pluim(x, top, o.maat * BREED * 0.9, f - o.brandVan, 1, 5);
      gloed(x, top, o.maat * BREED * 0.5, '255,122,31', 0.75 + 0.25 * Math.sin(f / 3));
    }
    vuurbal(x, lens, o.plaats, f - o.brandVan, maat * 0.75);
  }
  x.globalAlpha = 1;
};

const stempel = ({x, lens, f}: Teken, o: Stempel) => {
  const s = projecteer(lens, bol(...o.plaats));
  if (!s) return;
  const t = f - o.van;
  const p = klem(t / 7);
  x.save();
  x.globalAlpha = p * (1 - klem((f - o.tot + 8) / 8));
  x.translate(s[0], s[1] + o.dy);
  x.rotate(-0.07 + 0.008 * Math.sin(f / 22));
  const schaal = 1.9 - 0.9 * (1 - (1 - p) ** 3);
  x.scale(schaal, schaal);
  x.font = `800 58px ${penseel.letter.kop}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const w = x.measureText(o.tekst).width + 48;
  const rgb = o.tint === 'rood' ? '224,40,32' : '32,140,78';
  x.fillStyle = 'rgba(8,16,24,.82)';
  x.strokeStyle = `rgb(${rgb})`;
  x.lineWidth = 6;
  x.beginPath();
  x.roundRect(-w / 2, -44, w, 88, 8);
  x.fill();
  x.stroke();
  x.fillStyle = o.tint === 'rood' ? '#FF5A4E' : '#5CE08A';
  x.fillText(o.tekst, 0, 4);
  x.restore();
};

/** Vallende sterren komen allemaal uit dezelfde hoek en doven vlak boven de grond. */
const meteoren = ({x, lens, f}: Teken, o: Meteoren) => {
  const aan = klem((f - o.van) / 10) * (1 - klem((f - o.tot + 8) / 8));
  const RONDE = 54;
  for (let i = 0; i < o.aantal; i++) {
    const t = f - o.van + toeval(i) * RONDE;
    const ronde = Math.floor(t / RONDE);
    const p = (t % RONDE) / 20;
    if (p > 1.25) continue;
    const [a, b] = [toeval(i * 3 + ronde * 7) - 0.5, toeval(i * 5 + ronde * 11) - 0.5];
    const doel = schuif(o.plaats, a * 2 * o.straal, b * 2 * o.straal);
    const punt = (q: number) => projecteer(lens, bolHoog(...schuif(doel, (1 - q) * o.straal * 0.7, (1 - q) * o.straal * 0.35), o.straal * (0.12 + 0.9 * (1 - q))));
    const kop = Math.min(1, p);
    const zicht = aan * klem((1.25 - p) * 4);
    const punten = Array.from({length: 14}, (_, n) => punt(Math.max(0, kop - n * 0.035)));
    const dik = 5 + 6 * toeval(i + 60);
    spoor(x, punten, dik * 2.2, penseel.spoor.meteoor[0], 0.4 * zicht);
    spoor(x, punten, dik, penseel.spoor.meteoor[1], zicht);
    if (p < 1) gloed(x, punten[0], 34, '225,242,255', zicht);
  }
};

/** De twaalf sterren van de Europese vlag. Ze sluiten zich om een plek of maken ruimte, en blijven langzaam ronddraaien. */
const sterren = ({x, lens, f}: Teken, o: Sterren) => {
  const t = f - o.van;
  const p = verloop(t, 0, o.duur * FPS);
  const straal = (o.vanStraal ?? o.straal * 2.4) * (1 - p) + o.straal * p;
  const zicht = klem(t / 8) * (1 - klem((f - o.tot + 8) / 8));
  for (let i = 0; i < 12; i++) {
    const h = (i / 12) * 2 * Math.PI - t * 0.011 - (1 - p) * 1.1;
    const s = projecteer(lens, bol(...schuif(o.plaats, Math.cos(h) * straal, Math.sin(h) * straal)));
    if (!s) continue;
    const r = 34 * (1 + 0.09 * Math.sin(f / 7 + i * 1.3));
    const vorm = (dx: number, dy: number) => {
      x.beginPath();
      for (let k = 0; k < 10; k++) {
        const g = -Math.PI / 2 + (k * Math.PI) / 5;
        const q = k % 2 ? r * 0.42 : r;
        x.lineTo(s[0] + dx + Math.cos(g) * q, s[1] + dy + Math.sin(g) * q);
      }
      x.closePath();
    };
    gloed(x, s, r * 2.1, '255,206,60', 0.45 * zicht);
    x.globalAlpha = zicht;
    vorm(4, 7);
    x.fillStyle = 'rgba(3,9,16,.55)';
    x.fill();
    vorm(0, 0);
    x.fillStyle = '#FFCC1A';
    x.fill();
    x.strokeStyle = '#8A6400';
    x.lineWidth = 2.5;
    x.stroke();
    x.globalAlpha = 1;
  }
};

export const tekenVerhaal = (l: Teken, o: Verhaal) => {
  if (o.soort === 'eenheden') eenheden(l, o);
  else if (o.soort === 'aanval') aanval(l, o);
  else if (o.soort === 'knal') knal(l, o);
  else if (o.soort === 'boog') boog(l, o);
  else if (o.soort === 'zone') zone(l, o);
  else if (o.soort === 'storm') storm(l, o);
  else if (o.soort === 'bouwsel') bouw(l, o);
  else if (o.soort === 'meteoren') meteoren(l, o);
  else if (o.soort === 'sterren') sterren(l, o);
  else stempel(l, o);
};
