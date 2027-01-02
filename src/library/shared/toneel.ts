import * as THREE from 'three';
import {PALET} from '../materials/palet.ts';
import {zetCamera, type Stand} from './b3/camera.ts';
import type {Toneel} from './b3/drie.tsx';
import {doek, plaat, wolk} from './b3/gereedschap.ts';
import {daglicht, omgeving, schaduwvloer, tekenaar, type Achtergrond} from './b3/licht.ts';

/** Een rond wateroppervlak dat aan de rand in de achtergrond overgaat. `zet(t)` laat de rimpeling langzaam schuiven. */
export const water = (straal: number, {kleur = '#82ABC6', golf = 60, dekking = 1, rand = 0.45} = {}) => {
  const n = 512, h = (x: number, y: number) => { const t = (a: number, b: number) => wolk(a / 42, b / 30, 4, 11); const [u, v] = [x / n, y / n]; return (t(x, y) * (1 - u) + t(x - n, y) * u) * (1 - v) + (t(x, y - n) * (1 - u) + t(x - n, y - n) * u) * v; };
  const reliëf = plaat(doek(n, n, (d) => { for (let i = 0; i < n * n; i++) { const [x, y] = [i % n, (i / n) | 0], s = 9, dx = (h(x + 1, y) - h(x, y)) * s, dy = (h(x, y + 1) - h(x, y)) * s, l = Math.hypot(dx, dy, 1); d.set([128 - (dx / l) * 127, 128 - (dy / l) * 127, 128 + (1 / l) * 127, 255], i * 4); } }), false, [(2 * straal) / golf / 4, (2 * straal) / golf / 4]);
  reliëf.anisotropy = 8;
  const g = new THREE.CircleGeometry(straal, 96).rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({color: kleur, roughness: 0.42, metalness: 0.05, normalMap: reliëf, normalScale: new THREE.Vector2(0.55, 0.55), transparent: true, opacity: dekking});
  // De rand lost op in de kleur van de studio.
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 plek;').replace('#include <begin_vertex>', '#include <begin_vertex>\nplek = position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 plek;').replace('#include <opaque_fragment>', `diffuseColor.a *= 1. - smoothstep(${rand.toFixed(3)}, 1., length(plek) / ${straal.toFixed(2)});\n#include <opaque_fragment>`); };
  const vlak = new THREE.Mesh(g, m); vlak.receiveShadow = true;
  return {vlak, zet: (t: number) => { reliëf.offset.set(t * 0.004, t * 0.0025); }};
};
/** Een uitgesneden blok zee met bodem, als een maquette. Het wateroppervlak ligt op nul, de bodem op `-diepte`. */
export const zeeblok = (diepte: number, [lang, breed]: [number, number] = [150, 118], bodemdik = 22) => {
  const g = new THREE.Group(), glas = (opacity: number) => new THREE.MeshStandardMaterial({color: '#7DB3D6', roughness: 0.5, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide});
  const top = new THREE.Mesh(new THREE.PlaneGeometry(lang, breed).rotateX(-Math.PI / 2), glas(0.5)); top.renderOrder = 4;
  const zijden = new THREE.Mesh(new THREE.BoxGeometry(lang, diepte, breed).translate(0, -diepte / 2, 0), [0.26, 0.26, 0, 0, 0.26, 0.26].map((o) => glas(o))); zijden.renderOrder = 3;
  const laag = (y: number, h: number, kleur: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(lang, h, breed).translate(0, y - h / 2, 0), new THREE.MeshStandardMaterial({color: kleur, roughness: 0.95})); m.receiveShadow = true; return m; };
  g.add(laag(-diepte, bodemdik * 0.32, '#DDCFB4'), laag(-diepte - bodemdik * 0.32, bodemdik * 0.68, '#C3B598'), zijden, top);
  return g;
};
/** Kielzog en boeggolf van een varend schip, als lichte banen op het water. De boeg ligt op x = lengte / 2. */
export const zog = (lengte: number, breedte: number, {staart = 1.1, val = 8} = {}) => {
  const n = 60, p: number[] = [], kl: number[] = [], ix: number[] = [], ach = -lengte / 2;
  const baan = (f: (u: number) => [number, number, number, number]) => { const b = p.length / 3; for (let i = 0; i <= n; i++) { const [x, z0, z1, a] = f(i / n); p.push(x, 0, z0, x, 0, (z0 + z1) / 2, x, 0, z1); kl.push(1, 1, 1, 0, 1, 1, 1, a, 1, 1, 1, 0); if (i) for (const k of [0, 1]) { const q = b + i * 3 + k; ix.push(q - 3, q, q + 1, q - 3, q + 1, q - 2); } } };
  // De boeggolf ligt tegen de romp aan en loopt er langzaam van weg.
  for (const z of [-1, 1]) baan((u) => { const d = u * lengte * 1.2, w = z * (breedte * 0.515 * (1 - Math.exp(-d / 17)) ** 0.8 + d * 0.085); return [lengte / 2 - val - d, w - z * 0.6, w + z * (1.5 + 9 * u ** 0.8), 0.66 * (1 - u) ** 1.4]; });
  baan((u) => { const w = breedte * (0.36 + 0.3 * u); return [ach + 6 - u * lengte * staart, -w, w, 0.5 * (1 - u) ** 1.5]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(kl, 4)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide})); m.position.y = 0.25; m.renderOrder = 2;
  return m;
};

/**
 * Een lichte studio in stijl B3 voor voorwerpen op ware grootte. `schaal` is ruwweg de halve breedte van wat er te zien is, in meters:
 * daar volgen de scherpte van de schaduw en de contactschaduwen uit.
 */
export const studio = (r: THREE.WebGLRenderer, breed: number, hoog: number, {schaal, vloer = true, grond, contact = 0.9, kaartmaat = 2048}: {schaal: number; vloer?: boolean; grond?: Achtergrond; contact?: number; /** Breedte van de schaduwkaart. Die kost op een machine zonder grafische kaart de meeste tijd: 4096 is meer dan twee keer zo traag als 2048 en op een telefoon niet te onderscheiden. */ kaartmaat?: number}) => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, breed / hoog, schaal / 60, schaal * 60);
  scene.environment = omgeving(r, 0.9); scene.environmentIntensity = 0.62;
  const licht = daglicht(scene, {maat: kaartmaat, zacht: (5 * kaartmaat) / 4096, richting: [-0.5, 0.9, 0.62]});
  licht.zon.shadow.normalBias = schaal / 600; licht.zon.shadow.bias = -0.0004;
  if (vloer) { const v = schaduwvloer(schaal * 30, 0.2); scene.add(v); }
  const t = tekenaar(r, scene, camera, breed, hoog, {straal: schaal * 0.035, sterkte: contact, max: schaal * 14, grond: grond ?? {boven: PALET.studio, onder: PALET.studio}});
  /** `wijd` is de halve breedte van wat scherp moet zijn. Schaduw, contactschaduw en dieptebereik lopen mee, van een wiel tot een schip. */
  const zetStand = (s: Stand, wijd = schaal) => {
    const d = Math.hypot(s.van[0] - s.naar[0], s.van[1] - s.naar[1], s.van[2] - s.naar[2]);
    camera.near = Math.max(0.1, d * 0.12); camera.far = Math.max(d * 14, 2500); zetCamera(camera, s);
    licht.volg(s.naar, wijd * 1.5, Math.max(wijd * 9, 340)); licht.zon.shadow.normalBias = wijd / 600; t.straal(wijd * 0.035);
  };
  return {scene, camera, licht, zetStand, ...t, toneel: (zet: (t: number) => void): Toneel => ({scene, camera, zet, teken: t.teken})};
};
/** Een camerastand rond een punt: `draai` in graden om het voorwerp heen (0 is van voren), `op` in graden omhoog. */
export const rond = (naar: [number, number, number], afstand: number, draai: number, op: number, hoek = 24): Stand => {
  const [a, b] = [(draai * Math.PI) / 180, (op * Math.PI) / 180];
  return {t: 0, naar, hoek, van: [naar[0] + Math.cos(a) * Math.cos(b) * afstand, naar[1] + Math.sin(b) * afstand, naar[2] + Math.sin(a) * Math.cos(b) * afstand]};
};
