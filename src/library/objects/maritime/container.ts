import * as THREE from 'three';
import {CONTAINERS, PALET as K} from '../../materials/palet.ts';
import {stof} from '../../materials/stoffen.ts';
import {doek, plaat} from '../../shared/b3/gereedschap.ts';
import {samenstel, type Model, type Punt} from '../../shared/model.ts';
import {balken, blok, type Balk} from '../../shared/staal.ts';

/** Een zeecontainer van veertig voet: 12,19 bij 2,44 bij 2,59 meter. De voet staat op nul, de lengte ligt langs x. */
export const CONTAINER = {lengte: 12.19, breedte: 2.44, hoogte: 2.59} as const;

/** Golfplaat als echte vorm, met de diepte van een echte wand. Loopt van -l/2 tot l/2 langs x en staat in het vlak z = 0. */
const golf = (l: number, h: number, n: number, diep: number) => {
  const p: number[] = [], x0 = -l / 2, s = l / n, stap = [[0, 0], [0.32, 0], [0.5, -diep], [0.82, -diep], [1, 0]];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const [a, za] = [x0 + (i + stap[k][0]) * s, stap[k][1]], [b, zb] = [x0 + (i + stap[k + 1][0]) * s, stap[k + 1][1]]; p.push(a, 0, za, b, 0, zb, b, h, zb, a, 0, za, b, h, zb, a, h, za); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.computeVertexNormals(); return g;
};
/** De losse container voor dichtbij: golfplaten wanden, hoekstukken, deuren met sluitstangen. */
export const maakContainer = ({kleur = CONTAINERS[0] as string} = {}): Model => {
  const s = samenstel(), {lengte: L, breedte: B, hoogte: H} = CONTAINER, verf = stof(kleur, 'lak'), donker = stof(K.blauw4, 'lak'), staal = stof(K.staal, 'metaal');
  const wand = (g: THREE.BufferGeometry, x: number, z: number, draai: number) => { const m = new THREE.Mesh(g, verf); m.position.set(x, 0.16, z); m.rotation.y = draai; m.castShadow = m.receiveShadow = true; return m; };
  s.deel('romp', wand(golf(L - 0.3, H - 0.32, 36, 0.05), 0, B / 2 - 0.02, 0), wand(golf(L - 0.3, H - 0.32, 36, 0.05), 0, -B / 2 + 0.02, Math.PI), wand(golf(B - 0.3, H - 0.32, 8, 0.05), -L / 2 + 0.03, 0, -Math.PI / 2));
  const dak = new THREE.Mesh(golf(L - 0.3, B - 0.2, 44, 0.025).rotateX(-Math.PI / 2), verf); dak.position.set(0, H - 0.02, B / 2 - 0.1); dak.castShadow = dak.receiveShadow = true; s.deel('romp', dak);
  // Frame: hoekstijlen, langsliggers en gegoten hoekstukken.
  const fr: Balk[] = [];
  for (const z of [-1, 1]) { const q = z * (B / 2 - 0.08); fr.push([[-L / 2, 0.09, q], [L / 2, 0.09, q], 0.16, 0.18], [[-L / 2, H - 0.07, q], [L / 2, H - 0.07, q], 0.12, 0.14]); for (const x of [-1, 1]) fr.push([[x * (L / 2 - 0.09), 0, q], [x * (L / 2 - 0.09), H, q], 0.18, 0.16]); }
  for (const x of [-1, 1]) for (const y of [0.09, H - 0.07]) fr.push([[x * (L / 2 - 0.08), y, -B / 2], [x * (L / 2 - 0.08), y, B / 2], 0.16, 0.18]);
  fr.push([[0, 0.12, 0], [0.02, 0.12, 0], B - 0.1, 0.1]);
  s.deel('romp', balken(fr, verf), balken([[[-L / 2 + 0.1, 0.1, 0], [L / 2 - 0.1, 0.1, 0], B - 0.2, 0.08]], donker));
  s.deel('hoekstukken', balken([-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [0, H - 0.13].map((y) => blok([x * (L / 2 - 0.09), y - 0.01, z * (B / 2 - 0.08)], 0.21, 0.15, 0.19)))), verf));
  // Deuren aan de voorkant.
  const dx = L / 2 - 0.04; s.deel('deuren', balken([-1, 1].map((z): Balk => [[dx, H / 2, z * 0.56 - 0.54], [dx, H / 2, z * 0.56 + 0.54], 0.06, H - 0.36]), verf), balken([-0.86, -0.3, 0.3, 0.86].flatMap((z): Balk[] => [[[dx + 0.06, 0.16, z], [dx + 0.06, H - 0.14, z], 0.045], [[dx + 0.07, 1.05, z], [dx + 0.07, 1.05, z + (Math.abs(z) > 0.5 ? -0.3 : 0.3) * Math.sign(z)], 0.05], ...[0.3, 1.5, H - 0.4].map((y): Balk => [[dx + 0.05, y, z - 0.07], [dx + 0.05, y, z + 0.07], 0.05, 0.09])]), staal));
  s.groep.updateMatrixWorld(true);
  return s.maak({lengte: L, breedte: B, hoogte: H});
};

/** De lichte container voor grote aantallen: een doos met de ribben, het frame en de naad als plaat. Honderden delen één tekenopdracht. */
let wand: {kleur: THREE.Texture; bult: THREE.Texture} | undefined;
const platen = () => wand ??= (() => {
  const [b, h] = [512, 128];
  const t = (kleur: boolean) => plaat(doek(b, h, (d) => { for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const rand = Math.min(x / b * 12.19, (1 - x / b) * 12.19, (y / h) * 2.59, (1 - y / h) * 2.59), u = (x / b) * 38 % 1, rib = u < 0.3 ? 1 : u < 0.5 ? 1 - (u - 0.3) / 0.2 : u < 0.8 ? 0 : (u - 0.8) / 0.2; const v = kleur ? (rand < 0.05 ? 175 : rand < 0.17 ? 246 : 218 + 26 * rib) : rand < 0.17 ? 255 : 130 + 110 * rib; const i = (y * b + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } }), kleur);
  const uit = {kleur: t(true), bult: t(false)}; uit.kleur.anisotropy = uit.bult.anisotropy = 8; return uit;
})();
export type Plek = {plaats: Punt; kleur: string; groep: string};
/** Een stapel containers als één voorwerp, met twaalf driehoeken per stuk. */
export const containerstapel = (rij: Plek[]) => {
  const {lengte: L, breedte: B, hoogte: H} = CONTAINER, p = platen();
  const g = new THREE.BoxGeometry(L, H - 0.03, B).translate(0, H / 2, 0);
  const m = new THREE.MeshStandardMaterial({map: p.kleur, bumpMap: p.bult, bumpScale: 1.1, roughness: 0.62, metalness: 0.03});
  const o = new THREE.InstancedMesh(g, m, Math.max(1, rij.length)); o.count = rij.length; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  const k = new THREE.Color(), t = new THREE.Matrix4();
  rij.forEach((c, i) => { o.setMatrixAt(i, t.makeTranslation(...c.plaats)); o.setColorAt(i, k.set(c.kleur)); });
  /** Kleurt één groep rood en maakt de rest lichter. */
  const nadruk = (groep: string | null, u: number) => { rij.forEach((c, i) => { k.set(c.kleur); if (groep && u > 0) k.lerp(new THREE.Color(c.groep === groep ? K.rood : '#E4E9ED'), c.groep === groep ? u * 0.92 : u * 0.6); o.setColorAt(i, k); }); if (o.instanceColor) o.instanceColor.needsUpdate = true; };
  return {mesh: o, nadruk};
};
