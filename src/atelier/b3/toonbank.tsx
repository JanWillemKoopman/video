import {AbsoluteFill} from 'remotion';
import * as THREE from 'three';
import {letter} from '../../themas/nos/tokens.ts';
import {opScherm, zetCamera, type Stand} from '../camera.ts';
import {Drie, type Bouwer} from '../drie.tsx';
import {rol, vorm} from '../gereedschap.ts';
import {maakJaknikker} from '../jaknikker.ts';
import {B3, daglicht, omgeving, schaduwvloer, stof, tekenaar, verfB3} from './licht.ts';
import {maakVliegtuig} from './vliegtuig.ts';
import {glasstof, maakBoortoren, maakMens, maakSlagboom, maakTanker, maakUitloop, vatMetDoppen} from './voorwerpen.ts';

/** Alle voorwerpen en materialen van B3 op één tafel, om te bekijken wat er al is voordat je iets nieuws bouwt. */
export const MAAT = {breed: 2160, hoog: 1500};
const S: Stand = {t: 0, van: [0, 24, 46], naar: [0, 0.3, 2], hoek: 25};
type P3 = [number, number, number];
const ZET: {naam: string; maak: () => THREE.Object3D; plek: P3; schaal: number; draai?: number; hoog: number}[] = [
  {naam: 'Pumpjack, moves', maak: () => { const j = maakJaknikker(verfB3()); j.zet(4.2); return j.groep; }, plek: [-12.6, 0, -6.5], schaal: 0.66, hoog: 6.6},
  {naam: 'Drilling rig', maak: maakBoortoren, plek: [-1.6, 0, -6.5], schaal: 1.15, hoog: 6.4},
  {naam: 'Oil tanker', maak: maakTanker, plek: [8.2, 0, -6.1], schaal: 1.05, draai: 0.12, hoog: 3.5},
  {naam: 'Barrel', maak: () => vorm(vatMetDoppen(48), stof(B3.blauw2, 'lak')), plek: [-10.9, 0, 4.2], schaal: 1.35, hoog: 2},
  {naam: 'Worker', maak: maakMens, plek: [-7.4, 0, 4.2], schaal: 1.3, hoog: 2.7},
  {naam: 'Glass and outlet', maak: () => { const g = new THREE.Group(); const u = maakUitloop(); u.position.y = 3.1; u.scale.setScalar(0.7); u.rotation.y = 0.12; g.add(vorm(new THREE.CylinderGeometry(0.9, 0.9, 2, 64, 1, true), glasstof(), [0, 1, 0]), vorm(new THREE.CylinderGeometry(0.85, 0.85, 0.75, 64), new THREE.MeshStandardMaterial({color: '#D08A1E', roughness: 0.25}), [0, 0.42, 0]), rol(0.08, 2.5, new THREE.MeshStandardMaterial({color: '#E3A02C', roughness: 0.3}), [0, 1.8, 0]), u); return g; }, plek: [-3.7, 0, 4.2], schaal: 0.9, hoog: 4.5},
  {naam: 'Barrier, closes', maak: () => { const s = maakSlagboom(4.4); s.zet(0.72); return s.groep; }, plek: [1.1, 0, 4.2], schaal: 0.95, draai: -Math.PI / 2, hoog: 3.1},
  {naam: 'Aircraft', maak: maakVliegtuig, plek: [9.3, 1.5, 4.2], schaal: 1, draai: 0.9, hoog: 2.1},
];
const bollen: [string, () => THREE.Material][] = [['Coated steel', () => stof(B3.blauw3, 'lak')], ['Bare metal', () => stof(B3.staal, 'metaal')], ['Concrete', () => stof(B3.beton)], ['Rubber', () => stof('#2A2F34', 'rubber')], ['Glass', () => glasstof('#8FB3C9', 0.1, 0.8)], ['Crude oil', () => new THREE.MeshStandardMaterial({color: B3.olie, roughness: 0.22})], ['Light oil', () => new THREE.MeshStandardMaterial({color: '#D08A1E', roughness: 0.25})], ['Water', () => new THREE.MeshStandardMaterial({color: B3.water, roughness: 0.18})], ['Red: information', () => stof(B3.rood, 'lak')]];
const bol = (i: number): P3 => [-11.2 + i * 2.8, 0.75, 11.4];
const bouw: Bouwer = (r, b, h) => {
  const scene = new THREE.Scene(); scene.environment = omgeving(r); scene.environmentIntensity = 0.6; const licht = daglicht(scene, {kracht: 2.4, vul: 0.3, zacht: 6}); scene.add(schaduwvloer(200, 0.2));
  for (const z of ZET) { const o = z.maak(); const g = new THREE.Group(); g.add(o); if (z.naam === 'Aircraft') { const k = new THREE.Box3().setFromObject(o); g.scale.setScalar(4.6 / (k.max.x - k.min.x)); } else g.scale.setScalar(z.schaal); g.position.set(...z.plek); g.rotation.y = z.draai ?? 0; scene.add(g); }
  bollen.forEach(([, m], i) => scene.add(vorm(new THREE.SphereGeometry(0.75, 64, 48), m(), bol(i))));
  const camera = new THREE.PerspectiveCamera(S.hoek, b / h, 1, 200); const te = tekenaar(r, scene, camera, b, h, {straal: 0.7});
  return {scene, camera, teken: te.teken, zet: () => { zetCamera(camera, S); licht.volg([0, 0, 2], 24, 110); }};
};
const tekst = (p: P3, naam: string, groot: boolean) => { const q = opScherm(S, p, MAAT.breed, MAAT.hoog); return <div key={naam} style={{position: 'absolute', left: q.x, top: q.y, transform: 'translate(-50%,0)', fontFamily: letter.familie, fontWeight: letter.kop, letterSpacing: letter.spatie, fontSize: groot ? 34 : 27, color: B3.inkt, whiteSpace: 'nowrap'}}>{naam}</div>; };
export const Toonbank: React.FC = () => <AbsoluteFill style={{background: B3.studio}}>
  <Drie bouw={bouw} t={0} breed={MAAT.breed} hoog={MAAT.hoog} />
  {ZET.map((z) => tekst([z.naam.startsWith('Pump') ? z.plek[0] + 4.3 : z.plek[0], 0, z.plek[2] + 1.9], z.naam, true))}
  {bollen.map(([n], i) => tekst([bol(i)[0], 0, bol(i)[2] + 1.1], n, false))}
</AbsoluteFill>;
