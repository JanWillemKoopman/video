import {AbsoluteFill} from 'remotion';
import * as THREE from 'three';
import {kleuren} from '../../themas/nos/tokens.ts';
import {FASEN, maakModel, overslag, OVERSLAG_DUUR, studio, water, zog} from '../drie.ts';
import {CONTAINERS, loting, PALET} from '../materials/palet.ts';
import {stof} from '../materials/stoffen.ts';
import {plekOp, stuwplan} from '../objects/maritime/container-ship.ts';
import {containerstapel} from '../objects/maritime/container.ts';
import {opTijd, type Stand} from '../shared/b3/camera.ts';
import {Drie, type Bouwer} from '../shared/b3/drie.tsx';
import {doos, loop, meng} from '../shared/b3/gereedschap.ts';
import {balken, blok, reling, rollen, type Balk} from '../shared/staal.ts';
import {Label, Noot, Titel, useT} from './huis.tsx';

/**
 * Demonstratie D. Schip, kraan en container werken samen in een eenvoudige haven. Het stelsel is dat van de kraan: x naar het water,
 * de kade op nul, z langs de kade. Het schip ligt met zijn boeg naar plus z.
 */
const WATER = -4, KADE = 3, SCHIP_X = KADE + 1.6 + 25.5, SCHIP_Z = 30, DIEP = 13.24, BAAI = 8, RIJNR = 3, LAADPLEK = -13;
const plan = stuwplan({}), LAAG = plan.hoogtes[BAAI][RIJNR] - 1, [px, py, pz] = plekOp(BAAI, RIJNR, LAAG, plan.hoogtes[BAAI].length);
/** Waar de container op het schip staat, in het stelsel van de kraan. */
export const OPSCHIP: [number, number] = [SCHIP_X - pz, WATER - DIEP + py];
export const KRAAN_Z = SCHIP_Z + px;
export const OVERSLAGPLAN = {van: OPSCHIP, naar: [LAADPLEK, 0] as [number, number], start: -4};
/** De hoogste stapel in de baai, in het stelsel van de kraan. */
export const STAPELTOP = WATER - DIEP + plekOp(BAAI, 0, Math.max(...plan.hoogtes[BAAI]))[1];
export const T = {ligt: 5.2, neer: 7, start: 7.2, klaar: 7.2 + OVERSLAG_DUUR, eind: 7.2 + OVERSLAG_DUUR + 2.8};
/** Het schip remt af en komt langs de kade tot stilstand. */
export const schipZ = (t: number) => SCHIP_Z - 150 * (1 - Math.min(1, t / T.ligt)) ** 2;
/** De armen gaan pas omlaag als het schip stil ligt. */
export const giek = (t: number, na = 0) => 1 - loop(t, T.ligt - 0.3 + na, T.neer + na);

/** Drie doorlopende shots met een snede ertussen: aankomst en vastpakken vanaf zee, neerzetten vanaf de kade, en het geheel. */
const SNEDE = [T.start + 6.15, T.klaar - 0.9];
const SHOTS: Stand[][] = [
  [{t: 0, van: [350, 128, 330], naar: [22, 26, 4], hoek: 38}, {t: T.ligt, van: [262, 96, 205], naar: [18, 28, 4], hoek: 36}, {t: T.start + 2, van: [132, 74, 92], naar: [26, 33, 0], hoek: 34}, {t: SNEDE[0], van: [122, 68, 74], naar: [30, 34, 0], hoek: 34}],
  [{t: SNEDE[0], van: [-46, 25, 66], naar: [16, 37, 0], hoek: 46}, {t: SNEDE[0] + 2, van: [-46, 25, 63], naar: [1, 35, 0], hoek: 45}, {t: SNEDE[0] + 3.6, van: [-45, 23, 56], naar: [-11, 27, 0], hoek: 43}, {t: SNEDE[1], van: [-42, 15, 46], naar: [-12, 7, 0], hoek: 38}],
  [{t: SNEDE[1], van: [196, 104, 176], naar: [10, 26, 2], hoek: 36}, {t: T.eind, van: [236, 126, 214], naar: [8, 24, 2], hoek: 36}],
];
const bouw: Bouwer = (r, b, h) => {
  const s = studio(r, b, h, {schaal: 190, vloer: false}), zee = water(1600, {rand: 0.3}); zee.vlak.position.y = WATER; s.scene.add(zee.vlak);
  // Kade: een dek met een rand, stootkussens en bolders.
  const kade = new THREE.Group(), beton = stof('#C9CED2'), rand = stof('#B3BABF'), rubber = stof(PALET.rubber, 'rubber');
  kade.add(doos(130, 14, 560, beton, [KADE - 65, -7, 0], 0.3), balken([[[KADE - 0.5, 0.15, -280], [KADE - 0.5, 0.15, 280], 1, 0.3]], rand), rollen(Array.from({length: 24}, (_, i): [[number, number, number], number, number, 'x'] => [[KADE + 0.7, -2, -270 + i * 23.5], 1.25, 1.4, 'x']), rubber, 20), rollen(Array.from({length: 24}, (_, i): [[number, number, number], number, number] => [[KADE - 1.4, 0.5, -258 + i * 23.5], 0.34, 1]), stof(PALET.blauw4, 'lak'), 14));
  // Rijstroken en vakken: dunne lijnen die de kade maat geven.
  const wit = stof('#EEF1F3'); const lijnen = balken([...[-8.2, -17.8, -26].map((x): Balk => [[x, 0.02, -280], [x, 0.02, 280], 0.22, 0.02]), ...[-36, -44].map((x): Balk => [[x, 0.02, -280], [x, 0.02, 280], 0.3, 0.02]), ...Array.from({length: 40}, (_, i): Balk => [[-40, 0.02, -276 + i * 14], [-40, 0.02, -270 + i * 14], 0.22, 0.02])], wit); lijnen.castShadow = false; kade.add(lijnen);
  const masten: Balk[] = []; for (const z of [-170, -60, 62, 170]) masten.push([[-50, 0, z], [-50, 32, z], 0.7], blok([-50, 32, z], 3.4, 0.5, 3.4), ...reling([[-51.6, 32.4, z - 1.6], [-48.4, 32.4, z - 1.6], [-48.4, 32.4, z + 1.6], [-51.6, 32.4, z + 1.6]], {dicht: true, stap: 1.7})); kade.add(balken(masten, stof(PALET.blauw1, 'lak')));
  // Opslag achter de kranen: twee blokken met stapels van verschillende hoogte.
  const t0 = loting(21), opslag = []; for (let blokz = -4; blokz < 5; blokz++) for (let rij = 0; rij < 14; rij++) { const hoog = 1 + Math.floor(t0() * 4.2); const kl = Math.floor(t0() * CONTAINERS.length); for (let l = 0; l < hoog; l++) opslag.push({plaats: [blokz * 27 + (t0() > 2 ? 0 : 0), l * 2.61, 55 + rij * 3] as [number, number, number], kleur: t0() > 0.7 ? CONTAINERS[Math.floor(t0() * CONTAINERS.length)] : CONTAINERS[kl], groep: 'opslag'}, {plaats: [blokz * 27 + 12.6, l * 2.61, 55 + rij * 3] as [number, number, number], kleur: CONTAINERS[(kl + 3) % CONTAINERS.length], groep: 'opslag'}); }
  const veld = containerstapel(opslag).mesh; veld.rotation.y = -Math.PI / 2; kade.add(veld); s.scene.add(kade);
  // Het schip laat de plek open van de container die de kraan vasthoudt.
  const schip = maakModel('container-ship', {vrij: {baai: BAAI, rij: RIJNR, lagen: LAAG}}), ligt = new THREE.Group(), golf = zog(366, 51, {val: 8}); ligt.add(schip.groep, golf); ligt.position.set(SCHIP_X, WATER, 0); ligt.rotation.y = -Math.PI / 2; s.scene.add(ligt);
  const k1 = maakModel('harbour-crane'), k2 = maakModel('harbour-crane'), k3 = maakModel('harbour-crane'); k2.groep.position.z = KRAAN_Z + 74; k3.groep.position.z = KRAAN_Z - 88.8; k1.groep.position.z = KRAAN_Z; s.scene.add(k1.groep, k2.groep, k3.groep);
  const los = maakModel('container', {kleur: CONTAINERS[1]}); los.groep.rotation.y = Math.PI / 2; s.scene.add(los.groep);
  const buren = [[-22, 0, 0, 2], [-22, 2.6, 0, 4], [-22, 0, -13, 0], [-22, 0, 14, 6], [-13, 0, 27, 3], [-22, 0, 27, 5]].map(([x, y, z, c]) => { const m = maakModel('container', {kleur: CONTAINERS[c]}); m.groep.rotation.y = Math.PI / 2; m.groep.position.set(x, y, KRAAN_Z + z); return m.groep; }); s.scene.add(...buren);
  return s.toneel((t) => {
    zee.zet(t); ligt.position.z = schipZ(t); schip.zet({diepgang: 0.85}); (golf.material as THREE.Material).opacity = 0.9 * Math.max(0, 1 - t / (T.ligt * 0.92)); golf.visible = t < T.ligt;
    const o = overslag(t - T.start, OVERSLAGPLAN);
    k1.zet({...o.kraan, giek: giek(t)}); k2.zet({giek: giek(t, 0.5), kar: meng(-10, 30, loop(t, T.start + 2, T.start + 7)), hijs: 41}); k3.zet({giek: giek(t, 0.9), kar: meng(24, -14, loop(t, T.start + 6, T.start + 11)), hijs: 40});
    if (o.fase === 0 && t < T.start) los.groep.position.set(OPSCHIP[0], OPSCHIP[1], KRAAN_Z + schipZ(t) - SCHIP_Z); else los.groep.position.set(o.container[0], o.container[1], KRAAN_Z);
    const st = opTijd(SHOTS[t < SNEDE[0] ? 0 : t < SNEDE[1] ? 1 : 2], t), d = Math.hypot(...st.van.map((v, i) => v - st.naar[i])); s.zetStand({...st, van: [st.van[0], st.van[1], st.van[2] + KRAAN_Z], naar: [st.naar[0], st.naar[1], st.naar[2] + KRAAN_Z]}, Math.max(48, d * 0.34));
  });
};
const STAPPEN = ['Trolley moves to the container', 'Spreader goes down', 'Container is locked', 'Container is lifted', 'Trolley returns to the quay', 'Container is set down', 'Spreader is released', 'Ready for the next one'];
export const Haven: React.FC = () => {
  const t = useT(), o = overslag(t - T.start, OVERSLAGPLAN), bezig = t >= T.start && t < SNEDE[1]; let op = T.start; for (let i = 0; i < o.fase; i++) op += FASEN[i].duur;
  return <AbsoluteFill style={{background: kleuren.achtergrond}}>
    <Drie bouw={bouw} t={t} />
    <div style={{opacity: 1 - loop(t, T.ligt, T.ligt + 0.4)}}><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 560, background: 'linear-gradient(#F7F8F9 62%, #F7F8F900)'}} /><Titel label="Combined scene" naam="Harbour" sub="One ship, three cranes, one container" /></div>
    {bezig && <Label x={64} y={1560} tekst={`${Math.min(7, o.fase + 1)}  ${STAPPEN[o.fase]}`} u={(t - op) / 0.3} maat={44} />}
    <Noot tekst="Illustration, not a real port" />
  </AbsoluteFill>;
};
