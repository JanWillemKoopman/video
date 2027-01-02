import * as THREE from 'three';
import {CONTAINERS, loting, PALET as K} from '../../materials/palet.ts';
import {ruit, stof} from '../../materials/stoffen.ts';
import {doos, klem, meng, vorm} from '../../shared/b3/gereedschap.ts';
import {hoofdverf, samenstel, type Model, type Modelopties, type Punt} from '../../shared/model.ts';
import {dekrand, halveBreedte, onderwater, romp, type Rompmaten} from '../../shared/romp.ts';
import {balken, blok, pijpen, ramen, reling, rollen, schoren, type Balk} from '../../shared/staal.ts';
import {CONTAINER, containerstapel, type Plek} from './container.ts';
import {anker, reddingsboot} from './oil-tanker.ts';

/**
 * Een groot containerschip met twee eilanden: 366 meter lang en 51 breed, twintig rijen containers naast elkaar. De brug staat ver naar
 * voren, de schoorsteen naar achteren. De lading is instelbaar. Alle containers samen zijn één tekenopdracht.
 */
export const MATEN: Rompmaten = {lengte: 366, breedte: 51, diepte: 30, lijn: 14.5, kim: 4.5, boeg: {lang: [92, 78], vol: [1.5, 2.15], val: 11, boord: 5.5}, hek: {lang: 92, breed: [0.05, 0.93], val: 14}};
const D = MATEN.diepte, LUIK = 2.1, RIJ = 2.52;
/** De baaien van achter naar voor. Een groep is een blok tussen twee eilanden, en de naam waarmee je het uitlicht. */
export const BAAIEN: {x: number; groep: 'achter' | 'midden' | 'voor'}[] = [
  ...[-170, -155.2, -140.4].map((x) => ({x, groep: 'achter' as const})),
  ...Array.from({length: 11}, (_, i) => ({x: -104 + i * 14.8, groep: 'midden' as const})),
  ...Array.from({length: 5}, (_, i) => ({x: 75.5 + i * 14.8, groep: 'voor' as const})),
];
const SCHOORSTEEN = -122, BRUG = 59.7;
export type Lading = {/** Van 0 (leeg dek) tot 1 (alle lagen vol). */ vulling?: number; /** Hoogste aantal lagen op het dek, van 1 tot 9. */ lagen?: number; zaad?: number; /** Laat deze plek in baai en rij leeg, voor een kraan die daar lost. */ vrij?: {baai: number; rij: number; lagen: number}};
/** Hoeveel rijen er in een baai passen en hoe hoog ze staan. Los van three, zodat de tests het narekenen. */
export const stuwplan = ({vulling = 0.86, lagen = 9, zaad = 7, vrij}: Lading = {}) => {
  const t = loting(zaad);
  const hoogtes = BAAIEN.map(({x, groep}, b) => {
    const half = Math.min(halveBreedte(MATEN, x - 6, D), halveBreedte(MATEN, x + 6, D)) - 0.4, n = Math.min(20, Math.max(0, Math.floor((half * 2) / RIJ)));
    // Voor de brug moet de stuurman over de lading heen kijken, dus daar loopt de stapel af.
    const top = Math.max(1, Math.round((groep === 'voor' ? Math.min(lagen, 7 - Math.max(0, x - 90) / 15) : lagen)));
    const basis = vulling >= 1 ? top : vulling <= 0 ? 0 : Math.max(0, Math.min(top, Math.round(top * vulling + (t() - 0.5) * 2.4 * (1 - Math.abs(vulling - 0.5) * 1.4))));
    return Array.from({length: n}, (_, r) => { const w = t(), h = vulling <= 0 || vulling >= 1 ? basis : klem(basis - (w > 0.86 ? 1 : 0), 0, top); return vrij && vrij.baai === b && vrij.rij === r ? Math.min(h, vrij.lagen) : h; });
  });
  const volg: {p: Plek; v: number}[] = [];
  BAAIEN.forEach(({x, groep}, b) => {
    const h = hoogtes[b], n = h.length;
    // Een partij is een paar rijen breed en heeft één hoofdkleur. Zo oogt de stapel als lading van rederijen in plaats van confetti.
    const partij = Array.from({length: 9}, () => Array.from({length: 7}, () => Math.floor(t() * CONTAINERS.length))), eerst = t() * 1.6;
    for (let r = 0; r < n; r++) { const beurt = eerst + t() * 0.9; for (let l = 0; l < h[r]; l++) {
      const los = t(), kleur = los > 0.87 ? CONTAINERS[Math.floor(t() * CONTAINERS.length)] : CONTAINERS[partij[Math.floor(l / 2)][Math.floor(r / 3)]];
      volg.push({v: l + beurt, p: {plaats: [x, D + LUIK + l * (CONTAINER.hoogte + 0.02), (r - (n - 1) / 2) * RIJ], kleur, groep: `lading-${groep}`}});
    } }
  });
  // Van onder naar boven, zodat het schip laag voor laag volloopt en er nooit een container zweeft.
  return {containers: volg.toSorted((a, b) => a.v - b.v).map((q) => q.p), hoogtes};
};
/** De bovenkant van de stapel op een plek, in meters boven de kiel. Een kraan gebruikt dit om niet door de lading te bewegen. */
export const plekOp = (baai: number, rij: number, laag: number, rijen = 20): Punt => [BAAIEN[baai].x, D + LUIK + laag * (CONTAINER.hoogte + 0.02), (rij - (rijen - 1) / 2) * RIJ];

export type Scheepsstand = {/** Van 0 (leeg) tot 1 (vol): hoe diep het schip ligt. Staat los van het aantal containers. */ diepgang: number; deining: number; /** Welk deel van het stuwplan aan boord is, van 0 tot 1. Hiermee laadt of lost het schip binnen een scène. */ geladen: number};
export const DIEPGANG: [number, number] = [9.5, MATEN.lijn - 0.6];
export const maakContainerschip = ({variant, ...lading}: Modelopties & Lading = {}): Model<Scheepsstand> & {/** Aantal containers in het stuwplan. */ containers: number} => {
  const s = samenstel(), schip = s.groep;
  const verf = hoofdverf(K.blauw3, variant), wit = stof(K.wit, 'lak'), licht = stof(K.blauw1, 'lak'), grijs = stof(K.blauw2, 'lak'), donker = stof(K.blauw4, 'lak'), staal = stof(K.staal, 'metaal'), glas = ruit(), dek = stof('#9FB1BE');
  s.deel('romp', romp(MATEN, {onder: stof(K.menie), lijn: stof('#E9EEF2', 'lak'), boven: verf, dek}), onderwater(MATEN, 5.4, {onder: stof(K.menie), brons: stof('#B58A55', 'metaal')}));
  for (const z of [-1, 1] as const) s.deel('dek', balken(reling(dekrand(MATEN, -181, 138, 44, z, 0.5), {stap: 3.6, regels: 3, dik: 0.09}), wit));
  // Luikhoofden onder de stapels, met een gangpad erlangs.
  for (const {x} of BAAIEN) { const h = Math.min(halveBreedte(MATEN, x - 6, D), halveBreedte(MATEN, x + 6, D)) - 0.9; s.deel('dek', balken([blok([x, D, 0], 12.6, LUIK - 0.45, Math.max(4, h * 2 - 2)), blok([x, D + LUIK - 0.42, 0], 12.9, 0.4, Math.max(4, h * 2 - 0.6))], grijs)); }
  // Sjorbruggen tussen de baaien: open stalen frames van twee lagen hoog, met bordessen.
  const bruggen = BAAIEN.slice(1).flatMap((b, i) => (b.groep === BAAIEN[i].groep ? [(b.x + BAAIEN[i].x) / 2] : []));
  for (const x of [...bruggen, -162.6 - 14.8]) {
    const h = Math.min(halveBreedte(MATEN, x, D), 25.4) - 0.3, top = D + LUIK + 7.8, n = Math.max(4, Math.round(h / 2.52)), rij: Balk[] = [];
    for (let i = 0; i <= n; i++) { const z = -h + (2 * h * i) / n; rij.push([[x, D, z], [x, top, z], 0.34, 0.5]); }
    for (const y of [D + LUIK + 2.5, D + LUIK + 5.1, top]) rij.push([[x, y, -h], [x, y, h], 1.1, 0.2]);
    for (const z of [-1, 1]) rij.push(...schoren([[x, D, z * h], [x, top, z * h]], [[x, D, z * h * 0.8], [x, top, z * h * 0.8]], 3, 0.2, true));
    s.deel('sjorbruggen', balken(rij, licht), balken(reling([[x, top + 0.1, -h], [x, top + 0.1, h]], {stap: 2.6, regels: 2}), wit));
  }
  // Een eiland: smal, over de volle breedte, met ramen per laag.
  const toren = (naam: string, x: number, l: number, b: number, lagen: number, h = 3.1) => {
    for (let i = 0; i < lagen; i++) {
      const y = D + i * h; s.deel(naam, doos(l, h, b, wit, [x, y + h / 2, 0], 0.14), balken([blok([x, y + h - 0.1, 0], l + 0.9, 0.18, b + 0.8)], licht));
      if (i > 0) s.deel(naam, balken([-1, 1].flatMap((v) => [...ramen([x + (v * l) / 2, y + h * 0.55, 0], 'z', b - 5, Math.round(b / 3.2), 1, 1), ...ramen([x, y + h * 0.55, (v * b) / 2], 'x', l - 3, 3, 0.9, 0.9)]), glas));
    }
    return D + lagen * h;
  };
  const top = toren('brug', BRUG, 12.5, 40, 10);
  s.deel('brug', balken([blok([BRUG + 0.6, top, 0], 9.5, 0.35, 51)], licht), doos(9, 3.3, 27, wit, [BRUG + 0.6, top + 1.95, 0], 0.25), balken([...ramen([BRUG + 5.1, top + 2.2, 0], 'z', 24.6, 14, 1.55, 1.5, 0.12), ...ramen([BRUG - 3.9, top + 2.2, 0], 'z', 24.6, 10, 1.4, 1.2, 0.12), ...[-1, 1].flatMap((z) => ramen([BRUG + 0.6, top + 2.2, z * 13.5], 'x', 6.4, 4, 1.4, 1.5, 0.12))], glas), balken([blok([BRUG + 0.6, top + 3.6, 0], 10.4, 0.3, 28.4)], licht));
  for (const z of [-1, 1]) s.deel('brug', doos(5, 3, 4, wit, [BRUG + 1.4, top + 1.85, z * 23.2], 0.2), balken([...ramen([BRUG + 3.9, top + 2.15, z * 23.2], 'z', 1.9, 2, 1.5, 1.3, 0.1), ...ramen([BRUG + 1.4, top + 2.15, z * 25.2], 'x', 2.6, 2, 1.7, 1.3, 0.1)], glas), balken(reling([[BRUG + 5.1, top + 0.35, z * 13.6], [BRUG + 5.1, top + 0.35, z * 21.2]], {stap: 1.9, regels: 3}), wit), balken([[[BRUG + 1, top, z * 24], [BRUG + 1, top - 5, z * 19.8], 0.5, 0.7]], wit));
  s.deel('brug', pijpen([[[BRUG, top + 3.8, -1.4], [BRUG, top + 11, 0], 0.22], [[BRUG, top + 3.8, 1.4], [BRUG, top + 11, 0], 0.22], [[BRUG - 2.2, top + 3.8, 0], [BRUG, top + 11, 0], 0.2], [[BRUG, top + 11, 0], [BRUG, top + 14, 0], 0.11]], wit, 10), balken([[[BRUG + 0.5, top + 7.4, -2.4], [BRUG + 0.5, top + 7.4, 2.4], 0.32, 0.46], [[BRUG + 0.4, top + 9.6, -1.6], [BRUG + 0.4, top + 9.6, 1.6], 0.28, 0.4]], donker), vorm(new THREE.SphereGeometry(1.1, 20, 14), wit, [BRUG - 1.6, top + 5, 8]));
  for (const z of [-1, 1]) s.deel('reddingsboten', reddingsboot([BRUG, D + 8, z * 21.9], z, 8.5));
  // Machinekamer en schoorsteen.
  const mk = toren('schoorsteen', SCHOORSTEEN, 13, 38, 7);
  s.deel('schoorsteen', doos(11, 14, 15, verf, [SCHOORSTEEN, mk + 7, 0], 0.9), balken([blok([SCHOORSTEEN, mk + 8.4, 0], 11.16, 2.6, 15.16)], licht), balken([blok([SCHOORSTEEN, mk + 13.9, 0], 11.3, 0.5, 15.3)], donker), rollen([[[SCHOORSTEEN - 2.4, mk + 15.6, -3], 1.05, 3.2], [[SCHOORSTEEN - 2.4, mk + 15.6, 0], 1.05, 3.2], [[SCHOORSTEEN - 2.4, mk + 15.6, 3], 1.05, 3.2], [[SCHOORSTEEN + 2.4, mk + 15.2, -2], 0.7, 2.4], [[SCHOORSTEEN + 2.4, mk + 15.2, 2], 0.7, 2.4]], staal, 18), balken(reling([[SCHOORSTEEN - 6.4, mk + 0.1, -19], [SCHOORSTEEN + 6.4, mk + 0.1, -19], [SCHOORSTEEN + 6.4, mk + 0.1, 19], [SCHOORSTEEN - 6.4, mk + 0.1, 19]], {dicht: true}), wit));
  // Voorschip met golfbreker, lieren en mast.
  s.deel('voorschip', balken([[[146, D + 2, -15], [151, D + 2, 0], 0.4, 4], [[146, D + 2, 15], [151, D + 2, 0], 0.4, 4]], licht), pijpen([[[161, D, 0], [161, D + 14, 0], 0.4], [[161, D + 14, 0], [161, D + 17, 0], 0.15], [[157.6, D, 0], [161, D + 9, 0], 0.15]], wit, 12));
  for (const z of [-1, 1]) { const b = halveBreedte(MATEN, 158, D - 5); s.deel('voorschip', balken([blok([155, D, z * 5], 3, 0.4, 5)], grijs), rollen([[[155, D + 1.5, z * 5], 0.8, 4.4, 'z'], [[155, D + 1.5, z * 2.9], 1.15, 0.16, 'z'], [[155, D + 1.5, z * 7.1], 1.15, 0.16, 'z'], [[150, D + 0.7, z * 11], 0.45, 1.4], [[151.6, D + 0.7, z * 10.4], 0.45, 1.4], [[-180, D + 0.7, z * 14], 0.45, 1.4], [[-180, D + 0.7, z * 12.4], 0.45, 1.4]], donker, 16), anker([158, D - 5, z * (b + 0.1)], z, 0.42, donker, grijs)); }
  // De lading.
  const plan = stuwplan(lading), groepen = ['achter', 'midden', 'voor'].map((n) => `lading-${n}`);
  const stapel = containerstapel(plan.containers); stapel.mesh.userData.los = true;
  schip.add(stapel.mesh);
  const model = s.maak<Scheepsstand>({lengte: 366, breedte: 51, hoogte: 78}, ({diepgang = 0.85, deining = 0, geladen = 1} = {}) => { stapel.mesh.count = Math.round(plan.containers.length * klem(geladen)); schip.position.y = -meng(...DIEPGANG, diepgang) + deining * 0.3; schip.rotation.z = deining * 0.003; schip.rotation.x = deining * 0.006; });
  const {nadruk, verberg} = model;
  return {
    ...model, delen: [...model.delen, ...groepen], containers: plan.containers.length,
    nadruk: (n) => { const bak = n && groepen.includes(n.deel); stapel.nadruk(bak ? n.deel : n ? '-' : null, n?.u ?? 0); if (!bak) nadruk(n); else { nadruk({deel: 'dek', u: n.u * 0.0001}); } },
    verberg: (weg) => { verberg(weg); stapel.mesh.visible = !weg.includes('lading'); },
  };
};
