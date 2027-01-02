import * as THREE from 'three';
import {CONTAINERS, PALET as K} from '../../materials/palet.ts';
import {ruit, stof} from '../../materials/stoffen.ts';
import {buis, doos, meng, rol, vorm} from '../../shared/b3/gereedschap.ts';
import {hoofdverf, samenstel, type Model, type Modelopties, type Punt} from '../../shared/model.ts';
import {balken, blok, helimerk, pijpen, ramen, reling, rollen, schoren, trap, type Balk} from '../../shared/staal.ts';
import {reddingsboot} from '../maritime/oil-tanker.ts';

/**
 * Een vast productieplatform zoals op de Noordzee: een stalen onderstel dat op de zeebodem staat, met drie dekken, een boortoren,
 * een woonblok met helikopterdek, twee kranen en een fakkelarm. Nul is het zeeoppervlak. Met `onderwater` staat het hele onderstel
 * er, met de boorbuizen tot in de bodem, voor een doorsnede.
 */
export type Platformstand = {/** Draaiing van de grote kraan in graden. */ kraan: number; /** Hoogte van het hijsblok in de boortoren, van 0 tot 1. */ boor: number};
export type Platformopties = Modelopties & {/** Diepte van de zeebodem in meters, bijvoorbeeld 70. Zonder waarde stopt het onderstel net onder water. */ onderwater?: number};
const X = [-27, -9, 9, 27], Z = 12.5, KELDER = 16, HOOFD = 23.5, BOVEN = 31;
/** Plek van een poot op hoogte y. Het onderstel loopt naar beneden uit. */
const poot = (i: number, z: number, y: number): Punt => { const u = (KELDER - y) / 10; return [X[i] + (X[i] / 27) * u * 1.05, y, z * (Z + u * 0.95)]; };

/** Een kraan met een draaiend huis en een giek van vakwerk. */
const kraan = (hoog: number, arm: number, op: number, verf: THREE.Material) => {
  const g = new THREE.Group(), donker = stof(K.blauw4, 'lak'), wit = stof(K.wit, 'lak'), r = (op * Math.PI) / 180;
  const q = (l: number, h: number, z: number): Punt => [2 + Math.cos(r) * l - Math.sin(r) * h, 2 + Math.sin(r) * l + Math.cos(r) * h, z];
  const hoek = [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]], stijl = hoek.map(([h, z]): [Punt, Punt] => [q(0, h, z * 1.2), q(arm, h * 0.45, z * 0.45)]);
  g.add(balken([...stijl.map(([a, b]): Balk => [a, b, 0.26]), ...stijl.flatMap((a, i) => schoren(a, stijl[(i + 1) % 4], Math.round(arm / 2.6), 0.13))], verf));
  const top: Punt = [-2.4, 8.5, 0], eind = q(arm, 0, 0);
  g.add(doos(6, 3.2, 3.8, wit, [-1.6, 1.7, 0], 0.25), doos(2, 2.2, 1.8, ruit(), [2, 2, 2.3], 0.2), pijpen([[[-0.6, 3, -1.4], top, 0.16], [[-0.6, 3, 1.4], top, 0.16], [[-4.4, 3, -1.4], top, 0.14], [[-4.4, 3, 1.4], top, 0.14], [top, eind, 0.06], [eind, [eind[0], eind[1] - 11, 0], 0.05]], donker, 8), doos(0.7, 1.3, 0.7, donker, [eind[0], eind[1] - 11.5, 0], 0.15));
  g.position.y = hoog; return g;
};
/** Een liggend drukvat op zadels. */
const vat = ([x, y, z]: Punt, lang: number, r: number, m: THREE.Material, staal: THREE.Material) => { const g = new THREE.Group(), v = vorm(new THREE.CapsuleGeometry(r, lang - 2 * r, 8, 24).rotateZ(Math.PI / 2), m, [x, y + r + 0.5, z]); g.add(v, balken([-1, 1].map((k) => blok([x + k * lang * 0.28, y, z], 0.5, r, r * 1.5)), staal), rollen([[[x - lang * 0.2, y + 2 * r + 0.9, z], 0.22, 0.9], [[x + lang * 0.25, y + 2 * r + 0.8, z], 0.3, 0.7]], staal, 12)); return g; };

export const maakPlatform = ({variant, onderwater}: Platformopties = {}): Model<Platformstand> => {
  const s = samenstel(), geel = hoofdverf(K.oker, variant), wit = stof(K.wit, 'lak'), licht = stof(K.lichtgrijs, 'lak'), grijs = stof(K.blauw2, 'lak'), blauw = stof(K.blauw3, 'lak'), donker = stof(K.blauw4, 'lak'), staal = stof(K.staal, 'metaal'), glas = ruit(), dek = stof('#B9C5CD');
  const bodem = onderwater ? -onderwater : -9;
  // Onderstel: acht poten met kruisverbanden in lagen.
  const lagen = [KELDER - 1, 5.5]; for (let y = -12; y > bodem + 6; y -= 19) lagen.push(y); lagen.push(bodem);
  const poten: [Punt, Punt, number][] = [], ver: [Punt, Punt, number][] = [];
  for (const z of [-1, 1]) for (let i = 0; i < 4; i++) { poten.push([poot(i, z, bodem), poot(i, z, KELDER), 1.05]); }
  lagen.forEach((y, k) => {
    if (k && y > bodem + 1) { for (const z of [-1, 1]) for (let i = 0; i < 3; i++) ver.push([poot(i, z, y), poot(i + 1, z, y), 0.42]); for (let i = 0; i < 4; i++) ver.push([poot(i, -1, y), poot(i, 1, y), 0.42]); }
    if (!k) return;
    const o = lagen[k - 1], [a, b] = [Math.max(y, bodem), o];
    for (const z of [-1, 1]) for (let i = 0; i < 3; i++) (i + k) % 2 ? ver.push([poot(i, z, a), poot(i + 1, z, b), 0.4]) : ver.push([poot(i + 1, z, a), poot(i, z, b), 0.4]);
    for (const i of [0, 3]) ver.push([poot(i, -1, a), poot(i, 1, b), 0.4], [poot(i, 1, a), poot(i, -1, b), 0.4]);
  });
  s.deel('onderstel', pijpen(poten, geel, 20), pijpen(ver, geel, 14));
  if (onderwater) s.deel('onderstel', rollen([-1, 1].flatMap((z) => [0, 3].flatMap((i): [Punt, number, number][] => { const p = poot(i, z, bodem); return [[[p[0], bodem + 4, p[2] + z * 2.2], 1, 9], [[p[0] + Math.sign(p[0]) * 2.2, bodem + 4, p[2]], 1, 9]]; })), geel, 18));
  // Aanlegsteiger voor boten, en de boorbuizen in het midden.
  s.deel('onderstel', balken([...[-1, 1].flatMap((k): Balk[] => [[[-2 + k * 6, 1, Z + 3], [-2 + k * 6, 8, Z + 1.2], 0.45]]), [[-9, 2, Z + 3.4], [5, 2, Z + 3.4], 2, 0.3], [[-9, 4.5, Z + 2.6], [5, 4.5, Z + 2.6], 0.4]], geel), balken(trap([4, 2.1, Z + 3.4], [14, KELDER, Z + 3.4], 1), licht));
  s.deel('boorbuizen', pijpen(Array.from({length: 12}, (_, i): [Punt, Punt, number] => { const x = -19.5 + (i % 6) * 2.3, z = i < 6 ? -2.2 : 2.2; return [[x, onderwater ? bodem - 26 : bodem, z], [x, KELDER + 1, z], 0.45]; }), staal, 14));
  s.deel('leidingen', pijpen([[-1, 24, 0.5], [1, 24, 0.5], [1, 21.5, 0.32]].map(([z, x, r]): [Punt, Punt, number] => [[x + 3, bodem, z * (Z + 3.2)], [x, KELDER, z * (Z + 1.5)], r]), stof(K.menie, 'lak'), 14));
  // Dekken met zichtbare liggers, kolommen en relingen.
  const dekken: [string, number, number, number, number][] = [['kelderdek', KELDER, 66, 34, 0], ['hoofddek', HOOFD, 68, 36, 0], ['bovendek', BOVEN, 50, 36, -9]];
  for (const [naam, y, l, b, x] of dekken) {
    s.deel('dekken', balken([blok([x, y - 0.35, 0], l, 0.35, b)], dek), balken([...[-1, 0, 1].map((k): Balk => [[x - l / 2, y - 1, k * (b / 2 - 0.4)], [x + l / 2, y - 1, k * (b / 2 - 0.4)], 0.6, 1.3]), ...Array.from({length: Math.round(l / 6) + 1}, (_, i): Balk => { const q = x - l / 2 + 0.3 + (i * (l - 0.6)) / Math.round(l / 6); return [[q, y - 0.9, -b / 2], [q, y - 0.9, b / 2], 0.4, 1]; })], blauw));
    s.deel('dekken', balken(reling([[x - l / 2, y, -b / 2], [x + l / 2, y, -b / 2], [x + l / 2, y, b / 2], [x - l / 2, y, b / 2]], {dicht: true, stap: 2.2, regels: 3, dik: 0.08}), stof('#E3C27E', 'lak')));
    if (naam !== 'kelderdek') { const o = naam === 'hoofddek' ? KELDER : HOOFD; s.deel('dekken', balken(Array.from({length: 6}, (_, i) => x - l / 2 + 3 + (i * (l - 6)) / 5).flatMap((q) => [-1, 1].map((z): Balk => [[q, o, z * (b / 2 - 1.6)], [q, y - 1, z * (b / 2 - 1.6)], 0.7])), blauw), balken([...Array.from({length: 5}, (_, i) => x - l / 2 + 3 + (i * (l - 6)) / 5).filter((_, i) => i % 2 === 0).flatMap((q) => [-1, 1].map((z): Balk => [[q, o + 0.2, z * (b / 2 - 1.6)], [q + (l - 6) / 5, y - 1.2, z * (b / 2 - 1.6)], 0.34]))], blauw)); }
  }
  // Installaties: vaten, pompen, modules en een leidingstraat, per dek.
  const in_ = (...o: THREE.Object3D[]) => s.deel('installaties', ...o);
  in_(vat([12, KELDER, -11], 12, 1.9, wit, blauw), vat([-4, KELDER, 11.5], 11, 1.7, licht, blauw), vat([24, KELDER, 10], 10, 1.9, wit, blauw), vat([-25, KELDER, -11], 9, 1.6, licht, blauw));
  in_(doos(10, 4.6, 8, licht, [-24, KELDER + 2.3, 8], 0.2), doos(9, 4.4, 9, grijs, [26, KELDER + 2.2, -9], 0.2), doos(8, 5, 7, wit, [0, KELDER + 2.5, -11.5], 0.2));
  in_(doos(13, 5.4, 9, wit, [-24.5, HOOFD + 2.7, 11.5], 0.25), doos(11, 5.2, 9, licht, [-10, HOOFD + 2.6, 11.8], 0.25), doos(12, 5.4, 9, licht, [-25, HOOFD + 2.7, -11.5], 0.25), doos(8, 4.8, 8, grijs, [-12, HOOFD + 2.4, -12], 0.25), vat([2, HOOFD, 12.5], 11, 2, wit, blauw), vat([1, HOOFD, -12.5], 12, 2, wit, blauw));
  // Ribben en deuren op de modules.
  in_(balken([...[-29.5, -26, -22.5, -19.5].map((x): Balk => [[x, HOOFD + 0.3, 16.05], [x, HOOFD + 5.1, 16.05], 0.22]), ...[-14, -11.5, -8.5, -6].map((x): Balk => [[x, HOOFD + 0.3, 16.35], [x, HOOFD + 5, 16.35], 0.22]), ...[-29.5, -26.5, -23.5, -20.5].map((x): Balk => [[x, HOOFD + 0.3, -16.05], [x, HOOFD + 5.1, -16.05], 0.22])], grijs), balken([[[-24.6, HOOFD + 1.3, 16.1], [-23.4, HOOFD + 1.3, 16.1], 0.1, 2.3], [[-10.4, HOOFD + 1.3, 16.4], [-9.4, HOOFD + 1.3, 16.4], 0.1, 2.3]], donker));
  s.deel('leidingen', pijpen([-5.2, -4, -2.9, 3.4, 4.6].flatMap((z, i): [Punt, Punt, number][] => [[[-31, HOOFD + 5.6, z], [14, HOOFD + 5.6, z], i % 2 ? 0.26 : 0.38], [[-30, KELDER + 5.2, z], [30, KELDER + 5.2, z], i % 2 ? 0.3 : 0.4]]), staal, 12));
  s.deel('leidingen', buis([[14, HOOFD + 5.6, 4.6], [16, HOOFD + 5.6, 4.6], [16, HOOFD + 1.2, 4.6], [16, HOOFD + 1.2, 15]], 0.36, staal, 12), buis([[6, HOOFD + 4.6, 12.5], [6, HOOFD + 6.6, 12.5], [6, HOOFD + 6.6, 17.6], [6, KELDER + 1, 17.6]], 0.3, stof(K.menie, 'lak'), 12), buis([[-4, HOOFD + 4.6, -12.5], [-4, HOOFD + 6.4, -12.5], [-4, HOOFD + 6.4, -17.7], [-4, KELDER + 2, -17.7]], 0.3, staal, 12));
  // Gasturbines met uitlaten en een pijpenrek op het bovendek.
  for (const [x, z] of [[4, -13], [9.5, -13]]) in_(doos(4.4, 3.6, 7, wit, [x, BOVEN + 1.8, z], 0.25), doos(2.6, 2, 2.6, licht, [x, BOVEN + 4.5, z - 1.4], 0.2), rol(0.95, 8, staal, [x, BOVEN + 8.6, z - 1.4], 'y', 0.95, 24), rol(1.15, 0.5, donker, [x, BOVEN + 12.4, z - 1.4], 'y', 1.15, 24));
  in_(pijpen(Array.from({length: 20}, (_, i): [Punt, Punt, number] => [[-1.5, BOVEN + 0.7 + Math.floor(i / 10) * 0.5, 6 + (i % 10) * 0.56], [13, BOVEN + 0.7 + Math.floor(i / 10) * 0.5, 6 + (i % 10) * 0.56], 0.2]), stof('#8FA0AC', 'metaal'), 8), balken([1, 6, 11].flatMap((x): Balk[] => [[[x, BOVEN, 5.4], [x, BOVEN + 2, 5.4], 0.3], [[x, BOVEN, 11.6], [x, BOVEN + 2, 11.6], 0.3], [[x, BOVEN + 0.25, 5.4], [x, BOVEN + 0.25, 11.6], 0.3]]), blauw));
  for (const [x, z, c] of [[-30, 14, 0], [-27, 14, 2], [-30, -14, 4], [11, 15, 3]]) in_(doos(2.5, 2.6, 6, stof(CONTAINERS[c], 'lak'), [x, BOVEN + 1.3, z > 0 ? z - 0.2 : z + 0.2], 0.06));
  // Boortoren: onderbouw met boorvloer, daarboven vier stijlen met kruisverband.
  const bx = -14, bo = BOVEN + 7.5, top = bo + 46, half = (y: number) => meng(5.6, 1.9, (y - bo) / 46);
  s.deel('boortoren', balken([blok([bx, bo - 0.6, 0], 15, 0.6, 15)], dek), balken([...[-1, 1].flatMap((a) => [-1, 1].map((b): Balk => [[bx + a * 6.6, BOVEN, b * 6.6], [bx + a * 6.6, bo - 0.6, b * 6.6], 0.8])), ...[-1, 1].flatMap((a): Balk[] => [[[bx - 6.6, BOVEN + 0.3, a * 6.6], [bx + 6.6, bo - 0.8, a * 6.6], 0.4], [[bx + 6.6, BOVEN + 0.3, a * 6.6], [bx - 6.6, bo - 0.8, a * 6.6], 0.4], [[bx + a * 6.6, BOVEN + 0.3, -6.6], [bx + a * 6.6, bo - 0.8, 6.6], 0.4]])], blauw), balken(reling([[bx - 7.4, bo, -7.4], [bx + 7.4, bo, -7.4], [bx + 7.4, bo, 7.4], [bx - 7.4, bo, 7.4]], {dicht: true, regels: 3}), stof('#E3C27E', 'lak')), doos(4.4, 3, 3.6, wit, [bx + 5, bo + 1.5, -5.4], 0.2), balken(ramen([bx + 5, bo + 1.9, -3.55], 'x', 2.6, 3, 0.9, 1, 0.1), glas));
  const st = (a: number, b: number, y: number): Punt => [bx + a * half(y), y, b * half(y)], hk = [[-1, -1], [1, -1], [1, 1], [-1, 1]], vak = 8, tb: Balk[] = [], dun: Balk[] = [];
  hk.forEach(([a, b], i) => { tb.push([st(a, b, bo), st(a, b, top), 0.5]); const [c, d] = hk[(i + 1) % 4]; for (let k = 0; k < vak; k++) { const y0 = bo + (46 * k) / vak, y1 = bo + (46 * (k + 1)) / vak; if (k || i % 2 === 0) dun.push([st(a, b, y0), st(c, d, y1), 0.2], [st(c, d, y0), st(a, b, y1), 0.2]); dun.push([st(a, b, y1), st(c, d, y1), 0.24]); } });
  s.deel('boortoren', balken(tb, blauw), balken(dun, blauw), balken([blok([bx, top, 0], 5, 0.4, 5)], dek), balken(reling([[bx - 2.4, top + 0.4, -2.4], [bx + 2.4, top + 0.4, -2.4], [bx + 2.4, top + 0.4, 2.4], [bx - 2.4, top + 0.4, 2.4]], {dicht: true}), stof('#E3C27E', 'lak')), doos(3, 1.8, 2, donker, [bx, top + 1.4, 0], 0.2), pijpen([[[bx, top + 2, 0], [bx, top + 7, 0], 0.1]], wit, 8), balken([blok([bx - 2, bo + 27, 0], 3.2, 0.3, 5)], dek));
  s.deel('boortoren', pijpen(Array.from({length: 14}, (_, i): [Punt, Punt, number] => [[bx - 3.4 + (i % 2) * 0.4, bo, -2.6 + Math.floor(i / 2) * 0.8], [bx - 2 + (i % 2) * 0.3, bo + 27.6, -1.8 + Math.floor(i / 2) * 0.58], 0.11]), staal, 6));
  const blokje = new THREE.Group(); blokje.userData.los = true; blokje.add(doos(1.5, 2.6, 1.5, geel, [0, 0, 0], 0.2), doos(1, 2.2, 1, donker, [0, -2.4, 0], 0.15)); s.deel('boortoren').add(blokje);
  const kabel = vorm(new THREE.CylinderGeometry(0.12, 0.12, 1, 8), donker), streng = vorm(new THREE.CylinderGeometry(0.13, 0.13, 1, 8), staal); for (const q of [kabel, streng]) q.userData.los = true; s.deel('boortoren').add(kabel, streng);
  // Woonblok met vier lagen ramen en het helikopterdek erboven.
  for (let i = 0; i < 4; i++) { const y = HOOFD + i * 3.3; s.deel('woonblok', doos(15, 3.3, 27, wit, [25.5, y + 1.65, 0], 0.18), balken([blok([25.5, y + 3.14, 0], 15.8, 0.2, 27.8)], licht), balken([...ramen([33, y + 1.9, 0], 'z', 22, 9, 1.2, 1.1), ...[-1, 1].flatMap((z) => ramen([25.5, y + 1.9, z * 13.5], 'x', 11, 5, 1.2, 1.1)), ...(i > 1 ? ramen([18, y + 1.9, 0], 'z', 22, 9, 1.2, 1.1) : [])], glas)); }
  const hx = 30, hy = HOOFD + 17.2, hr = 12.6, acht = (r: number, y: number): Punt[] => Array.from({length: 8}, (_, i) => { const h = ((i + 0.5) / 8) * 2 * Math.PI; return [hx + Math.cos(h) * r, y, Math.sin(h) * r]; });
  const hs = new THREE.Shape(acht(hr, 0).map(([x, , z]) => new THREE.Vector2(x - hx, -z))), hg = new THREE.ExtrudeGeometry(hs, {depth: 0.6, bevelEnabled: false}).rotateX(-Math.PI / 2);
  const rand = acht(hr + 1.6, hy + 0.1), net = acht(hr, hy + 0.3);
  s.deel('helidek', vorm(hg, stof('#5C7A74'), [hx, hy, 0]), helimerk([hx, hy + 0.63, 0], 7.6, stof('#F4F6F8'), 0), balken(rand.flatMap((p, i): Balk[] => { const q = rand[(i + 1) % 8], [a, b] = [net[i], net[(i + 1) % 8]], m = (u: number, v: Punt, w: Punt) => v.map((c, k) => c + (w[k] - c) * u) as Punt; return [[p, q, 0.14], ...[0, 0.25, 0.5, 0.75].map((u): Balk => [m(u, a, b), m(u, p, q), 0.1])]; }), staal));
  s.deel('helidek', balken([...acht(hr - 1.5, hy).flatMap((p): Balk[] => [[p, [Math.min(32.6, Math.max(19, hx + (p[0] - hx) * 0.35)), HOOFD + 13.2, p[2] * 0.6], 0.42]]), ...acht(hr - 1.5, hy - 0.3).map((p, i, a): Balk => [p, a[(i + 1) % 8], 0.4, 0.6]), [[hx - 11, hy - 0.3, 0], [hx + 11, hy - 0.3, 0], 0.4, 0.6], [[hx, hy - 0.3, -11], [hx, hy - 0.3, 11], 0.4, 0.6]], blauw), balken(trap([19.4, HOOFD + 13.4, 9], [19.4, hy + 0.2, 4], 1), licht));
  s.deel('helidek', rollen(acht(hr - 0.5, hy + 0.75).map((p): [Punt, number, number] => [p, 0.2, 0.3]), stof('#E9D9A6', 'lak'), 10));
  // Mast en schotels op het woonblok.
  s.deel('woonblok', pijpen([[[19.5, HOOFD + 13.2, -11], [19.5, HOOFD + 24, -11], 0.16]], wit, 8), vorm(new THREE.SphereGeometry(1.5, 24, 16), wit, [20.5, HOOFD + 15, 11]), balken([blok([20.5, HOOFD + 13.2, 11], 1.4, 0.7, 1.4)], licht));
  // Kranen aan weerszijden, op een eigen zuil.
  const k1 = kraan(BOVEN + 10, 40, 34, geel), k2 = kraan(BOVEN + 7, 30, 18, geel); k1.userData.los = k2.userData.los = true;
  k1.position.x = 8; k1.position.z = 19.5; k2.position.x = -33; k2.position.z = -19.5;
  s.deel('kranen', rol(1.5, BOVEN + 10 - KELDER, geel, [8, (BOVEN + 10 + KELDER) / 2, 19.5], 'y', 1.3, 24), rol(1.9, 0.8, donker, [8, BOVEN + 9.8, 19.5], 'y', 1.9, 24), rol(1.4, BOVEN + 7 - KELDER, geel, [-33, (BOVEN + 7 + KELDER) / 2, -19.5], 'y', 1.2, 24), rol(1.8, 0.8, donker, [-33, BOVEN + 6.8, -19.5], 'y', 1.8, 24), k1, k2);
  // Fakkelarm: een driehoekig vakwerk dat schuin over zee hangt, zonder vlam.
  const fa = (u: number, i: number): Punt => { const w = meng(2.6, 0.7, u), h = [[0, 0.9], [-1, -0.6], [1, -0.6]][i]; return [-34 - 40 * u, HOOFD + 3 + 31 * u + h[1] * w, 8 + 4 * u + h[0] * w]; };
  const fl = [0, 1, 2].map((i): [Punt, Punt] => [fa(0, i), fa(1, i)]);
  s.deel('fakkelarm', balken([...fl.map(([a, b]): Balk => [a, b, 0.36]), ...fl.flatMap((a, i) => schoren(a, fl[(i + 1) % 3], 14, 0.16))], blauw), pijpen([[[-33, HOOFD + 3, 8], [-74.5, HOOFD + 34.6, 12.1], 0.3], [[-74.5, HOOFD + 34.6, 12.1], [-74.5, HOOFD + 39, 12.1], 0.34], [[-74.5, HOOFD + 39, 12.1], [-74.5, HOOFD + 40.4, 12.1], 0.55]], staal, 12));
  // Reddingsboten aan beide kanten van het woonblok, trappen tussen de dekken.
  for (const z of [-1, 1]) for (const x of [21.5, 31]) s.deel('reddingsboten', reddingsboot([x, KELDER + 3.4, z * 20.6], z, 8));
  s.deel('dekken', balken([...trap([14, KELDER, -18.6], [3, HOOFD, -18.6], 1.1), ...trap([14, HOOFD, -18.9], [3, BOVEN, -18.9], 1.1), ...trap([-34.5, KELDER, 2], [-34.5, HOOFD, -8], 1.1), ...trap([-7, BOVEN, 8.3], [-15, bo, 8.3], 1)], licht));
  return s.maak<Platformstand>({lengte: 120, breedte: 44, hoogte: top + 7}, ({kraan: h = 25, boor = 0.55} = {}) => {
    k1.rotation.y = (h * Math.PI) / 180; k2.rotation.y = Math.PI * 0.72;
    const y = bo + 6 + boor * 32; blokje.position.set(bx, y, 0);
    kabel.position.set(bx, (y + top) / 2, 0); kabel.scale.y = top - y; streng.position.set(bx, (y - 3.5 + bo) / 2, 0); streng.scale.y = Math.max(0.1, y - 3.5 - bo);
  });
};
