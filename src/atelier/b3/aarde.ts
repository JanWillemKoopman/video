import * as THREE from 'three';
import {TessellateModifier} from 'three/examples/jsm/modifiers/TessellateModifier.js';
import {staticFile} from 'remotion';
import {laadAtlas, type Lijnstuk} from '../../kaart/atlas.ts';
import {zetCamera} from '../camera.ts';
import type {Bouwer} from '../drie.tsx';
import {klem, loop, uit3} from '../gereedschap.ts';
import {bolCamera, bolPunt, opBol, STRAAL, type BolStand} from '../wereldbol.ts';
import {B3, omgeving, tekenaar} from './licht.ts';
import {kaart} from '../../themas/nos/tokens.ts';
import {maakVliegtuig} from './vliegtuig.ts';

/**
 * De lichte wereldbol van The World This Week, nu in drie dimensies. Dezelfde kleuren en dezelfde kaart uit de atlas. Nieuw is het land
 * dat als een plaat uit de bol komt, echt licht met schaduw, en een camera die zonder snede tot boven een stad kan zakken.
 */
type LL = [number, number];
type Vak = {lon: [number, number]; lat: [number, number]; breed: number; grens: number; rand: number; fijn: boolean};
export type AardeRegie = {
  camera: BolStand[]; /** De landcode van het land dat kleurt, leeg als er geen is. */ land: string;
  /** Het land kleurt en komt omhoog, en zakt weer weg voordat de camera landt. */
  plaat: {op: number; weg?: [number, number]}[];
  /** Een tweede land dat licht blauwgrijs kleurt. */
  tweede?: {land: string; op: number};
  /** Kaartvakken met meer detail dan de hele wereld, van grof naar fijn. */
  vakken: Vak[]; stad?: {map: string; vak: [number, number, number, number]};
  vlucht?: {van: LL; naar: LL; begin: number; eind: number; hoogte: number; maat: number};
  /** Hoeveel beeldpunten de bol lager staat, per moment. Zo blijft er boven de bol ruimte voor de vraag. */
  schuif?: [number, number][]; gebied?: {ring: LL[]; op: number}; punten?: {plek: LL; op: number; tot?: number}[];
};
export const schuifOp = (s: [number, number][] | undefined, t: number) => { if (!s) return 0; if (t <= s[0][0]) return s[0][1]; for (let i = 1; i < s.length; i++) if (t < s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * loop(t, s[i - 1][0], s[i][0]); return s[s.length - 1][1]; };
/** Waar een plek op de bol in beeld staat, met de verschuiving erbij. */
export const aardePunt = (p: AardeRegie, t: number, plek: LL, h = 0) => { const q = bolPunt(p.camera, t, plek, h); return {...q, y: q.y + schuifOp(p.schuif, t)}; };
const WERELD: Vak = {lon: [-180, 180], lat: [-90, 90], breed: 8192, grens: 1.5, rand: 2, fijn: false};

export const aarde = (plan: AardeRegie): Bouwer => async (r, b, h) => {
  const atlas = await laadAtlas(); const scene = new THREE.Scene(); scene.environment = omgeving(r); scene.environmentIntensity = 0.84;
  const plaatje = (v: Vak) => {
    const c = document.createElement('canvas'); c.width = v.breed; c.height = Math.round((v.breed * (v.lat[1] - v.lat[0])) / (v.lon[1] - v.lon[0])); const g = c.getContext('2d')!; const s = c.width / (v.lon[1] - v.lon[0]);
    const bron = v.fijn ? atlas.fijn : atlas.grof; const pad = (ll: ArrayLike<number>) => { for (let i = 0; i < ll.length; i += 2) { const [x, y] = [(ll[i] / 1000 - v.lon[0]) * s, (v.lat[1] - ll[i + 1] / 1000) * s]; if (i) g.lineTo(x, y); else g.moveTo(x, y); } };
    g.fillStyle = kaart.water; g.fillRect(0, 0, c.width, c.height); g.lineJoin = g.lineCap = 'round';
    const kust = (d: number, k: string) => { g.strokeStyle = k; g.lineWidth = d; g.beginPath(); for (const l of bron.kust) pad(l.ll); g.stroke(); };
    kust(v.rand * 7, kaart.diep); kust(v.rand * 3.4, '#8FB8D8'); g.fillStyle = kaart.land; for (const rij of Object.values(bron.vlak)) { g.beginPath(); for (const q of rij) { pad(q.ll); g.closePath(); } g.fill('evenodd'); }
    kust(v.rand * 0.55, kaart.kust); g.strokeStyle = kaart.grens; g.lineWidth = v.grens; g.beginPath(); for (const l of bron.grens) pad(l.ll); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const lagen = [WERELD, ...plan.vakken].map((v) => ({v, t: plaatje(v)}));
  const st = plan.stad ? await new THREE.TextureLoader().loadAsync(staticFile(`atelier/${plan.stad.map}/grond-wijd.webp`)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }) : null;
  const u = {stad: {value: 0}, oog: {value: new THREE.Vector3()}, gloed: {value: 1}, ...Object.fromEntries(lagen.slice(1).map((l, i) => [`v${i}`, {value: l.t}])), vs: {value: st}};
  const m = new THREE.MeshStandardMaterial({map: lagen[0].t, roughness: 0.95}); const f = (x: number) => x.toFixed(4);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bolP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nbolP = position;');
    const stuk = (naam: string, lon: readonly number[], lat: readonly number[], kracht: string, zacht: number) => `{ vec2 q = (ll - vec2(${f(lon[0])}, ${f(lat[0])})) / vec2(${f(lon[1] - lon[0])}, ${f(lat[1] - lat[0])}); float e = min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)); vec4 a = textureGrad(${naam}, clamp(q, 0., 1.), dFdx(ll) / vec2(${f(lon[1] - lon[0])}, ${f(lat[1] - lat[0])}), dFdy(ll) / vec2(${f(lon[1] - lon[0])}, ${f(lat[1] - lat[0])})); kl = mix(kl, a.rgb, smoothstep(0., ${f(zacht)}, e) * ${kracht}); }`;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 bolP; uniform float stad, gloed; uniform vec3 oog; ${lagen.slice(1).map((_, i) => `uniform sampler2D v${i};`).join(' ')} uniform sampler2D vs;`)
      .replace('#include <map_fragment>', `vec3 bn = normalize(bolP); vec2 ll = vec2(degrees(atan(-bn.z, bn.x)), degrees(asin(bn.y))); vec3 kl = texture2D(map, vMapUv).rgb; ${lagen.slice(1).map((l, i) => stuk(`v${i}`, l.v.lon, l.v.lat, '1.', 0.05)).join('\n')} ${plan.stad ? stuk('vs', [plan.stad.vak[0], plan.stad.vak[2]], [plan.stad.vak[1], plan.stad.vak[3]], 'stad', 0.1) : ''} diffuseColor.rgb *= kl;`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n float fr = 1. - max(dot(normalize(bolP), normalize(oog - bolP)), 0.); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.), smoothstep(.82, 1., fr) * .5 * gloed);`);
  };
  const bol = new THREE.Mesh(new THREE.SphereGeometry(STRAAL, 360, 220), m); bol.receiveShadow = true; scene.add(bol);
  // De zachte schaduw onder de bol, zoals in het weekformat.
  const sg = document.createElement('canvas'); sg.width = sg.height = 256; { const g = sg.getContext('2d')!; const v = g.createRadialGradient(128, 128, 60, 128, 128, 128); v.addColorStop(0, 'rgba(39,84,113,.42)'); v.addColorStop(0.5, 'rgba(39,84,113,.2)'); v.addColorStop(1, 'rgba(39,84,113,0)'); g.fillStyle = v; g.fillRect(0, 0, 256, 256); }
  const schaduw = new THREE.Mesh(new THREE.PlaneGeometry(27, 27), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(sg), transparent: true, depthWrite: false})); scene.add(schaduw);

  const zon = new THREE.DirectionalLight('#fffaf2', 1.6); zon.castShadow = true; zon.shadow.mapSize.set(2048, 2048); zon.shadow.radius = 5; zon.shadow.blurSamples = 12; zon.shadow.bias = -0.0004; scene.add(zon, zon.target);
  const lint = (stukken: {ll?: ArrayLike<number>; p?: THREE.Vector3[]}[], kleur: string) => {
    const p: number[] = [], z: number[] = [], ix: number[] = [];
    for (const s of stukken) { const ll = s.ll ?? []; const n = s.p?.length ?? ll.length / 2; const q = (i: number) => s.p ? s.p[i].clone() : new THREE.Vector3(...opBol([ll[2 * i] / 1000, ll[2 * i + 1] / 1000], 0.00015)); for (let i = 0; i < n; i++) { const a = q(i), t = q(Math.min(n - 1, i + 1)).sub(q(Math.max(0, i - 1))); const zij = t.cross(a).normalize(); const k = p.length / 3; p.push(...a.toArray(), ...a.toArray()); z.push(...zij.toArray(), ...zij.negate().toArray()); if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('zij', new THREE.Float32BufferAttribute(z, 3)); ge.setIndex(ix);
    const mt = new THREE.ShaderMaterial({uniforms: {dik: {value: 1}, kleur: {value: new THREE.Color(kleur)}, dekking: {value: 1}}, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec3 zij; uniform float dik; void main(){ vec4 a = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position + zij * dik * -a.z * .0003, 1.); }', fragmentShader: 'uniform vec3 kleur; uniform float dekking; void main(){ gl_FragColor = vec4(kleur, dekking); }'});
    const o = new THREE.Mesh(ge, mt); o.frustumCulled = false; return {o, mt};
  };
  /** Een land als plaat: een bovenkant die de bol volgt en een rand van een paar kilometer hoog. */
  const landplaat = (iso: string, vlak: string, rand: string) => {
    const ringen = (atlas.fijn.vlak[iso] ?? atlas.grof.vlak[iso] ?? []) as Lijnstuk[]; const groep = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({color: vlak, roughness: 0.8, transparent: true}); const zij = new THREE.MeshStandardMaterial({color: rand, roughness: 0.8, transparent: true, side: THREE.DoubleSide});
    for (const q of ringen) {
      const v: THREE.Vector2[] = []; for (let i = 0; i < q.ll.length; i += 2) v.push(new THREE.Vector2(q.ll[i] / 1000, q.ll[i + 1] / 1000)); if (v.length > 2 && v[0].equals(v[v.length - 1])) v.pop(); if (v.length < 3) continue; if (THREE.ShapeUtils.area(v) < 0) v.reverse();
      let ge: THREE.BufferGeometry = new THREE.BufferGeometry(); const pp: number[] = []; for (const t of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of t) pp.push(v[i].x, v[i].y, 0); ge.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); ge = new TessellateModifier(1.1, 7).modify(ge);
      const a = ge.attributes.position; const nn = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const w = opBol([a.getX(i), a.getY(i)]); a.setXYZ(i, ...w); nn.set([w[0] / STRAAL, w[1] / STRAAL, w[2] / STRAAL], i * 3); } ge.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const top = new THREE.Mesh(ge, mat); top.castShadow = top.receiveShadow = true;
      const w: number[] = []; for (let i = 0; i < v.length; i++) { const [c, d] = [v[i], v[(i + 1) % v.length]]; const [c1, d1, c0, d0] = [opBol([c.x, c.y]), opBol([d.x, d.y]), opBol([c.x, c.y], -0.02), opBol([d.x, d.y], -0.02)]; w.push(...c0, ...d0, ...d1, ...c0, ...d1, ...c1); } const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); wg.computeVertexNormals(); const wand = new THREE.Mesh(wg, zij); wand.castShadow = true; groep.add(top, wand);
    }
    const l = lint(ringen.map((q) => ({ll: [...Array.from(q.ll), q.ll[0], q.ll[1]]})), rand); groep.add(l.o); scene.add(groep); return {groep, mat, zij, lijn: l.mt};
  };
  const hoofd = landplaat(plan.land, kaart.hoofd.vlak, kaart.hoofd.grens); const tweede = plan.tweede ? landplaat(plan.tweede.land, '#B4C6D2', kaart.tweede.grens ?? '#245673') : null; if (tweede) tweede.groep.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  const gebied = plan.gebied ? (() => { const l = lint([{ll: [...plan.gebied!.ring, plan.gebied!.ring[0]].flat().map((x) => x * 1000)}], B3.donkerrood); scene.add(l.o); return l; })() : null;
  let pad: THREE.Vector3[] = [], lijn: THREE.Mesh | null = null, grondlijn: THREE.Mesh | null = null; const toestel = maakVliegtuig();
  if (plan.vlucht) {
    const [A, B] = [new THREE.Vector3(...opBol(plan.vlucht.van)).normalize(), new THREE.Vector3(...opBol(plan.vlucht.naar)).normalize()]; const w = A.angleTo(B);
    const op = (s: number, hg: number) => A.clone().multiplyScalar(Math.sin((1 - s) * w)).addScaledVector(B, Math.sin(s * w)).normalize().multiplyScalar(STRAAL * (1 + hg * Math.sin(Math.PI * s) ** 0.8 + 0.0012)); pad = Array.from({length: 401}, (_, i) => op(i / 400, plan.vlucht!.hoogte));
    const streep = (p: THREE.Vector3[], d: number, k: string, o: number) => { const x = lint([{p}], k); x.mt.uniforms.dik.value = d; x.mt.uniforms.dekking.value = o; x.o.renderOrder = o < 1 ? 1 : 2; scene.add(x.o); return x.o; };
    lijn = streep(pad, 5.5, B3.rood, 1); grondlijn = streep(Array.from({length: 401}, (_, i) => op(i / 400, 0)), 5, '#20384A', 0.16); scene.add(toestel);
  }
  const stippen = (plan.punten ?? []).map((p) => { const g = new THREE.Group(); const ring = (x: number, k: string, y: number) => { const o = new THREE.Mesh(new THREE.CircleGeometry(x, 48), new THREE.MeshBasicMaterial({color: k, depthTest: false, transparent: true})); o.position.z = y; o.renderOrder = 8 + y * 1000; return o; }; g.add(ring(1, '#ffffff', 0), ring(0.66, B3.rood, 0.001)); const v = new THREE.Vector3(...opBol(p.plek, 0.0006)); g.position.copy(v); g.lookAt(v.clone().multiplyScalar(3)); scene.add(g); return {g, p}; });
  const camera = new THREE.PerspectiveCamera(30, b / h, 0.005, 120); const te = tekenaar(r, scene, camera, b, h, {straal: 0.12, sterkte: 0.55, max: 60, grond: null});
  return {scene, camera, teken: te.teken, zet: (t) => {
    const s = bolCamera(plan.camera, t); camera.up.set(...s.op); const van = new THREE.Vector3(...s.van); const ver = van.length() - STRAAL; camera.near = klem(ver * 0.15, 0.004, 2); camera.far = ver + STRAAL * 2.4; const dy = schuifOp(plan.schuif, t); if (dy) camera.setViewOffset(b, h, 0, (-dy * h) / 1920, b, h); else camera.clearViewOffset(); zetCamera(camera, s); u.oog.value.copy(van); u.gloed.value = klem((ver - 2) / 6); u.stad.value = 1 - loop(ver, 0.12, 0.5);
    const kijk = new THREE.Vector3(); camera.getWorldDirection(kijk); const rechts = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), omhoog = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const doel = new THREE.Vector3(...s.naar); const afstand = van.distanceTo(doel); const wijd = klem(afstand * 0.6, 0.3, 11); zon.target.position.copy(ver > 12 ? new THREE.Vector3() : doel); zon.position.copy(zon.target.position).addScaledVector(rechts, -13).addScaledVector(omhoog, 15).addScaledVector(kijk, -24); Object.assign(zon.shadow.camera, {left: -wijd, right: wijd, top: wijd, bottom: -wijd, near: 1, far: 60}); zon.shadow.camera.updateProjectionMatrix();
    schaduw.position.copy(kijk).multiplyScalar(6).addScaledVector(omhoog, -1.5); schaduw.quaternion.copy(camera.quaternion); schaduw.visible = ver > 10;
    let p = 0, kleur = 0; for (const q of plan.plaat) { const a = loop(t, q.op, q.op + 0.55, uit3) * (q.weg ? 1 - loop(t, ...q.weg) : 1); p = Math.max(p, a); kleur = Math.max(kleur, a); }
    hoofd.groep.visible = p > 0.001; hoofd.groep.scale.setScalar(1 + 0.0002 + 0.009 * p * klem(ver / 16, 0.01, 1)); hoofd.mat.opacity = kleur; hoofd.zij.opacity = kleur; hoofd.lijn.uniforms.dekking.value = kleur; hoofd.lijn.uniforms.dik.value = 4;
    if (tweede) { const a = loop(t, plan.tweede!.op, plan.tweede!.op + 0.5); tweede.groep.visible = a > 0; tweede.groep.scale.setScalar(1.0002 + 0.0015 * a * klem(ver / 12, 0.02, 1)); tweede.mat.opacity = a; tweede.zij.opacity = a; tweede.lijn.uniforms.dekking.value = a; tweede.lijn.uniforms.dik.value = 2.5; }
    if (gebied) { const a = loop(t, plan.gebied!.op, plan.gebied!.op + 0.5); gebied.o.visible = a > 0; gebied.o.scale.setScalar(1.0012 + 0.009 * p * klem(ver / 16, 0.01, 1)); gebied.mt.uniforms.dekking.value = a; gebied.mt.uniforms.dik.value = 6; }
    for (const {g, p: q} of stippen) { const a = loop(t, q.op, q.op + 0.35, uit3) * (q.tot ? 1 - loop(t, q.tot, q.tot + 0.3) : 1); g.visible = a > 0; g.scale.setScalar(Math.max(1e-5, a * afstand * 0.0085)); }
    if (plan.vlucht && lijn && grondlijn) {
      const v = loop(t, plan.vlucht.begin, plan.vlucht.eind); const aan = t >= plan.vlucht.begin; lijn.visible = grondlijn.visible = aan; lijn.geometry.setDrawRange(0, Math.floor(400 * v) * 6); grondlijn.geometry.setDrawRange(0, Math.floor(400 * v) * 6);
      const i = klem(v, 0.001, 0.999) * 400, j = Math.min(399, i | 0); const plek = pad[j].clone().lerp(pad[j + 1], i - j), voor = pad[Math.min(400, j + 2)].clone().sub(pad[Math.max(0, j - 2)]).normalize(), top = plek.clone().normalize(); const zijde = voor.clone().cross(top).normalize(); const o = zijde.clone().cross(voor);
      toestel.visible = aan && v < 0.999; toestel.position.copy(plek); toestel.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(voor, o, zijde)); toestel.scale.setScalar(plan.vlucht.maat * loop(v, 0, 0.1, uit3) * (1 - loop(v, 0.9, 1)) + 1e-4);
    }
  }};
};
