import {useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {maakModel, type ModelId, type Opties, type Toestand} from '../drie.ts';
import type {Stand} from './b3/camera.ts';
import {Drie, type Bouwer} from './b3/drie.tsx';
import {schaduwvloer, type Achtergrond} from './b3/licht.ts';
import type {Model, Nadruk3d} from './model.ts';
import {rond, studio, water, zeeblok, zog} from './toneel.ts';

/** Hoe de camera kijkt, in graden om het voorwerp heen. Zonder `kader` past het hele voorwerp precies in beeld. */
export type Kijk = {/** 0 is recht van voren, 90 is van rechts. */ draai: number; /** Graden omhoog. */ op: number; /** Waar de camera naar kijkt, in meters. */ naar?: [number, number, number]; /** Breedte van het beeld op dat punt, in meters. */ kader?: number; hoek?: number; /** Ruimte om het voorwerp heen, 1 is krap. */ ruimte?: number};
export type Voorwerp3dProps<I extends ModelId = ModelId> = {
  id: I; kijk: Kijk; opties?: Opties<I>; toestand?: Toestand<I>; nadruk?: Nadruk3d | null; verberg?: string[];
  /** Waar het staat. Zonder waarde kiest het voorwerp zelf: een schip op zee, een kraan op de vloer. */
  grond?: 'zee' | 'vloer' | 'geen' | 'zeeblok'; /** Diepte van het uitgesneden blok zee bij `grond="zeeblok"`, in meters. */ diepte?: number;
  /** Kielzog van een varend schip, van 0 tot 1. */ vaart?: number;
  achtergrond?: Achtergrond; breed?: number; hoog?: number;
  /** Naam van het doek. Alleen nodig als er twee voorwerpen tegelijk in beeld zijn. */ doek?: string;
};
const THUIS: Record<ModelId, {grond: 'zee' | 'vloer'; hoogte: number; midden: number; val?: number}> = {
  'oil-tanker': {grond: 'zee', hoogte: 0, midden: 16, val: 4}, 'container-ship': {grond: 'zee', hoogte: 0, midden: 22, val: 8}, container: {grond: 'vloer', hoogte: 0, midden: 1.3},
  'passenger-aircraft': {grond: 'vloer', hoogte: 3.75, midden: 4.4}, 'offshore-platform': {grond: 'zee', hoogte: 0, midden: 40}, 'harbour-crane': {grond: 'vloer', hoogte: 0, midden: 42},
};
/** De afstand waarop een doos van deze maten precies in beeld past. */
const passend = (m: Model['maat'], naar: number[], y0: number, k: Kijk, verhouding: number) => {
  const s = rond([0, 0, 0], 1, k.draai, k.op), z = new THREE.Vector3(...s.van), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), tv = Math.tan(((k.hoek ?? 24) * Math.PI) / 360), th = tv * verhouding;
  let d = 0; for (const a of [-0.5, 0.5]) for (const b of [0, 1]) for (const c of [-0.5, 0.5]) { const p = new THREE.Vector3(a * m.lengte - naar[0], y0 + b * m.hoogte - naar[1], c * m.breedte - naar[2]); d = Math.max(d, p.dot(z) + Math.max(Math.abs(p.dot(x)) / th, Math.abs(p.dot(y)) / tv)); }
  return d * (k.ruimte ?? 1.08);
};
export type Zaal = {bouw: Bouwer; nu: Voorwerp3dProps};
const zalen = new Map<string, Zaal>();
/** Eén studio waarin elk voorwerp kan staan. `nu` zegt wat er bij het volgende beeld te zien is. */
export const maakZaal = (): Zaal => {
  const zaal = {nu: null as unknown as Voorwerp3dProps} as Zaal;
  zaal.bouw = (r, b, h) => {
    const s = studio(r, b, h, {schaal: 190, vloer: false}), zee = water(1500), vloer = schaduwvloer(3000, 0.2), modellen = new Map<string, Model<never>>(), zoggen = new Map<string, THREE.Mesh>(), blokken = new Map<number, THREE.Group>();
    s.scene.add(zee.vlak, vloer);
    return s.toneel((t) => {
      const q = zaal.nu, thuis = THUIS[q.id], sleutel = `${q.id}|${JSON.stringify(q.opties ?? {})}`;
      let m = modellen.get(sleutel);
      if (!m) { m = maakModel(q.id, q.opties) as unknown as Model<never>; const houder = new THREE.Group(); houder.add(m.groep); houder.position.y = thuis.hoogte; s.scene.add(houder); modellen.set(sleutel, m); }
      for (const [k, v] of modellen) v.groep.visible = k === sleutel;
      m.zet(q.toestand as never); m.nadruk(q.nadruk); m.verberg(q.verberg ?? []);
      const grond = q.grond ?? thuis.grond; zee.vlak.visible = grond === 'zee'; vloer.visible = grond === 'vloer'; zee.zet(t);
      const diep = grond === 'zeeblok' ? (q.diepte ?? 75) : 0; if (diep && !blokken.has(diep)) { const z = zeeblok(diep); s.scene.add(z); blokken.set(diep, z); }
      for (const [d, z] of blokken) z.visible = d === diep;
      if (q.vaart && !zoggen.has(q.id)) { const z = zog(m.maat.lengte, m.maat.breedte, {val: thuis.val}); s.scene.add(z); zoggen.set(q.id, z); }
      for (const [k, z] of zoggen) { z.visible = k === q.id && !!q.vaart; (z.material as THREE.Material).opacity = q.vaart ?? 0; }
      const k = q.kijk, naar = k.naar ?? [0, thuis.midden, 0], tan = Math.tan(((k.hoek ?? 24) * Math.PI) / 360) * (b / h);
      const d = k.kader ? k.kader / 2 / tan : passend(m.maat, naar, 0, k, b / h);
      s.grond(q.achtergrond ?? {boven: '#F7F8F9', onder: '#F7F8F9'});
      s.zetStand(rond(naar, d, k.draai, k.op, k.hoek) as Stand, Math.max(d * tan * 0.95, Math.min(m.maat.lengte * 0.52, d * tan * 2)));
    });
  };
  return zaal;
};
/** Eén voorwerp in de lichte studio van B3. Alles volgt uit het framenummer en de eigenschappen. */
export const Voorwerp3d = <I extends ModelId>(p: Voorwerp3dProps<I>) => {
  const v = useVideoConfig(), t = useCurrentFrame() / v.fps, {breed = v.width, hoog = v.height, doek = ''} = p, sleutel = `${breed}x${hoog}|${doek}`;
  let z = zalen.get(sleutel); if (!z) zalen.set(sleutel, (z = maakZaal()));
  z.nu = p as unknown as Voorwerp3dProps;
  return <Drie bouw={z.bouw} t={t} breed={breed} hoog={hoog} />;
};
