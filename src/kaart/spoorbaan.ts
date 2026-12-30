import {FPS} from '../thema.ts';
import {penseel} from './penseel.ts';
import {klem, verloop} from './geo.ts';
import {bolHoog, projecteer, type Lens} from './projectie.ts';

type Punt = [number, number];
type Scherm = [number, number];
export type Voertuig = {stopt: number; richting: 'heen' | 'terug'; hervat: boolean};
export type Spoorbaan = {
  punten: Punt[]; voertuig?: 'trein' | 'vliegtuig' | 'schip'; voertuigen: Voertuig[];
  /** Lengte van een voertuig in kilometer op de kaart. */ maat: number;
  /** Kilometer per seconde in de video. */ snelheid: number; remtijd: number;
  van: number; stilVan: number; herstelVan: number;
};

const KM = 111.2;
const OPTREKKEN = 0.9;
const geel = [255, 200, 46];
const grijs = [126, 137, 147];
const tint = (licht: number, helder = 1) => `rgb(${geel.map((g, i) => Math.round((grijs[i] + (g - grijs[i]) * licht) * helder)).join(',')})`;

/** Afgelegde weg ten opzichte van het punt van stilstand, in kilometer. Voor de stop is dat negatief. */
export const weg = (b: Pick<Spoorbaan, 'snelheid' | 'remtijd' | 'van' | 'stilVan' | 'herstelVan'>, hervat: boolean, f: number) => {
  if (b.stilVan > 1e5) return ((f - b.van) / FPS) * b.snelheid;
  const tot = (b.stilVan - f) / FPS;
  if (tot > b.remtijd) return -b.snelheid * (tot - b.remtijd / 2);
  if (tot > 0) return (-b.snelheid * tot * tot) / (2 * b.remtijd);
  const na = (f - b.herstelVan) / FPS;
  if (!hervat || na <= 0) return 0;
  return b.snelheid * (na < OPTREKKEN ? (na * na) / (2 * OPTREKKEN) : na - OPTREKKEN / 2);
};
/** Snelheid als deel van de kruissnelheid. */
const vaart = (b: Spoorbaan, hervat: boolean, f: number) => (weg(b, hervat, f + 0.5) - weg(b, hervat, f - 0.5)) / (b.snelheid / FPS);

/** Tekent het spoor en de voertuigen. Alles heeft een maat in de wereld, dus niets verschuift bij zoomen of kantelen. */
export const tekenSpoorbaan = (x: CanvasRenderingContext2D, lens: Lens, f: number, b: Spoorbaan) => {
  const cos = Math.cos((b.punten[0][1] * Math.PI) / 180);
  const lokaal = b.punten.map(([lon, lat]): Punt => [(lon - b.punten[0][0]) * KM * cos, (lat - b.punten[0][1]) * KM]);
  const som = [0];
  for (let i = 1; i < lokaal.length; i++) som.push(som[i - 1] + Math.hypot(lokaal[i][0] - lokaal[i - 1][0], lokaal[i][1] - lokaal[i - 1][1]));
  const totaal = som[som.length - 1];
  const bij = (d: number): Punt => {
    const s = Math.min(totaal, Math.max(0, d));
    let [a, z] = [1, som.length - 1];
    while (a < z) {
      const m = (a + z) >> 1;
      if (som[m] < s) a = m + 1;
      else z = m;
    }
    const p = (s - som[a - 1]) / Math.max(1e-9, som[a] - som[a - 1]);
    return [lokaal[a - 1][0] + (lokaal[a][0] - lokaal[a - 1][0]) * p, lokaal[a - 1][1] + (lokaal[a][1] - lokaal[a - 1][1]) * p];
  };
  const as = (d: number): Punt => {
    const [p, q] = [bij(d - 0.12), bij(d + 0.12)];
    const n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / n, (q[1] - p[1]) / n];
  };
  const scherm = (p: Punt, hoog = 0): Scherm | null => projecteer(lens, bolHoog(b.punten[0][0] + p[0] / KM / cos, b.punten[0][1] + p[1] / KM, hoog));
  /** Punt op d kilometer langs de lijn, zij kilometer naar rechts. */
  const naast = (d: number, zij: number, hoog = 0) => {
    const [p, r] = [bij(d), as(d)];
    return scherm([p[0] + r[1] * zij, p[1] - r[0] * zij], hoog);
  };
  const breed = b.maat * 0.12;
  const hoog = b.maat * 0.19;
  const baan = breed * 0.82;
  const stroom = 1 - verloop(f, b.stilVan - 6, b.stilVan + 10);
  const stukje = Math.max(0.1, lens.stand.breedte / 90);
  const bereik = Math.min(totaal, Math.max(30, lens.stand.breedte * 2.5));
  const rij = (a: number, z: number, zij: number) => Array.from({length: Math.max(2, Math.ceil((z - a) / stukje) + 1)}, (_, i, r = Math.max(2, Math.ceil((z - a) / stukje) + 1)) => naast(a + ((z - a) * i) / (r - 1), zij));
  const lijn = (punten: (Scherm | null)[], dik: number, stijl: string) => {
    x.beginPath();
    let open = false;
    for (const p of punten) {
      if (p) open ? x.lineTo(...p) : x.moveTo(...p);
      open = p !== null;
    }
    x.lineWidth = dik;
    x.strokeStyle = stijl;
    x.stroke();
  };
  const vlak = (punten: (Scherm | null)[], stijl?: string, rand?: [number, string]) => {
    if (punten.some((p) => !p)) return;
    x.beginPath();
    punten.forEach((p, i) => (i ? x.lineTo(...p!) : x.moveTo(...p!)));
    x.closePath();
    if (rand) {
      [x.lineWidth, x.strokeStyle] = rand;
      x.stroke();
    }
    if (stijl) {
      x.fillStyle = stijl;
      x.fill();
    }
  };

  const op = verloop(f, b.van, b.van + 10);
  x.globalAlpha = op;
  // Ballastbed, dwarsliggers op vaste afstand in de wereld en per richting één lichte rail.
  const links = rij(0, bereik, -baan * 1.9);
  vlak([...links, ...rij(0, bereik, baan * 1.9).reverse()], 'rgba(7,17,28,.86)', [5, `rgba(${penseel.rgb.licht},.5)`]);
  const px = 1080 / lens.stand.breedte;
  const afstand = b.maat * 0.11;
  if (afstand * px > 7) for (let d = 0; d < Math.min(bereik, lens.stand.breedte * 2); d += afstand) lijn([naast(d, -baan * 1.6), naast(d, baan * 1.6)], Math.max(2, 0.028 * b.maat * px), 'rgba(159,182,198,.34)');
  for (const zij of [-baan, baan]) lijn(rij(0, bereik, zij), Math.max(4, 0.03 * b.maat * px), `rgba(${Math.round(150 + 105 * stroom)},${Math.round(160 + 83 * stroom)},${Math.round(170 + 53 * stroom)},${0.6 + 0.4 * stroom})`);

  const stukken: {diep: number; teken: () => void}[] = [];
  for (const v of b.voertuigen) {
    const s = v.richting === 'heen' ? 1 : -1;
    const kop = v.stopt + s * weg(b, v.hervat, f);
    const licht = Math.max(stroom, v.hervat ? verloop(f, b.herstelVan - 4, b.herstelVan + 8) : 0);
    const gang = klem(vaart(b, v.hervat, f));
    // In Nederland rijden treinen rechts.
    const zij = s * baan;
    if (v.hervat && f > b.herstelVan) lijn(rij(Math.min(v.stopt - s * b.maat, kop), Math.max(v.stopt - s * b.maat, kop), zij), Math.max(6, 0.05 * b.maat * px), penseel.kleur.creme);
    // Snelheidsstrepen achter een rijdend voertuig. Ze verdwijnen terwijl het remt.
    for (const [k, o] of [[-0.32, 0.9], [0, 1.25], [0.32, 0.75]] as const) {
      const achter = kop - s * b.maat * 1.04;
      const eind = achter - s * b.maat * 0.55 * o * gang;
      if (gang > 0.05) lijn([naast(achter, zij + k * breed), naast(eind, zij + k * breed)], Math.max(3, 0.03 * b.maat * px), `rgba(${penseel.rgb.licht},${0.75 * gang})`);
    }
    const L = b.maat / 3;
    for (let k = 0; k < 3; k++) {
      const voor = kop - s * k * L;
      const achter = voor - s * L * 0.95;
      const [pv, pa] = [bij(voor), bij(achter)];
      const n = Math.hypot(pv[0] - pa[0], pv[1] - pa[1]) || 1;
      const r: Punt = [(pv[0] - pa[0]) / n, (pv[1] - pa[1]) / n];
      const midden = as((voor + achter) / 2);
      const basis: Punt = [pa[0] + midden[1] * zij, pa[1] - midden[0] * zij];
      /** u langs de bak, w dwars (rechts is positief), z omhoog. */
      const punt = (u: number, w: number, z: number) => scherm([basis[0] + r[0] * u * n + r[1] * w * breed * 0.5, basis[1] + r[1] * u * n - r[0] * w * breed * 0.5], z * hoog);
      const neus = k === 0 ? 0.84 : 1;
      const staart = k === 2 ? 0.16 : 0;
      /** De camera kijkt van boven, dus een wand is te zien als zijn voet lager in beeld ligt dan de voet ertegenover. */
      const zichtbaar = (voet: Scherm | null, tegenover: Scherm | null) => Boolean(voet && tegenover && voet[1] > tegenover[1]);
      const dak = [punt(staart, 1, 1), punt(neus, 1, 1), punt(neus, -1, 1), punt(staart, -1, 1)];
      const zijkant = (w: 1 | -1) => (u: number, z: number) => punt(u + (z > 0.45 ? (k === 0 && u > 0.9 ? -((z - 0.45) / 0.55) * (1 - neus) : k === 2 && u < 0.1 ? ((z - 0.45) / 0.55) * staart : 0) : 0), w, z);
      const grond = punt(0.5, 0, 0);
      if (!grond) continue;
      stukken.push({
        diep: grond[1],
        teken: () => {
          vlak([punt(-0.02, 1.7, 0), punt(1.02, 1.7, 0), punt(1.02, -1, 0), punt(-0.02, -1, 0)], 'rgba(3,9,16,.45)');
          const kanten: (() => void)[] = [];
          const omtrek: (Scherm | null)[][] = [dak];
          for (const w of [1, -1] as const) {
            if (!zichtbaar(punt(0.5, w, 0), punt(0.5, -w, 0))) continue;
            const q = zijkant(w);
            const wand = [q(0, 0.06), q(1, 0.06), q(1, 0.45), q(1, 1), q(0, 1), q(0, 0.45)];
            omtrek.push(wand);
            kanten.push(() => {
              vlak(wand, tint(licht, 0.93));
              const band = (a: number, c: number, laag: number, top: number, stijl: string) => vlak([q(a, laag), q(c, laag), q(c, top), q(a, top)], stijl);
              band(0.02, 0.98, 0.1, 0.27, licht > 0.5 ? '#1C3F94' : '#4A5A66');
              const [ra, rz] = [k === 2 ? 0.17 : 0.06, k === 0 ? 0.8 : 0.94];
              for (let i = 0; i < 4; i++) band(ra + ((rz - ra) * i) / 4 + 0.012, ra + ((rz - ra) * (i + 1)) / 4 - 0.012, 0.5, 0.82, licht > 0.5 ? '#12283C' : '#26323D');
            });
          }
          const kopvlak = (u: number, uTop: number, voorkant: boolean) => {
            if (!zichtbaar(punt(u, 0, 0), punt(1 - u, 0, 0))) return;
            const q = (w: number, z: number) => punt(z <= 0.45 ? u : u + ((uTop - u) * (z - 0.45)) / 0.55, w, z);
            const wand = [q(-1, 0.06), q(1, 0.06), q(1, 0.45), q(1, 1), q(-1, 1), q(-1, 0.45)];
            omtrek.push(wand);
            kanten.push(() => {
              vlak(wand, tint(licht, 1.02));
              vlak([q(-0.82, 0.5), q(0.82, 0.5), q(0.74, 0.92), q(-0.74, 0.92)], '#12283C');
              vlak([q(-1, 0.06), q(1, 0.06), q(1, 0.2), q(-1, 0.2)], licht > 0.5 ? '#1C3F94' : '#4A5A66');
              for (const w of [-0.66, 0.66]) {
                const l = q(w, 0.33);
                if (!l) continue;
                x.fillStyle = licht > 0.5 ? (voorkant ? '#FFFFFF' : '#FF3B30') : '#26323D';
                x.beginPath();
                x.arc(...l, Math.max(2.5, 0.013 * b.maat * px), 0, 7);
                x.fill();
              }
            });
          };
          if (k === 0) kopvlak(1, neus, true);
          if (k === 2) kopvlak(0, staart, false);
          for (const o of omtrek) vlak(o, undefined, [13, penseel.kleur.creme]);
          for (const o of omtrek) vlak(o, penseel.kleur.inkt, [6, penseel.kleur.inkt]);
          kanten.forEach((t) => t());
          vlak(dak, tint(licht, 1.06));
          vlak([punt(staart + 0.05, 0.55, 1), punt(neus - 0.05, 0.55, 1), punt(neus - 0.05, -0.55, 1), punt(staart + 0.05, -0.55, 1)], licht > 0.5 ? '#D9DEE2' : '#A9B2BA');
        },
      });
      if (k === 0 && licht > 0.4) {
        // Lichtbundel in de rijrichting, zodat je ziet welke kant de trein op gaat.
        const bundel = [punt(1, -0.7, 0.2), punt(1, 0.7, 0.2), naast(kop + s * b.maat * 0.42, zij + breed * 1.1), naast(kop + s * b.maat * 0.42, zij - breed * 1.1)];
        if (bundel.every(Boolean)) stukken.push({diep: -1e4, teken: () => {
          const g = x.createLinearGradient(...bundel[0]!, ...bundel[2]!);
          g.addColorStop(0, `rgba(255,250,225,${0.75 * licht})`);
          g.addColorStop(1, 'rgba(255,250,225,0)');
          x.beginPath();
          bundel.forEach((p, i) => (i ? x.lineTo(...p!) : x.moveTo(...p!)));
          x.fillStyle = g;
          x.fill();
        }});
      }
    }
  }
  stukken.sort((p, q) => p.diep - q.diep).forEach((s) => s.teken());
  x.globalAlpha = 1;
};
