import * as THREE from 'three';
import {staticFile} from 'remotion';
import {opTijd, zetCamera, type Stand} from '../camera.ts';
import type {Bouwer} from '../drie.tsx';
import {loop, uit3, klem} from '../gereedschap.ts';
import {B3, daglicht, omgeving, tekenaar} from './licht.ts';

/**
 * Een licht 3D-landschap van een stad uit open kaartdata, gemaakt met scripts/atelierstad.py. Een eenheid is een kilometer, x is oost en z is zuid.
 * Bergen en gebouwen zijn vergroot, anders zijn ze van deze afstand niet te zien. Dat staat in beeld.
 */
export const BERG = 1.5, GEBOUW = 2.6;
type Data = {vak: number[]; wijd: number[]; midden: [number, number]; gebouwen: number[][]; vlakken: Record<string, number[][]>; haven: number[][][]};
export type Plek = {/** Een terrein uit de kaartdata, of een cirkel in kilometers als de grens niet bekend is. */ vlak?: string; cirkel?: number; plek: [number, number]; op: number; steel: number};
export type StadRegie = {map: string; camera: Stand[]; plekken: Plek[]; /** De gebouwen komen overeind tussen deze tijden. */ bouw: [number, number]; reliëf: [number, number]; /** Het midden van het fijne vak. */ midden: [number, number]};
export const opStad = (m: [number, number], [lon, lat]: [number, number], h = 0): [number, number, number] => [(lon - m[0]) * 111.32 * Math.cos((m[1] * Math.PI) / 180), h, -(lat - m[1]) * 110.6];

export const stad = (plan: StadRegie): Bouwer => async (r, b, h) => {
  const laad = (p: string, kleur = true) => new THREE.TextureLoader().loadAsync(staticFile(`atelier/${plan.map}/${p}`)).then((t) => { if (kleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const [wijd, fijn, hoog, data] = await Promise.all([laad('grond-wijd.webp'), laad('grond-fijn.webp'), laad('hoogte.png', false), fetch(staticFile(`atelier/${plan.map}/gebouwen.json`)).then((x) => x.json() as Promise<Data>)]);
  const im = hoog.image as HTMLImageElement; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const ctx = c.getContext('2d', {willReadFrequently: true})!; ctx.drawImage(im, 0, 0); const d = ctx.getImageData(0, 0, im.width, im.height).data;
  const [w, z0, o, n] = data.wijd;
  const km = (lon: number, lat: number) => { const x = klem((lon - w) / (o - w)) * (im.width - 1), y = klem((n - lat) / (n - z0)) * (im.height - 1); const [i, j] = [Math.min(im.width - 2, x | 0), Math.min(im.height - 2, y | 0)]; const v = (a: number, e: number) => { const k = 4 * (e * im.width + a); return ((d[k] * 256 + d[k + 1]) / 65535) * 3; }; const [fx, fy] = [x - i, y - j]; return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy; };
  const scene = new THREE.Scene(); scene.environment = omgeving(r); scene.environmentIntensity = 0.36;
  const licht = daglicht(scene, {kracht: 3.1, vul: 0.1, zacht: 5, maat: 4096, richting: [-0.75, 0.62, 0.42]});
  const u = {berg: {value: 1}, bouw: {value: 1}, fijn: {value: fijn}};
  // Het land. De hoogte zit los in een kenmerk, zodat het reliëf uit de vlakke kaart omhoog kan komen.
  const [NX, NY] = [760, 470]; const p = new Float32Array(NX * NY * 3), uv = new Float32Array(NX * NY * 2), ix = new Uint32Array((NX - 1) * (NY - 1) * 6);
  for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) { const lon = w + ((o - w) * i) / (NX - 1), lat = n - ((n - z0) * j) / (NY - 1); const e = km(lon, lat); p.set(opStad(plan.midden, [lon, lat], e <= 0.0006 ? -0.012 : e * BERG), k * 3); uv[k * 2] = i / (NX - 1); uv[k * 2 + 1] = 1 - j / (NY - 1); }
  for (let j = 0, k = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; ix.set([a, a + NX, a + 1, a + 1, a + NX, a + NX + 1], k); k += 6; }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(p, 3)); ge.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); ge.setIndex(new THREE.BufferAttribute(ix, 1)); ge.computeVertexNormals();
  const groei = (m: THREE.Material, extra?: (s: {fragmentShader: string; uniforms: Record<string, unknown>}) => void) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float berg, bouw; attribute float voet;').replace('#include <begin_vertex>', extra ? 'vec3 transformed = position; transformed.y *= berg;' : 'vec3 transformed = position; transformed.y = voet * berg + (position.y - voet) * bouw - (1. - step(.001, bouw)) * .2;').replace('#include <beginnormal_vertex>', extra ? '#include <beginnormal_vertex>\nobjectNormal = normalize(vec3(objectNormal.x * berg, objectNormal.y, objectNormal.z * berg));' : '#include <beginnormal_vertex>'); extra?.(s as never); }; return m; };
  const [fw, fz, fo, fn] = data.vak;
  const landstof = groei(new THREE.MeshStandardMaterial({map: wijd, roughness: 1}), (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D fijn;').replace('#include <map_fragment>', `vec3 kl = texture2D(map, vMapUv).rgb; vec2 q = (vMapUv * vec2(${(o - w).toFixed(4)}, ${(n - z0).toFixed(4)}) + vec2(${(w - fw).toFixed(4)}, ${(z0 - fz).toFixed(4)})) / vec2(${(fo - fw).toFixed(4)}, ${(fn - fz).toFixed(4)});
    float rnd = min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)); kl = mix(kl, texture2D(fijn, q).rgb, smoothstep(0., .03, rnd)); diffuseColor.rgb *= kl;
    float zoom = min(min(vMapUv.x, 1. - vMapUv.x), vMapUv.y * 1.2); diffuseColor.a = smoothstep(0., .07, zoom) ;`); });
  landstof.transparent = true; const diepstof = groei(new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}), () => undefined);
  const land = new THREE.Mesh(ge, landstof); land.castShadow = land.receiveShadow = true; land.customDepthMaterial = diepstof; scene.add(land);
  const zee = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({color: B3.water, roughness: 0.9, transparent: true})); zee.rotation.x = -Math.PI / 2; zee.position.set(0, -0.02, opStad(plan.midden, [0, n])[2] - 99.5); scene.add(zee);
  (zee.material as THREE.Material).onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvz = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vz;').replace('#include <map_fragment>', 'diffuseColor.a = 1. - smoothstep(-96., -58., vz);'); };
  // De gebouwen als één vorm: een dak en vier of meer wanden per gebouw.
  const P: number[] = [], V: number[] = [], N: number[] = [], K: number[] = []; const [mx, my] = data.midden; const kx = 111320 * Math.cos((my * Math.PI) / 180);
  for (const g of data.gebouwen) {
    const q: THREE.Vector2[] = []; for (let i = 1; i < g.length; i += 2) q.push(new THREE.Vector2(g[i] / 1000, -g[i + 1] / 1000)); if (THREE.ShapeUtils.area(q) < 0) q.reverse();
    const cx = q.reduce((a, v) => a + v.x, 0) / q.length, cz = q.reduce((a, v) => a + v.y, 0) / q.length; const voet = km(mx + (cx * 1000) / kx, my - (cz * 1000) / 110600) * BERG - 0.006; const top = voet + 0.006 + (g[0] / 1000) * GEBOUW; const t = g[0] > 30 ? 1 : 0.975 + 0.025 * ((g[1] * 7 + g[2]) % 5) / 5;
    const zet3 = (a: number, e: number, y: number, nx: number, ny: number, nz: number) => { P.push(a, y, e); V.push(voet); N.push(nx, ny, nz); K.push(t, t, t); };
    for (const f of THREE.ShapeUtils.triangulateShape(q, [])) for (const i of [f[0], f[2], f[1]]) zet3(q[i].x, q[i].y, top, 0, 1, 0);
    for (let i = 0; i < q.length; i++) { const [a, e] = [q[i], q[(i + 1) % q.length]]; const l = a.distanceTo(e) || 1; const [nx, nz] = [(e.y - a.y) / l, -(e.x - a.x) / l]; for (const [v, y] of [[a, voet], [a, top], [e, top], [a, voet], [e, top], [e, voet]] as const) zet3(v.x, v.y, y, nx, 0, nz); }
  }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); gg.setAttribute('voet', new THREE.Float32BufferAttribute(V, 1)); gg.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const huizen = new THREE.Mesh(gg, groei(new THREE.MeshStandardMaterial({color: '#E9E6E0', roughness: 0.9, vertexColors: true, side: THREE.DoubleSide}))); huizen.customDepthMaterial = groei(new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide})); huizen.castShadow = huizen.receiveShadow = true; huizen.frustumCulled = false; scene.add(huizen);
  // Een geraakt terrein kleurt als vlak op de grond, met een dunne rand. De steel wijst naar het label.
  const rood = (dekking: number) => new THREE.MeshBasicMaterial({color: B3.rood, transparent: true, opacity: dekking, depthWrite: false, side: THREE.DoubleSide});
  const merken = plan.plekken.map((q) => {
    const groep = new THREE.Group(); const ring = q.vlak ? q.vlak === 'haven' ? data.haven.flat() : data.vlakken[q.vlak] : [Array.from({length: 73}, (_, i) => [q.plek[0] + (q.cirkel! * Math.cos((i / 36) * Math.PI)) / (kx / 1000), q.plek[1] + (q.cirkel! * Math.sin((i / 36) * Math.PI)) / 110.6]).flat()];
    const vul = rood(0), lijn = rood(1); const stap = 0.1;
    for (const ll of ring) {
      const q2: THREE.Vector2[] = []; for (let i = 0; i < ll.length; i += 2) q2.push(new THREE.Vector2(ll[i], ll[i + 1])); const s = new THREE.Shape(q2); const doos = new THREE.Box2().setFromPoints(q2);
      // Het vlak volgt het terrein: kleine vierkantjes waarvan het midden binnen de grens valt.
      const pp: number[] = []; const dl = stap / (kx / 1000), da = stap / 110.6; const binnen = (x: number, y: number) => { let k = false; for (let i = 0, j = q2.length - 1; i < q2.length; j = i++) if (q2[i].y > y !== q2[j].y > y && x < ((q2[j].x - q2[i].x) * (y - q2[i].y)) / (q2[j].y - q2[i].y) + q2[i].x) k = !k; return k; }; void s;
      const punt = (x: number, y: number) => opStad(plan.midden, [x, y], km(x, y) * BERG + 0.09);
      for (let x = doos.min.x; x < doos.max.x; x += dl) for (let y = doos.min.y; y < doos.max.y; y += da) if (binnen(x + dl / 2, y + da / 2)) { const [a, e, f, g] = [punt(x, y), punt(x + dl, y), punt(x + dl, y + da), punt(x, y + da)]; pp.push(...a, ...e, ...f, ...a, ...f, ...g); }
      const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); const v = new THREE.Mesh(vg, vul); v.renderOrder = 2; groep.add(v);
      const rand: THREE.Vector3[] = []; for (let i = 0; i < q2.length; i++) { const [a, e] = [q2[i], q2[(i + 1) % q2.length]]; const m = Math.max(1, Math.ceil(a.distanceTo(e) * 111 / 0.15)); for (let k = 0; k < m; k++) rand.push(new THREE.Vector3(...punt(a.x + ((e.x - a.x) * k) / m, a.y + ((e.y - a.y) * k) / m))); }
      const l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rand, true, 'catmullrom', 0), Math.min(1200, rand.length * 2), 0.026, 6, true), lijn); l.renderOrder = 3; groep.add(l);
    }
    const voet = opStad(plan.midden, q.plek, km(...q.plek) * BERG); const steel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 10), new THREE.MeshBasicMaterial({color: B3.inkt, transparent: true, depthTest: false})); steel.renderOrder = 5; const bol = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshBasicMaterial({color: B3.rood, transparent: true, depthTest: false})); bol.renderOrder = 6; bol.position.set(...voet);
    scene.add(groep, steel, bol); return {groep, steel, bol, vul, lijn, voet, q};
  });
  const camera = new THREE.PerspectiveCamera(32, b / h, 0.5, 260); const te = tekenaar(r, scene, camera, b, h, {straal: 0.28, sterkte: 0.85, max: 70, grond: {boven: B3.studio, onder: B3.studio}});
  return {scene, camera, teken: te.teken, zet: (t) => {
    const s = opTijd(plan.camera, t); zetCamera(camera, s); u.berg.value = Math.max(0.02, loop(t, ...plan.reliëf)); u.bouw.value = uit3(klem((t - plan.bouw[0]) / (plan.bouw[1] - plan.bouw[0])));
    const ver = Math.hypot(s.van[0] - s.naar[0], s.van[1] - s.naar[1], s.van[2] - s.naar[2]); licht.volg([s.naar[0], 0, s.naar[2]], klem(ver * 0.62, 7, 30), 90);
    for (const m of merken) { const x = uit3(klem((t - m.q.op) / 0.5)); m.groep.visible = m.steel.visible = m.bol.visible = x > 0; m.vul.opacity = 0.2 * x + 0.3 * Math.max(0, Math.sin(Math.PI * klem((t - m.q.op) / 0.7))); m.lijn.opacity = x; m.steel.scale.y = Math.max(0.001, m.q.steel * x); m.steel.position.set(m.voet[0], m.voet[1] + (m.q.steel * x) / 2, m.voet[2]); m.bol.scale.setScalar(Math.max(0.001, x)); }
  }};
};
/** De hoogte van de top van een steel, voor het label eraan. De hoogte van de grond staat in kilometers. */
export const topVan = (m: [number, number], q: Plek, grond: number) => opStad(m, q.plek, grond * BERG + q.steel);
