import * as THREE from 'three';
import {buis, bundel, doos, ligger, plat, richt, rol, slijtage, plaat, staaf, vorm} from './gereedschap.ts';

/**
 * Een jaknikker van het gewone type, met een mechaniek dat klopt. De motor draait de krukken, de drijfstangen trekken de achterkant
 * van de balans op en neer en de kop houdt de stang precies recht, omdat zijn voorkant een cirkelboog om het draaipunt is.
 * De put staat op x = 0. Alle maten zijn meters.
 */
export const MAAT = {draai: [4, 6.5] as const, voor: 4, achter: 3.6, kruk: [7.45, 2.85] as const, straal: 1.12, stang: 3.66, drager: 3.15};

/** De stand van het mechaniek bij krukhoek h: de hoek van de balans en hoeveel de stang omhoog staat. */
export const stand = (h: number) => {
  const [ox, oy] = MAAT.draai; const [px, py] = [MAAT.kruk[0] + MAAT.straal * Math.cos(h), MAAT.kruk[1] + MAAT.straal * Math.sin(h)];
  // Snijpunt van de cirkel om het draaipunt en de cirkel om de krukpen, aan de kant waar de balans is.
  const [dx, dy] = [px - ox, py - oy]; const d = Math.hypot(dx, dy);
  const a = (MAAT.achter ** 2 - MAAT.stang ** 2 + d * d) / (2 * d); const k = Math.sqrt(Math.max(0, MAAT.achter ** 2 - a * a));
  const [rx, ry] = [ox + (a * dx - k * dy) / d, oy + (a * dy + k * dx) / d];
  const hoek = Math.atan2(ry - oy, rx - ox);
  return {hoek, pen: [px, py] as const, achter: [rx, ry] as const, op: -MAAT.voor * hoek};
};

export type Verf = {hoofd: THREE.Material; staal: THREE.Material; donker: THREE.Material; beton: THREE.Material; geel: THREE.Material; blank: THREE.Material; rubber: THREE.Material};
export const verf = (soort: 'film' | 'info'): Verf => {
  if (soort === 'info') {
    const m = (c: string) => new THREE.MeshStandardMaterial({color: c, roughness: 0.85, metalness: 0});
    return {hoofd: m('#DF0019'), staal: m('#9fb0bd'), donker: m('#33414d'), beton: m('#dfe3e6'), geel: m('#f2b632'), blank: m('#e9eef2'), rubber: m('#20272d')};
  }
  const ruw = plaat(slijtage(), false, [1.4, 1.4]);
  const m = (c: string, r: number, me: number, bult = 0.6) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: me, roughnessMap: ruw, bumpMap: ruw, bumpScale: bult});
  return {hoofd: m('#c4101f', 0.62, 0.15), staal: m('#6d7982', 0.62, 0.65), donker: m('#23292f', 0.7, 0.5), beton: m('#8f8a82', 1.25, 0, 2), geel: m('#d99a1c', 0.7, 0.1), blank: m('#cfd6dc', 0.35, 0.95, 0.2), rubber: m('#121416', 1.1, 0)};
};

export const maakJaknikker = (v: Verf) => {
  const g = new THREE.Group(); const [ox, oy] = MAAT.draai; const [cx, cy] = MAAT.kruk;
  const bij = (...o: THREE.Object3D[]) => g.add(...o);
  // Fundering en slede.
  bij(doos(9.6, 0.36, 3, v.beton, [6.6, 0.18, 0], 0.05));
  for (const z of [-0.78, 0.78]) bij(ligger([2, 0.55, z], [11.2, 0.55, z], 0.34, 0.36, v.donker));
  for (const x of [2.3, 4, 5.8, 7.4, 9.2, 11]) bij(ligger([x, 0.56, -0.78], [x, 0.56, 0.78], 0.22, 0.26, v.donker));
  // De bok: vier poten met kruisverband, een ladder en het lagerblok bovenin.
  for (const z of [-1, 1]) {
    bij(ligger([2.75, 0.72, z * 1.05], [ox - 0.12, oy - 0.42, z * 0.34], 0.26, 0.3, v.hoofd), ligger([5.55, 0.72, z * 1.05], [ox + 0.12, oy - 0.42, z * 0.34], 0.26, 0.3, v.hoofd));
    const punt = (u: number, voor: boolean): [number, number, number] => [(voor ? 2.75 : 5.55) + ((voor ? -0.12 : 0.12) + ox - (voor ? 2.75 : 5.55)) * u, 0.72 + (oy - 1.14) * u, z * (1.05 - 0.71 * u)];
    for (const u of [0.26, 0.52, 0.76]) bij(staaf(punt(u, true), punt(u, false), 0.055, v.hoofd));
    bij(staaf(punt(0.26, true), punt(0.52, false), 0.04, v.hoofd), staaf(punt(0.52, true), punt(0.26, false), 0.04, v.hoofd), staaf(punt(0.52, true), punt(0.76, false), 0.035, v.hoofd));
  }
  for (const u of [0.1, 0.3, 0.55]) { const x = 2.75 + 1.13 * u, y = 0.72 + 5.36 * u, z = 1.05 - 0.71 * u; bij(staaf([x, y, -z], [x, y, z], 0.05, v.hoofd)); }
  for (const z of [-0.2, 0.2]) bij(staaf([2.42, 0.4, z], [3.72, 6.1, z], 0.032, v.geel));
  for (let i = 1; i < 17; i++) { const u = i / 17; bij(staaf([2.42 + 1.3 * u, 0.4 + 5.7 * u, -0.2], [2.42 + 1.3 * u, 0.4 + 5.7 * u, 0.2], 0.022, v.geel, 8)); }
  bij(doos(0.8, 0.16, 1, v.hoofd, [ox, oy - 0.38, 0]), rol(0.17, 0.95, v.blank, [ox, oy, 0], 'z'));
  for (const z of [-0.4, 0.4]) bij(doos(0.5, 0.46, 0.2, v.donker, [ox, oy - 0.12, z], 0.08));
  // De balans met de kop. Alles hierin draait om het lager.
  const balans = new THREE.Group(); balans.position.set(ox, oy, 0);
  const arm = ligger([-3.35, 0.32, 0], [3.95, 0.32, 0], 0.5, 0.62, v.hoofd); arm.rotateY(Math.PI / 2); balans.add(arm);
  for (const x of [-2.6, -1.7, -0.8, 0.8, 1.7, 2.6]) for (const z of [-0.13, 0.13]) balans.add(doos(0.05, 0.5, 0.2, v.hoofd, [x, 0.32, z], 0.01));
  balans.add(doos(0.75, 0.12, 0.66, v.donker, [0, -0.02, 0]), doos(0.9, 0.06, 0.62, v.hoofd, [0, 0.66, 0]));
  const kop = new THREE.Shape(); const R = MAAT.voor; const [b1, b2] = [-0.47, 0.45];
  kop.absarc(0, 0, R - 0.05, Math.PI + b2, Math.PI + b1, true);
  kop.lineTo(-3.05, 0.95); kop.quadraticCurveTo(-2.75, 0.72, -2.72, 0.3); kop.quadraticCurveTo(-2.78, -0.35, -3.1, -0.62); kop.closePath();
  for (const z of [-0.24, 0.24]) balans.add(Object.assign(plat(kop, 0.05, v.hoofd, 0.01), {}).translateZ(z));
  const schil = new THREE.Shape(); schil.absarc(0, 0, R, Math.PI + b2, Math.PI + b1, true); schil.absarc(0, 0, R - 0.1, Math.PI + b1, Math.PI + b2, false); schil.closePath();
  balans.add(plat(schil, 0.62, v.hoofd, 0.015));
  for (const h of [-0.3, 0, 0.3]) { const p = [Math.cos(Math.PI + h) * 3.45, Math.sin(Math.PI + h) * 3.45]; balans.add(doos(0.8, 0.05, 0.44, v.donker, [p[0], p[1], 0], 0.01)); }
  // De dwarsbalk achterop waar de drijfstangen aan hangen.
  balans.add(rol(0.13, 2.5, v.donker, [MAAT.achter, 0, 0], 'z'), doos(0.5, 0.5, 0.5, v.donker, [MAAT.achter, 0.02, 0], 0.08));
  bij(balans);
  // Tandwielkast op zijn voet.
  const kast = new THREE.Shape(); kast.moveTo(-1.05, -0.75); kast.lineTo(1.05, -0.75); kast.lineTo(1.05, 0.05); kast.quadraticCurveTo(0.95, 0.72, 0.3, 0.78); kast.lineTo(-0.5, 0.72); kast.quadraticCurveTo(-1.05, 0.6, -1.05, 0); kast.closePath();
  const huis = plat(kast, 1.15, v.staal, 0.05); huis.position.set(cx, cy, 0); bij(huis);
  for (const z of [-0.6, 0.6]) { bij(rol(0.34, 0.12, v.staal, [cx, cy, z], 'z')); for (let i = 0; i < 8; i++) bij(rol(0.035, 0.05, v.blank, [cx + 0.27 * Math.cos((i * Math.PI) / 4), cy + 0.27 * Math.sin((i * Math.PI) / 4), z * 1.12], 'z', 0.035, 6)); }
  bij(doos(2.3, 0.1, 1.3, v.donker, [cx, cy - 0.8, 0]), doos(1.9, 1.35, 0.9, v.hoofd, [cx, 1.4, 0], 0.06));
  for (const x of [-0.7, 0, 0.7]) for (const z of [-0.47, 0.47]) bij(doos(0.06, 1.3, 0.1, v.hoofd, [cx + x, 1.4, z], 0.01));
  bij(rol(0.16, 2, v.blank, [cx, cy, 0], 'z'));
  // De krukken met contragewichten.
  const krukken = new THREE.Group(); krukken.position.set(cx, cy, 0);
  const slinger = new THREE.Shape(); slinger.moveTo(-0.45, -0.34); slinger.lineTo(2.1, -0.24); slinger.lineTo(2.1, 0.24); slinger.lineTo(-0.45, 0.34); slinger.quadraticCurveTo(-0.62, 0, -0.45, -0.34);
  const gewicht = new THREE.Shape(); gewicht.moveTo(0.75, 0.24); gewicht.lineTo(2.12, 0.24); gewicht.quadraticCurveTo(2.22, 0.95, 1.5, 1); gewicht.quadraticCurveTo(0.8, 0.92, 0.75, 0.24);
  for (const z of [-0.9, 0.9]) {
    const a = plat(slinger, 0.2, v.staal, 0.03); a.position.z = z; krukken.add(a);
    for (const s of [1, -1]) { const w = plat(gewicht, 0.3, v.hoofd, 0.05); w.position.z = z; if (s < 0) w.rotation.x = Math.PI; krukken.add(w); krukken.add(rol(0.06, 0.4, v.blank, [1.45, s * 0.42, z], 'z', 0.06, 6)); }
    krukken.add(rol(0.13, 0.46, v.blank, [MAAT.straal, 0, z + Math.sign(z) * 0.18], 'z'));
  }
  bij(krukken);
  const drijf = [-1.16, 1.16].map((z) => { const p = profiel2(MAAT.stang, v); p.userData.z = z; bij(p); return p; });
  // Motor, riemkast en schakelkast.
  bij(rol(0.44, 1.05, v.donker, [10.2, 1.3, 0.1], 'z'), rol(0.3, 1.25, v.staal, [10.2, 1.3, 0.1], 'z'), doos(1, 0.16, 1.3, v.donker, [10.2, 0.8, 0.1]), doos(0.34, 0.3, 0.34, v.staal, [10.2, 1.82, 0.1]));
  for (let i = 0; i < 9; i++) bij(rol(0.49, 0.03, v.staal, [10.2, 1.3, -0.36 + i * 0.115], 'z'));
  const riem = new THREE.Shape(); const [mx, my] = [10.2 - cx, 1.3 - cy]; const s = Math.atan2(my, mx); const nn = [-Math.sin(s), Math.cos(s)];
  riem.moveTo(nn[0] * 0.8, nn[1] * 0.8); riem.absarc(0, 0, 0.8, s + Math.PI / 2, s - Math.PI / 2, false); riem.lineTo(mx - nn[0] * 0.38, my - nn[1] * 0.38); riem.absarc(mx, my, 0.38, s - Math.PI / 2, s + Math.PI / 2, false); riem.closePath();
  const riemkast = plat(riem, 0.26, v.geel, 0.05); riemkast.position.set(cx, cy, -1.5); bij(riemkast);
  // Hekwerk voor de krukken.
  const hoekig: [number, number][] = [[5.9, 1.75], [9.4, 1.75], [9.4, -1.9], [5.9, -1.9]];
  hoekig.slice(0, 2).forEach((p, i) => { const q = hoekig[i + 1]; for (const y of [0.75, 1.2, 1.65]) bij(staaf([p[0], y, p[1]], [q[0], y, q[1]], 0.028, v.geel)); });
  for (const x of [5.9, 6.78, 7.65, 8.52, 9.4]) bij(staaf([x, 0.3, 1.75], [x, 1.68, 1.75], 0.035, v.geel));
  // De putmond: flenzen, afsluiters en de pakkingbus waar de stang doorheen gaat.
  for (const [r, y, h] of [[0.5, 0.1, 0.2], [0.24, 0.42, 0.5], [0.42, 0.62, 0.12], [0.42, 0.76, 0.12], [0.2, 1, 0.5], [0.34, 1.2, 0.1], [0.13, 1.42, 0.4], [0.2, 1.62, 0.12]] as const) bij(rol(r, h, h < 0.15 ? v.blank : v.staal, [0, y, 0], 'y', r, 28));
  for (let i = 0; i < 10; i++) bij(rol(0.035, 0.34, v.blank, [0.36 * Math.cos((i * Math.PI) / 5), 0.69, 0.36 * Math.sin((i * Math.PI) / 5)], 'y', 0.035, 6));
  bij(rol(0.11, 1.5, v.staal, [-0.75, 1, 0], 'x'), rol(0.2, 0.3, v.hoofd, [-0.72, 1, 0], 'x'), rol(0.24, 0.07, v.blank, [-1.05, 1, 0], 'x'), rol(0.24, 0.07, v.blank, [-0.42, 1, 0], 'x'), staaf([-0.72, 1.1, 0], [-0.72, 1.5, 0], 0.035, v.blank));
  const wiel = vorm(new THREE.TorusGeometry(0.2, 0.026, 10, 28), v.geel, [-0.72, 1.5, 0]); wiel.rotation.x = Math.PI / 2; bij(wiel);
  for (const h of [0, 1, 2]) bij(staaf([-0.72 + 0.2 * Math.cos(h * 2.1), 1.5, 0.2 * Math.sin(h * 2.1)], [-0.72, 1.5, 0], 0.016, v.geel, 6));
  // De gladde stang met zijn drager. Die gaan recht op en neer.
  const gang = new THREE.Group(); gang.add(rol(0.05, 7, v.blank, [0, -2.9, 0]), doos(0.3, 0.16, 0.78, v.donker, [0, 0, 0], 0.04), rol(0.08, 0.2, v.blank, [0, 0.16, 0])); bij(gang);
  const kabels = [-0.3, 0.3].map((z) => { const m = vorm(new THREE.BufferGeometry(), v.blank); m.userData.z = z; bij(m); return m; });
  bij(buis([[-1.3, 1, 0], [-2.2, 1, 0], [-2.2, 0.35, 0], [-2.2, 0.35, -4.2], [-9, 0.35, -4.2]], 0.11, v.staal, 24));
  const zet = (h: number) => {
    const s0 = stand(h); balans.rotation.z = s0.hoek; krukken.rotation.z = h;
    for (const d of drijf) richt(d, [s0.pen[0], s0.pen[1], d.userData.z], [s0.achter[0], s0.achter[1], d.userData.z]);
    const y = MAAT.drager + s0.op; gang.position.y = y;
    const top = Math.PI + s0.hoek + b1 + 0.05;
    for (const k of kabels) {
      const p: THREE.Vector3[] = []; for (let i = 0; i <= 12; i++) { const a = Math.min(Math.PI, top) + (Math.PI - Math.min(Math.PI, top)) * (i / 12); p.push(new THREE.Vector3(ox + Math.cos(a) * (R + 0.02), oy + Math.sin(a) * (R + 0.02), k.userData.z)); }
      p.push(new THREE.Vector3(0, y, k.userData.z)); k.geometry.dispose();
      const pad = new THREE.CurvePath<THREE.Vector3>(); for (let i = 1; i < p.length; i++) if (p[i].distanceTo(p[i - 1]) > 1e-4) pad.add(new THREE.LineCurve3(p[i - 1], p[i]));
      k.geometry = new THREE.TubeGeometry(pad as unknown as THREE.Curve<THREE.Vector3>, 48, 0.03, 8);
    }
    return s0;
  };
  for (const o of [balans, krukken, gang]) { bundel(o); o.userData.los = true; }
  for (const o of [...drijf, ...kabels]) o.userData.los = true;
  for (const d of drijf) bundel(d);
  bundel(g); zet(0);
  return {groep: g, zet};
};
const profiel2 = (l: number, v: Verf) => { const g = new THREE.Group(); g.add(ligger([0, -l / 2 + 0.1, 0], [0, l / 2 - 0.1, 0], 0.16, 0.2, v.staal)); for (const y of [-l / 2, l / 2]) { g.add(rol(0.2, 0.2, v.donker, [0, y, 0], 'z'), rol(0.1, 0.26, v.blank, [0, y, 0], 'z')); } return g; };
