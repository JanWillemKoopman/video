// Overgenomen van claude/explainer-1-0, commit 7b9abd4, src/atelier/b3/licht.ts. Zie docs/library/integration.md: na het samenvoegen van die branch wijst dit bestand terug naar het origineel.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {kaart as kaartkleuren, kleuren} from '../../../themas/nos/tokens.ts';
import {doek, plaat, ruis, wolk} from './gereedschap.ts';

/**
 * Het licht en de materialen van stijl B3: daglicht, een lichte omgeving, zachte schaduwen en weinig glans.
 * De basis komt uit `src/themas/nos/tokens.ts`. Alleen wat daar niet in staat, zoals steen en metaal, heeft hier een eigen kleur.
 */
export const B3 = {
  // Wat uit de huisstijl komt.
  studio: kleuren.achtergrond, wit: kleuren.wit, rood: kleuren.rood, donkerrood: kleuren.donkerrood, inkt: kleuren.tekst, grijs: kleuren.tekst2, water: kaartkleuren.water, diep: kaartkleuren.diep, land: kaartkleuren.land,
  // Secundaire voorwerpen zijn gedempt blauwgrijs, verlopend van licht naar donker.
  blauw1: '#C9D6E0', blauw2: '#8FA6B7', blauw3: '#4E687C', blauw4: '#2C4254',
  // Alleen waar de inhoud erom vraagt.
  olie: '#17120F', lichteOlie: '#C98A2B', beton: '#DDDFE0', staal: '#C3CCD3', gras: '#C9D6B4', helm: '#F0B323',
  lagen: ['#D9D2BE', '#E8DCC4', '#D6DADD', '#E3D3B8', '#BFC8CE', '#CFD5D9'],
} as const;

/** Een zachte studio als omgeving: wit van boven, iets koeler aan de horizon en een warme weerkaatsing van de vloer. */
export const omgeving = (r: THREE.WebGLRenderer, sterkte = 1) => {
  const s = new THREE.Scene(); const g = new THREE.SphereGeometry(10, 32, 24); const p = g.attributes.position; const k = new Float32Array(p.count * 3); const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; if (y > 0) c.set('#dfe8ef').lerp(new THREE.Color('#ffffff'), y ** 0.6); else c.set('#dfe8ef').lerp(new THREE.Color('#d8d5d0'), -y); c.multiplyScalar(sterkte).toArray(k, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(k, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
  // Twee grote lichtvlakken geven metaal en glas een rustige, leesbare glans.
  for (const [x, y, z, b, h, l] of [[-6, 6, 4, 5, 7, 5], [7, 4, 2, 2, 8, 3]] as const) { const v = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({color: new THREE.Color(l, l, l)})); v.position.set(x, y, z); v.lookAt(0, 0, 0); s.add(v); }
  const pm = new THREE.PMREMGenerator(r); const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
};

/** Zon van linksboven voor, met een zachte schaduw. `volg` houdt de schaduwkaart scherp rond het punt waar de camera kijkt. */
export const daglicht = (scene: THREE.Scene, {kracht = 2.5, vul = 0.55, zacht = 7, maat = 4096, richting = [-0.55, 0.85, 0.5] as [number, number, number]} = {}) => {
  const zon = new THREE.DirectionalLight('#fff8ee', kracht); zon.castShadow = true; zon.shadow.mapSize.set(maat, maat); zon.shadow.radius = zacht; zon.shadow.blurSamples = 16; zon.shadow.bias = -0.0002; zon.shadow.normalBias = 0.03;
  const hemel = new THREE.HemisphereLight('#ffffff', '#dfe4e8', vul); scene.add(zon, zon.target, hemel);
  const volg = ([x, y, z]: [number, number, number], wijd: number, diep = 120) => { zon.target.position.set(x, y, z); const d = new THREE.Vector3(...richting).normalize().multiplyScalar(diep / 2); zon.position.set(x + d.x, y + d.y, z + d.z); Object.assign(zon.shadow.camera, {left: -wijd, right: wijd, top: wijd, bottom: -wijd, near: 1, far: diep}); zon.shadow.camera.updateProjectionMatrix(); zon.target.updateMatrixWorld(); };
  return {zon, hemel, volg};
};

/** Fijne, nauwelijks zichtbare oneffenheid, zodat vlakken niet van plastic lijken. */
let korrelplaat: THREE.Texture | undefined;
const korrel = () => korrelplaat ??= plaat(doek(512, 512, (d) => { for (let i = 0; i < 512 * 512; i++) { const [x, y] = [i % 512, (i / 512) | 0]; const v = 200 + 70 * (wolk(x / 50, y / 50, 4, 3) - 0.5) + 26 * (ruis(x / 2, y / 2, 9) - 0.5); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } }), false, [2, 2]);
/** Een oppervlak in B3. Gelakt staal, blank metaal, beton en rubber verschillen alleen in ruwheid en metaal. */
export const stof = (kleur: string, soort: 'lak' | 'metaal' | 'mat' | 'rubber' = 'mat') => {
  const [ruw, metaal] = {lak: [0.5, 0.05], metaal: [0.36, 0.55], mat: [0.92, 0], rubber: [0.8, 0]}[soort];
  return new THREE.MeshStandardMaterial({color: kleur, roughness: ruw, metalness: metaal, roughnessMap: korrel()});
};
export const verfB3 = () => ({hoofd: stof(B3.blauw3, 'lak'), staal: stof(B3.staal, 'metaal'), donker: stof(B3.blauw4, 'lak'), beton: stof(B3.beton), geel: stof(B3.blauw1, 'lak'), blank: stof('#E9EEF2', 'metaal'), rubber: stof('#2A2F34', 'rubber'), accent: stof(B3.rood, 'lak')});

/** Een vloer die zelf niet te zien is en alleen de schaduw opvangt. Zo blijft de achtergrond precies de kleur van de huisstijl. */
export const schaduwvloer = (maat = 400, sterkte = 0.2) => { const v = new THREE.Mesh(new THREE.PlaneGeometry(maat, maat), new THREE.ShadowMaterial({color: '#20384A', opacity: sterkte})); v.rotation.x = -Math.PI / 2; v.receiveShadow = true; return v; };

export type Achtergrond = {boven: string; onder: string; /** Hoogte van de horizon op het scherm, van 0 (onder) tot 1. */ horizon?: number};
/**
 * Het tekenwerk van B3. Eerst de scène met gladde randen, dan zachte contactschaduwen in hoeken en naden op halve maat, en dan alles over
 * de achtergrond uit de huisstijl. Kleuren onder 82 procent helderheid blijven precies wat ze zijn, daarboven loopt het licht zacht dicht.
 */
export const tekenaar = (r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, b: number, h: number, {straal = 0.9, sterkte = 1, grond = {boven: B3.studio, onder: B3.studio} as Achtergrond | null, max = 90} = {}) => {
  r.toneMapping = THREE.NoToneMapping; r.shadowMap.type = THREE.VSMShadowMap; scene.background = null; r.setClearColor(0x000000, 0);
  const beeld = new THREE.WebGLRenderTarget(b, h, {type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(b, h, THREE.UnsignedIntType)});
  const [b2, h2] = [b >> 1, h >> 1]; const half = () => new THREE.WebGLRenderTarget(b2, h2, {type: THREE.UnsignedByteType, depthBuffer: false}); const [a1, a2] = [half(), half()];
  const punt = 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const diepte = `uniform sampler2D dz; uniform vec2 nv; uniform vec2 pj; varying vec2 q;
    float ver(vec2 p){ float z = texture2D(dz, p).r * 2. - 1.; return 2. * nv.x * nv.y / (nv.y + nv.x - z * (nv.y - nv.x)); }
    vec3 pos(vec2 p, float z){ return vec3((p * 2. - 1.) * pj * z, -z); }`;
  const u = {dz: {value: beeld.depthTexture}, nv: {value: new THREE.Vector2()}, pj: {value: new THREE.Vector2()}};
  const ao = new FullScreenQuad(new THREE.ShaderMaterial({uniforms: {...u, px: {value: new THREE.Vector2(1 / b2, 1 / h2)}, straal: {value: straal}, verst: {value: max}}, vertexShader: punt, fragmentShader: `${diepte} uniform vec2 px; uniform float straal, verst;
    void main(){ float z = ver(q); if (z > nv.y * .98) { gl_FragColor = vec4(1.); return; }
      vec3 P = pos(q, z); float l = ver(q - vec2(px.x, 0.)), rr = ver(q + vec2(px.x, 0.)), o = ver(q - vec2(0., px.y)), n = ver(q + vec2(0., px.y));
      vec3 dx = abs(l - z) < abs(rr - z) ? P - pos(q - vec2(px.x, 0.), l) : pos(q + vec2(px.x, 0.), rr) - P; vec3 dy = abs(o - z) < abs(n - z) ? P - pos(q - vec2(0., px.y), o) : pos(q + vec2(0., px.y), n) - P;
      vec3 N = normalize(cross(dx, dy)); vec2 rs = straal / (2. * pj * z); rs *= min(1., .12 / rs.y); float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; float s = 0.;
      for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12.; float a = a0 + f * 15.08; vec2 p = q + vec2(cos(a), sin(a)) * rs * f; vec3 v = pos(p, ver(p)) - P; float d2 = dot(v, v); float w = max(0., 1. - d2 / (straal * straal)); s += w * max(0., dot(v, N) - .012 * straal - .0008 * z) / sqrt(d2 + .0001); }
      float a = 1. - clamp(s / 12. * 2.1, 0., 1.); gl_FragColor = vec4(mix(a, 1., smoothstep(verst * .6, verst, z))); }`}));
  const waas = new FullScreenQuad(new THREE.ShaderMaterial({uniforms: {...u, bron: {value: null as THREE.Texture | null}, stap: {value: new THREE.Vector2()}}, vertexShader: punt, fragmentShader: `${diepte} uniform sampler2D bron; uniform vec2 stap;
    void main(){ float z = ver(q), s = 0., w = 0.; for (int i = -4; i <= 4; i++) { vec2 p = q + stap * float(i); float g = exp(-float(i * i) / 9.) * exp(-abs(ver(p) - z) / (.02 * z)); s += g * texture2D(bron, p).r; w += g; } gl_FragColor = vec4(s / w); }`}));
  const mix = new FullScreenQuad(new THREE.ShaderMaterial({uniforms: {bl: {value: beeld.texture}, ao: {value: a1.texture}, kr: {value: sterkte}, bo: {value: new THREE.Color(grond?.boven ?? B3.studio)}, on: {value: new THREE.Color(grond?.onder ?? B3.studio)}, ho: {value: grond?.horizon ?? 0.5}, vol: {value: grond ? 1 : 0}}, vertexShader: punt, toneMapped: false, blending: THREE.NoBlending, fragmentShader: `uniform sampler2D bl, ao; uniform float kr, ho, vol; uniform vec3 bo, on; varying vec2 q;
    vec3 zacht(vec3 c){ return mix(c, .82 + .18 * (1. - exp(-(c - .82) / .18)), step(.82, c)); }
    void main(){ vec4 c = texture2D(bl, q); vec3 k = c.a > 0. ? zacht(c.rgb / c.a) : vec3(0.); vec3 a = mix(on, bo, smoothstep(ho - .35, ho + .35, q.y)); float dek = mix(c.a, 1., vol); k = mix(mix(k, a, vol), k, c.a);
      float s = mix(1., texture2D(ao, q).r, kr); k *= mix(vec3(.34, .40, .47), vec3(1.), s); gl_FragColor = vec4(k, 1.);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * dek, dek);\n}`}));
  const teken = () => {
    u.nv.value.set(camera.near, camera.far); u.pj.value.set(Math.tan((camera.fov * Math.PI) / 360) * (b / h), Math.tan((camera.fov * Math.PI) / 360));
    r.setRenderTarget(beeld); r.clear(); r.render(scene, camera);
    const pas = (q: FullScreenQuad, naar: THREE.WebGLRenderTarget | null) => { r.setRenderTarget(naar); q.render(r); };
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; pas(ao, a1); const w = waas.material as THREE.ShaderMaterial; w.uniforms.bron.value = a1.texture; w.uniforms.stap.value.set(1 / b2, 0); pas(waas, a2); w.uniforms.bron.value = a2.texture; w.uniforms.stap.value.set(0, 1 / h2); pas(waas, a1); pas(mix, null); r.shadowMap.autoUpdate = auto;
  };
  return {teken, grond: (g: Achtergrond) => { const m = (mix.material as THREE.ShaderMaterial).uniforms; m.bo.value.set(g.boven); m.on.value.set(g.onder); m.ho.value = g.horizon ?? 0.5; }, straal: (x: number) => { (ao.material as THREE.ShaderMaterial).uniforms.straal.value = x; }};
};
