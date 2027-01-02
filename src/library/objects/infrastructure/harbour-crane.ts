import * as THREE from 'three';
import {PALET as K} from '../../materials/palet.ts';
import {ruit, stof} from '../../materials/stoffen.ts';
import {doos, klem, richt, rol} from '../../shared/b3/gereedschap.ts';
import {hoofdverf, samenstel, type Model, type Modelopties, type Punt} from '../../shared/model.ts';
import {balken, blok, pijpen, ramen, reling, rollen, trap, type Balk} from '../../shared/staal.ts';
import {HAVENKRAAN} from './harbour-crane.maten.ts';

/**
 * Een kadekraan voor containerschepen: 30 meter tussen de rails en een arm die 66 meter over het water reikt. x wijst naar het water,
 * nul is de rail aan de waterkant en de bovenkant van de kade. De container hangt dwars, met zijn lengte langs de kade (z).
 */
export type Kraanstand = {/** Plek van de kar langs x, in meters. */ kar: number; /** Hoogte van de onderkant van de grijper, in meters. */ hijs: number; /** Arm van 0 (neer) tot 1 (omhoog), zoals wanneer een schip aankomt. */ giek: number; /** Hoe ver de grijper dicht is, van 0 tot 1. */ klem: number; /** Uitslag van de grijper langs x, in meters. `overslag` rekent die uit. */ slinger: number};
const {SPOOR, ARM, ACHTER, LIGGER, BEEN} = HAVENKRAAN;
/** Een staaf van een meter die elk frame tussen twee punten wordt gezet. */
const rek = (o: THREE.Object3D, a: Punt, b: Punt) => { richt(o, a, b); o.scale.y = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };

export const maakHavenkraan = ({variant}: Modelopties = {}): Model<Kraanstand> => {
  const s = samenstel(), verf = hoofdverf(K.blauw3, variant), wit = stof(K.wit, 'lak'), grijs = stof(K.blauw2, 'lak'), donker = stof(K.blauw4, 'lak'), staal = stof(K.staal, 'metaal'), geel = stof(K.oker, 'lak'), glas = ruit(), rubber = stof(K.rubber, 'rubber');
  const X = [0, -SPOOR], G = 3.3, y0 = LIGGER;
  // Onderstel: per hoek twee wagens van vier wielen, met een wip ertussen.
  for (const x of X) for (const z of [-1, 1]) {
    s.deel('onderstel', balken([blok([x, 2.4, z * BEEN], 1.3, 0.9, 7.4), ...[-1, 1].flatMap((k): Balk[] => [blok([x, 1.25, z * BEEN + k * 2.3], 1.1, 0.8, 3.6), blok([x, 1.9, z * BEEN + k * 2.3], 0.7, 0.7, 0.9)])], donker), rollen([-1, 1].flatMap((k) => [-1, -0.34, 0.34, 1].map((w): [Punt, number, number, 'x'] => [[x, 0.48, z * BEEN + k * 2.3 + w * 1.3], 0.42, 0.34, 'x'])), rubber, 18));
    s.deel('onderstel', rol(0.32, 0.9, geel, [x, 1.55, z * (BEEN + 4.5)], 'z', 0.32, 16));
    // Benen als kokers, met een lasrand per vak.
    s.deel('draagconstructie', doos(1.7, y0 + 1.2 - 3.3, 1.5, verf, [x, (y0 + 1.2 + 3.3) / 2, z * BEEN], 0.14), balken([14.4, 18.9, 34].map((y) => blok([x, y, z * BEEN], 1.86, 0.3, 1.66)), verf));
  }
  const balk = (a: Punt, b: Punt, br: number, ho: number) => s.deel('draagconstructie', balken([[a, b, br, ho]], verf));
  for (const x of X) { balk([x, 4.1, -BEEN - 1.6], [x, 4.1, BEEN + 1.6], 1.5, 1.8); balk([x, y0 + 1.9, -BEEN - 1.1], [x, y0 + 1.9, BEEN + 1.1], 1.6, 2.2); }
  for (const z of [-1, 1]) {
    balk([0, 16.7, z * BEEN], [-SPOOR, 16.7, z * BEEN], 1.25, 2);
    s.deel('draagconstructie', pijpen([[[-SPOOR + 0.6, 17.6, z * BEEN], [-0.9, y0 + 0.4, z * BEEN], 0.5], [[-SPOOR, y0 + 2.4, z * BEEN], [-5.5, 82, z * 2.4], 0.34]], verf, 18));
  }
  // Vaste ligger: twee kokers waar de kabels tussendoor lopen, met een rail en een looppad.
  const liggers = (van: number, tot: number, y: number): Balk[] => [-1, 1].map((z): Balk => [[van, y, z * G], [tot, y, z * G], 1.15, 2.1]);
  s.deel('ligger', balken([...liggers(-SPOOR - ACHTER, 2.2, y0 + 4), [[-SPOOR - ACHTER, y0 + 4, -G], [-SPOOR - ACHTER, y0 + 4, G], 1, 1.8], ...[-38, -22, -12].map((x): Balk => [[x, y0 + 5.3, -G], [x, y0 + 5.3, G], 0.6, 0.6])], verf));
  const pad = (van: number, tot: number, y: number): [Balk[], Balk[]] => [[1, -1].map((z): Balk => [[van, y + 0.95, z * (G + 1.1)], [tot, y + 0.95, z * (G + 1.1)], 1, 0.12]), [1, -1].flatMap((z) => reling([[van, y + 1, z * (G + 1.6)], [tot, y + 1, z * (G + 1.6)]], {stap: 2.6, regels: 2, dik: 0.07}))];
  const [v1, v2] = pad(-SPOOR - ACHTER, 2, y0 + 4); s.deel('ligger', balken(v1, grijs), balken(v2, geel));
  // Mast boven het voorste been.
  const top: Punt = [-4, 84, 0];
  s.deel('mast', balken([...[-1, 1].map((z): Balk => [[0, y0 + 2.6, z * BEEN], [top[0], top[1], z * 2.4], 1.15, 1.15]), [[top[0], top[1], -3.1], [top[0], top[1], 3.1], 1.3, 1.5], [[-1.9, 66, -5.8], [-1.9, 66, 5.8], 0.8, 0.9]], verf), balken([blok([top[0] - 0.6, top[1] + 0.8, 0], 3.6, 0.2, 6.6)], grijs), balken(reling([[-6.4, 85, -3.2], [-2.8, 85, -3.2], [-2.8, 85, 3.2], [-6.4, 85, 3.2]], {dicht: true, stap: 1.8}), geel), rollen([-1.2, 1.2].map((z): [Punt, number, number, 'z'] => [[top[0] + 0.4, top[1] + 1.7, z], 0.9, 0.35, 'z']), donker, 24));
  // Machinehuis achterop.
  s.deel('machinehuis', doos(17, 5.4, 9.4, wit, [-SPOOR - 4, y0 + 8.2, 0], 0.25), balken([blok([-SPOOR - 4, y0 + 10.9, 0], 17.8, 0.3, 10.2), blok([-SPOOR - 4, y0 + 5.2, 0], 18.4, 0.3, 11.4)], grijs), balken([...[-1, 1].flatMap((z) => ramen([-SPOOR - 4, y0 + 8.6, z * 4.72], 'x', 12, 4, 1.5, 1.1)), [[-SPOOR - 6, y0 + 6.7, 4.74], [-SPOOR - 4.8, y0 + 6.7, 4.74], 0.1, 2.2]], glas), balken([...reling([[-SPOOR - 13, y0 + 5.5, -5.6], [-SPOOR + 5, y0 + 5.5, -5.6], [-SPOOR + 5, y0 + 5.5, 5.6], [-SPOOR - 13, y0 + 5.5, 5.6]], {dicht: true}), ...reling([[-SPOOR - 12.8, y0 + 11.2, -5], [-SPOOR + 4.8, y0 + 11.2, -5], [-SPOOR + 4.8, y0 + 11.2, 5], [-SPOOR - 12.8, y0 + 11.2, 5]], {dicht: true})], geel), rollen([[[-SPOOR - 8, y0 + 11.7, 0], 1, 1], [[-SPOOR - 4, y0 + 11.7, 0], 1, 1], [[-SPOOR, y0 + 11.7, 0], 1, 1]], grijs, 24));
  // Trappen langs het achterste been.
  const tr: Balk[] = []; for (let i = 0; i < 8; i++) { const y = 3.4 + i * 5.9, [a, b] = i % 2 ? [-SPOOR - 1.9, -SPOOR - 7.6] : [-SPOOR - 7.6, -SPOOR - 1.9]; tr.push(...trap([a, y, BEEN + 0.4], [b, y + 5.9, BEEN + 0.4], 0.9), blok([b, y + 5.8, BEEN + 0.4], 1.7, 0.12, 1.9), ...(i % 2 ? [[[-SPOOR - 7.6, y + 5.6, BEEN], [-SPOOR, y + 4, BEEN], 0.22] as Balk] : [])); }
  s.deel('trappen', balken(tr, grijs));
  // De arm draait om een scharnier net voor het voorste been.
  const giek = new THREE.Group(), SX = 3.2, SY = y0 + 4; giek.userData.los = true; giek.position.set(SX, SY, 0);
  const [g1, g2] = pad(0.6, ARM - SX, 0);
  const arm = new THREE.Group(); arm.add(balken([...[-1, 1].map((z): Balk => [[0, 0, z * G], [ARM - SX, 0, z * G], 1.1, 2]), [[ARM - SX, 0, -G - 0.5], [ARM - SX, 0, G + 0.5], 1, 1.9], ...[1.2, 16, 31, 46].map((x): Balk => [[x, 1.35, -G], [x, 1.35, G], 0.6, 0.6])], verf), balken(g1, grijs), balken(g2, geel), rollen([-1, 1].map((z): [Punt, number, number, 'z'] => [[0, 0, z * G], 1.25, 1.5, 'z']), donker, 24), balken([31, 56].flatMap((x) => [-1, 1].map((z) => blok([x, 1, z * G], 1.4, 1.1, 0.5))), donker));
  giek.add(arm); s.deel('arm').add(giek);
  // Trekstangen in twee delen: gestrekt als de arm ligt, geknikt als hij omhoog staat.
  const stangen: {o: THREE.Object3D[]; x: number; z: number; l: number}[] = [];
  const M = (r: number, m: THREE.Material) => { const o = rol(r, 1, m, [0, 0, 0], 'y', r, 10); o.userData.los = true; return o; };
  for (const x of [31, 56]) for (const z of [-1, 1]) { const o = [M(0.22, verf), M(0.22, verf)]; s.deel('mast').add(...o); stangen.push({o, x, z, l: Math.hypot(SX + x - top[0], SY + 1.9 - top[1], z * (G - 2.4)) / 2}); }
  // Kar met de cabine van de machinist.
  const kar = new THREE.Group(); kar.userData.los = true; const ky = y0 + 2.6;
  kar.add(balken([[[-3.2, ky, -G - 0.2], [-3.2, ky, G + 0.2], 0.7, 0.8], [[3.2, ky, -G - 0.2], [3.2, ky, G + 0.2], 0.7, 0.8], ...[-1, 1].map((z): Balk => [[-3.4, ky, z * 2.1], [3.4, ky, z * 2.1], 0.6, 0.8])], wit), rollen([-1, 1].flatMap((x) => [-1, 1].map((z): [Punt, number, number, 'z'] => [[x * 1.5, ky + 0.5, z * 2.1], 0.62, 0.5, 'z'])), donker, 20));
  kar.add(doos(2.6, 2.7, 2.5, wit, [-5.3, y0 - 0.2, 0], 0.25), doos(0.5, 1.7, 2.1, glas, [-4.15, y0 + 0.1, 0], 0.1), balken([...[-1, 1].map((z): Balk => [[-6, y0 + 0.2, z * 1.27], [-4.4, y0 + 0.2, z * 1.27], 0.1, 1.2])], glas), balken([...[-1, 1].map((z): Balk => [[-5.3, y0 + 1, z * 0.9], [-3.2, ky, z * 0.9], 0.3]), [[-6.3, y0 + 1, 0], [-3.2, ky, 0], 0.3]], wit));
  s.deel('kraanwagen').add(kar);
  // Grijper: bovenblok met schijven, ligger en vier hoekgeleiders.
  const grijper = new THREE.Group(); grijper.userData.los = true;
  grijper.add(balken([blok([0, 0.15, 0], 1.3, 0.5, 11.6), blok([0, 0.1, -5.9], 2.4, 0.42, 0.5), blok([0, 0.1, 5.9], 2.4, 0.42, 0.5), blok([0, 0.65, 0], 1.9, 0.5, 4.2), blok([0, 1.15, 0], 1.2, 0.7, 5.6)], geel), rollen([-1, 1].flatMap((x) => [-1, 1].map((z): [Punt, number, number, 'z'] => [[x * 0.95, 1.7, z * 2.1], 0.5, 0.4, 'z'])), donker, 18));
  const vingers: THREE.Object3D[] = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { const f = new THREE.Group(); f.position.set(x * 1.22, 0.45, z * 5.6); f.add(balken([[[0, 0, 0], [0, -1, 0], 0.12, 0.5]], geel)); f.userData.x = x; grijper.add(f); vingers.push(f); }
  s.deel('grijper').add(grijper);
  const kabels = [-1, 1].flatMap((x) => [-1, 1].map((z) => { const o = M(0.055, donker); s.deel('kabels').add(o); return {o, x, z}; }));
  // Rails op de kade horen bij de kraan: ze laten zien dat hij langs het schip rijdt.
  s.deel('rails', balken(X.map((x) => blok([x, 0, 0], 0.16, 0.08, 120)), staal), balken(X.map((x) => blok([x, 0, 0], 0.9, 0.03, 120)), grijs));
  return s.maak<Kraanstand>({lengte: ARM + SPOOR + ACHTER, breedte: 2 * BEEN + 9, hoogte: 87}, ({kar: kx = 24, hijs = 34, giek: gu = 0, klem: kl = 1, slinger = 0} = {}) => {
    const h = klem(gu) * (80 * Math.PI) / 180; giek.rotation.z = h;
    for (const q of stangen) {
      const a: Punt = [top[0], top[1], q.z * 2.4], b: Punt = [SX + Math.cos(h) * q.x - Math.sin(h) * 1.9, SY + Math.sin(h) * q.x + Math.cos(h) * 1.9, q.z * G];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), uit = Math.sqrt(Math.max(0, q.l ** 2 - (d / 2) ** 2)), m: Punt = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / d) * uit * -1, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / d) * uit, (a[2] + b[2]) / 2];
      // De knik valt altijd naar boven open.
      if (m[1] < (a[1] + b[1]) / 2) { m[0] = a[0] + b[0] - m[0]; m[1] = a[1] + b[1] - m[1]; }
      rek(q.o[0], a, m); rek(q.o[1], m, b);
    }
    kar.position.x = kx; grijper.position.set(kx + slinger, hijs, 0);
    for (const c of kabels) rek(c.o, [kx + c.x * 1.1, ky - 0.2, c.z * 2.1], [kx + slinger + c.x * 0.95, hijs + 1.9, c.z * 2.1]);
    for (const f of vingers) f.rotation.z = (1 - klem(kl)) * f.userData.x * 0.9;
  });
};
