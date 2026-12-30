import {penseel} from './penseel.ts';
import {bolHoog, projecteer, type Lens} from './projectie.ts';

export type Doek = CanvasRenderingContext2D;
export type Scherm = [number, number];
export type Plat = [number, number];
/** Zet een punt uit het eigen assenstelsel van een object op het scherm: vooruit, naar rechts en omhoog. */
export type Kader = (vooruit: number, rechts: number, hoog?: number) => Scherm | null;

const KM = 111.2;
/** Assenstelsel op een plek in de wereld. Maat is de lengte van één eenheid in kilometer, richting is in radialen vanaf het oosten. */
export const kader = (lens: Lens, [lon, lat]: Plat, richting: number, maat: number): Kader => {
  const [c, s] = [Math.cos(richting) * maat, Math.sin(richting) * maat];
  const cos = Math.cos((lat * Math.PI) / 180);
  return (v, r, h = 0) => projecteer(lens, bolHoog(lon + (v * c + r * s) / KM / cos, lat + (v * s - r * c) / KM, h * maat));
};

const oppervlak = (p: Scherm[]) => p.reduce((som, [a, b], i) => som + a * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * b, 0);
export const pad = (x: Doek, p: Scherm[]) => {
  x.beginPath();
  p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
  x.closePath();
};

export type Vlak = {punten: Scherm[]; kleur: string; /** Extra tekening op een zijkant. */ versier?: () => void};
/**
 * De zichtbare vlakken van een blok met een plat boven- en ondervlak. Boven mag kleiner zijn dan onder.
 * Vlakken die van de camera af staan vallen weg. Versier tekent op een zijkant, met u langs de onderkant en v omhoog.
 */
export const blok = (k: Kader, onder: Plat[], z0: number, z1: number, tint: {boven: string; zij: string; voor?: string}, boven = onder, versier?: (zijde: number, q: (u: number, v: number) => Scherm) => void): Vlak[] => {
  const o = onder.map(([a, b]) => k(a, b, z0));
  const t = boven.map(([a, b]) => k(a, b, z1));
  if ([...o, ...t].some((p) => !p)) return [];
  const [ond, bov] = [o as Scherm[], t as Scherm[]];
  const kant = Math.sign(oppervlak(bov));
  const uit: Vlak[] = [];
  ond.forEach((p, i) => {
    const j = (i + 1) % ond.length;
    const punten = [p, ond[j], bov[j], bov[i]];
    if (Math.sign(oppervlak(punten)) !== kant) return;
    const q = (u: number, v: number): Scherm => [0, 1].map((n) => (p[n] * (1 - u) + ond[j][n] * u) * (1 - v) + (bov[i][n] * (1 - u) + bov[j][n] * u) * v) as Scherm;
    uit.push({punten, kleur: i % 2 ? tint.voor ?? tint.zij : tint.zij, versier: versier && (() => versier(i, q))});
  });
  uit.push({punten: bov, kleur: tint.boven});
  return uit;
};

/** Donkere contour met een lichte rand om het geheel, daarna de vlakken van achter naar voor. */
export const tekenVlakken = (x: Doek, vlakken: Vlak[], dik = 1) => {
  for (const [breed, tint] of penseel.contour) for (const v of vlakken) {
    pad(x, v.punten);
    x.strokeStyle = tint;
    x.lineWidth = breed * dik;
    x.stroke();
  }
  for (const v of vlakken) {
    pad(x, v.punten);
    const vlakkleur = penseel.materiaal(v.kleur);
    x.fillStyle = vlakkleur;
    x.fill();
    x.strokeStyle = vlakkleur;
    x.lineWidth = 1;
    x.stroke();
    v.versier?.();
  }
};
export const rechthoek = (a: number, b: number, breed: number, midden = 0): Plat[] => [[a, midden - breed / 2], [b, midden - breed / 2], [b, midden + breed / 2], [a, midden + breed / 2]];

export const gloed = (x: Doek, p: Scherm | null, r: number, rgb: string, vol: number) => {
  const sterkte = vol * penseel.gloed;
  if (!p || sterkte <= 0 || r <= 0) return;
  x.save();
  x.globalCompositeOperation = 'lighter';
  const g = x.createRadialGradient(...p, 0, ...p, r);
  g.addColorStop(0, `rgba(${rgb},${sterkte})`);
  g.addColorStop(0.35, `rgba(${rgb},${sterkte * 0.45})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g;
  x.beginPath();
  x.arc(...p, r, 0, 7);
  x.fill();
  x.restore();
};
