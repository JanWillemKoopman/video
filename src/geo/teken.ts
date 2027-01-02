import type {Atlas, Lijnstuk} from '../kaart/atlas.ts';
import {kader, pad, type Doek, type Plat, type Scherm} from '../kaart/blok.ts';
import {klem, toeval, verloop} from '../kaart/geo.ts';
import {maakPen} from '../kaart/pen.ts';
import {penseel} from '../kaart/penseel.ts';
import {bol, bolHoog, projecteer, type Lens} from '../kaart/projectie.ts';
import {pluim} from '../kaart/verhaal.ts';
import {schaduwvlek, teken3d, VAART, VLIEGT, vlakken} from '../kaart/vormen.ts';
import {BREED, FPS} from '../maten.ts';
import type {Stijl} from '../visuals/stijl.ts';
import {helderheid, inFocus, maakKlaar, stapOp, stukVan, type Bestanden, type GeoGetimed, type Vorm} from './plan.ts';
import {cirkel, schuifdeel, klasseVan, koersOp, maakLijn, meng, opLijn, stroomDikte, stukLijn, symboolStraal, tussen, vanaf, verplaats, zeshoeken, type Lijn, type Plek} from './rekenen.ts';
import type {GeoSoort, GeoVan} from './soorten.ts';

/**
 * Tekent de geografische effecten. Eén laag voor elk thema: de kleuren komen uit de stijl van de visuals, dus een getal op de
 * kaart en een staaf in een grafiek hebben altijd dezelfde kleur. Elk frame volgt alleen uit het framenummer.
 */
export type Geolaag = {x: Doek; lens: Lens; f: number; atlas: Atlas; geo: Bestanden; stijl: Stijl;
  /** Bij de automatische camera staat het beeld stil tijdens een vergelijking. Dan moet het water zelf duidelijk bewegen. */ levend?: boolean};
type Getimed<K extends GeoSoort> = GeoGetimed & {g: GeoVan<K>};

const getallen = (k: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16)) as [number, number, number];
export const mengkleur = (a: string, b: string, p: number) => `#${getallen(a).map((v, i) => Math.round(v + (getallen(b)[i] - v) * p).toString(16).padStart(2, '0')).join('')}`;
export const metDekking = (k: string, a: number) => `rgba(${getallen(k).join(',')},${a})`;
export const kleurVan = (s: Stijl, k: 'hoofd' | 'tweede' | 'derde') => ({hoofd: s.kleur.accent, tweede: s.kleur.tweede, derde: s.kleur.derde})[k];
/** Een schaal van licht naar donker in één kleur, of van twee kanten met een neutraal midden. */
export const kleurschaal = (s: Stijl, schaal: 'hoofd' | 'tweede' | 'uiteenlopend', n: number): string[] => {
  const reeks = (k: string, m: number) => Array.from({length: m}, (_, i) => {
    const p = m === 1 ? 0.6 : i / (m - 1);
    return p < 0.6 ? mengkleur(mengkleur(k, '#FFFFFF', 0.8), k, p / 0.6) : mengkleur(k, '#1B1012', ((p - 0.6) / 0.4) * 0.42);
  });
  if (schaal !== 'uiteenlopend') return reeks(kleurVan(s, schaal), n);
  const half = Math.floor(n / 2);
  return [...reeks(s.kleur.tweede, half).reverse(), ...(n % 2 ? ['#ECEBE8'] : []), ...reeks(s.kleur.accent, half)];
};

const zicht = (t: GeoGetimed, f: number, in_ = 12, uit = 10) => klem((f - t.van) / in_) * klem((t.tot - f) / uit);
const veeg = (p: number) => 1 - (1 - klem(p)) ** 3;
const punt = (lens: Lens, p: Plek, hoogte = 0) => projecteer(lens, hoogte ? bolHoog(...p, hoogte) : bol(...p));
/** Pad over schermpunten. Een punt achter de horizon breekt de lijn. */
const lijnpad = (rij: (Scherm | null)[]) => {
  const p = new Path2D();
  let open = false;
  for (const s of rij) {
    if (s) open ? p.lineTo(...s) : p.moveTo(...s);
    open = !!s;
  }
  return p;
};
const lijn = (x: Doek, p: Path2D, kleur: string, dik: number, streep: number[] = [], schuif = 0) => {
  x.setLineDash(streep);
  x.lineDashOffset = schuif;
  x.strokeStyle = kleur;
  x.lineWidth = dik;
  x.stroke(p);
  x.setLineDash([]);
};
const stip = (x: Doek, [a, b]: Scherm, r: number, kleur: string, rand: string, dik = 4) => {
  x.beginPath();
  x.arc(a, b, r + dik, 0, 7);
  x.fillStyle = rand;
  x.fill();
  x.beginPath();
  x.arc(a, b, r, 0, 7);
  x.fillStyle = kleur;
  x.fill();
};
const grootte = (rij: Lijnstuk[]) => rij.reduce((m, s) => Math.max(m, s.straal), 0);

/** Schuine strepen die aan de plek op de kaart vastzitten. Bij twee kleuren wisselen ze elkaar af. */
const arcering = (l: Geolaag, vlakpad: Path2D, anker: Plek, kleuren: string[], {dik = 10, stap = 24, hoek = 1, dekking = 0.8} = {}) => {
  const {x, lens} = l;
  const m = punt(lens, anker) ?? [BREED / 2, lens.middenY];
  x.save();
  x.clip(vlakpad, 'evenodd');
  x.globalAlpha *= dekking;
  x.lineCap = 'butt';
  x.lineWidth = dik;
  for (let i = -130; i < 130; i++) {
    const d = i * stap;
    if (m[0] + d + 1920 < -400 || m[0] + d - 1920 > BREED + 400) continue;
    x.strokeStyle = kleuren[((i % kleuren.length) + kleuren.length) % kleuren.length];
    x.beginPath();
    x.moveTo(m[0] + d - 2000 * hoek, m[1] + 2000);
    x.lineTo(m[0] + d + 2000 * hoek, m[1] - 2000);
    x.stroke();
  }
  x.restore();
};

const waarden = (l: Geolaag, t: Getimed<'waarden'>) => {
  const {x, lens, f, atlas, geo, stijl} = l;
  const {g} = t;
  const {posten} = maakKlaar(t, atlas, geo);
  const pen = maakPen(lens);
  const weg = klem((t.tot - f) / 10);
  if (g.vorm === 'vlak') {
    const tint = kleurschaal(stijl, g.schaal, g.grenzen!.length + 1);
    const rij = posten.filter((p) => p.vorm).sort((a, b) => grootte(b.vorm!.stukken) - grootte(a.vorm!.stukken)).map((p) => ({p, pad: pen.vlakken(p.vorm!.stukken)}));
    for (const {p, pad: q} of rij) {
      const aan = klem((f - p.van) / 10) * weg;
      if (aan <= 0) continue;
      const licht = helderheid(t, p.w.naam, f);
      x.globalAlpha = aan;
      if (p.w.waarde === null) {
        // Geen gegevens is iets anders dan nul, dus dit krijgt nooit een kleur uit de schaal.
        x.fillStyle = '#E4E6E8';
        x.fill(q, 'evenodd');
        arcering(l, q, p.plaats, ['#AEB6BC'], {dik: 3, stap: 15});
      } else {
        const k = tint[klasseVan(p.w.waarde, g.grenzen!)];
        x.fillStyle = mengkleur('#E9EBED', k, 0.22 + 0.78 * licht);
        x.fill(q, 'evenodd');
      }
    }
    x.globalAlpha = weg * klem((f - t.van) / 10);
    x.lineJoin = 'round';
    for (const {pad: q} of rij) lijn(x, q, '#FFFFFF', 2.6);
    for (const {p, pad: q} of rij) if (inFocus(t, p.w.naam, f)) {
      lijn(x, q, '#FFFFFF', 11);
      lijn(x, q, stijl.kleur.label, 5);
    }
    x.globalAlpha = 1;
  }
  if (g.vorm === 'symbool') {
    const top = Math.max(...posten.map((p) => p.w.waarde ?? 0));
    for (const p of [...posten].sort((a, b) => (b.w.waarde ?? 0) - (a.w.waarde ?? 0))) {
      const s = punt(lens, p.plaats);
      const aan = klem((f - p.van) / 8) * weg;
      if (!s || aan <= 0) continue;
      const licht = helderheid(t, p.w.naam, f);
      x.globalAlpha = aan;
      if (!p.w.waarde) {
        // Een echte nul is een open ring, geen gegevens een grijze streepjesring.
        x.beginPath();
        x.arc(...s, 15, 0, 7);
        x.fillStyle = '#FFFFFF';
        x.fill();
        x.setLineDash(p.w.waarde === null ? [5, 5] : []);
        x.strokeStyle = p.w.waarde === null ? '#8A949C' : stijl.kleur.accent;
        x.lineWidth = 4;
        x.stroke();
        x.setLineDash([]);
        continue;
      }
      const r = symboolStraal(p.w.waarde, top, g.maxStraal) * veeg((f - p.van) / 16);
      const k = mengkleur('#AEB6BC', stijl.kleur.accent, 0.1 + 0.9 * licht);
      x.beginPath();
      x.arc(...s, r, 0, 7);
      const verwacht = (p.w.aard ?? t.d!.herkomst.aard) === 'prognose';
      x.fillStyle = metDekking(k, verwacht ? 0.22 : 0.78);
      x.fill();
      x.strokeStyle = verwacht ? k : '#FFFFFF';
      x.lineWidth = inFocus(t, p.w.naam, f) ? 7 : 4;
      x.setLineDash(verwacht ? [10, 8] : []);
      x.stroke();
      x.setLineDash([]);
    }
    x.globalAlpha = 1;
  }
  if (g.vorm === 'getal') for (const p of posten) {
    const s = punt(lens, p.plaats);
    const aan = klem((f - p.van) / 8) * weg;
    if (!s || aan <= 0) continue;
    x.globalAlpha = aan;
    stip(x, s, 7, stijl.kleur.accent, '#FFFFFF');
    x.globalAlpha = 1;
  }
};

/** De weg van een stroom op het scherm, met een lichte boog zodat twee stromen naar buurlanden uit elkaar blijven. */
export const stroompad = (lens: Lens, van: Plek, naar: Plek, hoogte: number, p: number, n = 44): (Scherm | null)[] => Array.from({length: n + 1}, (_, i) => {
  const q = (i / n) * p;
  return punt(lens, tussen(van, naar, q), Math.max(0.01, Math.sin(q * Math.PI) * hoogte));
});
/** De hoogte van de boog in kilometer. */
export const booghoogte = (lengte: number) => Math.min(700, lengte * 0.14);
const stromen = (l: Geolaag, t: Getimed<'stromen'>) => {
  const {x, lens, f, atlas, geo, stijl} = l;
  const {g} = t;
  const {posten} = maakKlaar(t, atlas, geo);
  const top = Math.max(...posten.map((p) => p.w.waarde ?? 0));
  const weg = klem((t.tot - f) / 10);
  for (const p of [...posten].sort((a, b) => (b.w.waarde ?? 0) - (a.w.waarde ?? 0))) {
    if (!p.w.waarde || f < p.van) continue;
    const licht = helderheid(t, p.w.naam, f);
    const [a, b] = g.richting === 'uit' ? [g.midden, p.plaats] : [p.plaats, g.midden];
    const weglijn = maakLijn([a, b]);
    const groei = verloop(f, p.van, p.van + g.duur * FPS);
    const dik = stroomDikte(p.w.waarde, top, g.maxDikte);
    // De dikte blijft eerlijk. Alleen de pijlpunt heeft een kleinste maat, anders is de richting niet te zien.
    const kop = Math.max(17, dik * 0.95);
    const rij = stroompad(lens, a, b, booghoogte(weglijn.lengte), groei).filter((s): s is Scherm => !!s);
    if (rij.length < 3) continue;
    const eind = rij[rij.length - 1];
    let i = rij.length - 2;
    while (i > 0 && Math.hypot(rij[i][0] - eind[0], rij[i][1] - eind[1]) < kop * 1.15) i--;
    const [u, v] = [eind[0] - rij[i][0], eind[1] - rij[i][1]];
    const n = Math.hypot(u, v) || 1;
    const voet: Scherm = [eind[0] - (u / n) * kop * 1.15, eind[1] - (v / n) * kop * 1.15];
    const pijl: Scherm[] = [eind, [voet[0] - (v / n) * kop, voet[1] + (u / n) * kop], [voet[0] + (v / n) * kop, voet[1] - (u / n) * kop]];
    const lijf = lijnpad([...rij.slice(0, i + 1), voet]);
    const k = mengkleur('#B4BCC2', inFocus(t, p.w.naam, f) || !t.focus.length ? stijl.kleur.accent : stijl.kleur.accent, 0.12 + 0.88 * licht);
    x.globalAlpha = weg * klem((f - p.van) / 5);
    x.lineCap = 'butt';
    x.lineJoin = 'round';
    lijn(x, lijf, '#FFFFFF', dik + 9);
    pad(x, pijl);
    x.strokeStyle = '#FFFFFF';
    x.lineWidth = 9;
    x.stroke();
    lijn(x, lijf, k, dik);
    pad(x, pijl);
    x.fillStyle = k;
    x.fill();
    // Lichte strepen lopen mee in de richting van het geld of de goederen.
    if (licht > 0.5) lijn(x, lijf, 'rgba(255,255,255,.42)', Math.max(1.5, dik * 0.2), [16, 46], -f * 2.6);
  }
  const s = punt(lens, g.midden);
  if (s) {
    x.globalAlpha = zicht(t, f, 6);
    stip(x, s, 15, stijl.kleur.label, '#FFFFFF', 5);
  }
  x.globalAlpha = 1;
};

const vakjes = new WeakMap<object, {plaats: Plek; aantal: number}[]>();
export const vakkenVan = (g: GeoVan<'dichtheid'>, punten: Plek[]) => {
  if (!vakjes.has(punten)) vakjes.set(punten, zeshoeken(punten, g.km).sort((a, b) => a.aantal - b.aantal));
  return vakjes.get(punten)!;
};
const dichtheid = (l: Geolaag, t: Getimed<'dichtheid'>) => {
  const {x, lens, f, atlas, geo, stijl} = l;
  const rij = vakkenVan(t.g, maakKlaar(t, atlas, geo).punten);
  const tint = kleurschaal(stijl, 'hoofd', t.g.grenzen.length + 1);
  const pen = maakPen(lens);
  const weg = klem((t.tot - f) / 10);
  rij.forEach((v, i) => {
    const aan = klem((f - t.van - (1 - i / rij.length) * 22) / 8) * weg;
    if (aan <= 0) return;
    const q = pen.vlakken([stukVan(Array.from({length: 6}, (_, k) => vanaf(v.plaats, (t.g.km / Math.sqrt(3)) * 0.98, 60 * k)))]);
    x.globalAlpha = aan * 0.88;
    x.fillStyle = tint[klasseVan(v.aantal, t.g.grenzen)];
    x.fill(q);
    lijn(x, q, '#FFFFFF', 1.5);
  });
  x.globalAlpha = 1;
};

/** Eén voertuig op zijn plek, met schaduw. Dezelfde voorwerpen als in het verhaaltemplate. */
const voertuig = (l: Geolaag, g: GeoVan<'reis'>, w: Lijn, km: number, hoogte: number, zichtbaar: number, nr = 0) => {
  const {x, lens, f} = l;
  const maat = g.maat * lens.stand.breedte;
  const [p, r] = [opLijn(w, km), koersOp(w, km, Math.max(w.lengte * 0.008, maat * 0.18))];
  if (zichtbaar <= 0 || !punt(lens, p)) return;
  const h = VLIEGT.includes(g.voertuig!) ? hoogte / maat + 0.12 : VAART.includes(g.voertuig!) ? Math.sin(f / 16) * 0.015 : 0;
  x.globalAlpha = zichtbaar;
  schaduwvlek(x, lens, p, r, maat, g.voertuig!, h);
  teken3d(x, vlakken(g.voertuig!, kader(lens, p, r, maat), h, f, penseel.vormen === 2 ? nr : 0, g.voertuigkleur), g.maat * BREED);
  x.globalAlpha = 1;
};
const reis = (l: Geolaag, t: Getimed<'reis'>) => {
  const {x, lens, f, atlas, geo, stijl} = l;
  const {g} = t;
  const {lijnen, omleiding, stap} = maakKlaar(t, atlas, geo);
  const weg = klem((t.tot - f) / 10);
  const boven = g.wijze === 'vlucht' || g.wijze === 'verbinding';
  const hoog = (w: Lijn) => (boven ? Math.min(g.wijze === 'vlucht' ? 420 : 800, w.lengte * (g.wijze === 'vlucht' ? 0.05 : 0.12)) : 0);
  const dichtVan = g.dicht ? t.op[g.dicht.bij] : Infinity;
  const omVan = g.omleiding ? t.op[g.omleiding.bij] : Infinity;
  const pad_ = (w: Lijn, van: number, tot: number) => lijnpad(stukLijn(w, van, tot).map((p, i, a) => {
    if (!boven) return punt(lens, p);
    const km = van + ((tot - van) * i) / Math.max(1, a.length - 1);
    return punt(lens, p, Math.sin((km / w.lengte) * Math.PI) * hoog(w));
  }));
  // Een werkelijke weg is een volle lijn, een aanname is gestreept en een band zonder route is een dunne stippellijn.
  const stijlen = {werkelijk: {dik: 7, streep: [] as number[]}, schematisch: {dik: 7, streep: [20, 13]}, abstract: {dik: 5, streep: [1, 13]}}[g.weg];
  const teken = (w: Lijn, van: number, tot: number, k: string, dekking: number, oud = false) => {
    if (tot <= van || dekking <= 0) return;
    const p = pad_(w, van, tot);
    x.globalAlpha = dekking;
    x.lineJoin = 'round';
    x.lineCap = g.weg === 'abstract' ? 'round' : 'butt';
    if (g.weg !== 'abstract') lijn(x, p, 'rgba(255,255,255,.95)', oud ? 8 : stijlen.dik + 7);
    lijn(x, p, k, oud ? 4 : stijlen.dik, oud ? [7, 9] : stijlen.streep);
    x.globalAlpha = 1;
  };
  const eind = (w: Lijn, i: number, k: string, p: number) => {
    const [a, b] = [punt(lens, w.punten[0]), punt(lens, w.punten[w.punten.length - 1])];
    x.globalAlpha = weg * klem((f - stap[i]) / 6);
    if (a) stip(x, a, 9, k, '#FFFFFF');
    x.globalAlpha = weg * klem((p - 0.96) * 25);
    if (b) stip(x, b, 9, k, '#FFFFFF');
    x.globalAlpha = 1;
  };
  lijnen.forEach((w, i) => {
    const k = kleurVan(stijl, g.trajecten[i].kleur ?? 'tweede');
    if (f < stap[i]) return;
    const enkel = g.aankomstBij ? verloop(f, stap[i], t.op[g.aankomstBij]) : null;
    const groei = verloop(f, stap[i], stap[i] + g.duur * FPS);
    // Is de weg dicht, dan houdt de lijn daar op en wordt het stuk erachter dof.
    const stop = g.dicht ? w.som[w.punten.reduce((b, p, n) => (Math.hypot(p[0] - g.dicht!.plaats[0], p[1] - g.dicht!.plaats[1]) < Math.hypot(w.punten[b][0] - g.dicht!.plaats[0], w.punten[b][1] - g.dicht!.plaats[1]) ? n : b), 0)] : w.lengte;
    const dof = klem((f - dichtVan) / 10);
    const om = klem((f - omVan) / 14);
    if (enkel !== null) {
      teken(w, 0, w.lengte * groei, k, weg * 0.35);
      teken(w, 0, w.lengte * enkel, k, weg);
    } else {
      teken(w, 0, w.lengte * groei, k, weg * (1 - dof));
      if (dof > 0) {
        teken(w, 0, stop, k, weg * dof * (1 - om));
        teken(w, 0, w.lengte, '#8A949C', weg * Math.max(om, dof * 0.9) * 0.85, true);
        if (om < 1) teken(w, 0, stop, k, weg * dof * (1 - om));
      } else if (om > 0) teken(w, 0, w.lengte, '#8A949C', weg * om, true);
    }
    eind(w, i, k, enkel ?? groei);
    if (!g.voertuig) return;
    if (enkel !== null) return voertuig(l, g, w, w.lengte * enkel, Math.sin(enkel * Math.PI) * hoog(w), weg);
    if (g.dicht?.voorwerp) {
      // Alles rijdt door tot de versperring. Wie ervoor zit sluit achteraan, wie er al voorbij is rijdt weg.
      const maat = g.maat * lens.stand.breedte;
      const wie = Array.from({length: g.aantal}, (_, n) => {
        const bijDicht = ((Math.max(0, dichtVan - stap[i]) / (g.rit * FPS) + n / g.aantal) % 1) * w.lengte;
        const vrij = ((f - stap[i]) / (g.rit * FPS) + n / g.aantal) % 1;
        return {nr: n, bijDicht, km: f < dichtVan ? vrij * w.lengte : bijDicht + ((f - dichtVan) / (g.rit * FPS)) * w.lengte};
      }).sort((p, q) => q.bijDicht - p.bijDicht);
      // De voorste remt vóór de versperring en rijdt nooit terug, de rest houdt afstand tot zijn voorganger.
      let voor = Infinity;
      for (const q of wie) {
        const staat = f >= dichtVan && q.bijDicht <= stop - maat * 0.5;
        const doel = Math.max(q.bijDicht, Math.min(stop - maat * 1.1, voor - maat * 1.35));
        if (staat) voor = doel;
        const km = staat ? Math.min(q.km, doel) : q.km;
        if (km < 0 || km > w.lengte * Math.min(1, groei)) continue;
        voertuig(l, g, w, km, 0, weg * klem((km / w.lengte) * 14) * klem((1 - km / w.lengte) * 14), q.nr);
      }
      return;
    }
    for (let n = 0; n < g.aantal; n++) {
      const klok = Math.min(f, dichtVan) - stap[i];
      const p = (klok / (g.rit * FPS) + n / g.aantal) % 1;
      if (p > groei) continue;
      voertuig(l, g, w, Math.min(w.lengte * p, dichtVan < f && p * w.lengte < stop ? stop : Infinity), Math.sin(p * Math.PI) * hoog(w), weg * klem(p * 14) * klem((1 - p) * 14) * (1 - om) * (dof > 0 && p * w.lengte > stop ? 1 - dof : 1), n);
    }
  });
  if (omleiding && f >= omVan) {
    const p = verloop(f, omVan, omVan + g.duur * FPS * 1.2);
    teken(omleiding, 0, omleiding.lengte * p, stijl.kleur.accent, weg);
    x.globalAlpha = weg;
    for (const [km, aan] of [[0, 1], [omleiding.lengte, klem((p - 0.96) * 25)]] as const) {
      const s = aan > 0 && punt(lens, opLijn(omleiding, km));
      if (s) stip(x, s, 9, stijl.kleur.accent, '#FFFFFF');
    }
    x.globalAlpha = 1;
    if (g.voertuig) for (let n = 0; n < g.aantal; n++) {
      const q = ((f - omVan) / (g.rit * FPS * (omleiding.lengte / lijnen[0].lengte)) + n / g.aantal) % 1;
      if (q <= p) voertuig(l, g, omleiding, omleiding.lengte * q, 0, weg * klem(q * 14) * klem((1 - q) * 14), n);
    }
  }
  if (g.dicht?.voorwerp && f >= dichtVan - 4) {
    const w = lijnen[0];
    const nr = w.punten.reduce((b, p, n) => (Math.hypot(p[0] - g.dicht!.plaats[0], p[1] - g.dicht!.plaats[1]) < Math.hypot(w.punten[b][0] - g.dicht!.plaats[0], w.punten[b][1] - g.dicht!.plaats[1]) ? n : b), 0);
    const maat = g.maat * 1.5 * lens.stand.breedte;
    const op = veeg((f - dichtVan + 4) / 10);
    const r = koersOp(w, w.som[nr], maat * 0.3);
    x.globalAlpha = weg * klem((f - dichtVan + 4) / 5);
    if (penseel.fijn) schaduwvlek(x, lens, w.punten[nr], r, maat, 'versperring', 0);
    const begin = penseel.fijn ? 0.88 : 0.6;
    teken3d(x, vlakken('versperring', kader(lens, w.punten[nr], r, maat * (begin + (1 - begin) * op)), 0.5 * (1 - op), f), g.maat * 1.5 * BREED);
    x.globalAlpha = 1;
  } else if (g.dicht && f >= dichtVan) {
    const s = punt(lens, g.dicht.plaats);
    const r = 30 * veeg((f - dichtVan) / 9);
    if (s) {
      x.globalAlpha = weg;
      stip(x, s, r, '#FFFFFF', stijl.kleur.accent, 6);
      x.strokeStyle = stijl.kleur.accent;
      x.lineWidth = 9;
      x.lineCap = 'butt';
      x.beginPath();
      x.moveTo(s[0] - r * 0.55, s[1]);
      x.lineTo(s[0] + r * 0.55, s[1]);
      x.stroke();
      x.globalAlpha = 1;
    }
  }
};

/** De rand van een brand: een gloeiende lijn met kleine vlammen die flakkeren. Hij blijft precies op de gemeten rand. */
const vuurrand = ({x, lens, f, stijl}: Geolaag, v: Vorm, aan: number) => {
  for (const ring of v.ringen) {
    const w = maakLijn([...ring, ring[0]], 1e9);
    const px = (w.lengte / lens.stand.breedte) * BREED;
    const n = Math.min(170, Math.max(10, Math.round(px / 17)));
    for (let i = 0; i < n; i++) {
      const s = punt(lens, opLijn(w, (i / n) * w.lengte));
      if (!s || s[0] < -30 || s[0] > BREED + 30) continue;
      const h = 9 + 13 * toeval(i) * (0.6 + 0.4 * Math.sin(f / 3.1 + i * 2.4));
      x.globalAlpha = aan * (0.75 + 0.25 * Math.sin(f / 4 + i));
      x.fillStyle = i % 3 ? '#F0682B' : '#FFB53D';
      x.beginPath();
      x.moveTo(s[0] - 6, s[1] + 3);
      x.quadraticCurveTo(s[0] - 6, s[1] - h * 0.4, s[0] + Math.sin(f / 5 + i) * 2.5, s[1] - h);
      x.quadraticCurveTo(s[0] + 6, s[1] - h * 0.4, s[0] + 6, s[1] + 3);
      x.fill();
    }
  }
  x.globalAlpha = 1;
  void stijl;
};
const ontwikkeling = (l: Geolaag, t: Getimed<'ontwikkeling'>) => {
  const {x, lens, f, atlas, geo, stijl, levend} = l;
  const {g} = t;
  const {vormen, lijnen, stap} = maakKlaar(t, atlas, geo);
  const pen = maakPen(lens);
  const weg = klem((t.tot - f) / 10);
  const nr = stapOp(stap, f);
  const p = verloop(f, stap[nr], stap[nr] + (g.overgang === 'schematisch' ? 26 : 12));
  const k = kleurVan(stijl, g.kleur);
  x.lineJoin = 'round';
  if (g.vorm === 'bouw') {
    // Elk stuk dat er al ligt blijft staan. Het nieuwe stuk wordt getekend op zijn eigen woord.
    lijnen.slice(0, nr + 1).forEach((w, i) => {
      const deel = i === nr ? verloop(f, stap[i], stap[i] + 24) : 1;
      const q = lijnpad(stukLijn(w, 0, w.lengte * deel).map((s) => punt(lens, s)));
      x.globalAlpha = weg;
      x.lineCap = 'round';
      const verwacht = g.stappen[i].aard === 'prognose';
      lijn(x, q, '#FFFFFF', 17);
      lijn(x, q, i === nr ? k : mengkleur(k, '#FFFFFF', 0.35), 9, verwacht ? [16, 15] : []);
      const kop = deel < 1 && punt(lens, opLijn(w, w.lengte * deel));
      if (kop) stip(x, kop, 11, k, '#FFFFFF');
    });
    x.globalAlpha = 1;
    return;
  }
  const open = g.vorm === 'grens';
  const verloopt = g.overgang === 'schematisch' && nr > 0 && p < 1;
  const nu = verloopt
    ? (open ? pen.lijnen([stukVan(Array.from({length: 121}, (_, i) => tussen(opLijn(lijnen[nr - 1], (i / 120) * lijnen[nr - 1].lengte), opLijn(lijnen[nr], (i / 120) * lijnen[nr].lengte), p)))])
      : pen.vlakken([stukVan(meng(grootsteRing(vormen[nr - 1]), grootsteRing(vormen[nr]), p))]))
    : open ? pen.lijnen(vormen[nr].stukken) : pen.vlakken(vormen[nr].stukken);
  const aan = weg * (nr === 0 || verloopt ? (nr ? 1 : klem((f - t.van) / 10)) : p);
  if (!open) {
    const vul = (q: Path2D, a: number) => {
      if (a <= 0) return;
      x.globalAlpha = a;
      if (g.textuur === 'brand') { x.fillStyle = 'rgba(58,40,36,.62)'; x.fill(q, 'evenodd'); }
      else if (g.textuur === 'water') {
        x.fillStyle = metDekking(stijl.kleur.tweede, 0.5);
        x.fill(q, 'evenodd');
        x.save();
        x.clip(q, 'evenodd');
        const m = punt(lens, vormen[0].midden) ?? [540, 700];
        x.strokeStyle = 'rgba(255,255,255,.5)';
        x.lineWidth = 3;
        for (let r = -45; r < 45; r++) {
          x.beginPath();
          for (let u = -30; u <= 30; u++) x[u === -30 ? 'moveTo' : 'lineTo'](m[0] + u * 24, m[1] + r * 26 + (levend ? 10 * Math.sin(u * 0.9 + r + f / 5) : 5 * Math.sin(u * 0.9 + r + f / 9)));
          x.stroke();
        }
        x.restore();
      } else { x.fillStyle = metDekking(k, 0.42); x.fill(q, 'evenodd'); }
    };
    if (nr > 0 && !verloopt) vul(pen.vlakken(vormen[nr - 1].stukken), weg * (1 - p));
    vul(nu, aan);
  }
  // De rand van elk eerder meetmoment blijft staan. Daaraan zie je hoeveel er is veranderd.
  vormen.slice(0, nr).forEach((v, i) => {
    const q = open ? pen.lijnen(v.stukken) : pen.vlakken(v.stukken);
    x.globalAlpha = weg * (i === nr - 1 ? 1 : 0.5) * (verloopt ? p : 1);
    x.lineCap = 'butt';
    lijn(x, q, 'rgba(255,255,255,.95)', 8);
    lijn(x, q, stijl.kleur.label, 4, [12, 9]);
  });
  x.globalAlpha = aan;
  lijn(x, nu, 'rgba(255,255,255,.95)', open ? 15 : 11);
  lijn(x, nu, g.textuur === 'water' ? stijl.kleur.tweede : g.textuur === 'brand' ? '#C8431A' : k, open ? 8 : 5, g.stappen[nr].aard === 'prognose' ? [16, 11] : []);
  x.globalAlpha = 1;
  if (g.textuur === 'brand' && !verloopt) vuurrand(l, vormen[nr], aan);
};
const grootsteRing = (v: Vorm) => v.ringen[v.stukken.reduce((b, s, i) => (s.straal > v.stukken[b].straal ? i : b), 0)];

const satelliet = (l: Geolaag, t: Getimed<'satelliet'>) => {
  const {x, lens, f, atlas, geo} = l;
  const {vormen, stap} = maakKlaar(t, atlas, geo);
  const nr = stapOp(stap, f);
  if (t.g.overgang !== 'schuif' || !nr) return;
  const q = verloop(f, stap[nr], stap[nr] + t.g.duur * FPS);
  if (q <= 0 || q >= 1) return;
  const [[w, n], [o], [, z]] = vormen[nr].ringen[0];
  const p = schuifdeel(punt(lens, [w, (n + z) / 2])?.[0] ?? 0, punt(lens, [o, (n + z) / 2])?.[0] ?? 1080, q);
  lijn(x, lijnpad(Array.from({length: 21}, (_, i) => punt(lens, [w + (o - w) * p, z + ((n - z) * i) / 20]))), '#FFFFFF', 8);
};

const reconstructie = (l: Geolaag, t: Getimed<'reconstructie'>) => {
  const {x, lens, f, atlas, geo, stijl} = l;
  const {stap} = maakKlaar(t, atlas, geo);
  const nr = f < stap[0] ? -1 : stapOp(stap, f);
  const weg = klem((t.tot - f) / 10);
  const rij = t.g.stappen.slice(0, nr + 1).map((s, i) => ({s, i, p: s.plaats && punt(lens, s.plaats)}));
  if (t.g.lijn) rij.forEach((r, i) => {
    const vorig = rij.slice(0, i).findLast((q) => q.s.plaats);
    if (!vorig || !r.s.plaats) return;
    const w = maakLijn([vorig.s.plaats!, r.s.plaats]);
    x.globalAlpha = weg;
    x.lineCap = 'round';
    lijn(x, lijnpad(stukLijn(w, 0, w.lengte * verloop(f, stap[r.i] - 6, stap[r.i] + 10)).map((q) => punt(lens, q))), stijl.kleur.label, 5, [1, 13]);
  });
  x.font = `${stijl.letter.kop} 30px ${stijl.letter.familie}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const {i, s, p} of rij) {
    if (!p) continue;
    const nu = i === nr;
    x.globalAlpha = weg * klem((f - stap[i]) / 6);
    const q = nu ? 1 + 0.5 * Math.exp(-(f - stap[i]) / 7) : 0.82;
    if (nu) {
      const g = ((f - stap[i]) % 50) / 50;
      x.beginPath();
      x.arc(...p, 26 + 34 * g, 0, 7);
      x.strokeStyle = metDekking(stijl.kleur.accent, 0.6 * (1 - g));
      x.lineWidth = 4;
      x.stroke();
    }
    stip(x, p, 24 * q, nu ? stijl.kleur.accent : s.onzeker ? '#8A949C' : stijl.kleur.label, '#FFFFFF', 5);
    x.fillStyle = '#FFFFFF';
    x.fillText(String(i + 1), p[0], p[1] + 2);
  }
  x.globalAlpha = 1;
};

const status = (l: Geolaag, t: Getimed<'status'>) => {
  const {x, lens, f, atlas, geo, stijl} = l;
  const {g} = t;
  const v = maakKlaar(t, atlas, geo).vormen[0];
  const q = maakPen(lens).vlakken(v.stukken);
  const k = kleurVan(stijl, g.kleur);
  const a = zicht(t, f);
  x.globalAlpha = a;
  x.lineJoin = 'round';
  if (g.aard === 'betwist') {
    // Net zo veel van de ene als van de andere kleur, want de kaart kiest geen kant.
    x.fillStyle = 'rgba(255,255,255,.5)';
    x.fill(q, 'evenodd');
    arcering(l, q, v.midden, [stijl.kleur.accent, stijl.kleur.tweede, stijl.kleur.derde].slice(0, Math.max(2, Math.min(3, g.partijen.length))), {dik: 11, stap: 20, dekking: 0.62});
  } else if (g.aard === 'controle') {
    x.fillStyle = metDekking(k, 0.42);
    x.fill(q, 'evenodd');
  } else {
    x.fillStyle = metDekking(k, 0.13);
    x.fill(q, 'evenodd');
    arcering(l, q, v.midden, [k], {dik: 3.5, stap: 26, dekking: 0.7});
    arcering(l, q, v.midden, [k], {dik: 3.5, stap: 26, hoek: -1, dekking: 0.7});
  }
  // Alleen een erkende grens is een volle lijn. Een claim, verwachting of onzekere lijn is gestreept.
  const vol = g.stand === 'vastgesteld' || g.stand === 'feitelijk';
  lijn(x, q, 'rgba(255,255,255,.95)', 11);
  lijn(x, q, g.aard === 'betwist' ? stijl.kleur.label : k, 5, vol ? [] : [15, 11]);
  x.globalAlpha = 1;
};

const straal = (l: Geolaag, t: Getimed<'straal'>) => {
  const {x, lens, f, stijl} = l;
  const {g} = t;
  const pen = maakPen(lens);
  const k = kleurVan(stijl, g.kleur);
  if (g.naar) {
    // Een maatlijn met dwarsstreepjes aan de uiteinden, zoals op een bouwtekening. Hij groeit van de bekende plek naar de andere.
    const p = veeg((f - t.van) / 24);
    const [a, b] = [punt(lens, g.plaats), punt(lens, tussen(g.plaats, g.naar, Math.max(0.001, p)))];
    if (!a || !b) return;
    const ver = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [dx, dy] = [(-(b[1] - a[1]) / ver) * 20, ((b[0] - a[0]) / ver) * 20];
    const q = new Path2D();
    for (const [u, v] of [[a, b], [[a[0] - dx, a[1] - dy], [a[0] + dx, a[1] + dy]], [[b[0] - dx, b[1] - dy], [b[0] + dx, b[1] + dy]]] as [number, number][][]) { q.moveTo(...u); q.lineTo(...v); }
    x.globalAlpha = klem((t.tot - f) / 10) * klem((f - t.van) / 6);
    x.lineCap = 'round';
    lijn(x, q, 'rgba(255,255,255,.97)', 15);
    lijn(x, q, k, 7);
    x.globalAlpha = 1;
    return;
  }
  [...g.ringen].reverse().forEach((r, i) => {
    const nr = g.ringen.length - 1 - i;
    const p = veeg((f - t.van - nr * 7) / 18);
    if (p <= 0) return;
    const q = pen.vlakken([stukVan(cirkel(g.plaats, r.km * p))]);
    x.globalAlpha = klem((t.tot - f) / 10);
    if (g.betekenis === 'getroffen') { x.fillStyle = metDekking(k, 0.2); x.fill(q); }
    lijn(x, q, 'rgba(255,255,255,.95)', 10);
    lijn(x, q, k, 5, g.betekenis === 'afstand' ? [15, 11] : []);
  });
  const s = punt(lens, g.plaats);
  x.globalAlpha = zicht(t, f, 6);
  if (s) stip(x, s, 10, k, '#FFFFFF', 5);
  x.globalAlpha = 1;
};

/** Waar een vergeleken gebied op dit frame ligt. De vorm draait als één geheel mee over de bol en houdt dus zijn echte oppervlakte. */
export const vergelijkPlek = (t: Getimed<'vergelijk'>, midden: Plek, f: number): Plek => tussen(midden, t.g.naar, verloop(f, t.van + 8, t.van + 8 + t.g.duur * FPS));
const vergelijk = (l: Geolaag, t: Getimed<'vergelijk'>) => {
  const {x, lens, f, atlas, geo, stijl} = l;
  const v = maakKlaar(t, atlas, geo).vormen[0];
  const pen = maakPen(lens);
  const k = kleurVan(stijl, t.g.kleur);
  const q = pen.vlakken(verplaats(v.ringen, vergelijkPlek(t, v.midden, f), v.midden).map(stukVan));
  x.globalAlpha = zicht(t, f);
  x.lineJoin = 'round';
  lijn(x, pen.vlakken(v.stukken), k, 3, [9, 8]);
  x.fillStyle = metDekking(k, 0.5);
  x.fill(q, 'evenodd');
  lijn(x, q, '#FFFFFF', 10);
  lijn(x, q, k, 5);
  x.globalAlpha = 1;
};

const ringpunten = (r: number, n: number, ruw: number, zaad: number): Plat[] => Array.from({length: n}, (_, i) => {
  const h = (i / n) * 2 * Math.PI;
  const s = r * (1 + ruw * (toeval(i + zaad) - 0.5));
  return [Math.cos(h) * s, Math.sin(h) * s];
});
/** Een gestileerde berg met een krater. De vorm is een teken voor de plek en geen model van de echte vulkaan. */
const vulkaan = (l: Geolaag, t: Getimed<'vulkaan'>) => {
  const {x, lens, f} = l;
  const {g} = t;
  const s = punt(lens, g.plaats);
  if (!s) return;
  const a = zicht(t, f, 6);
  const px = g.maat * BREED;
  const op = veeg((f - t.van) / 16);
  // Altijd schuin van opzij, ook als de camera recht omlaag kijkt. Van boven is een berg alleen een vlek.
  const k: ReturnType<typeof kader> = (p, q, z = 0) => [s[0] + p * px, s[1] + q * px * 0.36 - z * px * 1.32];
  const sinds = (stand: string) => { const m = g.fasen.findLast((q) => f >= t.op[q.bij]); return m && (m.stand === stand || (stand === 'rook' && m.stand === 'uitbarsting')) ? f - t.op[g.fasen.find((q) => q.stand === stand || (stand === 'rook' && q.stand === 'uitbarsting'))!.bij] : -1; };
  const [rook, lava] = [sinds('rook'), sinds('uitbarsting')];
  x.globalAlpha = a;
  const g0 = x.createRadialGradient(s[0], s[1], px * 0.2, s[0], s[1], px * 0.72);
  g0.addColorStop(0, 'rgba(32,34,38,.34)');
  g0.addColorStop(1, 'rgba(32,34,38,0)');
  x.fillStyle = g0;
  x.beginPath();
  x.ellipse(s[0], s[1] + px * 0.03, px * 0.72, px * 0.5, 0, 0, 7);
  x.fill();
  const lagen: [number, number][] = [[0.5, 0], [0.37, 0.1], [0.25, 0.22], [0.165, 0.33], [0.125, 0.39]];
  const N = 14;
  const gloed = lava >= 0 ? 0.8 + 0.2 * Math.sin(f / 3) : 0;
  lagen.slice(0, -1).forEach(([r, z], i) => {
    const [r2, z2] = lagen[i + 1];
    const [ond, bov] = [ringpunten(r, N, 0.13, i * 20).map(([p, q]) => k(p, q, z * op)!), ringpunten(r2, N, 0.13, (i + 1) * 20).map(([p, q]) => k(p, q, z2 * op)!)];
    for (let n = 0; n < N; n++) {
      const hoek = ((n + 0.5) / N) * 2 * Math.PI;
      if (Math.sin(hoek) < -0.55) continue;
      // Licht van linksboven. Alleen de toon verandert, dus de berg blijft rustig op de lichte kaart.
      const kleur = mengkleur('#4B443F', '#9C8F85', klem(0.42 - 0.42 * Math.cos(hoek) + 0.1 * toeval(n * 7 + i) + i * 0.05));
      pad(x, [ond[n], ond[(n + 1) % N], bov[(n + 1) % N], bov[n]]);
      x.fillStyle = kleur;
      x.fill();
      x.strokeStyle = kleur;
      x.lineWidth = 1.2;
      x.stroke();
    }
  });
  const top = lagen[lagen.length - 1];
  const rand = ringpunten(top[0] * 0.82, N, 0.1, 80).map(([p, q]) => k(p, q, top[1] * op - 0.01));
  if (rand.every((q) => q)) {
    pad(x, rand as Scherm[]);
    x.fillStyle = lava >= 0 ? mengkleur('#7A1E12', '#FF8A2A', gloed) : '#2B2624';
    x.fill();
  }
  const krater = k(0, 0, top[1] * op);
  if (!krater) return;
  if (lava >= 0) {
    // Lava zoekt een weg omlaag over de kant die de kijker ziet.
    for (const [h, lang, van] of [[-1.35, 1, 0], [-1.95, 0.72, 9], [-0.75, 0.6, 16]] as const) {
      const p = klem((lava - van) / 40) * lang;
      if (p <= 0) continue;
      const weg = Array.from({length: 16}, (_, i) => {
        const q = (i / 15) * p * (lagen.length - 1);
        const j = Math.min(lagen.length - 2, Math.floor(q));
        const [r1, z1] = lagen[lagen.length - 1 - j];
        const [r2, z2] = lagen[lagen.length - 2 - j];
        const r = r1 + (r2 - r1) * (q - j);
        const hoek = h + 0.13 * Math.sin(i * 0.9 + h * 5);
        return k(Math.cos(hoek) * r * 1.02, -Math.sin(hoek) * r * 1.02, (z1 + (z2 - z1) * (q - j)) * op + 0.008);
      });
      x.lineCap = 'round';
      x.lineJoin = 'round';
      lijn(x, lijnpad(weg), '#B8320F', px * 0.034);
      lijn(x, lijnpad(weg), '#FF9B3A', px * 0.015);
    }
  }
  if (rook >= 0) pluim(x, [krater[0], krater[1] - px * 0.03], px * (lava >= 0 ? 0.62 : 0.4), rook, a * (lava >= 0 ? 1 : 0.75), 11);
  if (lava >= 0) for (let i = 0; i < 46; i++) {
    const leven = 26 + 12 * toeval(i + 3);
    const oud = (lava + toeval(i) * leven) % leven;
    if (oud > lava) continue;
    const p = oud / leven;
    const u = (toeval(i + 70) - 0.5) * 0.62;
    const h = 1.5 + 0.6 * toeval(i + 30);
    const plek: Scherm = [krater[0] + u * px * 0.55 * p, krater[1] - px * 0.62 * h * (p * 1.55 - 1.55 * p * p)];
    x.globalAlpha = a * (1 - p * 0.6);
    x.fillStyle = p < 0.3 ? '#FFD27A' : i % 2 ? '#FF7A24' : '#D8380E';
    x.beginPath();
    x.arc(...plek, px * (0.019 - 0.009 * p), 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
};

const beving = (l: Geolaag, t: Getimed<'beving'>) => {
  const {x, lens, f, stijl} = l;
  const {g} = t;
  const s = punt(lens, g.plaats);
  const a = klem((t.tot - f) / 10);
  if (g.naschokkenBij) {
    const van = t.op[g.naschokkenBij];
    g.naschokken.forEach((n, i) => {
      const p = klem((f - van - (i * 34) / g.naschokken.length) / 6);
      const q = p > 0 && punt(lens, n.plaats);
      if (!q) return;
      x.globalAlpha = a * p;
      stip(x, q, 4 + Math.max(0, n.magnitude - 2) * 3, metDekking(stijl.kleur.accent, 0.7), '#FFFFFF', 2.5);
    });
  }
  if (!s) return;
  const n = f - t.van;
  // De golven laten zien waar het begon. Ze zeggen niets over schade, dus ze vervagen en blijven nergens staan.
  for (let i = 0; i < 3; i++) {
    const p = (n - i * 13) / 46;
    const q = p < 0 ? -1 : p % (g.naschokkenBij ? 1.6 : 1.25);
    if (q < 0 || q > 1) continue;
    x.globalAlpha = a * (1 - q) * 0.9;
    x.beginPath();
    x.arc(...s, 22 + (60 + 26 * g.magnitude) * veeg(q) * 1.1, 0, 7);
    x.strokeStyle = stijl.kleur.accent;
    x.lineWidth = 8 * (1 - q) + 2;
    x.stroke();
  }
  x.globalAlpha = a * klem(n / 4);
  const tril = n < 26 ? Math.sin(n * 2.4) * 7 * (1 - n / 26) : 0;
  stip(x, [s[0] + tril, s[1]], 17, stijl.kleur.accent, '#FFFFFF', 6);
  x.globalAlpha = 1;
};

/** Plek van de storm op dit frame: eerst langs de gemeten punten, daarna staat hij stil bij het laatste gemeten punt. */
export const stormOp = (t: Getimed<'stormbaan'>, f: number): {w: Lijn; gemeten: number; p: number} => {
  const {g} = t;
  const w = maakLijn(g.punten.map((q) => q.plaats));
  const n = g.punten.findIndex((q) => q.verwacht);
  const deel = maakLijn(g.punten.slice(0, n < 0 ? undefined : Math.max(1, n)).map((q) => q.plaats)).lengte;
  return {w, gemeten: deel, p: deel * verloop(f, t.van + 4, g.nuBij ? t.op[g.nuBij] : t.van + 4 + g.duur * FPS)};
};
const stormbaan = (l: Geolaag, t: Getimed<'stormbaan'>) => {
  const {x, lens, f, stijl} = l;
  const {g} = t;
  const {w, gemeten, p} = stormOp(t, f);
  const a = klem((t.tot - f) / 10);
  const pen = maakPen(lens);
  const aankomst = g.nuBij ? t.op[g.nuBij] : t.van + 4 + g.duur * FPS;
  const verder = g.punten.some((q) => q.verwacht) ? verloop(f, aankomst, aankomst + 28) : 0;
  const nu = opLijn(w, p);
  if (verder > 0) {
    // De kegel is de onzekerheid uit de verwachting zelf, getekend als echte cirkels die in elkaar overlopen.
    const eerste = g.punten.findIndex((q) => q.verwacht);
    const rij = [{plaats: g.punten[Math.max(0, eerste - 1)].plaats, r: 1}, ...g.punten.slice(eerste).map((q) => ({plaats: q.plaats, r: q.onzeker ?? 0}))];
    const tot = maakLijn(rij.map((q) => q.plaats));
    if (rij.some((q) => q.r > 1)) {
      const kegel = new Path2D();
      const stappen = 60;
      for (let i = 0; i <= stappen * verder; i++) {
        const km = (i / stappen) * tot.lengte;
        const grens = maakGrenzen(rij, km);
        if (grens > 1) kegel.addPath(pen.vlakken([stukVan(cirkel(opLijn(tot, km), grens, 40))]));
      }
      x.globalAlpha = a;
      x.fillStyle = metDekking(stijl.kleur.tweede, 0.26);
      x.fill(kegel, 'nonzero');
    }
    x.globalAlpha = a;
    x.lineCap = 'butt';
    const q = lijnpad(stukLijn(w, gemeten, gemeten + (w.lengte - gemeten) * verder).map((s) => punt(lens, s)));
    lijn(x, q, '#FFFFFF', 12);
    lijn(x, q, stijl.kleur.tweede, 6, [15, 12]);
  }
  x.globalAlpha = a;
  x.lineJoin = 'round';
  const q = lijnpad(stukLijn(w, 0, p).map((s) => punt(lens, s)));
  lijn(x, q, '#FFFFFF', 13);
  lijn(x, q, stijl.kleur.accent, 7);
  let som = 0;
  g.punten.forEach((b, i) => {
    if (i) som += maakLijn([g.punten[i - 1].plaats, b.plaats]).lengte;
    const s = punt(lens, b.plaats);
    const er = b.verwacht ? som <= gemeten + (w.lengte - gemeten) * verder + 1 && verder > 0 : som <= p + 1;
    if (s && er) stip(x, s, 8, b.verwacht ? '#FFFFFF' : stijl.kleur.accent, b.verwacht ? stijl.kleur.tweede : '#FFFFFF');
  });
  const s = punt(lens, nu);
  if (s) {
    // Het teken voor een tropische storm: twee armen, draaiend tegen de klok in op het noordelijk halfrond.
    const kant = nu[1] >= 0 ? -1 : 1;
    const wind = pen.vlakken([stukVan(cirkel(nu, g.straal, 60))]);
    x.fillStyle = metDekking(stijl.kleur.accent, 0.16);
    x.fill(wind);
    lijn(x, wind, stijl.kleur.accent, 3, [9, 8], f * 0.6);
    x.save();
    x.translate(...s);
    x.rotate(f * 0.09 * kant);
    x.scale(kant, 1);
    for (const [dik, kl] of [[22, '#FFFFFF'], [13, stijl.kleur.accent]] as const) {
      x.strokeStyle = kl;
      x.lineWidth = dik;
      x.lineCap = 'round';
      for (const h of [0, Math.PI]) {
        x.beginPath();
        x.arc(Math.cos(h) * 20, Math.sin(h) * 20, 30, h - Math.PI * 0.95, h - Math.PI * 0.15);
        x.stroke();
      }
    }
    stip(x, [0, 0], 13, '#FFFFFF', stijl.kleur.accent, 9);
    x.restore();
  }
  x.globalAlpha = 1;
};
const maakGrenzen = (rij: {plaats: Plek; r: number}[], km: number) => {
  let som = 0;
  for (let i = 1; i < rij.length; i++) {
    const d = maakLijn([rij[i - 1].plaats, rij[i].plaats]).lengte;
    if (km <= som + d || i === rij.length - 1) return rij[i - 1].r + (rij[i].r - rij[i - 1].r) * klem((km - som) / Math.max(1e-6, d));
    som += d;
  }
  return 0;
};

const weerfront = (l: Geolaag, t: Getimed<'weerfront'>) => {
  const {x, lens, f, stijl} = l;
  const {g} = t;
  const p = g.naar ? verloop(f, t.van + 6, t.van + 6 + g.duur * FPS) : 0;
  const w = maakLijn(g.van.map((q, i) => (g.naar ? tussen(q, g.naar[i], p) : q)));
  const k = g.front === 'kou' ? stijl.kleur.tweede : stijl.kleur.accent;
  x.globalAlpha = zicht(t, f);
  // Rond de punten heen getrokken, zoals op een weerkaart.
  const rij = Array.from({length: 90}, (_, i) => punt(lens, opLijn(w, (i / 89) * w.lengte)));
  const vloeiend = rij.map((s, i) => (s && rij[i - 4] && rij[i + 4] ? [0, 1].map((n) => (rij[i - 4]![n] + rij[i - 2]![n] + s[n] + rij[i + 2]![n] + rij[i + 4]![n]) / 5) as Scherm : s));
  const q = lijnpad(vloeiend);
  x.lineJoin = 'round';
  lijn(x, q, '#FFFFFF', 15);
  lijn(x, q, k, 8);
  // De tekens staan aan de kant waar het front heen gaat, zoals op elke weerkaart. Zonder `naar` is dat rechts van de lijn.
  const [m0, m1] = [0.5, 0.52].map((d) => punt(lens, opLijn(w, d * w.lengte)));
  const heen = g.naar ? [punt(lens, g.van[g.van.length >> 1]), punt(lens, g.naar[g.naar.length >> 1])] : [];
  const kant = m0 && m1 && heen[0] && heen[1] ? Math.sign((m1[0] - m0[0]) * (heen[1][1] - heen[0][1]) - (m1[1] - m0[1]) * (heen[1][0] - heen[0][0])) || 1 : 1;
  for (let i = 8; i < 84; i += 11) {
    const [a, b] = [vloeiend[i - 2], vloeiend[i + 2]];
    if (!a || !b) continue;
    const h = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const m = vloeiend[i]!;
    x.save();
    x.translate(...m);
    x.rotate(h);
    x.scale(1, kant);
    x.beginPath();
    if (g.front === 'kou') { x.moveTo(-19, 0); x.lineTo(19, 0); x.lineTo(0, 27); x.closePath(); }
    else x.arc(0, 0, 18, 0, Math.PI);
    x.strokeStyle = '#FFFFFF';
    x.lineWidth = 6;
    x.stroke();
    x.fillStyle = k;
    x.fill();
    x.restore();
  }
  x.globalAlpha = 1;
};

const TEKEN: {[K in GeoSoort]: (l: Geolaag, t: Getimed<K>) => void} = {waarden, stromen, dichtheid, reis, ontwikkeling, satelliet, reconstructie, status, straal, vergelijk, vulkaan, beving, stormbaan, weerfront};
/** Vlakken eerst, dan lijnen, dan losse tekens. Zo ligt een route nooit onder een ingekleurd land. */
const VOLGORDE: GeoSoort[] = ['waarden', 'dichtheid', 'status', 'ontwikkeling', 'satelliet', 'vergelijk', 'straal', 'stromen', 'reis', 'weerfront', 'stormbaan', 'beving', 'vulkaan', 'reconstructie'];
export const tekenGeo = (l: Geolaag, rij: GeoGetimed[]) => {
  for (const soort of VOLGORDE) for (const t of rij) if (t.g.soort === soort && l.f >= t.van && l.f < t.tot) {
    l.x.save();
    (TEKEN[soort] as (l: Geolaag, t: GeoGetimed) => void)(l, t);
    l.x.restore();
  }
};
