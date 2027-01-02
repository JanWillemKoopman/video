// Overgenomen van claude/explainer-1-0, commit 7b9abd4, src/atelier/camera.ts. Zie docs/library/integration.md: na het samenvoegen van die branch wijst dit bestand terug naar het origineel.
import * as THREE from 'three';
import {loop, meng} from './gereedschap.ts';

/** Een camerastand op een tijdstip. Tussen twee standen beweegt de camera met een zachte aanloop en uitloop, of gelijkmatig met `lijn`. */
export type Stand = {t: number; van: [number, number, number]; naar: [number, number, number]; hoek: number; lijn?: boolean};
export const opTijd = (standen: Stand[], t: number): Stand => {
  let i = 0; while (i < standen.length - 2 && t >= standen[i + 1].t) i++;
  const [a, b] = [standen[i], standen[i + 1]]; const u = b.lijn ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : loop(t, a.t, b.t);
  const m = (p: number[], q: number[]) => p.map((x, k) => meng(x, q[k], u)) as [number, number, number];
  return {t, van: m(a.van, b.van), naar: m(a.naar, b.naar), hoek: meng(a.hoek, b.hoek, u)};
};
export const zetCamera = (c: THREE.PerspectiveCamera, s: Stand) => { c.position.set(...s.van); c.lookAt(...s.naar); c.fov = s.hoek; c.updateProjectionMatrix(); c.updateMatrixWorld(); return c; };
/** Waar een punt uit de wereld op het scherm staat, in pixels. Voor teksten die aan de scène vastzitten. */
export const opScherm = (s: Stand, p: [number, number, number], breed = 1080, hoog = 1920) => {
  const c = zetCamera(new THREE.PerspectiveCamera(s.hoek, breed / hoog, 0.1, 2000), s); const v = new THREE.Vector3(...p).project(c);
  return {x: (v.x * 0.5 + 0.5) * breed, y: (0.5 - v.y * 0.5) * hoog, voor: v.z < 1};
};
