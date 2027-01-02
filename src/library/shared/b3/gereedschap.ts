// Overgenomen van claude/explainer-1-0, commit 7b9abd4, src/atelier/gereedschap.ts. Zie docs/library/integration.md: na het samenvoegen van die branch wijst dit bestand terug naar het origineel.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Vaste toevalsgetallen, zodat elke render hetzelfde beeld geeft. */
export const toeval = (zaad: number) => () => {
  zaad = (zaad + 0x6d2b79f5) | 0;
  let t = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hak = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const zacht = (t: number) => t * t * (3 - 2 * t);
/** Vloeiende ruis tussen 0 en 1. */
export const ruis = (x: number, y: number, laag = 0) => {
  const [i, j] = [Math.floor(x), Math.floor(y)]; const [u, v] = [zacht(x - i), zacht(y - j)];
  const a = hak(i, j, laag), b = hak(i + 1, j, laag), c = hak(i, j + 1, laag), d = hak(i + 1, j + 1, laag);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const wolk = (x: number, y: number, n = 4, laag = 0) => { let s = 0, k = 0.5, m = 0; for (let i = 0; i < n; i++) { s += k * ruis(x, y, laag + i * 17); m += k; x *= 2.03; y *= 2.03; k *= 0.5; } return s / m; };
export const klem = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const meng = (a: number, b: number, u: number) => a + (b - a) * u;
/** Van 0 naar 1 tussen twee tijden, met zachte aanloop en uitloop. */
export const loop = (t: number, van: number, tot: number, e: (x: number) => number = (x) => x * x * x * (x * (x * 6 - 15) + 10)) => e(klem((t - van) / (tot - van)));
export const uit3 = (x: number) => 1 - (1 - x) ** 3;

export const doek = (b: number, h: number, teken: (d: Uint8ClampedArray, b: number, h: number) => void) => {
  const c = document.createElement('canvas'); c.width = b; c.height = h;
  const g = c.getContext('2d')!; const beeld = g.createImageData(b, h); teken(beeld.data, b, h); g.putImageData(beeld, 0, 0);
  return c;
};
export const plaat = (c: HTMLCanvasElement, kleur = true, herhaal?: [number, number]) => {
  const t = new THREE.CanvasTexture(c);
  if (kleur) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (herhaal) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...herhaal); }
  return t;
};
/** Grijze slijtage voor ruwheid en reliëf van geverfd staal. */
export const slijtage = (zaad = 3, n = 256) => doek(n, n, (d) => {
  for (let i = 0; i < n * n; i++) { const [x, y] = [i % n, (i / n) | 0]; const v = 150 + 90 * (wolk(x / 40, y / 40, 4, zaad) - 0.5) + 40 * (ruis(x / 3, y / 60, zaad + 5) - 0.5); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
});

type V = [number, number, number];
export const zetop = <T extends THREE.Object3D>(o: T, [x, y, z]: V): T => { o.position.set(x, y, z); return o; };
export const vorm = (g: THREE.BufferGeometry, m: THREE.Material, p: V = [0, 0, 0]) => { const o = zetop(new THREE.Mesh(g, m), p); o.castShadow = o.receiveShadow = true; return o; };
export const doos = (b: number, h: number, d: number, m: THREE.Material, p: V, rand = 0.03) => vorm(new RoundedBoxGeometry(b, h, d, 2, Math.min(rand, b / 2.1, h / 2.1, d / 2.1)), m, p);
export const rol = (r: number, l: number, m: THREE.Material, p: V, as: 'x' | 'y' | 'z' = 'y', r2 = r, n = 32) => { const o = vorm(new THREE.CylinderGeometry(r2, r, l, n), m, p); if (as === 'x') o.rotation.z = Math.PI / 2; if (as === 'z') o.rotation.x = Math.PI / 2; return o; };
const OMHOOG = new THREE.Vector3(0, 1, 0);
/** Zet een staaf die langs y staat tussen twee punten. */
export const richt = (o: THREE.Object3D, a: V, b: V) => { const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)]; o.position.copy(p).add(q).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(OMHOOG, q.sub(p).normalize()); return o; };
const ver = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const staaf = (a: V, b: V, r: number, m: THREE.Material, n = 12) => richt(vorm(new THREE.CylinderGeometry(r, r, ver(a, b), n), m), a, b);
/** Een stalen H-profiel tussen twee punten, met echte flenzen. */
export const profiel = (b: number, h: number, l: number, m: THREE.Material, dik = 0.05) => {
  const s = new THREE.Shape(); const [x, y] = [b / 2, h / 2];
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, -y + dik); s.lineTo(dik / 2, -y + dik); s.lineTo(dik / 2, y - dik); s.lineTo(x, y - dik); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, y - dik); s.lineTo(-dik / 2, y - dik); s.lineTo(-dik / 2, -y + dik); s.lineTo(-x, -y + dik);
  const g = new THREE.ExtrudeGeometry(s, {depth: l, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1}); g.translate(0, 0, -l / 2); g.rotateX(-Math.PI / 2);
  return vorm(g, m);
};
export const ligger = (a: V, b: V, br: number, h: number, m: THREE.Material) => richt(profiel(br, h, ver(a, b), m), a, b);
export const buis = (punten: V[], r: number, m: THREE.Material, n = 60) => {
  // Rechte stukken met een ronde bocht, zoals een echte leiding.
  const pad = new THREE.CurvePath<THREE.Vector3>(); const p = punten.map((q) => new THREE.Vector3(...q)); let nu = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const bocht = Math.min(r * 3, p[i].distanceTo(p[i - 1]) / 2, p[i].distanceTo(p[i + 1]) / 2);
    const a = p[i].clone().add(p[i - 1].clone().sub(p[i]).setLength(bocht)); const b = p[i].clone().add(p[i + 1].clone().sub(p[i]).setLength(bocht));
    pad.add(new THREE.LineCurve3(nu, a)); pad.add(new THREE.QuadraticBezierCurve3(a, p[i], b)); nu = b;
  }
  pad.add(new THREE.LineCurve3(nu, p[p.length - 1]));
  return vorm(new THREE.TubeGeometry(pad as unknown as THREE.Curve<THREE.Vector3>, n * punten.length, r, 16), m);
};
export const plat = (s: THREE.Shape, dik: number, m: THREE.Material, schuin = 0.02) => { const g = new THREE.ExtrudeGeometry(s, {depth: dik - 2 * schuin, bevelEnabled: schuin > 0, bevelSize: schuin, bevelThickness: schuin, bevelSegments: 2, curveSegments: 24}); g.translate(0, 0, -dik / 2 + schuin); return vorm(g, m); };

/** Voegt alle vaste delen met hetzelfde materiaal samen. Dat scheelt honderden tekenopdrachten. Groepen met `los` blijven apart. */
export const bundel = (g: THREE.Object3D) => {
  g.updateMatrixWorld(true); const terug = g.matrixWorld.clone().invert(); const per = new Map<THREE.Material, THREE.BufferGeometry[]>(); const weg: THREE.Mesh[] = [];
  const ga = (o: THREE.Object3D) => { for (const k of o.children) { if (k.userData.los) continue; if (k instanceof THREE.Mesh && !(k instanceof THREE.InstancedMesh)) {
    let q = (k.geometry as THREE.BufferGeometry).clone(); if (q.index) q = q.toNonIndexed(); q.applyMatrix4(terug.clone().multiply(k.matrixWorld));
    for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a);
    const m = k.material as THREE.Material; per.set(m, [...(per.get(m) ?? []), q]); weg.push(k); } ga(k); } };
  ga(g); weg.forEach((o) => o.removeFromParent());
  for (const [m, q] of per) g.add(vorm(mergeGeometries(q)!, m));
  return g;
};
/** Een vat met randen en ribben, 1,3 meter hoog en 0,86 meter breed, met de voet op nul. */
export const vatvorm = (n = 28) => {
  const r = 0.42; const p: [number, number][] = [[0, 0.04], [r - 0.03, 0.04], [r - 0.02, 0], [r + 0.015, 0], [r + 0.015, 0.05], [r, 0.07], [r, 0.4], [r + 0.025, 0.43], [r + 0.025, 0.46], [r, 0.49], [r, 0.81], [r + 0.025, 0.84], [r + 0.025, 0.87], [r, 0.9], [r, 1.22], [r + 0.015, 1.25], [r + 0.015, 1.3], [r - 0.02, 1.3], [r - 0.03, 1.25], [0, 1.25]];
  const punten: THREE.Vector2[] = []; for (const [x, y] of p) punten.push(new THREE.Vector2(x, y), new THREE.Vector2(x, y)); // dubbel, zodat elke rand scherp blijft
  const g = new THREE.LatheGeometry(punten, n); g.computeVertexNormals(); return g;
};
