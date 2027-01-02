import * as THREE from 'three';
import {klem, meng, vorm} from './b3/gereedschap.ts';
import type {Punt} from './model.ts';

/**
 * Een scheepsromp uit een handvol maten. De kiel ligt op nul. De vorm verloopt van de kiel naar het dek, zodat een volle tankerboeg en
 * de scherpe, uitwaaierende boeg van een containerschip uit dezelfde formule komen.
 */
export type Rompmaten = {
  lengte: number; breedte: number; diepte: number;
  /** Hoogte waar de onderverf ophoudt. */ lijn: number;
  boeg: {/** Lengte van het deel dat toeloopt, onder en bij het dek. */ lang: [number, number]; /** Hoe vol: hoger is stomper. */ vol: [number, number]; /** Hoe ver de steven onder water terugligt. */ val: number; /** Extra hoogte van de verschansing. */ boord: number};
  hek: {lang: number; /** Breedte van de spiegel onder en boven, als deel van de breedte. */ breed: [number, number]; /** Hoe ver de romp onder water terugligt, voor roer en schroef. */ val: number};
  kim: number;
};
const zacht = (x: number) => { const t = klem(x); return t * t * (3 - 2 * t); };
export const halveBreedte = (m: Rompmaten, x: number, y: number) => {
  const h = klem(y / m.diepte), b = zacht((y - m.lijn * 0.35) / (m.diepte - m.lijn * 0.35)), [voor, achter] = einden(m, y);
  const lang = meng(m.boeg.lang[0], m.boeg.lang[1], b), t = klem((x - voor + lang) / lang), vol = meng(m.boeg.vol[0], m.boeg.vol[1], b);
  const s = klem((achter + m.hek.lang - x) / m.hek.lang), spiegel = meng(m.hek.breed[0], m.hek.breed[1], zacht((y - m.lijn * 0.45) / (m.lijn * 0.75)));
  const kim = y < m.kim ? m.kim * (1 - Math.sqrt(1 - (1 - y / m.kim) ** 2)) : 0;
  return Math.max(0, (m.breedte / 2) * Math.max(0, 1 - t ** vol) ** (1 / meng(1.15, 2, klem((vol - 1.5) / 1.2))) * (1 - s ** meng(1.5, 2.6, h) * (1 - spiegel)) - kim * (1 - t));
};
const einden = (m: Rompmaten, y: number): [number, number] => [m.lengte / 2 - m.boeg.val * (1 - zacht((y - m.lijn * 0.5) / (m.diepte - m.lijn * 0.5))), -m.lengte / 2 + m.hek.val * (1 - zacht((y - m.lijn * 0.7) / (m.lijn * 0.5)))];
/** De rand van het dek van achter naar voor, aan één kant. `in` schuift naar binnen, voor relingen. */
export const dekrand = (m: Rompmaten, van: number, tot: number, n: number, zijde: 1 | -1, binnen = 0.5, y = m.diepte): Punt[] => Array.from({length: n + 1}, (_, i) => { const x = meng(van, tot, i / n); return [x, y, zijde * Math.max(0, halveBreedte(m, x, m.diepte) - binnen)]; });

export const romp = (m: Rompmaten, stof: {onder: THREE.Material; lijn: THREE.Material; boven: THREE.Material; dek: THREE.Material}) => {
  const g = new THREE.Group(), N1 = 14, N2 = 26;
  const ys = [0, ...[0.08, 0.2, 0.4, 0.65, 1].map((u) => u * m.kim), ...[0.45, 0.62, 0.78, 0.9].map((u) => u * m.lijn), m.lijn, m.lijn + 0.55, ...[0.15, 0.3, 0.45, 0.6, 0.72, 0.82, 0.91, 1].map((u) => meng(m.lijn + 0.55, m.diepte, u))];
  const stations = (y: number, yv = y): number[] => { const [voor, achter] = einden(m, yv), b = zacht((yv - m.lijn * 0.35) / (m.diepte - m.lijn * 0.35)), lang = meng(m.boeg.lang[0], m.boeg.lang[1], b); return [...Array.from({length: N1}, (_, i) => achter + (m.hek.lang * i) / N1), achter + m.hek.lang, ...Array.from({length: N2 + 1}, (_, i) => voor - lang * (1 - Math.sin(((i / N2) * Math.PI) / 2)))]; };
  const boord = (x: number) => m.boeg.boord * zacht((x - m.lengte / 2 + m.boeg.lang[1] * 0.8) / (m.boeg.lang[1] * 0.45));
  const K = N1 + N2 + 2;
  for (const z of [1, -1] as const) {
    const pos: number[] = [], uv: number[] = [];
    // Eerst de kiellijn, dan elke hoogte en als laatste de bovenrand van de verschansing.
    const rijen: Punt[][] = [stations(0).map((x): Punt => [x, 0, 0]), ...ys.map((y) => stations(y).map((x): Punt => [x, y, z * halveBreedte(m, x, y)])), stations(m.diepte).map((x): Punt => [x, m.diepte + boord(x), z * halveBreedte(m, x, m.diepte)])];
    for (const r of rijen) for (const p of r) { pos.push(...p); uv.push(p[0] / 30, p[1] / 30); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const band = (van: number, tot: number) => { const i: number[] = []; for (let r = van; r < tot; r++) for (let s = 0; s < K - 1; s++) { const a = r * K + s, b = a + 1, c = a + K, d = c + 1; if (z > 0) i.push(a, b, d, a, d, c); else i.push(a, d, b, a, c, d); } return i; };
    const totaal = rijen.length - 1; q.setIndex(band(0, totaal)); q.computeVertexNormals();
    const snij = (van: number, tot: number, mat: THREE.Material) => { const d = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) d.setAttribute(k, q.getAttribute(k)); d.setIndex(band(van, tot)); g.add(vorm(d, mat)); };
    const l = ys.indexOf(m.lijn) + 1;
    snij(0, l, stof.onder); snij(l, l + 1, stof.lijn); snij(l + 1, totaal, stof.boven);
    // Binnenkant van de verschansing, zodat de boeg dikte heeft.
    const top = stations(m.diepte).filter((x) => boord(x) > 0.02), bp: number[] = [], bi: number[] = [];
    top.forEach((x, i) => { const w = halveBreedte(m, x, m.diepte); for (const [d, y] of [[0, boord(x)], [0.35, boord(x)], [0.35, 0]]) bp.push(x - (w < 0.36 ? d : 0), m.diepte + y, z * Math.max(0, w - d)); if (i) { const a = i * 3; for (const k of [0, 1]) z > 0 ? bi.push(a + k - 3, a + k, a + k + 1, a + k - 3, a + k + 1, a + k - 2) : bi.push(a + k - 3, a + k + 1, a + k, a + k - 3, a + k - 2, a + k + 1); } });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((bp.length / 3) * 2), 2)); bg.setIndex(bi); g.add(vorm(bg.toNonIndexed(), stof.boven)); (g.children.at(-1) as THREE.Mesh).geometry.computeVertexNormals();
  }
  // Spiegel en dek.
  const vlak = (ringen: [Punt, Punt][], op: boolean, mat: THREE.Material) => { const p: number[] = [], i: number[] = [], uv: number[] = []; ringen.forEach(([a, b], k) => { p.push(...a, ...b); uv.push(a[0] / 30, a[2] / 30, b[0] / 30, b[2] / 30); if (k) { const s = k * 2; op ? i.push(s - 2, s - 1, s + 1, s - 2, s + 1, s) : i.push(s - 2, s + 1, s - 1, s - 2, s, s + 1); } }); const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); d.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); d.setIndex(i); const u = d.toNonIndexed(); u.computeVertexNormals(); g.add(vorm(u, mat)); };
  const sp = (rij: number[]) => rij.map((y): [Punt, Punt] => { const x = einden(m, y)[1], b = halveBreedte(m, x, y); return [[x, y, -b], [x, y, b]]; });
  const i = ys.indexOf(m.lijn); vlak(sp(ys.slice(0, i + 1)), true, stof.onder); vlak(sp(ys.slice(i, i + 2)), true, stof.lijn); vlak(sp(ys.slice(i + 1)), true, stof.boven);
  vlak(stations(m.diepte).map((x): [Punt, Punt] => { const b = halveBreedte(m, x, m.diepte); return [[x, m.diepte, -b], [x, m.diepte, b]]; }), true, stof.dek);
  return g;
};
/** Een bulb, roer en schroef. Alleen te zien bij een leeg schip of een doorsnede. */
export const onderwater = (m: Rompmaten, straal: number, stof: {onder: THREE.Material; brons: THREE.Material}) => {
  const g = new THREE.Group(), x = m.lengte / 2 - m.boeg.val, a = -m.lengte / 2 + m.hek.val;
  const bulb = vorm(new THREE.SphereGeometry(1, 28, 20), stof.onder, [x - straal * 0.4, m.lijn * 0.42, 0]); bulb.scale.set(straal * 2.1, straal * 1.25, straal * 0.9);
  const naaf = vorm(new THREE.SphereGeometry(straal * 0.24, 16, 12), stof.brons, [a - 1.5, m.lijn * 0.24, 0]); naaf.scale.x = 1.6; g.add(bulb, naaf);
  for (let i = 0; i < 5; i++) { const b = vorm(new THREE.SphereGeometry(1, 14, 8), stof.brons, [a - 1.5, m.lijn * 0.24, 0]); b.scale.set(0.12, straal * 0.5, straal * 0.26); b.geometry.translate(0, 1, 0); b.rotation.set((i / 5) * 2 * Math.PI, 0.5, 0, 'XYZ'); g.add(b); }
  const roer = new THREE.Shape(); roer.moveTo(0, 0); roer.lineTo(-m.hek.val * 0.5, 0); roer.lineTo(-m.hek.val * 0.45, m.lijn * 0.75); roer.lineTo(0.6, m.lijn * 0.75);
  const r = new THREE.ExtrudeGeometry(roer, {depth: 1.1, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2}); r.translate(a - 4.5, m.lijn * 0.06, -0.55); g.add(vorm(r, stof.onder));
  return g;
};
