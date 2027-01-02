import {kader, pad, type Doek, type Scherm} from '../../kaart/blok.ts';
import {klem, toeval, verloop} from '../../kaart/geo.ts';
import {penseel as huidig, type Laag, type Penseel} from '../../kaart/penseel.ts';
import {bol, bolHoog, projecteer} from '../../kaart/projectie.ts';
import {inKm, km, kring, pluim, pxPerKm, schuif, tussenpunt, vuurbal, type Boog, type Bouw, type Stempel, type Sterren, type Zone} from '../../kaart/verhaal.ts';
import {gebouwVlakken, teken3d, zachteSchaduw} from '../../kaart/vormen.ts';
import {BREED, FPS} from '../../maten.ts';
import {kleuren, letter, raster} from './tokens.ts';

/** Kleur als drie getallen, uit #rrggbb of rgb(). */
const lees = (k: string): [number, number, number] | null => {
  if (k[0] === '#' && k.length === 7) return [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16)) as [number, number, number];
  const m = k.match(/^rgb\((\d+), ?(\d+), ?(\d+)\)$/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
/** Mat materiaal: minder verzadigd, geen diep zwart, zodat elk voorwerp uit dezelfde set lijkt te komen. */
const mat = (k: string, donker = 0) => {
  const c = lees(k);
  if (!c) return k;
  const grijs = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const vol = Math.min(1, (Math.max(...c) - Math.min(...c)) / 90);
  const uit = c.map((v, i) => {
    // Hoe grijzer en donkerder een vlak, hoe meer het oplicht. Een herkenbare kleur blijft herkenbaar.
    const m = 255 - (255 - (grijs + (v - grijs) * 0.78)) * (0.66 + 0.22 * vol);
    return Math.round(m + ([44, 54, 66][i] - m) * donker);
  });
  return `rgb(${uit.join(',')})`;
};
const TINT: Record<Boog['tint'] | Zone['tint'], string> = {licht: kleuren.blauw, rood: kleuren.rood, groen: kleuren.groen, blauw: kleuren.blauw, oranje: kleuren.rood};
const rgba = (hex: string, a: number) => `rgba(${lees(hex)!.join(',')},${a})`;
const weg = (f: number, tot: number, duur = 8) => 1 - klem((f - tot + duur) / duur);

/** Een strakke lijn met een witte rand, een beginpunt en een pijlpunt. Kleine stippen lopen mee in de richting van het verhaal. */
const boog = ({x, lens, f}: Laag, o: Boog) => {
  const tint = TINT[o.tint];
  const p = verloop(f, o.van, o.van + o.duur * FPS);
  const hoogte = o.recht ? 0 : Math.min(900, km(o.vanaf, o.plaats) * 0.13);
  const punt = (q: number) => projecteer(lens, bolHoog(...tussenpunt(o.vanaf, o.plaats, q), Math.sin(q * Math.PI) * hoogte));
  const stuk = f >= o.breekVan;
  const gat = stuk ? 0.09 * klem((f - o.breekVan) / 7) : 0;
  const N = 80;
  const grond = x.globalAlpha * weg(f, o.tot, 10);
  x.globalAlpha = grond;
  x.lineCap = 'butt';
  const dun = huidig.fijn ? 0.66 : 1;
  for (const [dik, k] of [[12 * dun, 'rgba(255,255,255,.95)'], [6 * dun, tint]] as const) {
    x.beginPath();
    let open = false;
    for (let i = 0; i <= N; i++) {
      const q = (i / N) * p;
      const s = Math.abs(q - 0.5) < gat ? null : punt(q);
      if (s) open ? x.lineTo(...s) : x.moveTo(...s);
      open = !!s;
    }
    x.strokeStyle = k;
    x.lineWidth = dik;
    x.stroke();
  }
  x.lineCap = 'round';
  const begin = punt(0);
  if (begin) stip(x, begin, 9 * (huidig.fijn ? 0.8 : 1), tint);
  const [kop, na] = [punt(p), punt(Math.max(0, p - 0.03))];
  if (kop && na && p > 0.05) {
    const h = Math.atan2(kop[1] - na[1], kop[0] - na[0]);
    const pijl = ([[8, 0], [-20, -15], [-20, 15]].map((q) => q.map((n) => n * (huidig.fijn ? 0.78 : 1))) as [number, number][]).map(([a, b]): Scherm => [kop[0] + a * Math.cos(h) - b * Math.sin(h), kop[1] + a * Math.sin(h) + b * Math.cos(h)]);
    pad(x, pijl);
    x.strokeStyle = '#FFFFFF';
    x.lineWidth = 6;
    x.stroke();
    x.fillStyle = tint;
    x.fill();
  }
  if (!stuk && p >= 1) for (let k = 0; k < 3; k++) {
    const q = (f / 46 + k / 3) % 1;
    const s = q > 0.06 && q < 0.92 ? punt(q) : null;
    if (s) stip(x, s, huidig.fijn ? 5 : 7, tint);
  }
  const m = stuk ? punt(0.5) : null;
  if (m) {
    const r = (huidig.fijn ? 25 : 30) * verloop(f, o.breekVan, o.breekVan + 7);
    x.beginPath();
    x.arc(...m, r, 0, 7);
    x.fillStyle = '#FFFFFF';
    x.fill();
    x.strokeStyle = kleuren.rood;
    x.lineWidth = 5;
    x.stroke();
    x.lineWidth = 8;
    for (const z of [1, -1]) {
      x.beginPath();
      x.moveTo(m[0] - r * 0.4, m[1] - r * 0.4 * z);
      x.lineTo(m[0] + r * 0.4, m[1] + r * 0.4 * z);
      x.stroke();
    }
  }
};
const stip = (x: Doek, s: Scherm, r: number, tint: string) => {
  x.beginPath();
  x.arc(...s, r + 3.5, 0, 7);
  x.fillStyle = '#FFFFFF';
  x.fill();
  x.beginPath();
  x.arc(...s, r, 0, 7);
  x.fillStyle = tint;
  x.fill();
};

/** Een gebied met schuine arcering, zoals op een nieuwskaart. Eén rustige ring, een zoekstraal of vallende neerslag houdt het levend. */
const zone = ({x, lens, f}: Laag, o: Zone) => {
  const t = f - o.van;
  const p = verloop(t, 0, 14) * weg(f, o.tot);
  if (o.vulling === 'ongeveer') {
    // Een plek die maar bij benadering bekend is: een stille stippelrand, zodat hij niet op een inslag of bereik lijkt.
    const vol = x.globalAlpha;
    x.globalAlpha = vol * p;
    kring(x, lens, o.plaats, o.straal);
    x.fillStyle = 'rgba(255,255,255,.3)';
    x.fill();
    x.setLineDash([16, 12]);
    for (const [dik, k] of [[9, 'rgba(255,255,255,.95)'], [4.5, TINT[o.tint]]] as const) {
      x.strokeStyle = k;
      x.lineWidth = dik;
      x.stroke();
    }
    x.setLineDash([]);
    x.globalAlpha = vol;
    return;
  }
  const tint = o.tint === 'licht' && o.vulling === 'puls' ? kleuren.groen : TINT[o.tint];
  const vol = x.globalAlpha;
  x.globalAlpha = vol * p;
  const straal = o.straal * (0.6 + 0.4 * verloop(t, 0, 14));
  x.save();
  kring(x, lens, o.plaats, straal);
  x.fillStyle = 'rgba(255,255,255,.62)';
  x.fill();
  x.fillStyle = rgba(tint, 0.13);
  x.fill();
  x.clip();
  const m = projecteer(lens, bol(...o.plaats));
  if (m) {
    if (o.vulling === 'radar') {
      for (let i = 0; i < 18; i++) {
        const h = -f * 0.075 + i * 0.05;
        const [a, b] = [h, h + 0.055].map((g) => projecteer(lens, bol(...schuif(o.plaats, Math.cos(g) * straal, Math.sin(g) * straal))));
        if (!a || !b) continue;
        pad(x, [m, a, b]);
        x.fillStyle = rgba(tint, 0.34 * (1 - i / 18));
        x.fill();
      }
    } else {
      const r = straal * pxPerKm(lens) * 1.3;
      x.strokeStyle = rgba(tint, 0.42);
      x.lineWidth = 5;
      for (let d = -2 * r; d < 2 * r; d += 19) {
        const s = m[0] + d + ((f * 0.35) % 19);
        x.beginPath();
        x.moveTo(s - r, m[1] + r);
        x.lineTo(s + r, m[1] - r);
        x.stroke();
      }
    }
    if (o.vulling === 'sneeuw' || o.vulling === 'regen') for (let i = 0; i < 150; i++) {
      const h = toeval(i) * 6.283;
      const ver = Math.sqrt(toeval(i + 400)) * straal * 0.96;
      const val = (toeval(i + 77) + (f / FPS) * (o.vulling === 'regen' ? 1.5 : 0.45)) % 1;
      const s = projecteer(lens, bolHoog(...schuif(o.plaats, Math.cos(h) * ver, Math.sin(h) * ver), straal * 0.4 * (1 - val)));
      if (!s) continue;
      x.fillStyle = kleuren.blauw;
      if (o.vulling === 'regen') x.fillRect(s[0], s[1] - 22, 3, 22);
      else {
        x.beginPath();
        x.arc(...s, 3 + 3 * toeval(i + 5), 0, 7);
        x.fill();
      }
    }
  }
  x.restore();
  x.globalAlpha = vol * p;
  kring(x, lens, o.plaats, straal);
  x.strokeStyle = '#FFFFFF';
  x.lineWidth = 9;
  x.stroke();
  x.strokeStyle = tint;
  x.lineWidth = 4;
  x.stroke();
  if (o.vulling === 'puls') {
    const q = (t % 60) / 60;
    kring(x, lens, o.plaats, straal * (1 + 0.45 * q));
    x.strokeStyle = rgba(tint, 0.7 * (1 - q));
    x.lineWidth = 4;
    x.stroke();
  }
};

/** Een gebouw schuift strak uit de kaart omhoog. Valt de stroom uit, dan verkleurt het zelf naar donker. */
const bouwsel = ({x, lens, f}: Laag, o: Bouw) => {
  const maat = inKm(lens, o.maat);
  const s = projecteer(lens, bol(...o.plaats));
  if (!s) return;
  const op = 1 - (1 - klem((f - o.van) / 14)) ** 4;
  x.globalAlpha = klem((f - o.van) / 5) * weg(f, o.tot);
  const k = kader(lens, o.plaats, (o.richting * Math.PI) / 180, maat);
  const px = o.maat * BREED;
  if (huidig.fijn) zachteSchaduw(x, gebouwVlakken(o.vorm, k, Math.max(0.02, op)), px, 'grond');
  const g = x.createRadialGradient(s[0] + 8, s[1] + 10, px * 0.2, s[0] + 8, s[1] + 10, px * 0.8);
  g.addColorStop(0, 'rgba(32,44,56,.3)');
  g.addColorStop(1, 'rgba(32,44,56,0)');
  x.fillStyle = huidig.fijn ? 'transparent' : g;
  x.save();
  x.translate(0, s[1] * 0.45);
  x.scale(1, 0.55);
  x.beginPath();
  x.arc(s[0] + 8, s[1] + 10, px * 0.8, 0, 7);
  x.fill();
  x.restore();
  const flikkert = toeval(Math.floor(f / 3)) > 0.86 && f < o.donkerVan + 40;
  const donker = f >= o.donkerVan ? klem((f - o.donkerVan) / 4) * (flikkert ? 0.25 : 0.82) : 0;
  teken3d(x, gebouwVlakken(o.vorm, k, Math.max(0.02, op)).map((v) => ({...v, kleur: donker ? mat(v.kleur, donker) : v.kleur})), px);
  if (f >= o.brandVan) {
    const top = k(0, 0, 0.3);
    if (top) pluim(x, top, px * 0.9, f - o.brandVan, 1, 5);
    vuurbal(x, lens, o.plaats, f - o.brandVan, maat * 0.75);
  }
  x.globalAlpha = 1;
};

/** Boven de ondertitel, ook als de plek zelf lager ligt. */
export const stempelHoogte = (y: number) => Math.min(raster.namen - 40, y);
/** Hoogte van de regel met wie het zegt, boven een stempel. */
export const WIE = 44;
/** Een uitkomst als tekstblok op de kaart. */
const stempel = ({x, lens, f}: Laag, o: Stempel) => {
  const s = projecteer(lens, bol(...o.plaats));
  if (!s) return;
  const p = 1 - (1 - klem((f - o.van) / 8)) ** 3;
  x.save();
  x.globalAlpha = p * weg(f, o.tot, 6);
  x.font = `${letter.kop} 50px ${letter.familie}`;
  const groot = x.measureText(o.tekst).width;
  x.font = `${letter.sterk} 30px ${letter.familie}`;
  const w = Math.max(groot, o.wie ? x.measureText(o.wie).width : 0) + 40;
  const kop = o.wie ? WIE : 0;
  // Het blok blijft in beeld, ook als de plek aan de rand ligt.
  x.translate(Math.min(BREED - 60 - w / 2, Math.max(60 + w / 2, s[0])), stempelHoogte(s[1] + o.dy) + (1 - p) * 20);
  x.fillStyle = {rood: kleuren.rood, groen: kleuren.groen, neutraal: kleuren.donker}[o.tint];
  x.beginPath();
  // Het vlak schuift van links open.
  x.rect(-w / 2, -38 - kop, w * p, 76 + kop);
  x.fill();
  x.clip();
  if (o.wie) {
    // Wie het zegt staat in een eigen witte strook, zodat een bewering nooit als een feit leest.
    x.fillStyle = '#FFFFFF';
    x.fillRect(-w / 2 + 4, -34 - kop, w - 8, kop);
    x.fillStyle = kleuren.tekst;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(o.wie, 0, -32 - kop / 2);
  }
  x.font = `${letter.kop} 50px ${letter.familie}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#FFFFFF';
  x.fillText(o.tekst, 0, 3);
  x.restore();
};

/** Waar de twaalf sterren op dit frame staan. */
export const sterplekken = (o: Sterren, f: number): [number, number][] => {
  const t = f - o.van;
  const p = 1 - (1 - klem(t / (o.duur * FPS))) ** 3;
  const straal = (o.vanStraal ?? o.straal * 2) * (1 - p) + o.straal * p;
  return Array.from({length: 12}, (_, i) => {
    const h = (i / 12) * 2 * Math.PI - t * 0.011 - (1 - p) * 0.8;
    return schuif(o.plaats, Math.cos(h) * straal, Math.sin(h) * straal);
  });
};
/** De twaalf sterren in het blauw van de Unie, plat en klein. */
const sterren = ({x, lens, f}: Laag, o: Sterren) => {
  const t = f - o.van;
  x.globalAlpha = klem(t / 8) * weg(f, o.tot);
  for (const plek of sterplekken(o, f)) {
    const s = projecteer(lens, bol(...plek));
    if (!s) continue;
    x.beginPath();
    for (let k = 0; k < 10; k++) {
      const g = -Math.PI / 2 + (k * Math.PI) / 5;
      const q = k % 2 ? 10.5 : 27;
      x.lineTo(s[0] + Math.cos(g) * q, s[1] + Math.sin(g) * q);
    }
    x.closePath();
    x.strokeStyle = '#FFFFFF';
    x.lineWidth = 7;
    x.stroke();
    x.fillStyle = '#2F55A4';
    x.fill();
  }
  x.globalAlpha = 1;
};

export const penseel: Penseel = {
  kleur: {creme: '#FFFFFF', inkt: kleuren.tekst, oranje: kleuren.rood, opAccent: '#FFFFFF'},
  letter: {kop: letter.familie, tekst: letter.familie},
  rgb: {licht: '89,99,110', accent: '227,6,19', dof: '150,160,170', schokgolf: '227,6,19', schaduw: '32,44,56'},
  tint: {rood: '227,6,19', licht: '39,84,113', groen: '27,127,79', blauw: '39,84,113', oranje: '227,6,19'},
  spoor: {lucht: '89,99,110', water: '255,255,255', baan: '255,255,255', kern: '227,6,19', meteoor: ['255,255,255', '39,84,113']},
  materiaal: (k) => mat(k),
  gloed: 0,
  schaduw: 0.2,
  rand: [[3.4, 'rgba(255,255,255,.95)'], [0.9, 'rgba(52,58,64,.85)']],
  contour: [[9, '#FFFFFF'], [2.5, kleuren.donker]],
  rook: [['96,104,112', 0.6], ['206,211,216', 0.7]],
  eigen: {boog, zone, bouwsel, stempel, sterren, /* De vlag zelf staat bij de landnaam, het land krijgt kleur in de kaartlaag. */ vlag: () => {}},
};
/** Vanaf versie 9 van het format. Een haarlijn en een zachte schaduw in plaats van een dikke witte rand, zodat een voorwerp op de kaart staat en er niet op geplakt is. */
export const penseelFijn: Penseel = {...penseel, fijn: true, rand: [[5.2, 'rgba(255,255,255,.55)'], [2.2, 'rgba(38,46,56,.62)']]};
