import {interpolate} from 'remotion';
import type {Plan} from '../../plan.ts';
import {beweging, raster} from './tokens.ts';

/**
 * Verdeelt het scherm. Er is één hoofdbeeld tegelijk in de onderste helft: een foto, een clip, een getal of een grafiek.
 * Het vorige is weg voordat het volgende komt. Een artikel krijgt een eigen plek, het hoofdbeeld maakt daar ruimte voor.
 */
type Venster = Plan['scenes'][number]['vensters'][number];
type Kaartje = Plan['scenes'][number]['kaartjes'][number];
export type Opzet = 'standaard' | 'groot' | 'staand' | 'plek' | 'breed';
export type Vak = {left: number; top: number; width: number; height: number};
export type Hoofd = {van: number; tot: number; smal: [number, number][]} & ({soort: 'venster'; venster: Venster; opzet: Opzet; plek?: [number, number]} | {soort: 'kaartje'; kaartje: Kaartje});
export type Bericht = {van: number; tot: number; kaart: Extract<Kaartje['kaart'], {soort: 'headline'}>; /** Er staat een hoofdbeeld boven. */ onder: boolean};
export type Regie = {hoofd: Hoofd[]; artikelen: Bericht[]; /** Wanneer de onderste helft een effen vlak is, voor tekst en getallen. */ vlak: [number, number][]};

const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const NAAD = raster.naad;
/** Hoogte van het hoofdbeeld als er een artikel onder staat. */
const SMAL = 400;
const VAKKEN: Record<Opzet | 'kaartje', Vak> = {
  standaard: {left: raster.links, top: raster.boven, width: raster.breed, height: 536},
  groot: {left: 40, top: raster.boven, width: 1000, height: 560},
  staand: {left: raster.links, top: raster.boven, width: 470, height: 640},
  plek: {left: raster.links, top: raster.boven + 14, width: raster.breed, height: 520},
  breed: {left: 0, top: NAAD, width: 1080, height: 1920 - NAAD},
  kaartje: {left: raster.links, top: NAAD + 78, width: raster.tekstbreed, height: 520},
};

/** Kiest de indeling op het beeld zelf: vorm, aard en hoe lang het staat. */
export const kiesOpzet = (v: {breedte: number; hoogte: number; label?: string; duur: number; artikel: boolean; plek: boolean}): Opzet => {
  if (v.breedte / v.hoogte < 0.9) return 'staand';
  if (v.artikel) return v.plek ? 'plek' : 'standaard';
  // Echt beeld van de gebeurtenis dat even blijft staan krijgt de hele onderste helft. Archiefbeeld nooit.
  if (!v.label && v.duur >= 75) return 'breed';
  if (v.plek) return 'plek';
  return v.duur >= 60 ? 'groot' : 'standaard';
};

export const maakRegie = (plan: Plan): Regie => {
  const laatste = plan.volgVan;
  const koppen = plan.scenes.flatMap((s) => s.kaartjes.flatMap((k) => (k.kaart.soort === 'headline' ? [{van: k.van, tot: Math.min(k.tot, laatste), kaart: k.kaart}] : [])));
  const rij = plan.scenes.flatMap((s) => [
    ...s.vensters.map((v) => ({van: v.van, tot: v.tot, soort: 'venster' as const, venster: v, steden: s.markeringen.filter((m) => m.klein && v.titel.includes(m.naam) && m.van < v.tot - 20 && m.tot > v.van + 20)})),
    ...s.kaartjes.filter((k) => k.kaart.soort !== 'headline').map((k) => ({van: k.van, tot: k.tot, soort: 'kaartje' as const, kaartje: k})),
  ]).sort((a, b) => a.van - b.van);
  const hoofd = rij.map((h, i): Hoofd => {
    const tot = Math.min(h.tot, rij[i + 1]?.van ?? laatste, laatste);
    const smal = koppen.filter((k) => k.van < tot - 12 && k.tot > h.van + 12).map((k): [number, number] => [k.van <= h.van + 10 ? h.van - 30 : k.van, k.tot >= tot - 10 ? tot + 30 : k.tot]);
    if (h.soort === 'kaartje') return {van: h.van, tot, smal, soort: 'kaartje', kaartje: h.kaartje};
    const plek = h.steden[0]?.plaats;
    return {van: h.van, tot, smal, soort: 'venster', venster: h.venster, plek, opzet: kiesOpzet({breedte: h.venster.bron.breedte, hoogte: h.venster.bron.hoogte, label: h.venster.label, duur: tot - h.van, artikel: smal.length > 0, plek: !!plek})};
  }).filter((h) => h.tot > h.van);
  const artikelen = koppen.map((k): Bericht => {
    const erbij = hoofd.find((h) => h.smal.some(([a, b]) => k.van < b && k.tot > a) && k.van < h.tot - 12 && k.tot > h.van + 12);
    // Begint het artikel terwijl het vorige beeld nog net weggaat, dan wacht het daarop.
    const vorige = hoofd.find((h) => h !== erbij && h.van < k.van && h.tot > k.van);
    return {...k, van: vorige ? Math.max(k.van, Math.min(k.tot - 20, vorige.tot)) : k.van, onder: !!erbij};
  });
  const vlak: [number, number][] = [];
  for (const [a, b] of [...hoofd.filter((h) => h.soort === 'kaartje'), ...artikelen].map((h): [number, number] => [h.van, h.tot]).sort((p, q) => p[0] - q[0])) {
    const vorig = vlak.at(-1);
    if (vorig && a - vorig[1] < 20) vorig[1] = Math.max(vorig[1], b);
    else vlak.push([a, b]);
  }
  // Volgt een vlak op beeld over de volle breedte, dan ligt het er al onder. Zo flitst de kaart er niet tussendoor.
  for (const v of vlak) if (hoofd.some((h) => h.soort === 'venster' && h.opzet === 'breed' && Math.abs(h.tot - v[0]) <= 3)) v[0] -= 18;
  return {hoofd, artikelen, vlak};
};

/** Hoe ver het hoofdbeeld op dit moment is ingekort om een artikel ruimte te geven, van 0 tot 1. */
export const smalheid = (h: Hoofd, f: number) => Math.max(0, ...h.smal.map(([a, b]) => interpolate(f, [a - 4, a + 7], [0, 1], {...vast, easing: beweging.wissel}) * interpolate(f, [b, b + 9], [1, 0], {...vast, easing: beweging.wissel})));
export const vakVan = (h: Hoofd, f: number): Vak => {
  const v = VAKKEN[h.soort === 'venster' ? h.opzet : 'kaartje'];
  const s = smalheid(h, f);
  const smal = h.soort === 'venster' ? {left: 0, top: NAAD, width: 1080, height: SMAL} : {left: raster.links, top: NAAD + 66, width: raster.tekstbreed, height: SMAL - 86};
  const mix = (k: keyof Vak) => v[k] + (smal[k] - v[k]) * s;
  return {left: mix('left'), top: mix('top'), width: mix('width'), height: mix('height')};
};
export const ONDER_ARTIKEL = NAAD + SMAL + 26;

/** Komt snel en strak op en is weg op het afgesproken frame. */
export const inUit = (f: number, van: number, tot: number, duur: number = beweging.venster) => {
  const p = interpolate(f, [van, van + duur], [0, 1], {...vast, easing: beweging.in});
  const weg = interpolate(f, [tot - beweging.uit, tot], [0, 1], {...vast, easing: beweging.wissel});
  return {p, weg, op: Math.min(1, p * 1.6) * (1 - weg), y: (1 - p) * beweging.weg - weg * 10, schaal: 0.975 + 0.025 * p};
};
