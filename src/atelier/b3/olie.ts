import * as THREE from 'three';
import {opTijd, zetCamera, type Stand} from '../camera.ts';
import type {Bouwer} from '../drie.tsx';
import {buis, doek, doos, klem, loop, meng, plaat, rol, ruis, toeval, uit3, vorm, wolk} from '../gereedschap.ts';
import {maakJaknikker, MAAT} from '../jaknikker.ts';
import {maakVakman} from './voorwerpen.ts';
import {B3, daglicht, omgeving, schaduwvloer, stof, tekenaar, verfB3} from './licht.ts';

/**
 * Een oliepomp op een schoon uitgesneden blok aarde. De camera kan zonder snede langs de put naar beneden, tot in een vergroting van het
 * gesteente. De lagen zijn schematisch: de diepte staat niet op schaal en dat hoort in beeld te staan.
 */
export type OlieRegie = {camera: Stand[]; slag: number; fase: number; /** De vergroting van het gesteente klapt open. */ lens?: number; /** De binnenkant van de put is te zien vanaf dit moment. */ /** Zet het terrein eromheen: tanks, leidingen, een hek en twee mensen voor de schaal. */ omgeving?: boolean};
const [L, R, V, A, D] = [-7, 14, 2.6, -7, -27]; const LAAG: [number, string][] = [[-1.1, '#CBBFA3'], [-6.2, '#E6DCC8'], [-11.5, '#D5D9DC'], [-16.8, '#E9DFCB'], [-18.6, '#AEBBC4'], [-24.2, '#D9BC8C'], [-27, '#C6CED4']];
export const LENS = {plek: [3.35, -20.4, 3.9] as [number, number, number], straal: 2.5, rand: 2.72};

export const olie = (plan: OlieRegie): Bouwer => (r, b, h) => {
  const scene = new THREE.Scene(); scene.environment = omgeving(r); scene.environmentIntensity = 0.55; const licht = daglicht(scene, {kracht: 2.5, vul: 0.3, zacht: 7, maat: 4096, richting: [-0.5, 0.62, 0.72]});
  // De snijwand: effen lagen met een licht golvende grens en fijne lijnen erin. De oliehoudende laag krijgt donkere korrels.
  const d = toeval(7); const [TW, TH] = [2016, 2592];
  const wand = (zaad: number) => plaat(doek(TW, TH, (p) => {
    const kleur = LAAG.map(([, c]) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; });
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const m = -(y / TH) * -D; const golf = (k: number) => k < 1 ? 0.1 * (wolk(x / 130, k * 9, 3, zaad) - 0.5) : 0.9 * (wolk(x / 420 + k * 3, k * 7, 2, zaad) - 0.5); let k = 0; while (k < LAAG.length - 1 && m < LAAG[k][0] + golf(k)) k++;
      const boven = k ? LAAG[k - 1][0] + golf(k - 1) : 0, onder = LAAG[k][0] + golf(k); const u = (m - boven) / (onder - boven); const lijn = Math.abs(((u * (k === 0 ? 1 : 4) + 0.05 * wolk(x / 90, k, 2, zaad + 4)) % 1) - 0.5) < 0.012 ? -9 : 0; const rand2 = Math.min(Math.abs(m - boven), Math.abs(m - onder)) < 0.035 && k ? -26 : 0;
      let t = lijn + rand2 + 7 * (wolk(x / 60, y / 14, 3, zaad + 8) - 0.5) + 5 * (ruis(x / 1.7, y / 1.7, zaad) - 0.5); if (k === 5) { const q = ruis(x / 3.1, y / 3.1, zaad + 20); t += q > 0.69 ? -78 * klem((q - 0.69) * 9) : 0; }
      const o = 4 * (y * TW + x); for (let i = 0; i < 3; i++) p[o + i] = kleur[k][i] + t; p[o + 3] = 255;
    }
  }));
  const voor = wand(3); const snede = new THREE.MeshStandardMaterial({map: voor, roughness: 0.95, side: THREE.DoubleSide});
  const G = 0.95, K = -0.95, BODEM = -23.3; // de sleuf waarin de put zichtbaar is
  const stuk = (p: [number, number, number][], n: [number, number, number], uvx: [number, number]) => { const g = new THREE.PlaneGeometry(1, 1); const q = g.attributes.position, u = g.attributes.uv, nn = g.attributes.normal; p.forEach((v, i) => { q.setXYZ(i, ...v); u.setXY(i, (uvx[i % 2] - L) / (R - L), 1 - v[1] / D); nn.setXYZ(i, ...n); }); const m = new THREE.Mesh(g, snede); m.receiveShadow = m.castShadow = true; scene.add(m); };
  const recht = (x0: number, x1: number, y0: number, y1: number, z: number) => stuk([[x0, y0, z], [x1, y0, z], [x0, y1, z], [x1, y1, z]], [0, 0, 1], [x0, x1]); const zij = (x: number, z0: number, z1: number, y0: number, y1: number, s: number) => stuk([[x, y0, z0], [x, y0, z1], [x, y1, z0], [x, y1, z1]], [s, 0, 0], [x, x + (z1 - z0) * 0.999]);
  recht(L, -G, 0, D, V); recht(G, R, 0, D, V); recht(-G, G, BODEM, D, V); recht(-G, G, 0, BODEM, K); zij(-G, K, V, 0, BODEM, 1); zij(G, V, K, 0, BODEM, -1); zij(L, A, V, 0, D, -1); zij(R, V, A, 0, D, 1);
  const put = vorm(new THREE.PlaneGeometry(2 * G, V - K), stof('#D9BC8C'), [0, BODEM, (V + K) / 2]); put.rotation.x = -Math.PI / 2; scene.add(put);
  const grond = new THREE.Shape(); grond.moveTo(L, -V); grond.lineTo(-G, -V); grond.lineTo(-G, -K); grond.lineTo(G, -K); grond.lineTo(G, -V); grond.lineTo(R, -V); grond.lineTo(R, -A); grond.lineTo(L, -A); grond.closePath();
  const veld = plaat(doek(1024, 1024, (p) => { for (let i = 0; i < 1024 * 1024; i++) { const [x, y] = [i % 1024, i >> 10]; const t = 10 * (wolk(x / 90, y / 90, 4, 5) - 0.5) + 7 * (ruis(x / 2, y / 2, 3) - 0.5); p[i * 4] = 206 + t; p[i * 4 + 1] = 216 + t; p[i * 4 + 2] = 190 + t; p[i * 4 + 3] = 255; } }), true, [1 / 12, 1 / 12]); veld.wrapS = veld.wrapT = THREE.RepeatWrapping;
  const maai = new THREE.Mesh(new THREE.ShapeGeometry(grond), new THREE.MeshStandardMaterial({map: veld, roughness: 1})); maai.rotation.x = -Math.PI / 2; maai.receiveShadow = true; scene.add(maai);
  const plaatje = vorm(new THREE.PlaneGeometry(12.6, 4.6), stof('#E4E5E2')); plaatje.rotation.x = -Math.PI / 2; plaatje.position.set(6.9, 0.012, -0.05); plaatje.castShadow = false; scene.add(plaatje);
  const vloer = schaduwvloer(300, 0.16); vloer.position.y = D; scene.add(vloer);
  // De pomp en twee opslagtanks erachter, als enige context.
  const pomp = maakJaknikker(verfB3()); scene.add(pomp.groep); const staal = stof(B3.staal, 'metaal'), blank = stof('#E9EEF2', 'metaal');
  for (const z of [-1.04, 1.04]) { scene.add(rol(0.27, 0.1, staal, [MAAT.kruk[0], MAAT.kruk[1], z], 'z')); for (let i = 0; i < 6; i++) scene.add(rol(0.035, 0.06, blank, [MAAT.kruk[0] + 0.19 * Math.cos(i * 1.047), MAAT.kruk[1] + 0.19 * Math.sin(i * 1.047), z + Math.sign(z) * 0.06], 'z', 0.035, 6)); }
  if (plan.omgeving) {
    const wit = stof('#F1F4F6', 'lak'), grijs = stof(B3.blauw2, 'lak'), donker = stof(B3.blauw3, 'lak'), struik = stof('#A9BC92');
    // Twee tanks met een trap en een ringleiding, zoals bij een echte put staat. Ze staan achteraan, zodat de pomp de hoofdrol houdt.
    for (const [x, z] of [[-4.6, -4.4], [-1.9, -4.6]] as const) { scene.add(rol(1.15, 2.3, wit, [x, 1.15, z], 'y', 1.15, 56), rol(1.19, 0.09, grijs, [x, 2.3, z], 'y', 1.19, 56), rol(1.19, 0.07, grijs, [x, 0.9, z], 'y', 1.19, 56), rol(0.5, 0.14, grijs, [x, 2.42, z], 'y', 0.3, 32)); for (let i = 0; i < 7; i++) scene.add(doos(0.34, 0.04, 0.16, donker, [x + 1.2 * Math.cos(1 + i * 0.16), 0.3 + i * 0.3, z + 1.2 * Math.sin(1 + i * 0.16)], 0.01)); }
    scene.add(buis([[0.5, 0.55, 0.3], [0.5, 0.55, -3.1], [-3, 0.55, -3.1], [-3, 0.55, -4.2]], 0.085, grijs, 20), buis([[-3, 0.3, -3.1], [-6.9, 0.3, -3.1]], 0.085, grijs, 10)); for (const x of [-6, -4.4, -1.4, 0]) scene.add(doos(0.12, 0.55, 0.12, donker, [x, 0.26, -3.1], 0.02));
    for (const [x, z] of [[0.5, -0.9], [0.5, -2.1]] as const) scene.add(rol(0.15, 0.1, donker, [x, 0.55, z], 'z'), rol(0.13, 0.03, stof(B3.rood, 'lak'), [x, 0.84, z]), rol(0.025, 0.24, staal, [x, 0.72, z]));
    for (let x = -6.6; x < 13.9; x += 1.25) scene.add(rol(0.03, 1.15, staal, [x, 0.57, -6.7])); for (const y of [0.35, 0.75, 1.1]) scene.add(rol(0.014, 20.2, staal, [3.4, y, -6.7], 'x', 0.014, 8));
    const k = toeval(31); for (let i = 0; i < 34; i++) { const [x, z] = i % 3 ? [-6.6 + 20 * k(), -5.9 - 0.5 * k()] : [-6.6 + 1.4 * k(), 2.1 - 7 * k()]; const s = 0.12 + 0.2 * k(); const o = vorm(new THREE.IcosahedronGeometry(s, 1), struik, [x, s * 0.55, z]); o.scale.y = 0.75; scene.add(o); }
    for (const [h0, x, z, d0] of [[1, 2.35, 1.75, 0.25], [0, 3.15, 1.85, -0.35]] as const) { const m = maakVakman(h0); m.position.set(x, 0, z); m.rotation.y = d0; scene.add(m); }
  }
  // De put: cement, een stalen wand, de buis waar de olie door omhoog komt en de stang die op en neer gaat. De voorkant is open.
  const halve = (r0: number, top: number, onder: number, m: THREE.Material) => { const o = vorm(new THREE.CylinderGeometry(r0, r0, top - onder, 40, 1, true, Math.PI / 2, Math.PI), m, [0, (top + onder) / 2, 0]); (m as THREE.MeshStandardMaterial).side = THREE.DoubleSide; scene.add(o); return o; };
  halve(0.62, 0, -6, stof('#D9DCDC')); halve(0.5, 0, -21.8, stof(B3.blauw2, 'metaal')); halve(0.26, 0, -21.5, stof(B3.blauw1, 'metaal'));
  const oliestof = new THREE.MeshStandardMaterial({color: B3.olie, roughness: 0.22}); scene.add(vorm(new THREE.CylinderGeometry(0.215, 0.215, 21.2, 32), oliestof, [0, -10.7, -0.06]), vorm(new THREE.CylinderGeometry(0.47, 0.47, 2.3, 32), oliestof, [0, -21.9, -0.1]));
  const bel = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.03, 0.5, 6, 12), new THREE.MeshStandardMaterial({color: '#7A5A3A', roughness: 0.3}), 16); scene.add(bel);
  const stang = rol(0.055, 20.6, blank, [0, -10.3, 0.2]); scene.add(stang); const zuiger = rol(0.17, 0.5, blank, [0, -20.6, 0.16]); scene.add(zuiger);
  // Openingen onderin waar de olie binnenkomt.
  for (const y of [-21, -21.7, -22.4]) for (const x of [-0.5, 0.5]) scene.add(rol(0.09, 0.5, oliestof, [x * 1.25, y, 0], 'x'));
  // De vergroting: korrels zand met olie ertussen, in een ring die voor de wand hangt.
  const lens = new THREE.Group(); lens.position.set(...LENS.plek); scene.add(lens); const S = LENS.straal;
  const poel = vorm(new THREE.CircleGeometry(S, 96), new THREE.MeshStandardMaterial({color: '#241A14', roughness: 0.3}), [0, 0, 0.02]); const ring = vorm(new THREE.TorusGeometry((S + LENS.rand) / 2, (LENS.rand - S) / 2 + 0.03, 24, 120), stof('#FFFFFF', 'lak'), [0, 0, 0.2]); const achter = vorm(new THREE.CylinderGeometry(LENS.rand, LENS.rand, 0.16, 96), stof('#FFFFFF'), [0, 0, -0.08]); achter.rotation.x = Math.PI / 2; lens.add(poel, ring, achter);
  const korrels: [number, number, number][] = []; for (let i = 0; i < 9000 && korrels.length < 150; i++) { const g0 = meng(0.2, 0.42, d() ** 1.4) * (i > 3500 ? 0.55 : 1), a = d() * 6.283, q = Math.sqrt(d()) * (S - g0 * 0.55); const [x, y] = [q * Math.cos(a), q * Math.sin(a)]; if (korrels.every(([u, v, w]) => Math.hypot(u - x, v - y) > (w + g0) * 1.02)) korrels.push([x, y, g0]); }
  const bron = new THREE.SphereGeometry(1, 36, 26); { const p = bron.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(0.9 + 0.2 * wolk(v.x * 1.3 + 4, v.y * 1.3 + v.z * 1.1 + 4, 2, 2)); p.setXYZ(i, v.x, v.y, v.z); } bron.computeVertexNormals(); }
  const zand = new THREE.InstancedMesh(bron, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.7}), korrels.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); korrels.forEach(([x, y, g0], i) => { Q.setFromEuler(new THREE.Euler(d() * 6, d() * 6, d() * 6)); M.compose(new THREE.Vector3(x, y, 0.05), Q, new THREE.Vector3(g0, g0, g0 * 0.8)); zand.setMatrixAt(i, M); zand.setColorAt(i, new THREE.Color(['#E8D2A4', '#DCC08C', '#EFE0BF', '#D2B07C'][(d() * 4) | 0])); }); zand.castShadow = zand.receiveShadow = true; lens.add(zand);
  const wijzer = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false})); scene.add(wijzer); const herkomst = new THREE.Vector3(1.55, -23.1, V + 0.05);

  const camera = new THREE.PerspectiveCamera(32, b / h, 0.5, 220); const te = tekenaar(r, scene, camera, b, h, {straal: 0.9, sterkte: 1.05, max: 80});
  return {scene, camera, teken: te.teken, zet: (t) => {
    const s = opTijd(plan.camera, t); zetCamera(camera, s); const st = pomp.zet(plan.fase + plan.slag * t); const ver = Math.hypot(s.van[0] - s.naar[0], s.van[1] - s.naar[1], s.van[2] - s.naar[2]); licht.volg([s.naar[0], s.naar[1], 0], klem(ver * 0.55, 8, 24), 110);
    stang.position.y = -10.2 + st.op; zuiger.position.y = -20.4 + st.op; for (let i = 0; i < 16; i++) { const u = (i / 16 + t * 0.09) % 1; M.makeTranslation(0.12 * Math.sin(i * 2.4), -21 + 20.4 * u, 0.16); bel.setMatrixAt(i, M); } bel.instanceMatrix.needsUpdate = true;
    const l = plan.lens === undefined ? 0 : loop(t, plan.lens, plan.lens + 0.6, uit3); lens.visible = wijzer.visible = l > 0.001; lens.scale.setScalar(Math.max(1e-3, l)); lens.position.copy(herkomst).lerp(new THREE.Vector3(...LENS.plek), l);
    if (l > 0) { const c = lens.position, w = LENS.rand * l; const [dx, dy] = [c.x - herkomst.x, c.y - herkomst.y]; const q = Math.hypot(dx, dy); if (q > w) { const a = Math.atan2(dy, dx), e = Math.acos(Math.min(1, w / q)); const P = (k: number) => [c.x - w * Math.cos(a + k * e), c.y - w * Math.sin(a + k * e), c.z - 0.1]; wijzer.geometry.dispose(); wijzer.geometry = new THREE.BufferGeometry(); wijzer.geometry.setAttribute('position', new THREE.Float32BufferAttribute([...herkomst.toArray(), ...P(1), ...P(-1)], 3)); } else wijzer.visible = false; }
  }};
};
