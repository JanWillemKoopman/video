import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {bundel, buis, doos, plat, richt, rol, staaf, vatvorm, vorm} from '../gereedschap.ts';
import {B3, stof} from './licht.ts';

/** Losse voorwerpen in B3. Ze weten niets van het onderwerp en zijn overal te gebruiken. Maten in meters, met de voet op nul. */

/** Een olievat met ribben, een verzonken deksel en twee schroefdoppen, als één vorm voor veel exemplaren tegelijk. */
export const vatMetDoppen = (n = 40) => {
  const delen = [vatvorm(n), new THREE.CylinderGeometry(0.055, 0.06, 0.05, 18).translate(0.24, 1.27, 0), new THREE.CylinderGeometry(0.03, 0.033, 0.04, 14).translate(-0.27, 1.265, 0.04)].map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); return q; });
  return mergeGeometries(delen)!;
};
/** Glas: bijna onzichtbaar recht van voren en lichter aan de rand, zodat de vorm leesbaar blijft. */
export const glasstof = (kleur = '#8FB3C9', dekking = 0.05, rand = 0.7) => {
  const m = new THREE.MeshStandardMaterial({color: kleur, roughness: 0.08, metalness: 0, transparent: true, opacity: dekking, depthWrite: false, side: THREE.DoubleSide});
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fr = pow(1. - abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.4); diffuseColor.a = mix(diffuseColor.a, ${rand.toFixed(2)}, fr);\n#include <opaque_fragment>`); };
  return m;
};
/** Een staande vakman met helm en hesje, zonder gezicht. Het is een telteken, geen persoon. */
export const maakMens = () => {
  const g = new THREE.Group(); const pak = stof(B3.blauw3), hes = stof(B3.blauw2), huid = stof('#C9A58A'), helm = stof(B3.helm, 'lak'), schoen = stof(B3.blauw4);
  const lijf = vorm(new THREE.LatheGeometry([[0, 0.8], [0.17, 0.8], [0.175, 0.95], [0.19, 1.15], [0.215, 1.34], [0.19, 1.45], [0.09, 1.51], [0, 1.52]].map(([x, y]) => new THREE.Vector2(x, y)), 28), hes); lijf.scale.z = 0.66; g.add(lijf);
  for (const k of [-1, 1]) {
    g.add(staaf([k * 0.09, 0.08, 0], [k * 0.085, 0.84, 0], 0.078, pak, 18), doos(0.12, 0.09, 0.27, schoen, [k * 0.095, 0.045, 0.045], 0.03));
    g.add(staaf([k * 0.235, 1.38, 0], [k * 0.27, 1.07, 0.02], 0.052, hes, 16), staaf([k * 0.27, 1.07, 0.02], [k * 0.26, 0.8, 0.09], 0.043, pak, 16), vorm(new THREE.SphereGeometry(0.052, 16, 12), huid, [k * 0.26, 0.76, 0.1]), vorm(new THREE.SphereGeometry(0.06, 16, 12), hes, [k * 0.225, 1.39, 0]));
  }
  g.add(rol(0.05, 0.12, huid, [0, 1.53, 0])); const hoofd = vorm(new THREE.SphereGeometry(0.108, 24, 18), huid, [0, 1.65, 0]); hoofd.scale.set(0.9, 1.08, 1); g.add(hoofd);
  const kap = vorm(new THREE.SphereGeometry(0.135, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), helm, [0, 1.685, 0]); kap.scale.y = 0.95; g.add(kap, rol(0.158, 0.014, helm, [0, 1.685, 0.014], 'y', 0.158, 28), doos(0.03, 0.02, 0.24, helm, [0, 1.812, 0], 0.01));
  return bundel(g);
};
/**
 * Een vakman als figuur uit een architectenmaquette: echte verhoudingen, een houding, een jas met banden en een helm, en bewust geen gezicht.
 * Het is een telteken, geen persoon. `houding` 0 staat recht, 1 heeft een hand in de zij, 2 stapt.
 */
export const maakVakman = (houding: 0 | 1 | 2 | number = 0) => {
  const g = new THREE.Group(); const broek = stof(B3.blauw4), jas = stof('#DDE4EA'), band = stof('#F4F7F9', 'lak'), hes = stof(B3.blauw3), huid = stof('#B99A84'), helm = stof(B3.helm, 'lak'), laars = stof('#2A3138');
  const huls = (pr: [number, number, number][], m: THREE.Material, dik = 1, n = 26) => { const punten = pr.map(([, y]) => y); const o = vorm(new THREE.CylinderGeometry(1, 1, 1, n, pr.length - 1, false), m); const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const k = Math.round((0.5 - q.getY(i)) * (pr.length - 1)); const [r, y, z] = pr[k]; const l = Math.hypot(q.getX(i), q.getZ(i)) > 0.5 ? 1 : 0; const a = Math.atan2(q.getZ(i), q.getX(i)); q.setXYZ(i, l * r * Math.cos(a), y, z + l * r * dik * Math.sin(a)); } void punten; o.geometry.computeVertexNormals(); return o; };
  // Romp: schouders breder dan de heup, jas die onderaan licht uitloopt.
  g.add(huls([[0.055, 1.52, 0], [0.085, 1.49, 0], [0.19, 1.44, 0], [0.212, 1.37, 0.005], [0.2, 1.24, 0.01], [0.182, 1.1, 0.01], [0.178, 1, 0.005], [0.19, 0.88, 0], [0.19, 0.84, 0]], hes, 0.6)); g.add(huls([[0.196, 1.17, 0.01], [0.192, 1.11, 0.01]], band, 0.62), huls([[0.193, 1.03, 0.006], [0.191, 0.975, 0.004]], band, 0.62));
  const stap = houding === 2 ? 0.17 : 0;
  for (const k of [-1, 1]) {
    const knie: [number, number, number] = [k * 0.1, 0.49, stap ? k * 0.1 + 0.05 : 0.015], voet: [number, number, number] = [k * 0.108, 0.1, k * stap], heup: [number, number, number] = [k * 0.088, 0.86, 0];
    g.add(tak(heup, knie, 0.092, 0.066, broek), tak(knie, voet, 0.064, 0.05, broek), vorm(new THREE.SphereGeometry(0.066, 18, 14), broek, knie)); const schoen = doos(0.1, 0.085, 0.27, laars, [voet[0], 0.045, voet[2] + 0.05], 0.035); schoen.rotation.y = k * 0.16; g.add(schoen, tak([voet[0], 0.2, voet[2] * 0.95], voet, 0.058, 0.056, laars));
    const schouder: [number, number, number] = [k * 0.205, 1.4, 0]; const elleboog: [number, number, number] = houding === 1 && k > 0 ? [0.4, 1.17, -0.05] : [k * 0.262, 1.12, stap ? -k * 0.11 : -0.01]; const hand: [number, number, number] = houding === 1 && k > 0 ? [0.235, 0.99, 0.07] : [k * 0.262, 0.88, stap ? -k * 0.13 + 0.08 : 0.07];
    g.add(vorm(new THREE.SphereGeometry(0.066, 18, 14), jas, schouder), tak(schouder, elleboog, 0.064, 0.05, jas), vorm(new THREE.SphereGeometry(0.05, 16, 12), jas, elleboog), tak(elleboog, hand, 0.049, 0.037, jas)); const h0 = vorm(new THREE.SphereGeometry(0.044, 16, 12), huid, hand); h0.scale.set(0.8, 1.25, 0.9); g.add(h0);
  }
  g.add(tak([0, 1.48, 0], [0, 1.58, 0.012], 0.052, 0.05, huid)); const hoofd = vorm(new THREE.SphereGeometry(0.1, 28, 22), huid, [0, 1.665, 0.015]); hoofd.scale.set(0.84, 1.16, 1); g.add(hoofd);
  const kap = vorm(new THREE.SphereGeometry(0.126, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), helm, [0, 1.7, 0.008]); kap.scale.set(0.94, 0.92, 1.12); g.add(kap); const klep = vorm(new THREE.CylinderGeometry(0.13, 0.136, 0.014, 32), helm, [0, 1.702, 0.03]); klep.scale.set(0.95, 1, 1.24); g.add(klep, doos(0.026, 0.02, 0.2, helm, [0, 1.813, 0.008], 0.009));
  return bundel(g);
};
/** Een taps toelopende staaf tussen twee punten, voor armen en benen. */
const tak = (a: [number, number, number], b: [number, number, number], ra: number, rb: number, m: THREE.Material) => richt(vorm(new THREE.CylinderGeometry(rb, ra, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), 18), m), a, b);
/** Een boortoren: vier poten die naar elkaar lopen, kruisverband, een boorvloer en de boorstang. Ongeveer 5 meter hoog, in verhouding verkleind. */
export const maakBoortoren = () => {
  const g = new THREE.Group(); const s = stof(B3.blauw3, 'lak'), l = stof(B3.blauw1, 'lak'), d = stof(B3.blauw4, 'lak'); const [b, t, H, v] = [0.72, 0.17, 4.9, 0.62];
  const punt = (x: number, z: number, u: number): [number, number, number] => [x * (b + (t - b) * u), v + (H - v) * u, z * (b + (t - b) * u)]; const ho: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; const lagen = [0, 0.2, 0.38, 0.54, 0.68, 0.8, 0.9, 1];
  ho.forEach(([x, z], i) => { const [x2, z2] = ho[(i + 1) % 4]; g.add(staaf(punt(x, z, 0), punt(x, z, 1), 0.05, s, 8)); for (let k = 1; k < lagen.length; k++) { g.add(staaf(punt(x, z, lagen[k]), punt(x2, z2, lagen[k]), 0.03, s, 6), staaf(punt(x, z, lagen[k - 1]), punt(x2, z2, lagen[k]), 0.024, s, 6), staaf(punt(x2, z2, lagen[k - 1]), punt(x, z, lagen[k]), 0.024, s, 6)); } });
  for (const [x, z] of ho) g.add(doos(0.14, v, 0.14, d, [x * b, v / 2, z * b], 0.02)); g.add(doos(2, 0.14, 2, l, [0, v, 0], 0.03), doos(0.55, 0.2, 0.55, d, [0, H + 0.08, 0], 0.04), rol(0.05, H - 0.2, l, [0, H / 2 + 0.1, 0], 'y', 0.05, 10), doos(0.24, 0.42, 0.24, d, [0, 2.7, 0], 0.05), doos(0.7, 0.55, 0.6, l, [1.2, v + 0.3, -0.5], 0.05), doos(2.9, 0.1, 2.4, l, [0.2, 0.05, 0], 0.03));
  return bundel(g);
};
/** Een olietanker, 10 eenheden lang, met de boeg naar +x. De waterlijn ligt op nul. */
export const maakTanker = () => {
  const g = new THREE.Group(); const romp = stof(B3.blauw4, 'lak'), dek = stof(B3.blauw2), wit = stof('#F4F6F8', 'lak'), onder = stof('#9C4A45', 'lak'), leiding = stof(B3.staal, 'metaal');
  const vlak = (k: number) => { const s = new THREE.Shape(); s.moveTo(-5, -0.72 * k); s.lineTo(3.1, -0.82 * k); s.bezierCurveTo(4.2, -0.8 * k, 4.8, -0.35 * k, 5.05, 0); s.bezierCurveTo(4.8, 0.35 * k, 4.2, 0.8 * k, 3.1, 0.82 * k); s.lineTo(-5, 0.72 * k); s.closePath(); return s; };
  const laag = (s: THREE.Shape, y: number, dik: number, m: THREE.Material) => { const o = plat(s, dik, m, 0.02); o.rotation.x = -Math.PI / 2; o.position.y = y; return o; };
  g.add(laag(vlak(0.97), 0.02, 0.24, onder), laag(vlak(1), 0.52, 0.8, romp), laag(vlak(0.93), 0.94, 0.06, dek));
  g.add(doos(0.9, 1.15, 1.25, wit, [-4.15, 1.5, 0], 0.04), doos(0.55, 0.3, 1.5, wit, [-4, 2.15, 0], 0.03), doos(0.03, 0.13, 1.4, romp, [-3.72, 2.17, 0], 0.01), rol(0.19, 0.75, romp, [-4.72, 1.85, 0], 'y', 0.16), staaf([-4.1, 2.3, 0], [-4.1, 2.85, 0], 0.025, wit));
  for (const y of [0.72, 1, 1.28, 1.56, 1.84]) g.add(doos(0.03, 0.08, 1.08, romp, [-3.69, y + 0.1, 0], 0.01));
  for (const z of [-0.13, 0, 0.13]) g.add(rol(0.032, 6.6, leiding, [0.1, 1.08, z], 'x', 0.032, 12)); for (let x = -2.8; x < 3.3; x += 0.75) g.add(doos(0.05, 0.1, 0.46, dek, [x, 1.02, 0], 0.01)); for (const x of [-2.3, -1.1, 1.3, 2.5]) for (const z of [-0.42, 0.42]) g.add(rol(0.09, 0.12, leiding, [x, 1.02, z]));
  for (const z of [-0.6, 0.6]) g.add(rol(0.03, 1.15, leiding, [0.1, 1.08, z * 0.5], 'z', 0.03, 10)); g.add(staaf([0.1, 0.95, 0], [0.1, 2, 0], 0.05, wit), staaf([0.1, 1.95, 0], [1.05, 1.5, 0], 0.03, wit), staaf([4.35, 0.95, 0], [4.35, 1.5, 0], 0.03, wit));
  return bundel(g);
};
/** Een slagboom op een sokkel. `zet(1)` is dicht. De boom is `lang` en wijst naar -z als hij dicht is. */
export const maakSlagboom = (lang: number) => {
  const g = new THREE.Group(); const wit = stof('#FFFFFF', 'lak'), rood = stof(B3.rood, 'lak'); g.add(doos(0.75, 1.7, 0.75, stof(B3.blauw1, 'lak'), [0, 0.85, 0], 0.08), doos(0.95, 0.14, 0.95, stof(B3.blauw3, 'lak'), [0, 0.07, 0], 0.03));
  const arm = new THREE.Group(); arm.position.set(0, 1.42, 0); const n = Math.round(lang / 0.85); for (let i = 0; i < n; i++) arm.add(doos(0.16, 0.3, lang / n + 0.002, i % 2 ? rood : wit, [0.48, 0, -(i + 0.5) * (lang / n)], 0.01)); arm.add(doos(0.3, 0.5, 0.9, stof(B3.blauw3, 'lak'), [0.48, 0, 0.5], 0.05), rol(0.12, 0.4, stof(B3.staal, 'metaal'), [0.3, 0, 0], 'x')); g.add(arm); bundel(arm); arm.userData.los = true; bundel(g);
  return {groep: g, zet: (u: number) => { arm.rotation.x = (1 - u) * 1.35; }};
};
/** Een stalen uitloop boven een glas, met een bocht en een flens. De opening staat op [0, 0, 0] en wijst omlaag. */
export const maakUitloop = () => { const g = new THREE.Group(); const m = stof(B3.blauw3, 'lak'), f = stof(B3.staal, 'metaal'); g.add(buis([[0, 0, 0], [0, 1.5, 0], [0, 1.5, -6]], 0.3, m, 30), rol(0.4, 0.12, f, [0, 0.06, 0]), rol(0.42, 0.1, f, [0, 1.5, -1.3], 'z'), rol(0.42, 0.1, f, [0, 1.5, -1.45], 'z'), rol(0.19, 0.16, stof('#1B1D20'), [0, 0.0, 0])); return bundel(g); };
