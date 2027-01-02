import * as THREE from 'three';
import {staticFile} from 'remotion';
import {opTijd, zetCamera, type Stand} from './camera.ts';
import type {Bouwer} from './drie.tsx';
import {buis, bundel, doos, klem, loop, meng, rol, ruis, staaf, toeval, uit3, vatvorm, vorm} from './gereedschap.ts';
import {maakJaknikker, verf} from './jaknikker.ts';

/**
 * Het olieveld met de doorsnede van de ondergrond. De wereld is voorin doorgesneden op z = 3, met een sleuf waarin de put zichtbaar is.
 * Alles wat per onderwerp verschilt, staat in het regieplan: wanneer wat gebeurt, hoeveel van de honderd vaten gemarkeerd zijn en waar de camera is.
 */
export type Regie = {
  camera: Stand[];
  /** Honderd vaten in de ondergrond: opkomen, `deel` ervan kleurt, de rest verdwijnt en het deel zakt in het gesteente. */
  voorraad: {op: number; kleur: number; weg: number; deel: number; /** Het deel komt in de slotvergelijking weer uit het gesteente. */ terug: number};
  /** Honderd vaten op het terrein. */
  productie: {op: number; kleur: number; weg: number; deel: number};
  buizen: {op: number; stroom: number; weg: number};
  /** Hier vallen de pompen in het veld een voor een stil. */
  stil: number; hoofdStil: number; slag: number; /** De stand van de kruk op tijd nul. */ fase: number;
};
const DIEP = 30, SNEDE = 3;
/** Hoe ver een pomp gedraaid is als hij op tijd s in 1,8 seconde tot stilstand komt. */
const gedraaid = (t: number, s: number, snel: number, duur = 1.8) => { if (t <= s) return snel * t; const u = klem((t - s) / duur); return snel * (s + duur * (u - u * u / 2)); };
const laad = (pad: string, kleur: boolean) => new THREE.TextureLoader().loadAsync(staticFile(`atelier/${pad}`)).then((t) => { if (kleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });

export const olieveld = (plan: Regie): Bouwer => async (r, b, h) => {
  const [aarde, normaal, ruw, grond, lucht] = await Promise.all([laad('ondergrond.webp', true), laad('ondergrond-normaal.webp', false), laad('ondergrond-ruw.webp', false), laad('grond.webp', true), laad('lucht.webp', true)]);
  r.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(); lucht.mapping = THREE.EquirectangularReflectionMapping; scene.background = lucht;
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromEquirectangular(lucht).texture; scene.environmentIntensity = 0.62;
  scene.fog = new THREE.Fog('#d39a70', 55, 330);
  const zon = new THREE.DirectionalLight('#ffb871', 4.2); const sleutel = new THREE.DirectionalLight('#ffe9d0', 2.1);
  for (const l of [zon, sleutel]) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.04; Object.assign(l.shadow.camera, {near: 1, far: 140}); scene.add(l, l.target); }
  const diepLicht = new THREE.PointLight('#ffb070', 0, 40, 1.6); scene.add(diepLicht);

  // De doorsnede: twee vlakken met een sleuf ertussen, en de wanden van die sleuf.
  for (const t of [aarde, normaal, ruw]) { t.wrapS = THREE.MirroredRepeatWrapping; }
  const snede = new THREE.MeshStandardMaterial({map: aarde, normalMap: normaal, normalScale: new THREE.Vector2(1.5, 1.5), roughnessMap: ruw, roughness: 1, metalness: 0});
  const wand = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, kijk: 'z' | 'x', s = 1) => {
    const g = new THREE.PlaneGeometry(1, 1, 1, 1); const p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal;
    const hoek: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1]];
    hoek.forEach(([i, j], k) => { const x = meng(x0, x1, i), z = meng(z0, z1, i), y = meng(y0, y1, j); p.setXYZ(k, x, y, z); u.setXY(k, ((kijk === 'z' ? x : x0 + (SNEDE - z) * 1.0) + 20) / 40, 1 + y / DIEP); if (kijk === 'z') n.setXYZ(k, 0, 0, 1); else n.setXYZ(k, s, 0, 0); });
    const m = new THREE.Mesh(g, snede); m.receiveShadow = true; return m;
  };
  const G = 0.85, B = -12.4, A = -0.9;
  scene.add(wand(-140, -G, SNEDE, SNEDE, 0, -DIEP, 'z'), wand(G, 140, SNEDE, SNEDE, 0, -DIEP, 'z'), wand(-G, G, SNEDE, SNEDE, B, -DIEP, 'z'), wand(-G, G, A, A, 0, B, 'z'), wand(-G, -G, A, SNEDE, 0, B, 'x', 1), wand(G, G, SNEDE, A, 0, B, 'x', -1));
  const bodem = new THREE.Mesh(new THREE.PlaneGeometry(2 * G, SNEDE - A), new THREE.MeshStandardMaterial({color: '#1a100b', roughness: 0.4})); bodem.rotation.x = -Math.PI / 2; bodem.position.set(0, B, (SNEDE + A) / 2); bodem.receiveShadow = true; scene.add(bodem);
  for (const l of scene.children) if (l instanceof THREE.Mesh && l.material === snede) l.material.side = THREE.DoubleSide;
  // Het maaiveld met een hap voor de sleuf, en daarachter de savanne tot de horizon.
  const veld = new THREE.Shape(); veld.moveTo(-30, -SNEDE); veld.lineTo(-G, -SNEDE); veld.lineTo(-G, -A); veld.lineTo(G, -A); veld.lineTo(G, -SNEDE); veld.lineTo(30, -SNEDE); veld.lineTo(30, 30); veld.lineTo(-30, 30); veld.closePath();
  const vg = new THREE.ShapeGeometry(veld); { const p = vg.attributes.position, u = vg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + 30) / 60, (p.getY(i) + 30) / 60); }
  const maai = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({map: grond, roughness: 1})); maai.rotation.x = -Math.PI / 2; maai.receiveShadow = true; scene.add(maai);
  const gras = grond.clone(); gras.wrapS = gras.wrapT = THREE.MirroredRepeatWrapping; gras.needsUpdate = true;
  const ver = (x0: number, x1: number, z0: number, z1: number) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * (x1 - x0)) / 60, 0.31 * ((((1 - u.getY(i)) * (z1 - z0)) / 19) % 1e9)); const t = gras.clone(); t.repeat.set(1, 1); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#8a7c42', roughness: 1})); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, -0.01, (z0 + z1) / 2); m.receiveShadow = true; return m; };
  scene.add(ver(-900, -30, -900, SNEDE), ver(30, 900, -900, SNEDE), ver(-30, 30, -900, -30));
  // Graspollen, dicht langs de snede en losser daarachter.
  const d = toeval(5); const blad = new THREE.ConeGeometry(0.035, 0.5, 3); blad.translate(0, 0.25, 0);
  const pollen = new THREE.InstancedMesh(blad, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1}), 13000); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c3 = new THREE.Color();
  for (let i = 0, k = 0; i < 13000; i++) {
    let x = 0, z = 0; do { x = (d() - 0.5) * (k % 3 === 2 ? 130 : 60); z = k % 3 === 0 ? SNEDE - 0.05 - d() * 0.5 : k % 3 === 1 ? SNEDE - d() ** 2 * 16 : -11 - d() * 75; k++; } while ((Math.abs(x) < G + 0.15 && z > A) || (x > -14.5 && x < 11.5 && z < 2.6 && z > -11) || (x > -14.5 && x < 11.5 && z > 2.6 && d() < 0.75));
    e.set((d() - 0.5) * 0.7, d() * 6, (d() - 0.5) * 0.7); const s = (0.5 + d() * 0.9) * (z < -20 ? 1.35 : 1); m4.compose(new THREE.Vector3(x, -0.02, z), q.setFromEuler(e), new THREE.Vector3(1, s, 1)); pollen.setMatrixAt(i, m4); pollen.setColorAt(i, c3.set(d() < 0.5 ? '#8d8444' : '#5f6330').multiplyScalar(0.6 + d() * 0.7));
  }
  pollen.receiveShadow = true; scene.add(pollen);

  // De put in de sleuf: een opengewerkte mantelbuis, daarin de pompbuis met de stang die echt meebeweegt.
  const v = verf('film');
  const put = new THREE.Group();
  for (const [straal, tot, m] of [[0.44, -5, v.beton], [0.33, B + 0.4, v.staal]] as const) { const g = new THREE.CylinderGeometry(straal, straal, -tot, 40, 1, true, Math.PI * 0.72, Math.PI * 1.56); put.add(vorm(g, Object.assign(m.clone(), {side: THREE.DoubleSide}), [0, tot / 2, 0])); }
  for (let y = -1.6; y > B + 1; y -= 2.4) put.add(rol(0.37, 0.16, v.donker, [0, y, 0], 'y', 0.37, 32));
  put.add(rol(0.5, 0.3, v.staal, [0, B + 0.5, 0], 'y', 0.5, 32)); bundel(put); scene.add(put);
  const stang = new THREE.Group(); stang.add(rol(0.075, 11, v.blank, [0, -5.6, 0.02])); for (let y = -0.8; y > -11; y -= 1.35) stang.add(rol(0.13, 0.34, v.geel, [0, y, 0.02])); bundel(stang); scene.add(stang);
  // Olie die met de slagen mee omhoog komt.
  const olieM = new THREE.MeshStandardMaterial({color: '#120906', roughness: 0.16, metalness: 0.1});
  const druppels = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 20), olieM, 9); scene.add(druppels);

  const hoofd = maakJaknikker(v); scene.add(hoofd.groep);
  const plekken: [number, number, number, number][] = [[3, -24, 0.2, 1], [-17, -31, -0.15, 1], [16, -46, 0.15, 1], [-9, -58, 0.1, 1], [33, -66, 0.3, 1]];
  const rest = plekken.map(([x, z, draai, s], i) => { const p = maakJaknikker(v); p.groep.position.set(x, 0, z); p.groep.rotation.y = draai; p.groep.scale.setScalar(s); scene.add(p.groep); return {...p, fase: i * 1.7, snel: 0.92 + 0.05 * i}; });
  // Opslagtanks met een trap rondom, leidingen en lichtmasten.
  const tankwit = new THREE.MeshStandardMaterial({color: '#c9c2b6', roughness: 0.55, metalness: 0.25, roughnessMap: (v.hoofd as THREE.MeshStandardMaterial).roughnessMap});
  const roest = new THREE.MeshStandardMaterial({color: '#7a4a30', roughness: 0.95, metalness: 0.2});
  const installatie = new THREE.Group();
  for (const [x, z, s] of [[16.5, -12, 1], [23.5, -15, 1], [30.5, -18, 0.9]] as const) {
    const R = 3 * s, H = 5.2 * s; installatie.add(vorm(new THREE.CylinderGeometry(R, R, H, 48, 1), tankwit, [x, H / 2, z]), vorm(new THREE.ConeGeometry(R * 1.01, 0.6, 48), tankwit, [x, H + 0.3, z]), rol(R * 1.02, 0.24, roest, [x, 0.12, z], 'y', R * 1.02, 48));
    for (const k of [0.33, 0.66, 1]) installatie.add(rol(R * 1.012, 0.07, roest, [x, H * k, z], 'y', R * 1.012, 48));
    for (let i = 0; i < 30; i++) { const a = 2.6 - i * 0.075; installatie.add(Object.assign(doos(0.75, 0.05, 0.24, v.donker, [x + Math.cos(a) * (R + 0.36), 0.25 + (i / 30) * H, z + Math.sin(a) * (R + 0.36)], 0.01), {}).rotateY(-a)); if (i % 3 === 0) installatie.add(staaf([x + Math.cos(a) * (R + 0.7), 0.25 + (i / 30) * H, z + Math.sin(a) * (R + 0.7)], [x + Math.cos(a) * (R + 0.7), 1.25 + (i / 30) * H, z + Math.sin(a) * (R + 0.7)], 0.025, v.geel, 6)); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; installatie.add(staaf([x + Math.cos(a) * R * 0.97, H, z + Math.sin(a) * R * 0.97], [x + Math.cos(a) * R * 0.97, H + 0.9, z + Math.sin(a) * R * 0.97], 0.022, v.geel, 6)); }
    for (const y of [0.5, 0.9]) { const t = vorm(new THREE.TorusGeometry(R * 0.97, 0.022, 6, 48), v.geel, [x, H + y, z]); t.rotation.x = Math.PI / 2; installatie.add(t); }
  }
  for (const [i, z] of [-4.6, -5.1, -5.6].entries()) installatie.add(buis([[-60, 0.5, z], [13 + i, 0.5, z], [13 + i, 0.5, -11 - i], [14.5, 0.5, -11 - i]], 0.13 + 0.03 * i, i === 1 ? roest : v.staal, 20));
  for (let x = -58; x < 13; x += 3.5) installatie.add(doos(0.16, 0.5, 1.7, v.donker, [x, 0.22, -5.1]), doos(0.3, 0.1, 1.8, v.beton, [x, 0.05, -5.1]));
  bundel(installatie); scene.add(installatie);
  const lampen = ([[-15.5, -10.5], [13.5, -7.5], [-9, -24], [26, -33], [-32, -38]] as const).map(([x, z], i) => {
    const mast = new THREE.Group(); mast.add(staaf([x, 0, z], [x, 9, z], 0.09, v.donker), staaf([x - 0.8, 9, z], [x + 0.8, 9, z], 0.06, v.donker)); const m = new THREE.MeshBasicMaterial({color: '#fff2cf', fog: false});
    for (const k of [-0.6, 0, 0.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.12), m); l.position.set(x + k, 9.12, z + 0.1); l.userData.los = true; mast.add(l); } scene.add(mast); return {m, i};
  });
  // Moriche-palmen, de boom van de Venezolaanse savanne.
  const stam = new THREE.CylinderGeometry(0.1, 0.16, 5, 7); stam.translate(0, 2.5, 0); const kroon: THREE.BufferGeometry[] = [];
  const palm = new THREE.Group(); const palmgroen = new THREE.MeshStandardMaterial({color: '#4d5a2c', roughness: 0.9, side: THREE.DoubleSide});
  palm.add(vorm(stam, roest)); for (let i = 0; i < 22; i++) { const g = new THREE.PlaneGeometry(0.5, 2.1, 1, 5); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const u = p.getY(j) / 2.1 + 0.5; p.setXYZ(j, p.getX(j) * (0.25 + 1.5 * u * (1.25 - u)), u * 2.1 * 0.9, -0.95 * u * u); } g.rotateX(0.25 + (i % 3) * 0.55); g.rotateY((i / 22) * Math.PI * 2 * 3.1); g.translate(0, 5, 0); kroon.push(g); }
  kroon.forEach((g) => { g.computeVertexNormals(); palm.add(vorm(g, palmgroen)); }); bundel(palm);
  for (const deel of [...palm.children] as THREE.Mesh[]) { const t = toeval(9); const im = new THREE.InstancedMesh(deel.geometry, deel.material, 46); for (let i = 0; i < 46; i++) { const x = (t() - 0.5) * 190, z = -40 - t() * 95; const s = 0.9 + t() * 0.8; m4.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, t() * 6, (t() - 0.5) * 0.1)), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m4); } im.castShadow = true; scene.add(im); }

  // Vaten: een rode verzameling en een grijze, in de ondergrond en op het terrein.
  const vat = vatvorm(); const slijt = (v.hoofd as THREE.MeshStandardMaterial).roughnessMap;
  const rood = new THREE.MeshStandardMaterial({color: '#DF0019', roughness: 0.5, metalness: 0.25, roughnessMap: slijt, emissive: '#DF0019', emissiveIntensity: 0.1});
  const maakGrijs = () => new THREE.MeshStandardMaterial({color: '#5c666f', roughness: 0.6, metalness: 0.3, roughnessMap: slijt, transparent: true});
  const stel = (n: number, m: THREE.Material) => { const im = new THREE.InstancedMesh(vat, m, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); return im; };
  const wit = new THREE.Color('#ffffff');
  const grijsV = maakGrijs(), grijsP = maakGrijs();
  const V = {grijs: stel(100, grijsV), rood: stel(plan.voorraad.deel, rood)}; const P = {grijs: stel(100, grijsP), rood: stel(plan.productie.deel, rood)};
  const held = new THREE.Mesh(vat, rood); held.castShadow = held.receiveShadow = true; held.position.set(-3.2, 0, 1.5); held.visible = false; scene.add(held);
  const leg = (im: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s = 1) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.identity(), new THREE.Vector3(s, s, s)));
  const muur = (i: number) => [(i % 10 - 4.5) * 1.3 + 2.6, -21.4 + Math.floor(i / 10) * 1.56] as const;
  const PLEK = 47; // het ene vat op het terrein, goed zichtbaar vanaf de camera
  const terrein = (i: number) => [-16.2 + (i % 10) * 1.22, -9.4 + Math.floor(i / 10) * 1.22] as const;

  // Twee glazen buizen met hetzelfde zand, om het verschil in stroperigheid te laten zien.
  const buizen = new THREE.Group(); scene.add(buizen); const TH = 7.6, TR = 1.28, TY = -16.2, TZ = 9;
  const glas = new THREE.MeshPhysicalMaterial({color: '#e8f4ff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.13, envMapIntensity: 3, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false});
  const korrel = new THREE.IcosahedronGeometry(0.15, 2); { const p = korrel.attributes.position; for (let i = 0; i < p.count; i++) { const s = 0.8 + 0.42 * ruis(p.getX(i) * 14 + 9, p.getY(i) * 14 + p.getZ(i) * 9 + 20); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } korrel.computeVertexNormals(); }
  const soorten = [{x: 0.55, droog: '#d8b078', nat: '#b86a10', olie: new THREE.MeshPhysicalMaterial({color: '#d98512', roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.82, emissive: '#8a4a00', emissiveIntensity: 0.25})}, {x: 4.65, droog: '#d8b078', nat: '#140a06', olie: new THREE.MeshPhysicalMaterial({color: '#0d0604', roughness: 0.14, clearcoat: 1})}];
  const kolommen = soorten.map((s, k) => {
    const g = new THREE.Group(); g.position.set(s.x, TY, TZ); buizen.add(g);
    const hx = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, TH, 64, 1, true), glas); hx.position.y = TH / 2; hx.renderOrder = 5; g.add(hx);
    for (const y of [0, TH]) g.add(rol(TR + 0.1, 0.2, v.donker, [0, y, 0], 'y', TR + 0.1, 48)); g.add(rol(0.3, 0.7, v.staal, [0, -0.4, 0], 'y', 0.16));
    for (const a of [0.7, 2.44]) g.add(rol(0.05, TH, v.blank, [Math.cos(a) * (TR + 0.05), TH / 2, -Math.sin(a) * (TR + 0.05)]));
    const t = toeval(21 + k); const N = 1900; const plek: [number, number, number][] = [];
    for (let i = 0; i < N; i++) { const a = t() * Math.PI * 2, rr = TR * (1 - 0.13 - 0.3 * t() ** 2); plek.push([Math.sin(a) * rr, 0.16 + t() * 5.1, Math.cos(a) * rr]); }
    const im = new THREE.InstancedMesh(korrel, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.55, envMapIntensity: 1.2}), N); im.castShadow = im.receiveShadow = true;
    plek.forEach((p, i) => { const s1 = 0.75 + t() * 0.6; im.setMatrixAt(i, m4.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(t() * 6, t() * 6, 0)), new THREE.Vector3(s1, s1, s1))); im.setColorAt(i, wit); }); g.add(im);
    g.add(vorm(new THREE.CylinderGeometry(TR * 0.72, TR * 0.72, 5.1, 32), new THREE.MeshStandardMaterial({color: k ? '#3a281a' : '#6b4a26', roughness: 1}), [0, 2.65, 0]));
    const plas = new THREE.Mesh(new THREE.CylinderGeometry(TR * 0.965, TR * 0.965, 1, 64), s.olie); g.add(plas);
    const drup = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 16, 12), s.olie, 8); g.add(drup);
    return {...s, g, im, plek, plas, drup, tint: plek.map(() => 0.75 + t() * 0.5), ruw: plek.map(() => t())};
  });

  const camera = new THREE.PerspectiveCamera(35, b / h, 0.5, 900); const droog = new THREE.Color(), nat = new THREE.Color();
  const zet = (t: number) => {
    const s = opTijd(plan.camera, t); zetCamera(camera, s);
    const onder = klem((-s.naar[1] - 2) / 7);
    // Het licht en de schaduw volgen waar de camera kijkt.
    const [lx, ly, lz] = s.naar; const wijd = klem(Math.hypot(s.van[0] - lx, s.van[1] - ly, s.van[2] - lz) * 0.42, 13, 24);
    for (const [l, ri] of [[zon, [-0.62, 0.5, -0.6]], [sleutel, [-0.66, 0.62, 0.72]]] as const) { l.target.position.set(lx, ly, lz * 0.5); l.position.set(lx + ri[0] * 60, ly + ri[1] * 60, lz * 0.5 + ri[2] * 60); Object.assign(l.shadow.camera, {left: -wijd, right: wijd, top: wijd, bottom: -wijd}); l.shadow.camera.updateProjectionMatrix(); }
    zon.intensity = 4.2 * (1 - onder); zon.castShadow = onder < 0.9; sleutel.intensity = meng(1.9, 2.5, onder); scene.environmentIntensity = meng(0.62, 0.34, onder);
    diepLicht.position.set(lx - 5, ly + 5, 12); diepLicht.intensity = 260 * onder;
    const hoek = plan.fase + gedraaid(t, plan.hoofdStil, plan.slag, 1.9); const st = hoofd.zet(hoek); stang.position.y = st.op;
    rest.forEach((p, i) => p.zet(p.fase + gedraaid(t, plan.stil + i * 0.28, plan.slag * p.snel, 1.3)));
    lampen.forEach(({m, i}) => m.color.set('#fff2cf').multiplyScalar(1 - 0.93 * loop(t, plan.stil + 0.25 + i * 0.28, plan.stil + 0.33 + i * 0.28)));
    for (let i = 0; i < 9; i++) { const y = ((i / 9) * 12 + hoek * 0.42) % 12; druppels.setMatrixAt(i, m4.makeTranslation(0, B + 0.6 + y, 0)); } druppels.instanceMatrix.needsUpdate = true;

    const {voorraad: vo, productie: pr} = plan;
    V.grijs.visible = V.rood.visible = t > vo.op; P.grijs.visible = P.rood.visible = t > pr.op && t < pr.weg + 1;
    const wegV = loop(t, vo.weg, vo.weg + 0.8), zak = loop(t, vo.weg + 0.1, vo.weg + 1.3);
    grijsV.opacity = 1 - wegV; grijsV.depthWrite = wegV < 0.5; grijsP.opacity = 1 - loop(t, pr.weg, pr.weg + 0.7);
    grijsV.color.set('#a3aeb8').multiplyScalar(1 - 0.6 * loop(t, vo.kleur, vo.kleur + 0.7)); grijsP.color.set('#a3aeb8').multiplyScalar(1 - 0.6 * loop(t, pr.kleur, pr.kleur + 0.5));
    for (let i = 0; i < 100; i++) {
      const [x, y] = muur(i); const u = uit3(klem((t - vo.op - (i % 10) * 0.045 - Math.floor(i / 10) * 0.05) / 0.75)); const z = meng(1.9, 4.6, u);
      const aan = i < vo.deel && t >= vo.kleur + i * 0.035; leg(V.grijs, i, x, y, z - wegV * 2.4, aan || u === 0 ? 0 : 1);
      if (i < vo.deel) { const r2 = i < 9 ? 0 : 1; const nx = r2 ? (i - 9 - 3.5) * 1.3 + 2.6 : (i - 4) * 1.3 + 2.6, ny = r2 ? -12.55 : -14.1; const sprong = Math.sin(Math.PI * klem((t - vo.kleur - i * 0.035) / 0.45)) * 0.35; leg(V.rood, i, meng(x, nx, zak), meng(y, ny, zak), z + sprong - zak * 2.7 + 1.55 * uit3(klem((t - vo.terug - i * 0.035) / 0.6)), aan ? 1 : 0); }
      const [px, pz] = terrein(i); const pu = uit3(klem((t - pr.op - ((i % 10) + Math.floor(i / 10)) * 0.05) / 0.6)); const uitkomst = i === PLEK && t >= pr.kleur; leg(P.grijs, i, px, (1 - pu) * 3.2, pz, pu === 0 || uitkomst ? 0 : 1);
      if (i === PLEK) leg(P.rood, 0, px, 0.9 * loop(t, pr.kleur, pr.kleur + 0.5) * 1, pz, uitkomst ? 1 : 0);
    }
    for (const im of [V.grijs, V.rood, P.grijs, P.rood]) im.instanceMatrix.needsUpdate = true;
    held.visible = t > pr.weg + 1;

    const bo = plan.buizen; buizen.visible = t > bo.op && t < bo.weg + 0.9;
    if (buizen.visible) {
      const op = uit3(klem((t - bo.op) / 0.9)); buizen.position.set(0, 0, (op - 1) * 7.2 - 7.2 * loop(t, bo.weg, bo.weg + 0.8));
      kolommen.forEach((k, n) => {
        const st2 = t - bo.stroom; const diepte = n ? 0.75 * (1 - Math.exp(-Math.max(0, st2) / 2.2)) : 5.4 * loop(st2, 0, 1.5, (x) => x ** 1.5); // hoe ver de olie in het zand is gezakt
        const plas = n ? 1.75 - 0.12 * klem(st2 / 3) : 1.75 - 1.62 * loop(st2, 0, 1.9, (x) => x ** 1.3); k.plas.scale.y = Math.max(0.03, plas); k.plas.position.y = 5.28 + plas / 2;
        droog.set(k.droog); nat.set(k.nat);
        k.plek.forEach((p, i) => { const rand = 5.25 - diepte + (k.ruw[i] - 0.5) * (n ? 0.55 : 1.1) + 0.35 * Math.sin(Math.atan2(p[0], p[2]) * 3 + n); k.im.setColorAt(i, c3.copy(droog).lerp(nat, st2 < 0 ? 0 : klem((p[1] - rand) / 0.3)).multiplyScalar(k.tint[i])); });
        k.im.instanceColor!.needsUpdate = true;
        for (let i = 0; i < 8; i++) { const dt = (st2 - 1.25 - i * 0.16); const u = dt > 0 ? dt % 1.28 : -1; const val = u >= 0 ? 4.9 * u * u * 1.6 : 0; k.drup.setMatrixAt(i, m4.makeTranslation(0, -0.85 - val, 0)); if (n || u < 0) k.drup.setMatrixAt(i, m4.makeScale(0, 0, 0)); } k.drup.instanceMatrix.needsUpdate = true;
      });
    }
  };
  return {scene, camera, zet};
};
