import {AARDSTRAAL, bol, type V3} from '../kaart/projectie.ts';

/**
 * De gedeelde meetkunde van alle geografische effecten. Alles rekent over de bol en niet op een platte kaart, dus een afstand
 * klopt ook bij de polen en een lijn loopt gewoon door over de datumgrens. Er zit geen tekencode in en ook geen onderwerp.
 */
export type Plek = [number, number];
const RAD = Math.PI / 180;
const klem = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const naarPlek = (p: V3): Plek => [Math.atan2(p[1], p[0]) / RAD, Math.asin(klem(p[2] / Math.hypot(...p), -1, 1)) / RAD];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kruis = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Lengtegraad tussen -180 en 180. */
export const rondom = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;
/** Afstand over de bol in kilometer. */
export const afstand = (a: Plek, b: Plek) => {
  const [u, v] = [bol(...a), bol(...b)];
  return AARDSTRAAL * Math.atan2(Math.hypot(...kruis(u, v)), dot(u, v));
};
/** Punt op de kortste weg tussen twee plekken. */
export const tussen = (a: Plek, b: Plek, p: number): Plek => {
  const [u, v] = [bol(...a), bol(...b)];
  const h = Math.atan2(Math.hypot(...kruis(u, v)), dot(u, v));
  if (h < 1e-9) return a;
  const [s, t] = [Math.sin((1 - p) * h) / Math.sin(h), Math.sin(p * h) / Math.sin(h)];
  return naarPlek([0, 1, 2].map((i) => u[i] * s + v[i] * t) as V3);
};
/** Punten op een echte cirkel van zoveel kilometer om een plek. */
export const cirkel = ([lon, lat]: Plek, km: number, n = 96): Plek[] => Array.from({length: n}, (_, i) => vanaf([lon, lat], km, (i / n) * 360));
/** De plek op zoveel kilometer in een richting, in graden met de klok mee vanaf het noorden. */
export const vanaf = ([lon, lat]: Plek, km: number, graden: number): Plek => {
  const [r, h, b] = [km / AARDSTRAAL, graden * RAD, lat * RAD];
  const breedte = Math.asin(Math.sin(b) * Math.cos(r) + Math.cos(b) * Math.sin(r) * Math.cos(h));
  return [lon + Math.atan2(Math.sin(h) * Math.sin(r) * Math.cos(b), Math.cos(r) - Math.sin(b) * Math.sin(breedte)) / RAD, breedte / RAD];
};
/** Kijkrichting van a naar b, in radialen vanaf het oosten tegen de klok in, zoals de voorwerpen op de kaart hem gebruiken. */
export const richting = (a: Plek, b: Plek) => Math.atan2(b[1] - a[1], rondom(b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * RAD));

export type Lijn = {punten: Plek[]; /** Kilometers vanaf het begin, per punt. */ som: number[]; lengte: number};
/** Legt een lijn vast met de afstand langs die lijn. Lange stukken krijgen tussenpunten op de kortste weg over de bol. */
export const maakLijn = (punten: Plek[], stap = 60): Lijn => {
  const fijn: Plek[] = [];
  punten.forEach((p, i) => {
    if (i) {
      const n = Math.min(400, Math.ceil(afstand(punten[i - 1], p) / stap));
      for (let k = 1; k < n; k++) fijn.push(tussen(punten[i - 1], p, k / n));
    }
    fijn.push(p);
  });
  const som = [0];
  for (let i = 1; i < fijn.length; i++) som.push(som[i - 1] + afstand(fijn[i - 1], fijn[i]));
  return {punten: fijn, som, lengte: som[som.length - 1]};
};
/** De plek op zoveel kilometer vanaf het begin van de lijn. */
export const opLijn = ({punten, som, lengte}: Lijn, km: number): Plek => {
  const s = klem(km, 0, lengte);
  let [a, b] = [0, som.length - 1];
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (som[m] <= s) a = m;
    else b = m;
  }
  return b === a ? punten[a] : tussen(punten[a], punten[b], (s - som[a]) / Math.max(1e-9, som[b] - som[a]));
};
/** Het deel van een lijn tussen twee afstanden, met alle punten ertussen. */
export const stukLijn = (l: Lijn, van: number, tot: number): Plek[] => (tot <= van ? [] : [opLijn(l, van), ...l.punten.filter((_, i) => l.som[i] > van && l.som[i] < tot), opLijn(l, tot)]);
/** Rijrichting op een plek van de lijn, gemeten over een klein stukje eromheen zodat een voertuig geen sprong maakt in een bocht. */
export const koersOp = (l: Lijn, km: number, ruim = l.lengte * 0.012) => richting(opLijn(l, km - ruim), opLijn(l, km + ruim));

/** Oppervlakte in vierkante kilometer van een ring op de bol. */
const ringvlak = (ring: Plek[]) => {
  let som = 0;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
    som += rondom(b[0] - a[0]) * RAD * (2 + Math.sin(a[1] * RAD) + Math.sin(b[1] * RAD));
  }
  return Math.abs((som * AARDSTRAAL * AARDSTRAAL) / 2);
};
/** Oppervlakte van een gebied dat uit losse delen mag bestaan. Een ring binnen een andere ring is een gat en telt eraf. */
export const oppervlakte = (ringen: Plek[][]) => ringen.reduce((som, r, i) => som + ringvlak(r) * (ringen.filter((q, k) => k !== i && ligtIn(r[0], [q])).length % 2 ? -1 : 1), 0);
/** Ligt een plek in een gebied, met gaten en losse delen. Werkt ook als een ring over de datumgrens loopt. */
export const ligtIn = ([lon, lat]: Plek, ringen: Plek[][]) => {
  let binnen = false;
  for (const ring of ringen) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi, xj, yj] = [rondom(ring[i][0] - lon), ring[i][1], rondom(ring[j][0] - lon), ring[j][1]];
    if (Math.abs(xi - xj) < 180 && yi > lat !== yj > lat && 0 < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) binnen = !binnen;
  }
  return binnen;
};
/**
 * Vast raster van punten die in een gebied liggen, om te meten hoeveel ervan te zien is. Elk groot stuk krijgt zijn eigen raster,
 * want tussen Nederland en Bonaire ligt anders vooral oceaan. Snippers tellen niet mee.
 */
export const vulpunten = (ringen: Plek[][], n = 14): Plek[] => {
  const vlak = ringen.map(ringvlak);
  const top = Math.max(...vlak);
  const uit: Plek[] = [];
  ringen.forEach((r, nr) => {
    if (vlak[nr] < top * 0.04) return;
    const k = Math.max(3, Math.round(n * Math.sqrt(vlak[nr] / top)));
    const nul = r[0][0];
    const x = r.map((p) => rondom(p[0] - nul));
    const [w, o, z, h] = [Math.min(...x), Math.max(...x), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[1]))];
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
      const p: Plek = [rondom(nul + w + ((o - w) * (i + 0.5)) / k), z + ((h - z) * (j + 0.5)) / k];
      if (ligtIn(p, [r]) && ligtIn(p, ringen)) uit.push(p);
    }
  });
  const [r] = ringen;
  return uit.length ? uit : [tussen(r[0], r[r.length >> 1], 0.5)];
};
/** Zwaartepunt op de bol. */
export const middenVan = (ringen: Plek[][]): Plek => {
  const groot = ringen.reduce((a, b) => (ringvlak(b) > ringvlak(a) ? b : a));
  const p = vulpunten([groot], 24);
  return naarPlek(p.reduce((s, q) => bol(...q).map((v, i) => v + s[i]) as V3, [0, 0, 0] as V3));
};
/** Schuift een gebied als één star geheel over de bol naar een andere plek. Vorm en oppervlakte blijven dus echt gelijk. */
export const verplaats = (ringen: Plek[][], naar: Plek, van = middenVan(ringen)): Plek[][] => {
  const assen = ([lon, lat]: Plek): [V3, V3, V3] => {
    const p = bol(lon, lat);
    const oost: V3 = [-Math.sin(lon * RAD), Math.cos(lon * RAD), 0];
    return [oost, kruis(p, oost), p];
  };
  const [a, b] = [assen(van), assen(naar)];
  return ringen.map((r) => r.map((q) => {
    const p = bol(...q);
    const [x, y, z] = a.map((v) => dot(p, v));
    return naarPlek([0, 1, 2].map((i) => b[0][i] * x + b[1][i] * y + b[2][i] * z) as V3);
  }));
};
/** Evenveel punten op elke ring, beginnend bij hetzelfde punt. Alleen voor een vloeiende overgang die als schematisch is aangegeven. */
export const meng = (a: Plek[], b: Plek[], p: number, n = 180): Plek[] => {
  const om = (r: Plek[]) => {
    const l = maakLijn([...r, r[0]], 1e9);
    const uit = Array.from({length: n}, (_, i) => opLijn(l, (i / n) * l.lengte));
    return ringRichting(uit) < 0 ? uit.reverse() : uit;
  };
  const [u, v] = [om(a), om(b)];
  // Begin bij het punt dat het dichtst bij het begin van de andere ring ligt, anders draait de vorm.
  const start = v.reduce((beste, q, i) => (afstand(q, u[0]) < afstand(v[beste], u[0]) ? i : beste), 0);
  return u.map((q, i) => tussen(q, v[(start + i) % n], p));
};
const ringRichting = (r: Plek[]) => r.reduce((s, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + rondom(x2 - x) * (y2 + y); }, 0);

/** Straal van een cirkel waarvan de oppervlakte evenredig is met de waarde. */
export const symboolStraal = (waarde: number, grootste: number, maxStraal: number) => (grootste > 0 ? maxStraal * Math.sqrt(Math.max(0, waarde) / grootste) : 0);
/** Dikte van een stroom, recht evenredig met de hoeveelheid. */
export const stroomDikte = (waarde: number, grootste: number, maxDikte: number) => (grootste > 0 ? (maxDikte * Math.max(0, waarde)) / grootste : 0);
/** In welke klasse een waarde valt. Een waarde precies op een grens hoort bij de hogere klasse. */
export const klasseVan = (waarde: number, grenzen: number[]) => grenzen.filter((g) => waarde >= g).length;

/** Zeshoekige vakken met het aantal punten erin. Elk vak is overal even breed in kilometers, dus de telling is eerlijk. */
export const zeshoeken = (punten: Plek[], km: number): {plaats: Plek; aantal: number}[] => {
  const midden = Math.max(-75, Math.min(75, punten.reduce((s, p) => s + p[1], 0) / Math.max(1, punten.length)));
  const vak = new Map<string, {plaats: Plek; aantal: number}>();
  const [dy, r3] = [(km * 0.75 * (2 / Math.sqrt(3))) / 111.195, km / 111.195];
  for (const [lon, lat] of punten) {
    let beste: {sleutel: string; plaats: Plek; d: number} | undefined;
    const rij0 = Math.round((lat - midden) / dy);
    for (const rij of [rij0 - 1, rij0, rij0 + 1]) {
      const b = midden + rij * dy;
      const dx = r3 / Math.max(0.1, Math.cos(b * RAD));
      const kolom = Math.round((lon - (rij & 1 ? dx / 2 : 0)) / dx);
      const plaats: Plek = [rondom(kolom * dx + (rij & 1 ? dx / 2 : 0)), b];
      const d = afstand(plaats, [lon, lat]);
      if (!beste || d < beste.d) beste = {sleutel: `${rij}/${kolom}`, plaats, d};
    }
    const al = vak.get(beste!.sleutel);
    if (al) al.aantal++;
    else vak.set(beste!.sleutel, {plaats: beste!.plaats, aantal: 1});
  }
  return [...vak.values()];
};

/** Dekking van een satellietbeeld dat in twee effecten van één bericht zit. Ligt het er al, dan blijft het liggen en flitst de kaart er niet doorheen. */
export const fotozicht = (oud: number | undefined, nieuw: number) => Math.max(oud ?? 0, nieuw);

/**
 * Hoe ver een satellietbeeld onthuld is als de scheiding in `p` van links naar rechts over het scherm loopt. Het beeld zelf is vaak
 * veel breder dan het scherm. Zonder deze omrekening schoot de scheiding in een paar frames voorbij.
 */
export const schuifdeel = (links: number, rechts: number, p: number): number => {
  if (p <= 0 || p >= 1 || rechts - links < 1) return p <= 0 ? 0 : 1;
  const [a, b] = [Math.max(0, -links / (rechts - links)), Math.min(1, (1080 - links) / (rechts - links))];
  return a + (b - a) * p;
};
