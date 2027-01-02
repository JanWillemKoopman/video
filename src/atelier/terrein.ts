import * as THREE from 'three';
import {staticFile} from 'remotion';
import {opTijd, zetCamera, type Stand} from './camera.ts';
import type {Bouwer} from './drie.tsx';
import {loop} from './gereedschap.ts';

/**
 * Een echt landschap in drie dimensies: satellietbeeld over hoogtegegevens. Een eenheid is een kilometer, x is oost en z is zuid.
 * De hoogte is `HOOGTE` keer vergroot, anders zijn bergen van bovenaf niet te zien.
 */
export const HOOGTE = 1.7;
export type Gebied = {hoogte: string; /** west, zuid, oost, noord */ hoogtevak: [number, number, number, number]; beeld: string; beeldvak: [number, number, number, number]; fijn?: string; fijnvak?: [number, number, number, number]; midden: [number, number]};
export const opTerrein = (g: Gebied, [lon, lat]: [number, number], h = 0): [number, number, number] => [(lon - g.midden[0]) * 111.32 * Math.cos((g.midden[1] * Math.PI) / 180), h * HOOGTE, -(lat - g.midden[1]) * 110.6];
export type Punt = {plek: [number, number]; hoog: number; straal: number; op: number};
export const terrein = (g: Gebied, plan: {camera: Stand[]; punten: Punt[]}): Bouwer => async (r, b, h) => {
  const laad = (p: string, kleur = true) => new THREE.TextureLoader().loadAsync(staticFile(p)).then((t) => { if (kleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const [beeld, fijn, hoog] = await Promise.all([laad(g.beeld), laad(g.fijn ?? g.beeld), laad(g.hoogte, false)]);
  const im = hoog.image as HTMLImageElement; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const ctx = c.getContext('2d', {willReadFrequently: true})!; ctx.drawImage(im, 0, 0); const d = ctx.getImageData(0, 0, im.width, im.height).data;
  const km = (i: number, j: number) => { const k = 4 * (j * im.width + i); return ((d[k] * 256 + d[k + 1]) / 65535) * 3; };
  const [NX, NY] = [620, 940]; const [w, z0, o, n] = g.hoogtevak; const p = new Float32Array(NX * NY * 3), uv = new Float32Array(NX * NY * 2), ix = new Uint32Array((NX - 1) * (NY - 1) * 6);
  for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) {
    const [lon, lat] = [w + ((o - w) * i) / (NX - 1), n - ((n - z0) * j) / (NY - 1)]; const e = km(Math.round((i / (NX - 1)) * (im.width - 1)), Math.round((j / (NY - 1)) * (im.height - 1)));
    p.set(opTerrein(g, [lon, lat], e), k * 3); uv[k * 2] = (lon - g.beeldvak[0]) / (g.beeldvak[2] - g.beeldvak[0]); uv[k * 2 + 1] = (lat - g.beeldvak[1]) / (g.beeldvak[3] - g.beeldvak[1]);
  }
  for (let j = 0, k = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; ix.set([a, a + NX, a + 1, a + 1, a + NX, a + NX + 1], k); k += 6; }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(p, 3)); ge.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); ge.setIndex(new THREE.BufferAttribute(ix, 1)); ge.computeVertexNormals();
  const scene = new THREE.Scene(); const lucht = new THREE.Color('#0d1a2c'); scene.background = lucht; scene.fog = new THREE.Fog(lucht, 34, 78); r.toneMappingExposure = 1.5;
  const m = new THREE.MeshStandardMaterial({map: beeld, roughness: 0.95, metalness: 0});
  m.onBeforeCompile = (s) => {
    const f = g.fijnvak ?? g.beeldvak, v = g.beeldvak; s.uniforms.fijn = {value: fijn};
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D fijn;').replace('#include <map_fragment>', `
      vec3 kl = texture2D(map, vMapUv).rgb; vec2 q = (vMapUv * vec2(${(v[2] - v[0]).toFixed(5)}, ${(v[3] - v[1]).toFixed(5)}) + vec2(${(v[0] - f[0]).toFixed(5)}, ${(v[1] - f[1]).toFixed(5)})) / vec2(${(f[2] - f[0]).toFixed(5)}, ${(f[3] - f[1]).toFixed(5)});
      float rnd = min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)); kl = mix(kl, texture2D(fijn, q).rgb, smoothstep(0., .04, rnd));
      float gr = dot(kl, vec3(.3, .55, .15)); float stad = smoothstep(.13, .42, gr);
      kl = mix(vec3(gr), kl, .55) * vec3(.62, .74, 1.02) * 1.25 + stad * vec3(.62, .43, .24) * gr * 1.3;
      float wolk = smoothstep(.36, .66, gr); kl = mix(kl, vec3(.055, .08, .10) + gr * .05, wolk * .94);
      diffuseColor.rgb *= kl;`);
  };
  const land = new THREE.Mesh(ge, m); land.castShadow = land.receiveShadow = true; scene.add(land);
  const zon = new THREE.DirectionalLight('#ffc996', 3.6); zon.position.set(-46, 19, -14); zon.castShadow = true; zon.shadow.mapSize.set(4096, 4096); Object.assign(zon.shadow.camera, {left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 130}); zon.shadow.bias = -0.0008; zon.shadow.normalBias = 0.08;
  scene.add(zon, new THREE.HemisphereLight('#7fa6e0', '#1a2230', 1.5));
  const merken = plan.punten.map((q) => {
    const groep = new THREE.Group(); groep.position.set(...opTerrein(g, q.plek, q.hoog)); const L = 3.2;
    const mat = (o2: number) => new THREE.MeshBasicMaterial({color: '#ff2438', transparent: true, opacity: o2, side: THREE.DoubleSide, toneMapped: false, depthTest: false, fog: false});
    const ring = new THREE.Mesh(new THREE.RingGeometry(q.straal * 0.86, q.straal, 64), mat(1)), vlak = new THREE.Mesh(new THREE.CircleGeometry(q.straal * 0.86, 64), mat(0.3)); for (const x of [ring, vlak]) { x.rotation.x = -Math.PI / 2; x.position.y = 0.12; x.renderOrder = 3; }
    const paal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 10), new THREE.MeshBasicMaterial({color: '#ffffff', toneMapped: false, depthTest: false, fog: false})); paal.position.y = L / 2; paal.renderOrder = 4;
    groep.add(ring, vlak, paal); scene.add(groep); return {groep, paal, ring, vlak, q, L};
  });
  const camera = new THREE.PerspectiveCamera(40, b / h, 0.1, 300);
  return {scene, camera, zet: (t) => {
    zetCamera(camera, opTijd(plan.camera, t));
    for (const k of merken) { const u = loop(t, k.q.op, k.q.op + 0.45); k.groep.visible = u > 0; const s = Math.max(0.001, u); k.ring.scale.setScalar(s); k.vlak.scale.setScalar(s); k.paal.scale.y = s; k.paal.position.y = (k.L * s) / 2; }
  }};
};
