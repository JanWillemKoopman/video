import * as THREE from 'three';
import {laadAtlas} from '../../kaart/atlas.ts';
import {kaart, letter} from '../../themas/nos/tokens.ts';
import {bundel, doos, klem, loop, meng, rol, staaf, uit3, vorm} from '../gereedschap.ts';
import {B3, stof} from './licht.ts';
import {maakTanker, vatMetDoppen} from './voorwerpen.ts';

/**
 * Losse onderdelen voor de studio van B3. Elk onderdeel zet zichzelf in de scène en geeft terug wat er per tijdstip moet gebeuren.
 * Ze weten niets van het onderwerp: wat ze voorstellen, de eenheid en de bron staan in het plan van de film en in beeld.
 * Zet ze in `extra` van een studio. Een overzicht met wanneer je wat gebruikt staat in docs/explainer-technieken.md.
 */
export type Onderdeel = (scene: THREE.Scene, r: THREE.WebGLRenderer) => ((t: number) => void) | Promise<(t: number) => void>;
type V3 = [number, number, number];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const familie = letter.familie.split(',')[0].replace(/["']/g, '');
const plaatje = (b: number, h: number, teken: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = b; c.height = h; teken(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** Een hoeveelheid als voorwerpen die je kunt tellen. `deel` ervan kleurt rood. Daarna kan een stuk van dat deel een schim worden, voor een cijfer dat betwist is. */
export type Telveld = {
  plek: [number, number]; kolommen: number; rijen: number; stap?: number; /** Wanneer het veld opkomt, of 0 als het er al staat. */ op: number; rood: number; deel: number; roodDuur?: number;
  /** Van het rode deel blijven er `over` staan, de rest wordt vanaf `op` een schim. */ schim?: {op: number; over: number}; /** Eén vorm zonder eigen kleuren, met de voet op nul. Standaard een olievat. */ vorm?: () => THREE.BufferGeometry;
};
export const telPlek = (v: Telveld, k: number, j: number): V3 => { const s = v.stap ?? 1.12; return [v.plek[0] + (k - (v.kolommen - 1) / 2) * s, 0, v.plek[1] + (j - (v.rijen - 1) / 2) * s]; };
/** De volgorde van tellen: vooraan links beginnen en rij voor rij naar achteren. */
export const telNummer = (v: Telveld, k: number, j: number) => (v.rijen - 1 - j) * v.kolommen + k;
export const telveld = (v: Telveld): Onderdeel => (scene) => {
  const n = v.kolommen * v.rijen; const g = (v.vorm ?? vatMetDoppen)(); const [grijs, rood] = [new THREE.Color(B3.blauw2), new THREE.Color(B3.rood)]; const duur = v.roodDuur ?? 0.7;
  const o = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.46, metalness: 0.08}), n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o);
  const spook = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({color: B3.rood, transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.6}), n); spook.frustumCulled = false; scene.add(spook);
  return (t) => { for (let j = 0, i = 0; j < v.rijen; j++) for (let k = 0; k < v.kolommen; k++, i++) {
    const nr = telNummer(v, k, j); const u = v.op ? uit3(klem((t - v.op - 0.28 * ((v.rijen - 1 - j) / v.rijen) - 0.1 * (k / v.kolommen)) / 0.32)) : 1; const begin = v.rood + (duur * nr) / Math.max(1, v.deel); const a = nr < v.deel ? loop(t, begin, begin + 0.22) : 0;
    const w = v.schim && nr < v.deel && nr >= v.schim.over ? loop(t, v.schim.op + 0.05 * (v.deel - 1 - nr), v.schim.op + 0.05 * (v.deel - 1 - nr) + 0.3) : 0; const [x, , z] = telPlek(v, k, j); const maat = Math.max(1e-4, u);
    M.compose(P.set(x, 0.001 + 0.3 * Math.sin(Math.PI * a), z), Q.identity(), S.set(maat, Math.max(1e-4, u * (1 - w)), maat)); o.setMatrixAt(i, w > 0.995 ? M.makeScale(0, 0, 0) : M); o.setColorAt(i, C.copy(grijs).lerp(rood, a));
    spook.setMatrixAt(i, M.compose(P.set(x, 0.002, z), Q.identity(), S.setScalar(w > 0 ? 1 : 0)));
  } o.instanceMatrix.needsUpdate = spook.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; };
};

/** Een vel papier met een letterlijke zin uit een echt document. De grijze balken zijn tekst die niet wordt geciteerd. De stift loopt over de zin terwijl de stem hem noemt. */
export type Papier = {plek: V3; draai: number; op: number; breed?: number; van?: V3; kop: string; sub: string; balken: [number, number]; /** De geciteerde regels, zelf afgebroken. Tekst tussen sterretjes wordt gemarkeerd. */ regels: string[]; stift: number; stiftDuur?: number; maat?: number; voet?: string; kleur?: string};
export const papier = (q: Papier): Onderdeel => async (scene) => {
  await Promise.all([500, 650, 750, 800].map((w) => document.fonts.load(`${w} 60px "${familie}"`)));
  const [W, H] = [1200, 1600]; const maat = q.maat ?? 82; const vakken: [number, number, number][] = []; let eindY = 0;
  const t0 = plaatje(W, H, (g) => {
    g.fillStyle = '#FDFDFC'; g.fillRect(0, 0, W, H); g.fillStyle = B3.inkt; g.textBaseline = 'alphabetic'; g.font = `800 64px "${familie}"`; (g as CanvasRenderingContext2D & {letterSpacing: string}).letterSpacing = '-2px';
    q.kop.split('\n').forEach((k, i) => g.fillText(k, 90, 150 + i * 72)); const y0 = 150 + (q.kop.split('\n').length - 1) * 72; g.font = `500 38px "${familie}"`; g.fillStyle = B3.grijs; g.fillText(q.sub, 90, y0 + 62); g.fillStyle = B3.rood; g.fillRect(90, y0 + 96, 120, 10);
    let y = y0 + 190; const balk = (n: number, zaad: number) => { for (let i = 0; i < n; i++) { g.fillStyle = '#DDE2E6'; g.fillRect(90, y, (W - 180) * (i === n - 1 ? 0.55 : 0.9 + 0.1 * Math.sin(i * 7 + zaad)), 20); y += 50; } }; balk(q.balken[0], 1);
    y += maat * 0.95; g.font = `750 ${maat}px "${familie}"`; for (const r of q.regels) { let x = 90; r.split('*').forEach((d, i) => { const b = g.measureText(d).width; if (i % 2) vakken.push([x, y, b]); g.fillStyle = B3.inkt; g.fillText(d, x, y); x += b; }); y += maat * 1.24; }
    y += 20; balk(q.balken[1], 4); eindY = y; if (q.voet) { g.font = `500 32px "${familie}"`; g.fillStyle = B3.grijs; g.fillText(q.voet, 90, H - 70); }
  }); void eindY;
  const b = q.breed ?? 6, h = (b * H) / W; const groep = new THREE.Group(); groep.rotation.y = q.draai; scene.add(groep);
  // Het vel ligt niet helemaal vlak, zodat licht en schaduw laten zien dat het papier is.
  const g = new THREE.PlaneGeometry(b, h, 40, 50); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y] = [p.getX(i) / b, p.getY(i) / h]; p.setZ(i, 0.05 + 0.32 * Math.max(0, x - 0.28) ** 2 * 4 * Math.max(0, -y + 0.1) + 0.02 * Math.sin(x * 5 + 1) * Math.cos(y * 4)); } g.computeVertexNormals();
  const vel = vorm(g, new THREE.MeshStandardMaterial({map: t0, roughness: 0.92, side: THREE.DoubleSide})); vel.rotation.x = -Math.PI / 2; groep.add(vel);
  const stift = vakken.map(([x, y, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, (maat * 1.12 * b) / W), new THREE.MeshBasicMaterial({color: q.kleur ?? '#FF7F90', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true})); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.085, ((y - maat * 0.32) / H - 0.5) * h); m.renderOrder = 3; groep.add(m); return {m, x: (x - 8) / W, w: (w + 16) / W}; });
  const tot = stift.reduce((a, s) => a + s.w, 0); const van = q.van ?? [0, 3, 6];
  return (t) => { const u = loop(t, q.op, q.op + 0.45, uit3); groep.visible = t >= q.op; groep.position.set(q.plek[0] + van[0] * (1 - u), q.plek[1] + van[1] * (1 - u), q.plek[2] + van[2] * (1 - u)); groep.rotation.z = 0.35 * (1 - u);
    let af = klem((t - q.stift) / (q.stiftDuur ?? 0.7)) * tot; for (const s of stift) { const d = klem(af / s.w); af -= s.w; s.m.visible = d > 0; s.m.scale.x = Math.max(1e-4, d * s.w * b); s.m.position.x = (s.x - 0.5) * b + (d * s.w * b) / 2; } };
};

/** Schepen naast elkaar op zee, als verhouding. De eerste `deel` kleuren en varen door, de rest draait weg. */
export type Vloot = {plek: [number, number]; aantal: number; deel: number; kleur: number; draai: number; snelheid: number; stap?: number};
export const vlootPlek = (q: Vloot, i: number, t: number): V3 => { const s = q.stap ?? 3.4; const w = loop(t, q.draai, q.draai + 3.2, (x) => x * x); const weg = i >= q.deel ? w : 0; return [q.plek[0] + q.snelheid * (t - q.kleur) * (1 - 0.15 * weg), 0.2, q.plek[1] + (i - (q.aantal - 1) / 2) * s + 12 * weg]; };
export const vloot = (q: Vloot): Onderdeel => (scene) => {
  const zee = vorm(new THREE.BoxGeometry(150, 0.2, 80, 260, 1, 130), new THREE.MeshStandardMaterial({color: B3.water, roughness: 0.32}), [q.plek[0] + 20, 0.1, q.plek[1]]); zee.castShadow = false; scene.add(zee); const pos = zee.geometry.attributes.position; const z0 = Float32Array.from(pos.array);
  const grijs = new THREE.Color(B3.blauw4), rood = new THREE.Color(B3.rood);
  const schepen = Array.from({length: q.aantal}, (_, i) => { const g = maakTanker(); let romp: THREE.MeshStandardMaterial | null = null; g.traverse((o) => { if (o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial).color.equals(grijs)) { romp ??= (o.material as THREE.MeshStandardMaterial).clone(); o.material = romp; } }); g.scale.setScalar(0.86); scene.add(g);
    // Een hekgolf: twee lichte strepen die uitlopen.
    const golf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({transparent: true, opacity: 0.75, depthWrite: false, map: plaatje(256, 128, (c) => { c.clearRect(0, 0, 256, 128); for (const k of [-1, 1]) { const v = c.createLinearGradient(256, 0, 0, 0); v.addColorStop(0, 'rgba(255,255,255,.95)'); v.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = v; c.lineWidth = 7; c.beginPath(); c.moveTo(250, 64 + k * 16); c.quadraticCurveTo(120, 64 + k * 26, 0, 64 + k * 58); c.stroke(); } })})); golf.rotation.x = -Math.PI / 2; golf.scale.set(9, 3, 1); scene.add(golf); return {g, romp: romp!, golf}; });
  return (t) => { schepen.forEach(({g, romp, golf}, i) => { const [x, y, z] = vlootPlek(q, i, t), [x2, , z2] = vlootPlek(q, i, t + 0.1); const koers = Math.max(-0.6, Math.atan2(-(z2 - z), Math.max(0.02, x2 - x))); g.position.set(x, y + 0.02 * Math.sin(t * 2 + i), z); g.rotation.y = koers; g.rotation.x = 0.008 * Math.sin(t * 1.6 + i * 2); romp.color.copy(grijs).lerp(rood, i < q.deel ? loop(t, q.kleur + i * 0.16, q.kleur + i * 0.16 + 0.25) : 0); golf.position.set(x - 6.2 * Math.cos(koers), 0.235, z + 6.2 * Math.sin(koers)); golf.rotation.z = koers; });
    for (let i = 0; i < pos.count; i++) if (z0[i * 3 + 1] > 0) pos.setY(i, z0[i * 3 + 1] + 0.028 * Math.sin(z0[i * 3] * 1.9 - t * 2.1) * Math.cos(z0[i * 3 + 2] * 2.1 + t)); pos.needsUpdate = true; zee.geometry.computeVertexNormals(); };
};

/** Twee handboeien met een ketting, ongeveer 1,6 breed. Het teken voor een arrestatie, niet voor schuld. */
export const maakHandboeien = () => { const g = new THREE.Group(); const m = stof('#DCE2E7', 'metaal'), d = stof(B3.blauw3, 'lak'); for (const k of [-1, 1]) { const ring = vorm(new THREE.TorusGeometry(0.42, 0.065, 20, 64), m, [k * 0.62, 0.07, 0]); ring.rotation.x = Math.PI / 2; g.add(ring, doos(0.34, 0.15, 0.3, m, [k * 0.27, 0.08, 0], 0.05), rol(0.03, 0.16, d, [k * 0.27, 0.1, 0], 'y')); } for (const k of [-1, 0, 1]) { const s = vorm(new THREE.TorusGeometry(0.06, 0.019, 10, 24), m, [k * 0.07, 0.09, 0]); s.rotation.x = k ? Math.PI / 2 : 0.3; s.scale.x = 1.25; g.add(s); } return bundel(g); };
/** Een kleine wereldbol op een voet, met dezelfde kaart en kleuren als de grote. `lon` is het midden van wat je ziet. */
export const maakBolletje = async (lon: number, rood: string[] = []) => {
  const atlas = await laadAtlas(); const t = plaatje(2048, 1024, (g) => { g.fillStyle = kaart.water; g.fillRect(0, 0, 2048, 1024); for (const [iso, rij] of Object.entries(atlas.grof.vlak)) { g.beginPath(); for (const q of rij) { for (let i = 0; i < q.ll.length; i += 2) g[i ? 'lineTo' : 'moveTo'](((q.ll[i] / 1000 + 180) / 360) * 2048, ((90 - q.ll[i + 1] / 1000) / 180) * 1024); g.closePath(); } g.fillStyle = rood.includes(iso) ? B3.rood : '#F7F8F9'; g.fill('evenodd'); g.strokeStyle = kaart.grens; g.lineWidth = 1; g.stroke(); } });
  const g = new THREE.Group(); const bol = vorm(new THREE.SphereGeometry(0.78, 64, 44), new THREE.MeshStandardMaterial({map: t, roughness: 0.6}), [0, 0.98, 0]); bol.rotation.y = -Math.PI / 2 - (lon * Math.PI) / 180; const m = stof(B3.blauw3, 'lak'); const as = vorm(new THREE.TorusGeometry(0.86, 0.03, 12, 60, Math.PI), m, [0, 0.98, 0]); as.rotation.z = -Math.PI / 2 - 0.35; g.add(bol, as, rol(0.05, 0.2, m, [0.05, 0.12, 0]), rol(0.42, 0.06, m, [0, 0.03, 0], 'y', 0.36, 48)); return g;
};
/** Een paar sokkels op een rij, elk met een voorwerp dat voor een verklaring staat. Ze zijn even hoog, want de volgorde is niet bekend. */
export type Sokkel = {x: number; z: number; op: number; maak: () => THREE.Object3D | Promise<THREE.Object3D>; schaal?: number; rood?: boolean; /** De sokkel zakt weer weg vanaf dit moment. */ weg?: number};
export const SOKKELHOOG = 1.5;
export const sokkels = (rij: Sokkel[]): Onderdeel => async (scene) => {
  const lijst = await Promise.all(rij.map(async (q) => { const g = new THREE.Group(); g.position.set(q.x, 0, q.z); const o = await q.maak(); o.scale.setScalar(q.schaal ?? 1); o.position.y = SOKKELHOOG; const blok = doos(2.15, SOKKELHOOG, 2.15, stof('#F3F5F7'), [0, SOKKELHOOG / 2, 0], 0.07); g.add(blok, doos(2.19, 0.07, 2.19, stof(B3.rood, 'lak'), [0, 0.035, 0], 0.02), o); scene.add(g); return {g, o, q}; }));
  return (t) => { for (const {g, o, q} of lijst) { const u = uit3(klem((t - q.op) / 0.42)) * (1 - (q.weg === undefined ? 0 : uit3(klem((t - q.weg) / 0.4)))); g.visible = u > 0; g.position.y = -SOKKELHOOG * 1.15 * (1 - u); const v = uit3(klem((t - q.op - 0.16) / 0.4)) * (q.weg === undefined ? 1 : 1 - klem((t - q.weg) / 0.3)); o.position.y = SOKKELHOOG + 1.6 * (1 - v); o.scale.setScalar(Math.max(1e-4, (q.schaal ?? 1) * Math.min(1, v * 1.5))); } };
};
void meng; void staaf;
