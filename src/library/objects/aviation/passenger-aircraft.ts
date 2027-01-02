import * as THREE from 'three';
import {PALET as K} from '../../materials/palet.ts';
import {ruit, stof} from '../../materials/stoffen.ts';
import {doos, klem, meng, rol, vorm} from '../../shared/b3/gereedschap.ts';
import {hoofdverf, samenstel, type Model, type Modelopties, type Punt} from '../../shared/model.ts';
import {balken, pijpen, type Balk} from '../../shared/staal.ts';

/**
 * Een passagiersvliegtuig voor de middellange afstand: 37,6 meter lang, 35,8 breed, met twee motoren onder de vleugels. Een eigen ontwerp
 * zonder maatschappij. Nul ligt op de as van de romp, zodat het om zijn eigen as helt. Op de grond staat het op `STAHOOGTE`.
 */
export type Vliegstand = {/** Landingsgestel van 0 (binnen) tot 1 (uit). */ onderstel: number; /** Graden naar rechts. */ helling: number; /** Graden neus omhoog. */ stijging: number};
export const STAHOOGTE = 3.75;
const L = 37.6, R = 1.98, NEUS = L / 2, STAART = -L / 2;
/** Straal en hoogte van de romp op plek x. */
const doorsnede = (x: number): [number, number] => {
  const n = klem((NEUS - x) / 6.4), s = klem((STAART + 13.5 - x) / 13.5);
  const r = R * (1 - (1 - n) ** 2.25) ** 0.6 * (1 - 0.9 * s ** 1.65);
  return [Math.max(0.02, r), -0.42 * (1 - n) ** 2 + 1.28 * s ** 1.7];
};
/** Een punt op de huid. De hoek loopt van boven (0) naar rechts (90) naar onder (180), in graden. */
const huid = (x: number, hoek: number, uit = 0): Punt => { const [r, y] = doorsnede(x), h = (hoek * Math.PI) / 180; return [x, y + Math.cos(h) * (r * 1.03 + uit), Math.sin(h) * (r + uit)]; };
const uitDriehoeken = (p: number[], i: number[], m: THREE.Material, schaduw = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(i); g.computeVertexNormals(); const o = vorm(g, m); o.castShadow = schaduw; return o; };
/** Een vlak op de huid met vier hoeken in [x, hoek], zoals een ruit of een deur. */
const opHuid = (h: [number, number][], m: THREE.Material, uit = 0.02, n = 8) => {
  const p: number[] = [], i: number[] = [];
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) { const [u, v] = [a / n, b / n]; const q = [0, 1].map((k) => meng(meng(h[0][k], h[1][k], u), meng(h[3][k], h[2][k], u), v)); p.push(...huid(q[0], q[1], uit)); if (a && b) { const k = a * (n + 1) + b; i.push(k, k - 1, k - n - 2, k, k - n - 2, k - n - 1); } }
  const o = uitDriehoeken(p, i, m); (o.material as THREE.Material).side = THREE.DoubleSide; return o;
};
/** Een afgerond raampje op de huid. */
const raampje = (x: number, hoek: number, b: number, h: number): [number[], number[]] => { const p = [...huid(x, hoek, 0.015)], i: number[] = [], n = 14, g = (h / 2 / R) * (180 / Math.PI); for (let k = 0; k < n; k++) { const a = (k / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); p.push(...huid(x + Math.sign(c) * Math.abs(c) ** 0.6 * (b / 2), hoek + Math.sign(s) * Math.abs(s) ** 0.6 * g, 0.015)); i.push(0, 1 + k, 1 + ((k + 1) % n)); } return [p, i]; };

type Snede = {/** Voorkant van het profiel. */ p: Punt; koorde: number; dik: number};
/** Punten van een vleugelprofiel: van de achterkant over de bovenkant naar de neus en onderlangs terug. */
const profiel = (n = 14): [number, number][] => { const d = (c: number) => 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c ** 2 + 0.2843 * c ** 3 - 0.1036 * c ** 4); const c = Array.from({length: n + 1}, (_, i) => (1 - Math.cos((i / n) * Math.PI)) / 2); return [...c.toReversed().map((q): [number, number] => [q, d(q) * 1.12]), ...c.slice(1).map((q): [number, number] => [q, -d(q) * 0.82])]; };
const P = profiel();
/** Een vleugel, stabilo of kielvlak door een rij sneden. `op` is de richting van de dikte. */
const vlak = (rij: Snede[], op: 'y' | 'z', m: THREE.Material) => {
  const p: number[] = [], i: number[] = [], n = P.length;
  rij.forEach((s, k) => { for (const [c, d] of P) { const t = d * s.koorde * s.dik; p.push(s.p[0] - c * s.koorde, s.p[1] + (op === 'y' ? t : 0), s.p[2] + (op === 'z' ? t : 0)); } if (k) for (let j = 0; j < n - 1; j++) { const a = k * n + j; i.push(a - n, a, a + 1, a - n, a + 1, a - n + 1); } });
  // Sluit de punt.
  const b = (rij.length - 1) * n; for (let j = 1; j < n / 2; j++) i.push(b + j, b + n - 1 - j, b + j + 1, b + j, b + n - j, b + n - 1 - j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); g.computeVertexNormals();
  // Kijk of de normaal naar buiten wijst, anders staat de draairichting om. Zo werkt dezelfde bouw links en rechts.
  const q = g.getAttribute('normal'), mid = Math.floor(n * 0.25); if ((op === 'y' ? q.getY(mid) : q.getZ(mid)) < 0) for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]];
  return uitDriehoeken(p, i, m, true);
};
const vleugelsneden = (z: number): Snede[] => [
  {p: [7.5, -1.2, z * 0.6], koorde: 7.4, dik: 0.14}, {p: [6.35, -1.12, z * 2.1], koorde: 6.2, dik: 0.135}, {p: [3.9, -0.78, z * 6.4], koorde: 3.95, dik: 0.12}, {p: [0.85, -0.28, z * 11.8], koorde: 2.7, dik: 0.11}, {p: [-1.85, 0.2, z * 16.6], koorde: 1.62, dik: 0.1},
  {p: [-2.12, 0.34, z * 17.15], koorde: 1.45, dik: 0.09}, {p: [-2.42, 0.72, z * 17.55], koorde: 1.25, dik: 0.08}, {p: [-2.85, 1.5, z * 17.78], koorde: 0.95, dik: 0.08}, {p: [-3.35, 2.5, z * 17.92], koorde: 0.55, dik: 0.08},
];
/** Een punt op de bovenkant van de vleugel, op `u` van de lengte en `c` van de koorde. */
const opVleugel = (z: number, u: number, c: number): Punt => { const s = vleugelsneden(z).slice(1, 5), q = u * 3, i = Math.min(2, Math.floor(q)), f = q - i, [a, b] = [s[i], s[i + 1]], k = meng(a.koorde, b.koorde, f), d = 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c ** 2 + 0.2843 * c ** 3 - 0.1036 * c ** 4) * 1.12 * k * meng(a.dik, b.dik, f); return [meng(a.p[0], b.p[0], f) - c * k, meng(a.p[1], b.p[1], f) + d + 0.012, meng(a.p[2], b.p[2], f)]; };

const motor = (z: number, wit: THREE.Material, verf: THREE.Material) => {
  const g = new THREE.Group(), staal = stof(K.staal, 'metaal'), donker = stof(K.blauw4, 'lak');
  const lathe = (p: [number, number][], m: THREE.Material) => vorm(new THREE.LatheGeometry(p.toReversed().map(([x, r]) => new THREE.Vector2(r, x)), 40).rotateZ(-Math.PI / 2), m);
  // Binnenkant van de inlaat, lip, gondel en straalpijp. De lip is blank metaal, zoals bij echte motoren.
  const lip = lathe([[2.02, 0.93], [2.16, 0.95], [2.22, 1.01], [2.18, 1.08], [2.02, 1.13]], staal);
  const gondel = lathe([[2.02, 1.13], [1.5, 1.2], [0.7, 1.23], [-0.2, 1.17], [-1.1, 0.98], [-1.5, 0.87], [-1.52, 0.8]], wit);
  const in_ = lathe([[1.1, 0.9], [2.02, 0.93]], stof('#AEBBC5', 'lak')); in_.material = (in_.material as THREE.Material).clone(); (in_.material as THREE.Material).side = THREE.DoubleSide;
  const kern = lathe([[-1.35, 0.82], [-1.5, 0.66], [-2.3, 0.5], [-2.32, 0.42], [-2.35, 0.3], [-2.95, 0.03]], staal);
  const schijf = rol(0.9, 0.05, donker, [1.1, 0, 0], 'x', 0.9, 40);
  const bladen = balken(Array.from({length: 22}, (_, i): Balk => { const a = (i / 22) * 2 * Math.PI, b = a + 0.2; return [[1.2, Math.cos(a) * 0.24, Math.sin(a) * 0.24], [1.16, Math.cos(b) * 0.88, Math.sin(b) * 0.88], 0.05, 0.13]; }), stof(K.blauw2, 'metaal'));
  const spin = vorm(new THREE.ConeGeometry(0.27, 0.5, 24).rotateZ(-Math.PI / 2), donker, [1.42, 0, 0]);
  g.add(lip, gondel, in_, kern, schijf, bladen, spin, rol(1.235, 0.16, verf, [0.55, 0, 0], 'x', 1.24, 40));
  // De pyloon verbindt de gondel met de onderkant van de vleugel.
  const s = new THREE.Shape(); s.moveTo(1.1, 1.05); s.lineTo(-0.2, 1.55); s.lineTo(-2.6, 1.72); s.lineTo(-3.4, 1.5); s.lineTo(-1.6, 0.85); const q = new THREE.ExtrudeGeometry(s, {depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2}); q.translate(0, 0, -0.11); g.add(vorm(q, wit));
  g.position.set(5.1, -2.42, z * 5.75); return g;
};
const wiel = (x: number, y: number, z: number, r: number, b: number) => [rol(r, b, stof(K.rubber, 'rubber'), [x, y, z], 'z', r, 28), rol(r * 0.55, b + 0.03, stof(K.staal, 'metaal'), [x, y, z], 'z', r * 0.55, 20)];

export const maakVliegtuig = ({variant}: Modelopties = {}): Model<Vliegstand> => {
  const s = samenstel(), wit = stof('#E3E8EC', 'lak'), buik = stof(K.blauw1, 'lak'), verf = hoofdverf(K.blauw3, variant), lijn = stof('#8FA0AD', 'lak'), vl = stof('#AEBCC8', 'lak'), donker = stof(K.blauw4, 'lak');
  // Romp: boven wit, onder lichtgrijsblauw.
  const xs = [...Array.from({length: 24}, (_, i) => NEUS - 6.4 * (i / 24) ** 1.8), ...Array.from({length: 12}, (_, i) => meng(NEUS - 6.4, STAART + 13.5, i / 12)), ...Array.from({length: 21}, (_, i) => meng(STAART + 13.5, STAART, i / 20))], n = 64;
  const p: number[] = [], boven: number[] = [], onder: number[] = [];
  xs.forEach((x, k) => { for (let j = 0; j <= n; j++) { p.push(...huid(x, (j / n) * 360)); if (k && j) { const a = k * (n + 1) + j, h = ((j - 0.5) / n) * 360; (h > 118 && h < 242 ? onder : boven).push(a - 1, a, a - n - 2, a, a - n - 1, a - n - 2); } } });
  // Normalen over de hele romp, zodat de naad tussen de kleuren onzichtbaar blijft. Ook de sluitnaad bovenop krijgt één normaal.
  const heel = new THREE.BufferGeometry(); heel.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); heel.setIndex([...boven, ...onder]); heel.computeVertexNormals();
  const no = heel.getAttribute('normal'); xs.forEach((_, k) => { const [a, b] = [k * (n + 1), k * (n + 1) + n], y = no.getY(a) + no.getY(b), x = no.getX(a) + no.getX(b), l = Math.hypot(x, y) || 1; for (const q of [a, b]) no.setXYZ(q, x / l, y / l, 0); });
  for (const [i, m] of [[boven, wit], [onder, buik]] as const) { const g = new THREE.BufferGeometry(); g.setAttribute('position', heel.getAttribute('position')); g.setAttribute('normal', no); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(i as number[]); s.deel('romp', vorm(g, m)); }
  // Stroomlijnkap waar de vleugel door de romp gaat.
  const kap = vorm(new THREE.SphereGeometry(1, 40, 24), buik, [3.4, -1.25, 0]); kap.scale.set(7.2, 1.12, 2.12); s.deel('romp', kap);
  // Ramen langs beide kanten, met een onderbreking bij de deuren.
  const rp: number[] = [], ri: number[] = [];
  for (const z of [-1, 1]) for (let x = 12.9; x > -11.4; x -= 0.56) { if (Math.abs(x - 2.6) < 0.2) continue; const [q, i] = raampje(x, z * 76, 0.25, 0.37), b = rp.length / 3; rp.push(...q); ri.push(...(z > 0 ? i : i.map((_, k) => i[k - (k % 3) + [0, 2, 1][k % 3]])).map((k) => k + b)); }
  const rg = ruit().clone(); rg.side = THREE.DoubleSide; s.deel('ramen', uitDriehoeken(rp, ri, rg));
  // Cockpit: zes ruiten die met de huid meebuigen, met stijlen ertussen.
  for (const z of [-1, 1]) for (const h of [[[NEUS - 1.72, 3], [NEUS - 1.98, 50], [NEUS - 2.86, 44], [NEUS - 2.72, 3]], [[NEUS - 2.02, 53], [NEUS - 2.72, 76], [NEUS - 3.34, 62], [NEUS - 2.92, 47]], [[NEUS - 2.8, 77.5], [NEUS - 3.62, 79], [NEUS - 3.78, 66], [NEUS - 3.42, 63]]] as [number, number][][]) s.deel('cockpit', opHuid(h.map(([x, a]): [number, number] => [x, a * z]), rg));
  // Deuren als smalle naad, twee per kant, en de nooduitgang boven de vleugel.
  const naad = lijn.clone(); naad.side = THREE.DoubleSide;
  const deur = (x: number, b: number, a0: number, a1: number, z: number) => { const d = 0.05, g = (d / R) * 57.3; for (const h of [[[x, a0], [x + b, a0], [x + b, a0 + g], [x, a0 + g]], [[x, a1 - g], [x + b, a1 - g], [x + b, a1], [x, a1]], [[x, a0], [x + d, a0], [x + d, a1], [x, a1]], [[x + b - d, a0], [x + b, a0], [x + b, a1], [x + b - d, a1]]] as [number, number][][]) s.deel('deuren', opHuid(h.map(([q, a]): [number, number] => [q, a * z]), naad, 0.012, 6)); };
  for (const z of [-1, 1]) { deur(13.5, 0.86, 54, 106, z); deur(-12.55, 0.82, 54, 104, z); deur(2.32, 0.56, 62, 90, z); }
  // Vleugels met kleppen, rolroeren en voorvleugels als fijne naden.
  for (const z of [-1, 1]) {
    const sn = vleugelsneden(z); s.deel('vleugels', vlak(sn.slice(0, 5), 'y', vl));
    // De opstaande punt loopt in dezelfde lijn door, met de dikte naar binnen.
    s.deel('vleugels', vlak(sn.slice(4, 7), 'y', vl), vlak(sn.slice(6), 'z', verf));
    const n_ = (pt: [number, number][], d = 0.045): Balk[] => pt.slice(1).map((q, i): Balk => [opVleugel(z, pt[i][0], pt[i][1]), opVleugel(z, q[0], q[1]), d, 0.02]);
    const rechte = (u0: number, u1: number, c: number, k = 12): [number, number][] => Array.from({length: k + 1}, (_, i) => [meng(u0, u1, i / k), c]);
    const achter = (u: number, c: number): [number, number][] => Array.from({length: 5}, (_, i) => [u, meng(c, 0.985, i / 4)]);
    s.deel('vleugels', balken([...n_(rechte(0.02, 0.97, 0.12, 24)), ...n_(rechte(0.03, 0.72, 0.72, 18)), ...n_(rechte(0.75, 0.96, 0.74)), ...[0.03, 0.335, 0.72].flatMap((u) => n_(achter(u, 0.72))), ...[0.75, 0.96].flatMap((u) => n_(achter(u, 0.74))), ...n_(rechte(0.1, 0.7, 0.58, 14), 0.03)], lijn));
    for (const u of [0.28, 0.5, 0.7]) { const q = opVleugel(z, u, 0.8), c = vorm(new THREE.SphereGeometry(1, 16, 10), vl, [q[0] - 0.25, q[1] - 0.42, q[2]]); c.scale.set(1.25, 0.2, 0.17); s.deel('vleugels', c); }
    s.deel('motoren', motor(z, wit, verf));
    s.deel('staart', vlak([{p: [-13.4, 0.95, z * 0.3], koorde: 3.9, dik: 0.1}, {p: [-17, 1.5, z * 6.05], koorde: 1.35, dik: 0.09}, {p: [-17.25, 1.52, z * 6.25], koorde: 0.95, dik: 0.06}], 'y', vl));
  }
  s.deel('staart', vlak([{p: [-9.2, 1.75, 0], koorde: 7.4, dik: 0.03}, {p: [-11.2, 2.3, 0], koorde: 5.9, dik: 0.085}, {p: [-16.3, 7.7, 0], koorde: 2.25, dik: 0.09}, {p: [-16.65, 7.95, 0], koorde: 1.7, dik: 0.06}], 'z', verf));
  s.deel('staart', rol(0.16, 0.5, donker, [STAART + 0.05, 1.27, 0], 'x', 0.2, 16), balken([[[-16.2, 2.4, 0], [-18, 7.6, 0], 0.32, 0.03]], donker));
  for (const [x, a, h] of [[9.5, 0, 0.45], [-3.5, 0, 0.45], [5, 180, 0.35]] as const) s.deel('romp', balken([[huid(x, a), [huid(x, a)[0] - 0.25, huid(x, a)[1] + (a ? -h : h), 0], 0.05, 0.34]], wit));
  // Landingsgestel: draait naar binnen en verdwijnt dan in de kap.
  const poten: {g: THREE.Group; as: 'x' | 'z'; hoek: number}[] = [], staal = stof('#E9EEF2', 'metaal');
  for (const z of [-1, 1]) { const g = s.deel('onderstel'), q = new THREE.Group(); q.userData.los = true; q.position.set(0.9, -1.2, z * 3.75); q.add(pijpen([[[0, 0, 0], [0, -1.95, 0], 0.14], [[0, -0.5, -z * 1.3], [0, -1.35, 0], 0.07], [[-0.02, -1.96, -0.42], [-0.02, -1.96, 0.42], 0.09]], staal, 14), ...wiel(0, -1.97, -0.42, 0.58, 0.38), ...wiel(0, -1.97, 0.42, 0.58, 0.38), doos(0.9, 1.3, 0.05, buik, [0, -0.72, z * 0.3], 0.02)); g.add(q); poten.push({g: q, as: 'x', hoek: z * 1.5}); }
  { const q = new THREE.Group(); q.userData.los = true; q.position.set(13.6, -1.75, 0); q.add(pijpen([[[0, 0, 0], [0.12, -1.6, 0], 0.1], [[-0.9, 0.1, 0], [0.05, -0.8, 0], 0.05], [[0.12, -1.62, -0.24], [0.12, -1.62, 0.24], 0.07]], staal, 12), ...wiel(0.12, -1.62, -0.24, 0.38, 0.22), ...wiel(0.12, -1.62, 0.24, 0.38, 0.22), doos(1.3, 0.55, 0.04, buik, [0, -0.35, 0.42], 0.02), doos(1.3, 0.55, 0.04, buik, [0, -0.35, -0.42], 0.02)); s.deel('onderstel').add(q); poten.push({g: q, as: 'z', hoek: 1.6}); }
  return s.maak<Vliegstand>({lengte: L, breedte: 35.8, hoogte: 11.7}, ({onderstel = 1, helling = 0, stijging = 0} = {}) => {
    for (const q of poten) { q.g.visible = onderstel > 0.03; q.g.rotation[q.as] = (1 - klem(onderstel)) * q.hoek; q.g.scale.setScalar(meng(0.55, 1, klem(onderstel * 2.5))); }
    s.groep.rotation.set((helling * Math.PI) / 180, 0, (stijging * Math.PI) / 180, 'YZX');
  });
};
