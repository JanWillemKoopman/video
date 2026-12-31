import wereldkaart from '../../public/kaart/wereld.json' with {type: 'json'};
import {BREED, FPS, HOOG} from '../thema.ts';
import {penseel} from './penseel.ts';
import {gloed, type Doek, type Plat, type Scherm} from './blok.ts';
import {klem, toeval, verloop} from './geo.ts';
import {bol, bolHoog, projecteer, type Lens} from './projectie.ts';
import {gedeeldeGrens, tekenVlag, vlagZicht} from './vlaggen.ts';

type Vak = [number, number, number, number];
type Teken = {x: Doek; lens: Lens; f: number};
export type VlagObject = {soort: 'vlag'; van: number; tot: number; land: string; duur: number; vak?: Vak; rol: 'oost' | 'west'; /** Ook zichtbaar als de camera ver is ingezoomd, op verzoek van de gebruiker. */ altijd: boolean; /** Vervaagt aan het eind in plaats van in één keer te verdwijnen. */ dooft?: boolean};
export type FrontObject = {soort: 'front'; van: number; tot: number; tussen?: [string, string]; punten?: Plat[]; duur: number; maat: number; bijschrift: string; dooft?: boolean};

const landen = wereldkaart.landen as unknown as Record<string, Plat[][]>;
const KM = 111.2;
const BREEDTE = 4096;

type Doekje = {ringen: Plat[][]; gebied: Vak; vak: Vak; beeld: HTMLCanvasElement};
const klaar = new Map<string, Doekje>();
/** De vlag als plaatje over het hele land. Buiten het vak lopen de kleuren van de rand door. */
const maakDoek = (land: string, eigen?: Vak): Doekje => {
  const sleutel = JSON.stringify([land, eigen]);
  const al = klaar.get(sleutel);
  if (al) return al;
  const kaart = landen[land];
  if (!kaart) throw new Error(`Vlag: "${land}" staat niet in public/kaart/wereld.json.`);
  const grens = (r: Plat[]): Vak => r.reduce<Vak>(([w, z, o, n], [lon, lat]) => [Math.min(w, lon), Math.min(z, lat), Math.max(o, lon), Math.max(n, lat)], [999, 999, -999, -999]);
  const hoofd = grens(kaart.reduce((a, b) => (b.length > a.length ? b : a)));
  const midden = (hoofd[0] + hoofd[2]) / 2;
  // Een land dat over de datumgrens loopt, zoals Rusland, blijft zo één geheel.
  const ringen = kaart.map((r) => r.map(([lon, lat]): Plat => [lon - midden < -180 ? lon + 360 : lon - midden > 180 ? lon - 360 : lon, lat]));
  const gebied = grens(ringen.flat());
  const vak = eigen ?? hoofd;
  const [gw, gh] = [gebied[2] - gebied[0], gebied[3] - gebied[1]];
  const perGraad = Math.min(BREEDTE / gw, BREEDTE / gh, 1400 / (vak[2] - vak[0]));
  const maak = (w: number, h: number) => Object.assign(document.createElement('canvas'), {width: Math.max(2, Math.round(w)), height: Math.max(2, Math.round(h))});
  const vlag = maak((vak[2] - vak[0]) * perGraad, (vak[3] - vak[1]) * perGraad);
  tekenVlag(land, vlag.getContext('2d')!, vlag.width, vlag.height);
  const beeld = maak(gw * perGraad, gh * perGraad);
  const x = beeld.getContext('2d')!;
  const [l, t] = [(vak[0] - gebied[0]) * perGraad, (gebied[3] - vak[3]) * perGraad];
  // Per as: het stuk voor de vlag, de vlag zelf en het stuk erna. De buitenste stukken rekken de randpixel uit.
  const stukken = (begin: number, maat: number, eind: number) => [[0, 1, 0, begin], [0, maat, begin, maat], [maat - 1, 1, begin + maat, eind - begin - maat]].filter((s) => s[3] > 0);
  for (const [sx, sw, dx, dw] of stukken(l, vlag.width, beeld.width)) for (const [sy, sh, dy, dh] of stukken(t, vlag.height, beeld.height)) x.drawImage(vlag, sx, sy, sw, sh, dx, dy, dw + 1, dh + 1);
  const uit = {ringen, gebied, vak, beeld};
  klaar.set(sleutel, uit);
  return uit;
};

/** Tekent een driehoek uit het plaatje op het scherm. De rand gaat iets naar buiten tegen naden. */
const driehoek = (x: Doek, beeld: HTMLCanvasElement, s: Scherm[], b: Scherm[]) => {
  const [[u0, v0], [u1, v1], [u2, v2]] = b;
  const d = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
  if (!d) return;
  const as = (n: 0 | 1) => {
    const [p, q] = [s[1][n] - s[0][n], s[2][n] - s[0][n]];
    const a = (p * (v2 - v0) - q * (v1 - v0)) / d;
    const c = (q * (u1 - u0) - p * (u2 - u0)) / d;
    return [a, c, s[0][n] - a * u0 - c * v0];
  };
  const [ax, cx, ex] = as(0);
  const [ay, cy, ey] = as(1);
  const mx = (s[0][0] + s[1][0] + s[2][0]) / 3;
  const my = (s[0][1] + s[1][1] + s[2][1]) / 3;
  x.save();
  x.beginPath();
  s.forEach(([a, c], i) => {
    const l = Math.hypot(a - mx, c - my) || 1;
    const p: Scherm = [a + ((a - mx) / l) * 1.5, c + ((c - my) / l) * 1.5];
    i ? x.lineTo(...p) : x.moveTo(...p);
  });
  x.clip();
  x.transform(ax, ay, cx, cy, ex, ey);
  x.drawImage(beeld, 0, 0);
  x.restore();
};

let hulp: HTMLCanvasElement | undefined;
/** De vlag rolt uit over het echte land en ligt vast op de bol, dus hij beweegt met de kaart mee. */
export const vlag = ({x, lens, f}: Teken, o: VlagObject) => {
  const {ringen, gebied: [w, z, oost, n], vak, beeld} = maakDoek(o.land, o.vak);
  const p = verloop(f, o.van, o.van + o.duur * FPS);
  // Zoomt de camera echt in op een plek in het land, dan maakt de vlag plaats voor het satellietbeeld.
  const ver = o.altijd ? 1 : vlagZicht((vak[2] - vak[0]) * KM * Math.cos((((vak[1] + vak[3]) / 2) * Math.PI) / 180), lens.stand.breedte);
  if (p <= 0 || ver <= 0) return;
  const naarOost = o.rol === 'oost';
  const rand = naarOost ? vak[0] + (vak[2] - vak[0]) * p : vak[2] - (vak[2] - vak[0]) * p;
  const [van, tot] = p >= 1 ? [w, oost] : naarOost ? [w, Math.min(oost, rand)] : [Math.max(w, rand), oost];
  if (tot <= van) return;

  hulp ??= Object.assign(document.createElement('canvas'), {width: BREED, height: HOOG});
  const h = hulp.getContext('2d')!;
  h.globalCompositeOperation = 'source-over';
  h.clearRect(0, 0, BREED, HOOG);
  // Fijn genoeg voor de bolling, zonder een heel land in honderden stukjes te tekenen dat buiten beeld ligt.
  const stap = Math.min(3, Math.max(0.6, lens.stand.breedte / 1100));
  const rijen = Math.ceil((n - z) / stap);
  const kolommen = Math.ceil((tot - van) / stap);
  const plek = (lon: number, lat: number) => projecteer(lens, bol(lon, lat));
  const pixel = (lon: number, lat: number): Scherm => [((lon - w) / (oost - w)) * beeld.width, ((n - lat) / (n - z)) * beeld.height];
  for (let i = 0; i < kolommen; i++) {
    const [a, b] = [van + ((tot - van) * i) / kolommen, van + ((tot - van) * (i + 1)) / kolommen];
    for (let j = 0; j < rijen; j++) {
      const [c, d] = [z + ((n - z) * j) / rijen, z + ((n - z) * (j + 1)) / rijen];
      const hoek = [plek(a, d), plek(b, d), plek(b, c), plek(a, c)];
      if (hoek.some((q) => !q)) continue;
      const s = hoek as Scherm[];
      if (s.every((q) => q[0] < -20) || s.every((q) => q[0] > BREED + 20) || s.every((q) => q[1] < -20) || s.every((q) => q[1] > HOOG + 20)) continue;
      const t = [pixel(a, d), pixel(b, d), pixel(b, c), pixel(a, c)];
      driehoek(h, beeld, [s[0], s[1], s[2]], [t[0], t[1], t[2]]);
      driehoek(h, beeld, [s[0], s[2], s[3]], [t[0], t[2], t[3]]);
    }
  }
  // Plooien lopen langzaam door de stof. Smalle stroken zonder overlap, zodat ze zacht in elkaar overgaan.
  const smal = Math.max(0.05, stap / 10);
  for (let a = van; a < tot; a += smal) {
    const [l, r] = [plek(a, n), plek(a, z)];
    if (!l || !r || Math.max(l[0], r[0]) < -60 || Math.min(l[0], r[0]) > BREED + 60) continue;
    const b = Math.min(tot, a + smal);
    const [l2, r2] = [plek(b, n), plek(b, z)];
    if (!l2 || !r2) continue;
    const plooi = Math.sin(((a - w) / (vak[2] - vak[0])) * 26 - (f / FPS) * 2.4);
    h.fillStyle = plooi > 0 ? `rgba(255,255,255,${0.13 * plooi})` : `rgba(4,11,20,${-0.2 * plooi})`;
    h.beginPath();
    h.moveTo(...l);
    h.lineTo(...l2);
    h.lineTo(...r2);
    h.lineTo(...r);
    h.fill();
  }
  // Bovenin staat de kop. Een lichte vlag wordt daar donkerder, zodat de tekst leesbaar blijft.
  const donker = h.createLinearGradient(0, 330, 0, 760);
  donker.addColorStop(0, 'rgba(4,11,20,.72)');
  donker.addColorStop(1, 'rgba(4,11,20,0)');
  h.globalCompositeOperation = 'source-atop';
  h.fillStyle = donker;
  h.fillRect(0, 0, BREED, 760);
  h.globalCompositeOperation = 'source-over';
  if (p < 1) {
    // De rol stof die nog uit moet, als een lichte cilinder op de rand.
    const rol = Array.from({length: 25}, (_, i) => plek(rand, z + ((n - z) * i) / 24));
    const dik = 74 * (1 - 0.6 * p);
    for (const [deel, tint] of [[1.5, 'rgba(4,11,20,.35)'], [1, '#8E9AA3'], [0.62, '#D9DEE1'], [0.24, '#FFFFFF']] as const) {
      h.beginPath();
      rol.forEach((q) => q && h.lineTo(...q));
      h.strokeStyle = tint;
      h.lineWidth = dik * deel;
      h.stroke();
    }
  }

  const omtrek = () => {
    x.beginPath();
    for (const ring of ringen) {
      let open = false;
      for (const q of ring) {
        const s = plek(...q);
        if (!s) continue;
        open ? x.lineTo(...s) : x.moveTo(...s);
        open = true;
      }
      if (open) x.closePath();
    }
  };
  const vol = x.globalAlpha * ver;
  x.save();
  omtrek();
  x.clip('evenodd');
  // Een beetje van het landschap blijft zichtbaar, zodat het een kaart blijft.
  x.globalAlpha = vol * 0.88;
  x.drawImage(hulp, 0, 0);
  x.restore();
  omtrek();
  x.globalAlpha = vol * klem((f - o.van) / 10);
  x.strokeStyle = 'rgba(4,11,20,.7)';
  x.lineWidth = 9;
  x.stroke();
  x.strokeStyle = penseel.kleur.creme;
  x.lineWidth = 3.5;
  x.stroke();
  x.globalAlpha = vol;
};

const lijnen = new Map<string, {plaats: Plat; dwars: Plat}[]>();
/** Punten op gelijke afstand langs het front, met per punt de richting dwars op de lijn. */
const frontlijn = (o: FrontObject) => {
  const sleutel = JSON.stringify([o.tussen, o.punten]);
  const al = lijnen.get(sleutel);
  if (al) return al;
  const pts = o.punten ?? gedeeldeGrens(landen[o.tussen![0]] ?? [], landen[o.tussen![1]] ?? []);
  if (pts.length < 2) throw new Error(`Front: ${o.tussen?.join(' en ')} delen geen landgrens. Geef zelf "punten".`);
  const cos = Math.cos((pts[0][1] * Math.PI) / 180);
  const som = [0];
  for (let i = 1; i < pts.length; i++) som.push(som[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * cos, pts[i][1] - pts[i - 1][1]));
  const punt = (d: number): Plat => {
    let i = 1;
    while (i < som.length - 1 && som[i] < d) i++;
    const q = (d - som[i - 1]) / Math.max(1e-9, som[i] - som[i - 1]);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q];
  };
  const totaal = som[som.length - 1];
  const N = 240;
  const uit = Array.from({length: N + 1}, (_, k) => {
    const d = (totaal * k) / N;
    // Over een ruim stuk gemeten, zodat elke bocht in de grens de richting niet laat omslaan.
    const [a, b] = [punt(Math.max(0, d - totaal / 14)), punt(Math.min(totaal, d + totaal / 14))];
    const [dx, dy] = [(b[0] - a[0]) * cos, b[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    return {plaats: punt(d), dwars: [-dy / l, dx / l] as Plat};
  });
  lijnen.set(sleutel, uit);
  return uit;
};

/** Vuur over en weer langs een lijn. Schematisch: zonder mensen, en de plekken zijn geen echte inslagen. */
export const front = ({x, lens, f}: Teken, o: FrontObject) => {
  const lijn = frontlijn(o);
  const N = lijn.length - 1;
  const t = f - o.van;
  const groei = verloop(f, o.van, o.van + o.duur * FPS);
  const tot = Math.max(1, Math.round(N * groei));
  const vol = x.globalAlpha;
  const baan = () => {
    x.beginPath();
    let open = false;
    for (const {plaats} of lijn.slice(0, tot + 1)) {
      const s = projecteer(lens, bol(...plaats));
      if (!s) open = false;
      else {
        open ? x.lineTo(...s) : x.moveTo(...s);
        open = true;
      }
    }
  };
  const puls = 0.5 + 0.5 * Math.sin(f / 7);
  baan();
  for (const [dik, tint] of [[30 + 10 * puls, `rgba(${penseel.rgb.accent},.28)`], [15, penseel.kleur.inkt], [8, penseel.kleur.oranje]] as const) {
    x.strokeStyle = tint;
    x.lineWidth = dik;
    x.stroke();
  }
  // Elke baan heeft een vaste plek en een vast ritme. Ze schieten om en om vanaf beide kanten.
  const [BANEN, RONDE, VLUCHT] = [9, 58, 17];
  const px = BREED / lens.stand.breedte;
  const van = (k: number, kant: number, ver: number): Plat => {
    const {plaats: [lon, lat], dwars} = lijn[k];
    const graden = (kant * ver * o.maat) / KM;
    return [lon + (dwars[0] * graden) / Math.cos((lat * Math.PI) / 180), lat + dwars[1] * graden];
  };
  for (let i = 0; i < BANEN; i++) {
    const tijd = t - o.duur * FPS * 0.5 - ((i * 5) % BANEN) * (RONDE / BANEN);
    if (tijd < 0) continue;
    const ronde = Math.floor(tijd / RONDE);
    const nu = tijd - ronde * RONDE;
    const k = Math.round(((i + 0.2 + 0.6 * toeval(i * 3.7 + ronde)) / BANEN) * N);
    if (k > tot) continue;
    const kant = (i + ronde) % 2 ? 1 : -1;
    const [a, b] = [van(k, kant, 1), van(k, -kant, 0.75)];
    const boog = (q: number) => projecteer(lens, bolHoog(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, Math.sin(q * Math.PI) * o.maat * 0.8));
    if (nu < VLUCHT) {
      const q = nu / VLUCHT;
      gloed(x, boog(0), o.maat * px * 0.4, '255,214,140', 0.8 * (1 - q));
      // Eerst de hele donkere rand, dan het licht, zodat de baan één streep blijft.
      for (const [dik, tint, sterk] of [[20, '10,23,36', 0.5], [11, '255,236,190', 1]] as const) for (let s = 0; s < 9; s++) {
        const [c, d] = [boog(Math.max(0, q - 0.35 * (s / 9))), boog(Math.max(0, q - 0.35 * ((s + 1) / 9)))];
        if (!c || !d) continue;
        x.strokeStyle = `rgba(${tint},${sterk * (1 - s / 9)})`;
        x.lineWidth = dik * (1 - s / 12);
        x.lineCap = s ? 'butt' : 'round';
        x.beginPath();
        x.moveTo(...c);
        x.lineTo(...d);
        x.stroke();
      }
      x.lineCap = 'round';
      continue;
    }
    const na = nu - VLUCHT;
    const raak = boog(1);
    if (!raak) continue;
    const r = o.maat * px;
    // Een donkere plek eronder, anders valt het vuur weg op een lichte vlag. Dan de rook en de gloed.
    const plek = x.createRadialGradient(...raak, 0, ...raak, r * 0.5);
    plek.addColorStop(0, `rgba(20,16,14,${0.75 * klem(1.3 - na / 36)})`);
    plek.addColorStop(1, 'rgba(20,16,14,0)');
    x.fillStyle = plek;
    x.beginPath();
    x.arc(...raak, r * 0.5, 0, 7);
    x.fill();
    for (let s = 0; s < 6; s++) {
      const oud = klem((na - s * 2) / 34);
      if (oud <= 0 || oud >= 1) continue;
      const q: Scherm = [raak[0] + (toeval(i * 9 + s) - 0.3) * r * 0.5 * oud, raak[1] - r * 0.75 * oud];
      const straal = r * (0.12 + 0.3 * oud);
      const wolk = x.createRadialGradient(...q, 0, ...q, straal);
      wolk.addColorStop(0, `rgba(52,56,62,${0.6 * (1 - oud)})`);
      wolk.addColorStop(1, 'rgba(52,56,62,0)');
      x.fillStyle = wolk;
      x.beginPath();
      x.arc(...q, straal, 0, 7);
      x.fill();
    }
    gloed(x, raak, r * 0.8, '255,214,140', Math.exp(-na / 5));
    gloed(x, raak, r * 0.45, '255,122,31', 0.9 * Math.exp(-na / 13));
  }
  x.globalAlpha = vol;
};
