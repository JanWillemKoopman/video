import * as THREE from 'three';
import {PALET as K} from '../../materials/palet.ts';
import {ruit, stof} from '../../materials/stoffen.ts';
import {buis, doos, meng, rol, vorm} from '../../shared/b3/gereedschap.ts';
import {hoofdverf, samenstel, type Model, type Modelopties, type Punt} from '../../shared/model.ts';
import {dekrand, halveBreedte, onderwater, romp, type Rompmaten} from '../../shared/romp.ts';
import {balken, blok, helimerk, pijpen, ramen, reling, rollen, trap, type Balk} from '../../shared/staal.ts';

/**
 * Een olietanker van de grootste gangbare klasse: 333 meter lang, 60 breed en 30 van kiel tot dek. Hij ligt met de waterlijn op nul.
 * Onderdelen: romp, dek, leidingen, laadpunt, loopbrug, tanks, opbouw, schoorsteen, reddingsboten, kranen en voorschip.
 */
export type Tankerstand = {/** Van 0 (leeg, hoog op het water) tot 1 (vol, diep in het water). */ lading: number; /** Deining van -1 tot 1, hooguit een halve graad. */ deining: number};
export const MATEN: Rompmaten = {lengte: 333, breedte: 60, diepte: 30, lijn: 20.5, kim: 4.5, boeg: {lang: [52, 46], vol: [2.3, 2.7], val: 7, boord: 2.6}, hek: {lang: 74, breed: [0.06, 0.8], val: 15}};
const D = MATEN.diepte;

/** Een dekkraan met vaste voet, huis en een liggende giek. */
const dekkraan = (x: number, z: number, arm: Punt, hoog: number, verf: THREE.Material, donker: THREE.Material) => {
  const g = new THREE.Group(), y = D + hoog;
  g.add(rol(1.25, hoog, verf, [x, D + hoog / 2, z], 'y', 1.05, 20), doos(3.2, 2.6, 2.8, verf, [x, y + 1, z], 0.25), doos(1, 1.2, 1.4, ruit(), [x + 1.3, y + 1.4, z + 1], 0.1));
  const p: Punt = [x + 0.8, y + 1.8, z], q: Punt = [x + arm[0], y + arm[1], z + arm[2]];
  g.add(balken([[[p[0], p[1], p[2] - 0.55], [q[0], q[1], q[2] - 0.2], 0.34, 0.7], [[p[0], p[1], p[2] + 0.55], [q[0], q[1], q[2] + 0.2], 0.34, 0.7], ...Array.from({length: 9}, (_, i): Balk => { const u = (i + 0.5) / 9, c = p.map((v, k) => meng(v, q[k], u)) as Punt, w = meng(0.55, 0.2, u); return [[c[0], c[1], c[2] - w], [c[0], c[1], c[2] + w], 0.2]; })], verf));
  g.add(pijpen([[[x - 0.6, y + 4.6, z], [x - 0.6, y + 2, z], 0.16], [[x - 0.6, y + 4.6, z], q, 0.05], [q, [q[0], q[1] - 3, q[2]], 0.05]], donker, 6), doos(0.5, 0.9, 0.5, donker, [q[0], q[1] - 3.3, q[2]], 0.1));
  return g;
};
/** Een gesloten reddingsboot in zijn davits. */
export const reddingsboot = (p: Punt, zijde: number, lang = 9) => {
  const g = new THREE.Group(), or = stof(K.reddings, 'lak'), wit = stof(K.wit, 'lak');
  const b = vorm(new THREE.SphereGeometry(1, 24, 16), or); b.scale.set(lang / 2, 1.5, 1.5); const kap = vorm(new THREE.CapsuleGeometry(1.05, lang * 0.42, 6, 16).rotateZ(Math.PI / 2), or, [-0.2, 0.9, 0]);
  const kaj = doos(1.5, 0.9, 1.5, or, [-lang * 0.2, 1.9, 0], 0.25);
  g.add(b, kap, kaj, balken(ramen([0.2, 1.25, 1.02], 'x', lang * 0.4, 4, 0.5, 0.35, 0.12), ruit()), balken(ramen([0.2, 1.25, -1.02], 'x', lang * 0.4, 4, 0.5, 0.35, 0.12), ruit()), balken([[[-lang / 2 + 0.4, 0, 0], [lang / 2 - 0.4, 0, 0], 3.06, 0.14]], wit));
  for (const s of [-1, 1]) g.add(balken([[[s * lang * 0.3, -2, -zijde * 2.4], [s * lang * 0.3, 2.6, -zijde * 1.9], 0.4], [[s * lang * 0.3, 2.6, -zijde * 1.9], [s * lang * 0.3, 3.4, 0], 0.36], [[s * lang * 0.3, 3.3, 0], [s * lang * 0.3, 1.5, 0], 0.08], [[s * lang * 0.3, -1.7, -zijde * 2.4], [s * lang * 0.3, -1.7, zijde * 0.6], 0.3]], wit));
  g.position.set(...p); return g;
};
/** Een ankerlier met twee trommels. */
const lier = ([x, y, z]: Punt, verf: THREE.Material, donker: THREE.Material) => { const g = new THREE.Group(); g.add(balken([blok([x, y, z], 3.4, 0.4, 6.4), blok([x - 0.6, y + 0.4, z - 2.9], 1.6, 1.7, 0.4), blok([x - 0.6, y + 0.4, z], 1.6, 1.7, 0.4), blok([x - 0.6, y + 0.4, z + 2.9], 1.6, 1.7, 0.4)], verf), rollen([[[x, y + 1.5, z - 1.45], 0.72, 2.2, 'z'], [[x, y + 1.5, z + 1.45], 0.72, 2.2, 'z'], [[x, y + 1.5, z - 2.5], 1.1, 0.14, 'z'], [[x, y + 1.5, z - 0.4], 1.1, 0.14, 'z'], [[x, y + 1.5, z + 0.4], 1.1, 0.14, 'z'], [[x, y + 1.5, z + 2.5], 1.1, 0.14, 'z']], donker, 18)); return g; };
/** Een anker in zijn kluis: een ronde opening met de schacht en de armen ervoor. `schuin` is de hoek van de boeg op die plek. */
export const anker = (p: Punt, z: number, schuin: number, donker: THREE.Material, staal: THREE.Material) => { const g = new THREE.Group(); g.add(rol(1.3, 0.5, donker, [0, 0, 0], 'z', 1.3, 20), doos(0.55, 3, 0.5, staal, [0, -1.2, 0.45], 0.12), doos(3, 0.6, 0.6, staal, [0, -2.7, 0.45], 0.18), doos(0.5, 1.3, 0.5, staal, [-1.3, -2.2, 0.45], 0.12), doos(0.5, 1.3, 0.5, staal, [1.3, -2.2, 0.45], 0.12)); g.position.set(...p); g.rotation.y = z > 0 ? schuin : Math.PI - schuin; return g; };
const bolders = (rij: Punt[], m: THREE.Material) => rollen(rij.flatMap(([x, y, z]): [Punt, number, number][] => [[[x - 0.8, y + 0.6, z], 0.4, 1.2], [[x + 0.8, y + 0.6, z], 0.4, 1.2], [[x - 0.8, y + 1.2, z], 0.52, 0.16], [[x + 0.8, y + 1.2, z], 0.52, 0.16]]), m, 12);

export const maakTanker = ({variant}: Modelopties = {}): Model<Tankerstand> => {
  const s = samenstel(), schip = s.groep;
  const verf = hoofdverf(K.blauw4, variant), dek = stof('#8A7068'), wit = stof(K.wit, 'lak'), staal = stof(K.staal, 'metaal'), licht = stof(K.blauw1, 'lak'), donker = stof(K.blauw4, 'lak'), grijs = stof(K.blauw2, 'lak'), glas = ruit();
  s.deel('romp', romp(MATEN, {onder: stof(K.menie), lijn: stof('#E9EEF2', 'lak'), boven: verf, dek}), onderwater(MATEN, 6, {onder: stof(K.menie), brons: stof('#B58A55', 'metaal')}));
  // Reling langs het hele dek, en de dekgoot die het vlak een rand geeft.
  for (const z of [-1, 1] as const) { s.deel('dek', balken(reling(dekrand(MATEN, -162, 136, 40, z, 0.9), {stap: 3.4, regels: 3, dik: 0.09}), wit)); s.deel('dek', balken(dekrand(MATEN, -160, 128, 48, z, 2.1).flatMap((p, i, a): Balk[] => (i ? [[a[i - 1], p, 0.3, 0.7]] : [])), dek)); }
  // Lasnaden van de dekplaten: nauwelijks zichtbaar, maar ze geven het grote vlak maat.
  const naad = stof('#77605A'); naad.polygonOffset = true;
  for (let x = -96; x <= 128; x += 16) { const b = halveBreedte(MATEN, x, D) - 2.3; const o = balken([[[x, D + 0.02, -b], [x, D + 0.02, b], 0.22, 0.05]], naad); o.castShadow = false; s.deel('dek', o); }
  // Ladingleidingen midscheeps, op steunen.
  const van = -104, tot = 118, buizen: [number, number][] = [[-3.4, 0.62], [-1.5, 0.62], [0.4, 0.62], [2.1, 0.42], [3.3, 0.3]];
  s.deel('leidingen', pijpen(buizen.map(([z, r], i): [Punt, Punt, number] => [[van, D + 2, z], [tot - i * 9, D + 2, z], r]), staal, 14));
  s.deel('leidingen', balken(Array.from({length: 19}, (_, i) => van + 6 + i * 11.5).flatMap((x): Balk[] => [[[x, D + 1.25, -4.5], [x, D + 1.25, 4.2], 0.4, 0.3], blok([x, D, -4.2], 0.4, 1.2, 0.4), blok([x, D, 3.9], 0.4, 1.2, 0.4), blok([x, D, 0], 0.4, 1.2, 0.4)]), grijs));
  s.deel('leidingen', rollen(Array.from({length: 9}, (_, i) => van + 14 + i * 23).flatMap((x): [Punt, number, number, 'x'][] => buizen.slice(0, 3).map(([z, r]) => [[x, D + 2, z], r + 0.24, 0.3, 'x'])), grijs, 16));
  // Aftakkingen naar de tanks, met afsluiters.
  for (const x of [-82, -38, 32, 74]) for (const z of [-1, 1]) s.deel('leidingen', buis([[x, D + 2, z * 2], [x, D + 2.9, z * 4], [x, D + 1.1, z * 13], [x, D - 0.2, z * 14]], 0.34, staal, 10), rol(0.7, 0.16, stof(K.menie, 'lak'), [x, D + 3, z * 7.5], 'y', 0.7, 16), rol(0.1, 1.3, grijs, [x, D + 2.4, z * 7.5], 'y', 0.1, 8));
  // Het laadpunt: dwarsleidingen met flenzen boven lekbakken, aan beide kanten.
  const lx = [-8.4, -4.8, -1.2, 2.4, 6];
  s.deel('laadpunt', pijpen(lx.map((x, i): [Punt, Punt, number] => [[x, D + 2.7, -25.2], [x, D + 2.7, 25.2], i === 4 ? 0.36 : 0.6]), staal, 14));
  s.deel('laadpunt', rollen(lx.flatMap((x, i): [Punt, number, number, 'z'][] => [-1, 1].flatMap((z): [Punt, number, number, 'z'][] => [[[x, D + 2.7, z * 25.3], i === 4 ? 0.62 : 0.95, 0.4, 'z'], [[x, D + 2.7, z * 20], i === 4 ? 0.6 : 0.9, 0.3, 'z'], [[x, D + 2.7, z * 18.6], i === 4 ? 0.6 : 0.9, 0.3, 'z']])), grijs, 18));
  for (const z of [-1, 1]) s.deel('laadpunt', balken([blok([-1.2, D, z * 24.6], 21, 0.9, 4.6), ...[-9, -1.2, 6.6].map((x) => blok([x, D, z * 17.4], 0.4, 2, 0.5))], licht), balken(reling([[-12, D + 0.9, z * 22.2], [9.6, D + 0.9, z * 22.2]], {stap: 2, regels: 2}), wit), rollen(lx.map((x): [Punt, number, number] => [[x, D + 3.9, z * 19.3], 0.42, 0.14]), stof(K.menie, 'lak'), 14));
  // Loopbrug van opbouw naar boeg, met uitkijkpunten.
  const lb: Punt[] = [[-108, D + 3.4, 6.6], [124, D + 3.4, 6.6]];
  s.deel('loopbrug', balken([[lb[0], lb[1], 1.7, 0.22], ...Array.from({length: 20}, (_, i) => -106 + i * 12).map((x): Balk => [[x, D, 6.6], [x, D + 3.3, 6.6], 0.34])], grijs), balken([-0.85, 0.85].flatMap((z) => reling(lb.map(([x, y]): Punt => [x, y + 0.1, 6.6 + z]), {stap: 3, regels: 2})), wit));
  // Tankluiken, ontluchting en peilpunten: vijf rijen van drie tanks.
  for (const x of [-86, -42, 22, 62, 100]) for (const z of [-19, 12, 20]) { const k = Math.min(1, (halveBreedte(MATEN, x, D) - 5) / 20), q = z * k; s.deel('tanks', rollen([[[x, D + 0.65, q], 1.75, 1.3], [[x, D + 1.4, q], 2, 0.24], [[x, D + 1.62, q], 0.5, 0.3]], licht, 24), rollen([[[x + 5, D + 1.6, q], 0.32, 3.2], [[x + 5, D + 3.3, q], 0.62, 0.5]], wit, 14), balken([blok([x - 4, D, q], 1.1, 1.1, 1.1)], grijs)); }
  // Kleine mangaten en brandmonitors over het hele dek.
  s.deel('tanks', rollen(Array.from({length: 13}, (_, i) => -98 + i * 17).flatMap((x): [Punt, number, number][] => [-1, 1].flatMap((z): [Punt, number, number][] => { const b = halveBreedte(MATEN, x, D); return [[[x, D + 0.3, z * (b - 5.5)], 0.7, 0.6], [[x + 3, D + 0.25, z * 9.4], 0.55, 0.5]]; })), licht, 14));
  s.deel('tanks', pijpen([-64, -20, 44, 84].flatMap((x): [Punt, Punt, number][] => [-1, 1].flatMap((z): [Punt, Punt, number][] => [[[x, D, z * 9.6], [x, D + 3.6, z * 9.6], 0.22], [[x - 0.9, D + 3.4, z * 9.6], [x + 1.4, D + 4.2, z * 9.6], 0.16]])), stof(K.menie, 'lak'), 10));
  // Dekkranen bij het laadpunt.
  for (const z of [-1, 1]) s.deel('kranen', dekkraan(13, z * 12.5, [-22, 3.2, z * 1.5], 8, wit, donker));
  // De landingsplek voor een helikopter.
  const heli = new THREE.Mesh(new THREE.CircleGeometry(8.6, 48).rotateX(-Math.PI / 2), stof('#8A9AA5')); heli.position.set(46, D + 0.05, -17.5); heli.receiveShadow = true;
  s.deel('dek', heli, helimerk([46, D + 0.09, -17.5], 8.2, stof('#F4F6F8'), Math.PI / 2));
  // Voorschip: bak, lieren, ankerkettingen, mast.
  for (const z of [-1, 1]) s.deel('voorschip', lier([139, D, z * 7.6], grijs, donker), balken([[[141, D + 0.5, z * 7.6], [151, D + 0.35, z * 6], 0.4, 0.3]], donker));
  s.deel('voorschip', bolders([[146, D, 13], [146, D, -13], [133, D, 19], [133, D, -19], [-157, D, 17], [-157, D, -17]], donker), pijpen([[[150, D, 0], [150, D + 15, 0], 0.42], [[150, D + 15, 0], [150, D + 18.5, 0], 0.16], [[150, D + 10, -2.2], [150, D + 10, 2.2], 0.14], [[146.4, D, 0], [149.9, D + 11, 0], 0.16]], wit, 12), doos(1.1, 0.7, 1.1, glas, [150.5, D + 13.4, 0], 0.15), doos(6, 2.6, 7, wit, [128.5, D + 1.3, 0], 0.25));
  for (const z of [-1, 1]) { const x = 146, b = halveBreedte(MATEN, x, D - 3); s.deel('voorschip', anker([x, D - 3, z * (b + 0.1)], z, 0.62, donker, grijs)); }
  // De opbouw: vijf lagen die naar boven smaller worden, een stuurhuis over de volle breedte en het machinehuis erachter.
  const ox = -124, lagen: [number, number, number][] = [[20, 46, 3.6], [18, 42, 3.1], [17, 40, 3.1], [16, 38, 3.1], [15, 36, 3.1], [14, 34, 3.1]];
  let y = D;
  lagen.forEach(([l, b, h], i) => {
    s.deel('opbouw', doos(l, h, b, wit, [ox, y + h / 2, 0], 0.18), balken([blok([ox, y + h - 0.12, 0], l + 1.5, 0.22, b + 1.6)], licht));
    s.deel('opbouw', balken([...ramen([ox + l / 2, y + h * 0.55, 0], 'z', b - 4, Math.round(b / 2.6), 1, 1), ...[-1, 1].flatMap((z) => ramen([ox, y + h * 0.55, (z * b) / 2], 'x', l - 4, 5, 0.9, 0.9))], glas));
    if (i) s.deel('opbouw', balken(reling([[ox - l / 2 - 1, y + 0.1, -b / 2 - 1.5], [ox + l / 2 + 1, y + 0.1, -b / 2 - 1.5], [ox + l / 2 + 1, y + 0.1, b / 2 + 1.5], [ox - l / 2 - 1, y + 0.1, b / 2 + 1.5]], {stap: 2.6, regels: 2}), wit), balken([-1, 1].flatMap((z) => trap([ox + (i % 2 ? 5 : -3), y - lagen[i - 1][2] + 0.1, z * (b / 2 + 1)], [ox + (i % 2 ? -3 : 5), y + 0.1, z * (b / 2 + 1)], 0.8)), licht));
    y += h;
  });
  const brug = y;
  s.deel('opbouw', balken([blok([ox + 1, brug, 0], 11, 0.35, 61)], licht), doos(10, 3.4, 30, wit, [ox + 1, brug + 2, 0], 0.25), balken([...ramen([ox + 6, brug + 2.25, 0], 'z', 27.4, 15, 1.62, 1.5, 0.12), ...[-1, 1].flatMap((z) => ramen([ox + 1, brug + 2.25, z * 15], 'x', 7.4, 4, 1.6, 1.5, 0.12))], glas), balken([blok([ox + 1, brug + 3.7, 0], 11.6, 0.3, 31.4)], licht));
  for (const z of [-1, 1]) s.deel('opbouw', balken(reling([[ox - 4.4, brug + 0.35, z * 15.4], [ox - 4.4, brug + 0.35, z * 30.3], [ox + 6.4, brug + 0.35, z * 30.3], [ox + 6.4, brug + 0.35, z * 15.4]], {stap: 1.9, regels: 3}), wit), balken([[[ox + 1, brug, z * 29], [ox + 1, brug - 6.5, z * 19], 0.5, 0.7], blok([ox + 5.8, brug + 0.35, z * 29.4], 0.9, 1.2, 1.2)], wit));
  // Mast met radars op het stuurhuis.
  s.deel('opbouw', pijpen([[[ox, brug + 4, -1.6], [ox, brug + 12, 0], 0.24], [[ox, brug + 4, 1.6], [ox, brug + 12, 0], 0.24], [[ox - 2.4, brug + 4, 0], [ox, brug + 12, 0], 0.22], [[ox, brug + 12, 0], [ox, brug + 15.5, 0], 0.12], [[ox, brug + 9.6, -3], [ox, brug + 9.6, 3], 0.12]], wit, 10), balken([[[ox + 0.6, brug + 8, -2.6], [ox + 0.6, brug + 8, 2.6], 0.34, 0.5], [[ox + 0.4, brug + 10.6, -1.7], [ox + 0.4, brug + 10.6, 1.7], 0.3, 0.42]], donker), vorm(new THREE.SphereGeometry(1.1, 20, 14), wit, [ox - 2.5, brug + 5.4, 7]), vorm(new THREE.SphereGeometry(0.75, 16, 12), wit, [ox - 2.5, brug + 5, -6]));
  // Machinehuis en schoorsteen met de enige gekleurde band van het schip.
  s.deel('schoorsteen', doos(20, 10, 24, wit, [-146, D + 5, 0], 0.2), balken([blok([-146, D + 10, 0], 21, 0.25, 25), ...[-1, 1].flatMap((z) => ramen([-146, D + 6.2, z * 12], 'x', 14, 4, 1.1, 0.9))], licht), balken(reling([[-156, D + 10.2, -12.2], [-136, D + 10.2, -12.2], [-136, D + 10.2, 12.2], [-156, D + 10.2, 12.2]], {dicht: true, stap: 2.6}), wit));
  const sch = new THREE.Shape(); sch.absellipse(0, 0, 6, 4.4, 0, Math.PI * 2);
  const pijp = (h: number, m: THREE.Material, yy: number, k = 1) => { const q = new THREE.ExtrudeGeometry(sch, {depth: h, bevelEnabled: false, curveSegments: 20}); q.rotateX(-Math.PI / 2); q.scale(k, 1, k); return vorm(q, m, [-146, yy, 0]); };
  s.deel('schoorsteen', pijp(9, verf, D + 10), pijp(2.4, stof(K.blauw1, 'lak'), D + 15, 1.01), pijp(1.2, donker, D + 19, 1.03), rollen([[[-148, D + 21.3, -1.3], 0.85, 2.6], [[-148, D + 21.3, 1.3], 0.85, 2.6], [[-144.6, D + 21, 0], 0.7, 2], [[-143, D + 20.8, 1.5], 0.45, 1.6], [[-143, D + 20.8, -1.5], 0.45, 1.6]], staal, 18));
  for (const z of [-1, 1]) s.deel('reddingsboten', reddingsboot([-122, D + 8.4, z * 25.2], z));
  for (const z of [-1, 1]) s.deel('kranen', dekkraan(-135, z * 24, [13, 2.6, z * 2], 11, wit, donker));
  for (const z of [-1, 1]) s.deel('dek', lier([-159, D, z * 8], grijs, donker));
  return s.maak<Tankerstand>({lengte: 333, breedte: 61, hoogte: 62}, ({lading = 1, deining = 0} = {}) => {
    // Leeg ligt een tanker ruim tien meter hoger, met de kop iets omhoog.
    schip.position.y = -meng(10, MATEN.lijn - 0.6, lading) + deining * 0.35;
    schip.rotation.z = (1 - lading) * 0.008 + deining * 0.0035; schip.rotation.x = deining * 0.006;
  });
};
