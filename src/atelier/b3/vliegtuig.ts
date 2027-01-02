import * as THREE from 'three';
import {bundel, plat, rol, vorm} from '../gereedschap.ts';
import {B3, stof} from './licht.ts';

/** Een klein, neutraal transportvliegtuig zonder merk. De neus wijst naar +x, de lengte is 1. Het toont dat iemand gevlogen wordt, niet met welk toestel. */
export const maakVliegtuig = () => {
  const g = new THREE.Group(); const wit = stof('#F4F6F8', 'lak'), grijs = stof(B3.blauw2, 'lak'), donker = stof(B3.blauw4, 'lak');
  const r = 0.056; const pr: [number, number][] = [[-0.5, 0.004], [-0.47, 0.012], [-0.4, 0.026], [-0.28, 0.047], [-0.16, r], [0.3, r], [0.38, 0.052], [0.44, 0.041], [0.475, 0.026], [0.495, 0.011], [0.5, 0]];
  const pad = new THREE.SplineCurve(pr.map(([x, y]) => new THREE.Vector2(y, x))).getPoints(70); const romp = vorm(new THREE.LatheGeometry(pad.map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 40), wit); romp.rotation.z = -Math.PI / 2;
  // De staart loopt iets omhoog, zoals bij een echt toestel.
  const q = romp.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.max(0, -q.getY(i) - 0.16); q.setX(i, q.getX(i) - a * a * 0.42); } romp.geometry.computeVertexNormals(); g.add(romp);
  const vleugel = (punten: [number, number][], dik: number) => { const s = new THREE.Shape(punten.map(([x, y]) => new THREE.Vector2(x, y))); return plat(s, dik, wit, dik * 0.32); };
  for (const k of [1, -1]) {
    const v = vleugel([[0.1, 0.03], [0.02, 0.2], [-0.1, 0.47], [-0.135, 0.5], [-0.165, 0.5], [-0.12, 0.2], [-0.115, 0.03]], 0.014); v.rotation.x = Math.PI / 2 - 0.09; v.position.y = -0.025; const a = new THREE.Group(); a.add(v); a.scale.z = k; g.add(a);
    const h = vleugel([[-0.37, 0.01], [-0.45, 0.17], [-0.485, 0.175], [-0.465, 0.01]], 0.008); h.rotation.x = Math.PI / 2; h.position.y = 0.03; const e = new THREE.Group(); e.add(h); e.scale.z = k; g.add(e);
    g.add(rol(0.026, 0.11, grijs, [0.055, -0.062, k * 0.17], 'x', 0.021, 28), rol(0.0265, 0.012, donker, [0.112, -0.062, k * 0.17], 'x', 0.0265, 28));
  }
  const kiel = vleugel([[-0.3, 0.035], [-0.42, 0.185], [-0.475, 0.19], [-0.465, 0.03]], 0.01); (kiel.material as THREE.Material) = grijs; g.add(kiel);
  const ruit = vorm(new THREE.SphereGeometry(0.0455, 24, 10, 0, Math.PI * 2, 0.5, 0.42), donker, [0.43, 0.0015, 0]); ruit.rotation.z = -0.95; g.add(ruit);
  return bundel(g);
};
