import {BREED, HOOG} from '../thema.ts';
import type {Stand} from './camera.ts';

export type V3 = [number, number, number];
const RAD = Math.PI / 180;
export const AARDSTRAAL = 6371;
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kruis = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: V3, x: number, b: V3, y: number): V3 => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
export const bol = (lon: number, lat: number): V3 => {
  const c = Math.cos(lat * RAD);
  return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
};

/** Punt boven de grond, met de hoogte in kilometer. */
export const bolHoog = (lon: number, lat: number, hoogte: number): V3 => {
  const p = bol(lon, lat);
  const s = 1 + hoogte / AARDSTRAAL;
  return [p[0] * s, p[1] * s, p[2] * s];
};

/** Brandpuntsafstand in pixels, een beeldhoek van 32 graden over de breedte. */
export const FOCUS = BREED / 2 / Math.tan(16 * RAD);
export type Lens = {oog: V3; rechts: V3; op: V3; vooruit: V3; middenY: number; stand: Stand};

/**
 * Dezelfde camera voor het satellietbeeld, de grenzen en de labels. Daardoor kunnen
 * die lagen onderling niet verschuiven.
 */
export const maakLens = (stand: Stand): Lens => {
  const doel = bol(stand.lon, stand.lat);
  const oost: V3 = [-Math.sin(stand.lon * RAD), Math.cos(stand.lon * RAD), 0];
  const noord = kruis(doel, oost);
  // Bij een draaiing kijkt de camera niet meer naar het noorden. Alle lagen draaien mee.
  const draai = stand.draaiing * RAD;
  const rechts = mix(oost, Math.cos(draai), noord, -Math.sin(draai));
  const voor = mix(noord, Math.cos(draai), oost, Math.sin(draai));
  const afstand = ((stand.breedte / BREED) * FOCUS) / AARDSTRAAL;
  const k = stand.kanteling * RAD;
  const achteruit = mix(doel, Math.cos(k), voor, -Math.sin(k));
  const oog = mix(doel, 1, achteruit, afstand);
  const vooruit = mix(achteruit, -1, achteruit, 0);
  return {oog, rechts, op: kruis(rechts, vooruit), vooruit, middenY: stand.hoogte * HOOG, stand};
};

/** Schermpositie van een punt op aarde, of null als het achter de horizon ligt. */
export const projecteer = (lens: Lens, p: V3): [number, number] | null => {
  if (dot(p, lens.oog) < 1) return null;
  const d: V3 = [p[0] - lens.oog[0], p[1] - lens.oog[1], p[2] - lens.oog[2]];
  const diepte = dot(d, lens.vooruit);
  if (diepte <= 0) return null;
  const s = FOCUS / diepte;
  return [BREED / 2 + dot(d, lens.rechts) * s, lens.middenY - dot(d, lens.op) * s];
};

/** Schermhoogte van de aardhorizon, midden in beeld. */
export const horizon = (lens: Lens): number => {
  const afstand = Math.hypot(...lens.oog);
  const kijkhoek = Math.acos(Math.min(1, -dot(lens.oog, lens.vooruit) / afstand));
  return lens.middenY - Math.tan(Math.asin(1 / afstand) - kijkhoek) * FOCUS;
};
