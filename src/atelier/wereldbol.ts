import * as THREE from 'three';
import {staticFile} from 'remotion';
import {laadAtlas, type Lijnstuk} from '../kaart/atlas.ts';
import {zetCamera, type Stand} from './camera.ts';
import type {Bouwer} from './drie.tsx';
import {klem, loop, meng} from './gereedschap.ts';

/** De wereldbol in de nacht of bij daglicht, met één land uitgelicht, een gebied daarbinnen en een boog tussen twee plaatsen. */
export const STRAAL = 10;
type LL = [number, number];
/** Een plek op de bol als punt in de ruimte, met hoogte in bolstralen. */
export const opBol = ([lon, lat]: LL, h = 0): [number, number, number] => { const [a, b, r] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180, STRAAL * (1 + h)]; return [r * Math.cos(b) * Math.cos(a), r * Math.sin(b), -r * Math.cos(b) * Math.sin(a)]; };
/** Een camerastand recht boven een plek op afstand `ver`, schuin gezet met `kantel` graden naar het zuiden en `zij` naar het oosten. */
export const boven = (t: number, plek: LL, ver: number, hoek = 30, kantel = 0, zij = 0, lijn = false): BolStand => ({t, plek, ver, hoek, kantel, zij, lijn});
export type BolStand = {t: number; plek: LL; ver: number; hoek: number; kantel: number; zij: number; lijn: boolean};
export const bolCamera = (standen: BolStand[], t: number): Stand & {op: [number, number, number]} => {
  let i = 0; while (i < standen.length - 2 && t >= standen[i + 1].t) i++;
  const [a, b] = [standen[i], standen[i + 1] ?? standen[i]]; const u = b.lijn ? klem((t - a.t) / Math.max(1e-6, b.t - a.t)) : loop(t, a.t, Math.max(a.t + 1e-6, b.t));
  const plek: LL = [meng(a.plek[0], b.plek[0], u), meng(a.plek[1], b.plek[1], u)]; const ver = Math.exp(meng(Math.log(a.ver), Math.log(b.ver), u));
  const doel = new THREE.Vector3(...opBol(plek)); const n = doel.clone().normalize(); const oost = new THREE.Vector3(0, 1, 0).cross(n).normalize(); const noord = n.clone().cross(oost);
  const k = (meng(a.kantel, b.kantel, u) * Math.PI) / 180, z = (meng(a.zij, b.zij, u) * Math.PI) / 180;
  const van = doel.clone().addScaledVector(n, ver * Math.cos(k) * Math.cos(z)).addScaledVector(noord, -ver * Math.sin(k)).addScaledVector(oost, ver * Math.sin(z) * Math.cos(k));
  return {t, van: van.toArray(), naar: doel.toArray(), hoek: meng(a.hoek, b.hoek, u), op: noord.toArray()};
};
export const bolPunt = (standen: BolStand[], t: number, plek: LL, h = 0) => {
  const s = bolCamera(standen, t); const c = new THREE.PerspectiveCamera(s.hoek, 1080 / 1920, 0.01, 200); c.up.set(...s.op); zetCamera(c, s);
  const p = new THREE.Vector3(...opBol(plek, h)); const voor = p.clone().normalize().dot(new THREE.Vector3(...s.van).sub(p)) > 0; p.project(c);
  return {x: (p.x * 0.5 + 0.5) * 1080, y: (0.5 - p.y * 0.5) * 1920, voor};
};
export type BolRegie = {
  camera: BolStand[]; land: string;
  /** Van 0 (nacht) naar 1 (dag), per tijdstip. */
  dag: number;
  kleur: [number, number];
  /** Vanaf hier trekt de kleur weg en blijft alleen de grens staan, voor een duik naar de grond. */
  kleurWeg?: [number, number, number?];
  gebied?: {ring: LL[]; van: number};
  boog?: {van: LL; naar: LL; begin: number; eind: number; hoogte: number};
};
const KADER = {lon: -75, lat: -1, b: 17, h: 15};

export const wereldbol = (plan: BolRegie): Bouwer => async (_r, b, h) => {
  const laad = (p: string) => new THREE.TextureLoader().loadAsync(staticFile(`atelier/${p}`)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const [nacht, dag, amerika, atlas] = await Promise.all([laad('aarde-nacht.webp'), laad('aarde-dag.webp'), laad('amerika-nacht.webp'), laadAtlas()]);
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, b / h, 0.01, 200);
  // Het masker van het land en het gebied, in een plaatje dat op de bol ligt.
  const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round((2048 * KADER.h) / KADER.b); const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  const px = (lon: number, lat: number) => [((lon - KADER.lon) / KADER.b) * c.width, (1 - (lat - KADER.lat) / KADER.h) * c.height] as const;
  const vul = (ring: ArrayLike<number>, deel: number) => { g.beginPath(); for (let i = 0; i < ring.length; i += 2) g.lineTo(...px(ring[i] / deel, ring[i + 1] / deel)); g.closePath(); g.fill(); };
  g.globalCompositeOperation = 'lighter'; g.fillStyle = '#f00'; const ringen = atlas.fijn.vlak[plan.land] ?? atlas.grof.vlak[plan.land]; for (const r of ringen) vul(r.ll, 1000);
  if (plan.gebied) { g.filter = 'blur(14px)'; g.fillStyle = '#0f0'; vul(plan.gebied.ring.flat(), 1); g.filter = 'none'; }
  const masker = new THREE.CanvasTexture(c); masker.anisotropy = 8;
  // Waar land is, volgt uit de kaart zelf. Zo blijven ondiepe zeeën zee.
  const lc = document.createElement('canvas'); lc.width = 4096; lc.height = 2048; const lg = lc.getContext('2d')!; lg.fillStyle = '#000'; lg.fillRect(0, 0, 4096, 2048); lg.fillStyle = '#fff';
  for (const rij of Object.values(atlas.grof.vlak)) for (const q of rij) { lg.beginPath(); for (let i = 0; i < q.ll.length; i += 2) lg.lineTo(((q.ll[i] / 1000 + 180) / 360) * 4096, ((90 - q.ll[i + 1] / 1000) / 180) * 2048); lg.closePath(); lg.fill(); }
  const landmasker = new THREE.CanvasTexture(lc); landmasker.anisotropy = 8;
  const u = {landm: {value: landmasker}, nacht: {value: nacht}, dag: {value: dag}, amerika: {value: amerika}, masker: {value: masker}, licht: {value: plan.dag}, rood: {value: 0}, gebied: {value: 0}, oog: {value: new THREE.Vector3()}};
  const bol = new THREE.Mesh(new THREE.SphereGeometry(STRAAL, 256, 160), new THREE.ShaderMaterial({uniforms: u, toneMapped: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv = uv; vN = normalize(position); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D landm, nacht, dag, amerika, masker; uniform float licht, rood, gebied; uniform vec3 oog; varying vec2 vUv; varying vec3 vN, vP;
      void main(){
        vec2 ll = vec2(vUv.x * 360. - 180., vUv.y * 180. - 90.);
        vec3 d = texture2D(dag, vUv).rgb; float water = 1. - texture2D(landm, vUv).r;
        vec3 n = texture2D(nacht, vUv).rgb; vec2 a = (ll - vec2(-95., -5.)) / vec2(45., 55.);
        float in_ = step(0., a.x) * step(a.x, 1.) * step(0., a.y) * step(a.y, 1.); n = mix(n, texture2D(amerika, a).rgb, in_);
        float lamp = smoothstep(.028, .5, dot(n, vec3(.45, .4, .15)) - .012);
        float l = dot(d, vec3(.3, .55, .15));
        vec3 landN = vec3(.020, .032, .055) + vec3(.10, .13, .19) * l, zeeN = vec3(.0045, .010, .024) + vec3(.008, .016, .03) * l;
        vec3 kN = mix(landN, zeeN, water) + lamp * vec3(1.9, 1.15, .52) + pow(lamp, 3.) * vec3(1.2, 1.1, .9);
        vec3 kD = mix(pow(d, vec3(.92)) * 1.5, vec3(.012, .045, .085) + d * .55, water);
        vec3 zon = normalize(vec3(.1, .55, .8)); float vlak = .35 + .85 * max(dot(vN, zon), 0.); kD *= vlak;
        vec3 k = mix(kN, kD, licht);
        vec2 m = (ll - vec2(${KADER.lon.toFixed(1)}, ${KADER.lat.toFixed(1)})) / vec2(${KADER.b.toFixed(1)}, ${KADER.h.toFixed(1)});
        float inM = step(0., m.x) * step(m.x, 1.) * step(0., m.y) * step(m.y, 1.); vec3 ma = texture2D(masker, m).rgb * inM;
        vec3 rk = licht > .5 ? kD * vec3(1.7, .55, .5) + vec3(.05, 0., 0.) : mix(vec3(.30, .004, .018) + vec3(.35, .05, .05) * l * 2., vec3(.62, .03, .045) * (.55 + 1.1 * l), licht);
        k = mix(k, rk + lamp * vec3(1.7, .8, .4) * (1. - licht), ma.r * rood * .82);
        float streep = .5 + .5 * smoothstep(-.15, .15, sin((ll.x + ll.y) * 22.));
        k = mix(k, vec3(.010, .006, .005) * (1. + streep * 2.2), smoothstep(.35, .6, ma.g) * gebied * .95); k = mix(k, vec3(1., .62, .16), (smoothstep(.12, .3, ma.g) - smoothstep(.45, .62, ma.g)) * gebied);
        vec3 v = normalize(oog - vP); float rand = pow(1. - max(dot(vN, v), 0.), 3.2);
        k += rand * mix(vec3(.10, .24, .55), vec3(.30, .48, .72), licht) * 1.1;
        gl_FragColor = vec4(k, 1.); #include <colorspace_fragment>
      }`.replace(/; #include/, ';\n#include')}));
  scene.add(bol);
  const gloed = new THREE.Mesh(new THREE.SphereGeometry(STRAAL * 1.16, 96, 64), new THREE.ShaderMaterial({uniforms: {oog: u.oog, licht: u.licht}, side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 oog; uniform float licht; varying vec3 vP; void main(){ vec3 d = normalize(vP - oog); float dicht = length(cross(oog, d)); float a = exp(-(dicht - ${STRAAL.toFixed(1)}) / .42) * step(${(STRAAL * 0.999).toFixed(3)}, dicht); gl_FragColor = vec4(mix(vec3(.10,.26,.62), vec3(.36,.56,.85), licht) * a * .95, 1.);\n#include <colorspace_fragment>\n}`}));
  scene.add(gloed);

  // Lijnen met een vaste dikte op het scherm, als lint op de bol.
  const lint = (stukken: Lijnstuk[], kleur: string, dekking: number) => {
    const p: number[] = [], z: number[] = [], ix: number[] = [];
    for (const s of stukken) { const n = s.ll.length / 2; const q = (i: number) => new THREE.Vector3(...opBol([s.ll[2 * i] / 1000, s.ll[2 * i + 1] / 1000], 0.0006));
      for (let i = 0; i < n; i++) { const m = q(i), t = q(Math.min(n - 1, i + 1)).sub(q(Math.max(0, i - 1))); const zij = t.cross(m).normalize(); const k = p.length / 3; p.push(...m.toArray(), ...m.toArray()); z.push(...zij.toArray(), ...zij.negate().toArray()); if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('zij', new THREE.Float32BufferAttribute(z, 3)); ge.setIndex(ix);
    const m = new THREE.ShaderMaterial({uniforms: {dik: {value: 1}, kleur: {value: new THREE.Color(kleur)}, dekking: {value: dekking}}, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: 'attribute vec3 zij; uniform float dik; void main(){ vec4 a = modelViewMatrix * vec4(position, 1.0); vec3 p = position + zij * dik * -a.z * .00042; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'uniform vec3 kleur; uniform float dekking; void main(){ gl_FragColor = vec4(kleur, dekking);\n#include <colorspace_fragment>\n}'});
    const me = new THREE.Mesh(ge, m); me.frustumCulled = false; scene.add(me); return m;
  };
  const mid = new THREE.Vector3(...opBol([-75, 20], 0)).normalize(); const dicht = (s: Lijnstuk) => { const [x, y, z] = s.midden; return new THREE.Vector3(x, z, -y).dot(mid) > 0.55; };
  const grens = lint([...atlas.fijn.grens, ...atlas.fijn.kust].filter(dicht), plan.dag > 0.5 ? '#ffffff' : '#9fc0e8', plan.dag > 0.5 ? 0.35 : 0.26);
  const eigen = lint(ringen, '#ff2a40', 1);
  const punten: THREE.Mesh[] = []; let boog: THREE.Mesh | undefined, schaduw: THREE.Mesh | undefined, kop: THREE.Mesh | undefined; const lijnpunt: THREE.Vector3[] = [];
  if (plan.boog) {
    const [A, B] = [new THREE.Vector3(...opBol(plan.boog.van)).normalize(), new THREE.Vector3(...opBol(plan.boog.naar)).normalize()]; const w = A.angleTo(B);
    const op = (s: number, hoogte: number) => A.clone().multiplyScalar(Math.sin((1 - s) * w)).addScaledVector(B, Math.sin(s * w)).normalize().multiplyScalar(STRAAL * (1 + hoogte * 4 * s * (1 - s) + 0.002));
    for (let i = 0; i <= 200; i++) lijnpunt.push(op(i / 200, plan.boog.hoogte));
    const m = (k: string, o = 1) => new THREE.MeshBasicMaterial({color: k, transparent: o < 1, opacity: o, toneMapped: false, depthWrite: o === 1});
    boog = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lijnpunt), 400, 0.03, 10), m('#ffffff'));
    schaduw = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 101}, (_, i) => op(i / 100, 0.0005))), 400, 0.022, 6), m('#ff2a40', 0.55)); kop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), m('#ffffff'));
    scene.add(boog, schaduw, kop);
    for (const p of [A, B]) { const r = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.135, 48), new THREE.MeshBasicMaterial({color: '#ffffff', side: THREE.DoubleSide, toneMapped: false})); r.position.copy(p).multiplyScalar(STRAAL * 1.0025); r.lookAt(p.clone().multiplyScalar(50)); const d = new THREE.Mesh(new THREE.CircleGeometry(0.07, 40), new THREE.MeshBasicMaterial({color: '#ff2a40', side: THREE.DoubleSide, toneMapped: false})); d.position.copy(r.position); d.quaternion.copy(r.quaternion); scene.add(r, d); punten.push(r, d); }
  }
  const zet = (t: number) => {
    const s = bolCamera(plan.camera, t); camera.up.set(...s.op); zetCamera(camera, s); u.oog.value.copy(camera.position);
    const op = loop(t, ...plan.kleur); const terug = plan.kleurWeg && t < (plan.kleurWeg[2] ?? 1e9) ? 1 - 0.85 * loop(t, plan.kleurWeg[0], plan.kleurWeg[1]) : 1; u.rood.value = op * terug; eigen.uniforms.dekking.value = op; eigen.uniforms.dik.value = 4.2; grens.uniforms.dik.value = 1.3; u.gebied.value = plan.gebied ? loop(t, plan.gebied.van, plan.gebied.van + 0.6) : 0;
    if (plan.boog && boog && schaduw && kop) {
      const v = loop(t, plan.boog.begin, plan.boog.eind); const aan = t >= plan.boog.begin; boog.visible = schaduw.visible = kop.visible = aan; boog.geometry.setDrawRange(0, Math.floor(400 * v) * 60); schaduw.geometry.setDrawRange(0, Math.floor(400 * v) * 36); kop.position.copy(lijnpunt[Math.round(200 * v)]);
      punten.forEach((p, i) => { const k = loop(t, i < 2 ? plan.boog!.begin - 0.3 : plan.boog!.eind - 0.35, i < 2 ? plan.boog!.begin : plan.boog!.eind); p.visible = k > 0; p.scale.setScalar(Math.max(0.001, k)); });
    }
  };
  return {scene, camera, zet};
};
