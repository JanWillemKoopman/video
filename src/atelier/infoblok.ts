import * as THREE from 'three';
import type {Bouwer} from './drie.tsx';
import {bundel, doek, klem, loop, plaat, rol, toeval, uit3, vatvorm, vorm, ruis, staaf} from './gereedschap.ts';
import {maakJaknikker, verf} from './jaknikker.ts';

/** Ontwerprichting B1: een lichte, licht gekantelde infographic. Een blok aarde op een witte ondergrond met dezelfde jaknikker. */
export const infoblok = (plan: {lagen: number; kleur: number; deel: number}): Bouwer => (r, b, h) => {
  r.toneMapping = THREE.NoToneMapping; const scene = new THREE.Scene(); scene.background = new THREE.Color('#f4f6f8');
  const zon = new THREE.DirectionalLight('#ffffff', 1.9); zon.position.set(-18, 34, 26); zon.castShadow = true; zon.shadow.mapSize.set(4096, 4096); zon.shadow.radius = 6; zon.shadow.normalBias = 0.05; Object.assign(zon.shadow.camera, {left: -26, right: 26, top: 30, bottom: -30, near: 1, far: 110}); scene.add(zon, new THREE.HemisphereLight('#ffffff', '#dfe6ec', 2.1));
  const vloer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({opacity: 0.16, color: '#22384a'})); vloer.rotation.x = -Math.PI / 2; vloer.position.y = -17.3; vloer.receiveShadow = true; scene.add(vloer);
  const spikkel = (basis: string, punt: string, n: number, maat: [number, number], zaad: number) => { const c = doek(1024, 512, (d) => { const k = new THREE.Color(basis); for (let i = 0; i < 1024 * 512; i++) { d[i * 4] = k.r ** (1 / 2.2) * 255; d[i * 4 + 1] = k.g ** (1 / 2.2) * 255; d[i * 4 + 2] = k.b ** (1 / 2.2) * 255; d[i * 4 + 3] = 255; } }); const g = c.getContext('2d')!; const t = toeval(zaad); for (let i = 0; i < n; i++) { g.fillStyle = punt; g.globalAlpha = 0.35 + 0.6 * t(); g.beginPath(); g.ellipse(t() * 1024, t() * 512, maat[0] + t() * maat[1], (maat[0] + t() * maat[1]) * 0.75, t() * 3, 0, 7); g.fill(); } const p = plaat(c, true, [1 / 12, 1 / 6]); return p; };
  const vlak = (c: string) => new THREE.MeshStandardMaterial({color: c, roughness: 1}); const met = (t: THREE.Texture) => new THREE.MeshStandardMaterial({map: t, roughness: 1});
  const golf = (x: number, d: number) => -d + (0.45 * Math.sin(x / 4.4 + 0.4) + 0.3 * Math.exp(-(((x - 1) / 6) ** 2))) * klem(d / 5);
  const grens = [0, 0.5, 2.6, 4.6, 7.8, 13.6, 17];
  const stof = [vlak('#7d9a4e'), vlak('#c98d62'), met(spikkel('#ecd3a6', '#c9a870', 900, [4, 9], 2)), vlak('#9db2c2'), met(spikkel('#3d2a20', '#c99a63', 2600, [4, 7], 4)), vlak('#8299ab')];
  const X0 = -7.5, X1 = 13.5, Z = 7;
  const lagen = stof.map((m, i) => { const s = new THREE.Shape(); const N = 60; for (let k = 0; k <= N; k++) { const x = X0 + ((X1 - X0) * k) / N; const y = i ? golf(x, grens[i]) : 0; if (k) s.lineTo(x, y); else s.moveTo(x, y); } for (let k = N; k >= 0; k--) { const x = X0 + ((X1 - X0) * k) / N; s.lineTo(x, i === stof.length - 1 ? -17 : golf(x, grens[i + 1])); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: Z, bevelEnabled: false}); g.translate(0, 0, -Z / 2 - 0.5); const o = vorm(g, m); scene.add(o); return o; });
  const v = verf('info'); const pomp = maakJaknikker(v); pomp.groep.position.z = -0.6; scene.add(pomp.groep);
  const voor = Z / 2 - 0.5;
  const put = new THREE.Group(); put.add(rol(0.26, 11.4, v.blank, [0, -5.7, voor]), rol(0.34, 0.3, v.donker, [0, -3.5, voor]), rol(0.34, 0.3, v.donker, [0, -7, voor]), rol(0.4, 0.5, v.donker, [0, -11.4, voor])); bundel(put); scene.add(put);
  const tank = new THREE.Group(); tank.add(vorm(new THREE.CylinderGeometry(1.5, 1.5, 3, 48), v.blank, [-5, 1.5, -2]), vorm(new THREE.ConeGeometry(1.52, 0.35, 48), v.staal, [-5, 3.17, -2])); for (const y of [0.1, 1.5, 2.95]) tank.add(rol(1.53, 0.07, v.staal, [-5, y, -2], 'y', 1.53, 48)); for (let i = 0; i < 9; i++) tank.add(staaf([-5.25, 0.3 + i * 0.32, -0.48], [-4.75, 0.3 + i * 0.32, -0.48], 0.03, v.donker, 6)); bundel(tank); scene.add(tank);
  const vat = vatvorm(); const maak = (c: string, n: number) => { const im = new THREE.InstancedMesh(vat, vlak(c), n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; }; const rood = maak('#DF0019', plan.deel); const m4 = new THREE.Matrix4();
  const druk = rol(0.12, 0.5, new THREE.MeshStandardMaterial({color: '#1a100c', roughness: 0.4}), [0, 0, voor + 0.2]); scene.add(druk); druk.visible = false; void ruis;
  const H = 42, W = (H * b) / h; const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -100, 200); camera.position.set(-17, 15, 30); camera.lookAt(3, -2, 0);
  return {scene, camera, zet: (t) => {
    lagen.forEach((l, i) => { const u = uit3(klem((t - plan.lagen - (5 - i) * 0.16) / 0.7)); l.visible = u > 0; l.position.y = (1 - u) * 5; }); const p = uit3(klem((t - plan.lagen - 0.95) / 0.7)); for (const o of [pomp.groep, tank]) { o.visible = p > 0; o.position.y = (1 - p) * 4; } put.visible = t > plan.lagen + 1.2; put.scale.y = Math.max(0.001, loop(t, plan.lagen + 1.2, plan.lagen + 1.9));
    pomp.zet(t * 1.9); camera.zoom = 0.97 + 0.03 * loop(t, 0, 5); camera.updateProjectionMatrix();
    for (let i = 0; i < plan.deel; i++) { const rij = i < 9 ? 0 : 1; const u = uit3(klem((t - plan.kleur - i * 0.04) / 0.45)); rood.setMatrixAt(i, m4.compose(new THREE.Vector3((rij ? i - 9 - 3.5 : i - 4) * 1.25 + 4.4, rij ? -10.6 : -12.2, voor - 0.3 + 0.8 * u), new THREE.Quaternion(), new THREE.Vector3().setScalar(u > 0 ? 1 : 0))); } rood.instanceMatrix.needsUpdate = true;
  }};
};
