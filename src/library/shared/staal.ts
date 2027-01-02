import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {vorm} from './b3/gereedschap.ts';
import type {Punt} from './model.ts';

/** Staalwerk in grote aantallen: balken, relingen, trappen en ramen. Alles komt in één geometrie per aanroep. */
const EEN = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
/** Een balk als [van, naar, breedte, hoogte]. De hoogte is gelijk aan de breedte als je hem weglaat. */
export type Balk = [Punt, Punt, number, number?];
export const balken = (rij: Balk[], m: THREE.Material) => {
  const pos = new Float32Array(rij.length * 108), nor = new Float32Array(rij.length * 108);
  let i = 0;
  const as = new THREE.Vector3(), zij = new THREE.Vector3(), op = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const zet = (p: THREE.Vector3) => { p.toArray(pos, i); n.toArray(nor, i); i += 3; };
  for (const [p, q, br, ho = br] of rij) {
    a.set(...p); b.set(...q); as.copy(b).sub(a).normalize();
    zij.set(0, 1, 0).cross(as); if (zij.lengthSq() < 1e-4) zij.set(0, 0, 1); zij.normalize(); op.copy(as).cross(zij).normalize();
    const h = (e: THREE.Vector3, k: number) => e.clone().addScaledVector(zij, (EEN[k % 4][0] * br) / 2).addScaledVector(op, (EEN[k % 4][1] * ho) / 2);
    for (let k = 0; k < 4; k++) { n.copy([op, zij, op, zij][k]).multiplyScalar(k === 0 || k === 3 ? -1 : 1); const [c, d, e, f] = [h(a, k), h(a, k + 1), h(b, k + 1), h(b, k)]; for (const v of [c, d, e, c, e, f]) zet(v); }
    n.copy(as).negate(); for (const k of [0, 2, 1, 0, 3, 2]) zet(h(a, k));
    n.copy(as); for (const k of [0, 1, 2, 0, 2, 3]) zet(h(b, k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(rij.length * 72), 2));
  return vorm(g, m);
};
/** Een scherp blok als balk, voor details waar een afgeronde doos te zwaar voor is. `p` is het midden van de onderkant. */
export const blok = ([x, y, z]: Punt, l: number, h: number, b: number): Balk => [[x - l / 2, y + h / 2, z], [x + l / 2, y + h / 2, z], b, h];
/** Een reling langs een lijn: staanders met twee of drie regels. */
export const reling = (lijn: Punt[], {hoogte = 1.15, stap = 2.4, dik = 0.07, regels = 2, dicht = false} = {}): Balk[] => {
  const uit: Balk[] = [], p = dicht ? [...lijn, lijn[0]] : lijn;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / stap));
    for (let r = 1; r <= regels; r++) { const h = (hoogte * r) / regels; uit.push([[a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], dik]); }
    for (let k = i === 1 ? 0 : 1; k <= n; k++) { const q = a.map((v, j) => v + ((b[j] - v) * k) / n) as Punt; uit.push([q, [q[0], q[1] + hoogte, q[2]], dik]); }
  }
  return uit;
};
/** Een vakwerk tussen twee evenwijdige lijnen: schuine staven die heen en weer lopen. */
export const schoren = (a: [Punt, Punt], b: [Punt, Punt], n: number, dik: number, kruis = false): Balk[] => {
  const op = ([p, q]: [Punt, Punt], u: number) => p.map((v, i) => v + (q[i] - v) * u) as Punt;
  return Array.from({length: n}, (_, i) => i).flatMap((i): Balk[] => { const [u, w] = [i / n, (i + 1) / n]; const s: Balk[] = [i % 2 ? [op(b, u), op(a, w), dik] : [op(a, u), op(b, w), dik]]; if (kruis) s.push(i % 2 ? [op(a, u), op(b, w), dik] : [op(b, u), op(a, w), dik]); return s; });
};
/** Een trap van a naar b, met bomen, treden en leuningen. */
export const trap = (a: Punt, b: Punt, breed = 0.9): Balk[] => {
  const d = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]).normalize(), z: [number, number] = [-d.z * breed / 2, d.x * breed / 2], uit: Balk[] = [];
  for (const s of [-1, 1]) { const [p, q] = [a, b].map((v): Punt => [v[0] + z[0] * s, v[1], v[2] + z[1] * s]); uit.push([p, q, 0.08, 0.26], [[p[0], p[1] + 1, p[2]], [q[0], q[1] + 1, q[2]], 0.06]); for (const u of [0.05, 0.35, 0.65, 0.95]) { const m = p.map((v, i) => v + (q[i] - v) * u) as Punt; uit.push([m, [m[0], m[1] + 1, m[2]], 0.05]); } }
  const n = Math.max(3, Math.round(Math.abs(b[1] - a[1]) / 0.45));
  for (let i = 0; i <= n; i++) { const m = a.map((v, k) => v + ((b[k] - v) * i) / n) as Punt; uit.push([[m[0] - z[0], m[1], m[2] - z[1]], [m[0] + z[0], m[1], m[2] + z[1]], 0.28, 0.05]); }
  return uit;
};
/** Ramen op een wand: van [x, y, z] uit, `n` stuks met een vaste tussenafstand. `as` is de richting langs de wand. */
export const ramen = ([x, y, z]: Punt, as: 'x' | 'z', lang: number, n: number, br = 0.9, ho = 0.9, dik = 0.08): Balk[] => Array.from({length: n}, (_, i): Balk => {
  const u = n === 1 ? 0 : -lang / 2 + (lang * i) / (n - 1);
  return as === 'x' ? [[x + u - br / 2, y, z], [x + u + br / 2, y, z], dik, ho] : [[x, y, z + u - br / 2], [x, y, z + u + br / 2], dik, ho];
});
/** Veel gelijke buizen of schijven in één keer: [midden, straal, lengte, as]. */
export const rollen = (rij: [Punt, number, number, ('x' | 'y' | 'z')?, number?][], m: THREE.Material, n = 16) => vorm(mergeGeometries(rij.map(([p, r, l, as = 'y', r2 = r]) => { const g = new THREE.CylinderGeometry(r2, r, l, n); if (as === 'x') g.rotateZ(-Math.PI / 2); if (as === 'z') g.rotateX(Math.PI / 2); return g.translate(...p); }))!, m);
/** Ronde buizen tussen twee punten, in één geometrie. */
export const pijpen = (rij: [Punt, Punt, number][], m: THREE.Material, n = 10) => {
  const op = new THREE.Vector3(0, 1, 0);
  return vorm(mergeGeometries(rij.map(([a, b, r]) => { const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)], d = q.clone().sub(p); return new THREE.CylinderGeometry(r, r, d.length(), n).applyMatrix4(new THREE.Matrix4().compose(p.add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(op, d.normalize()), new THREE.Vector3(1, 1, 1))); }))!, m);
};
/** Een platte figuur op een dek, als losse ringen en vlakken: de markering van een helikopterdek. */
export const helimerk = ([x, y, z]: Punt, straal: number, m: THREE.Material, draai = 0) => {
  const g = new THREE.Group(), vlak = (q: THREE.BufferGeometry) => { const o = vorm(q.rotateX(-Math.PI / 2), m); o.castShadow = false; return o; };
  const r = (b: number, h: number, dx: number) => vlak(new THREE.PlaneGeometry(b, h).translate(dx, 0, 0));
  g.add(vlak(new THREE.RingGeometry(straal * 0.86, straal, 48)), r(straal * 0.14, straal * 0.86, -straal * 0.27), r(straal * 0.14, straal * 0.86, straal * 0.27), r(straal * 0.5, straal * 0.14, 0));
  g.position.set(x, y, z); g.rotation.y = draai;
  return g;
};
