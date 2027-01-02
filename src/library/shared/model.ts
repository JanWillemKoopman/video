import * as THREE from 'three';
import {PALET, VARIANTEN, type Variant} from '../materials/palet.ts';
import {stof} from '../materials/stoffen.ts';
import {bundel, klem} from './b3/gereedschap.ts';

/**
 * De gezamenlijke interface van alle 3D-uitvoeringen. Een model staat op ware grootte in meters: x is vooruit, y omhoog en z naar rechts.
 * Nul ligt op de waterlijn, de kade of de grond. De uitvoering bestaat uit benoemde onderdelen die los uit te lichten en te verbergen zijn.
 */
export type Punt = [number, number, number];
export type Nadruk3d = {/** Naam van het onderdeel dat rood wordt. De rest wordt lichter. */ deel: string; /** Van 0 naar 1. */ u: number};
export type Model<T extends object = Record<never, never>> = {
  groep: THREE.Group;
  /** De namen die `nadruk` en `verberg` kennen. */
  delen: string[];
  /** Zet het model in een toestand. Wat je weglaat krijgt de beginwaarde, dus de uitkomst hangt nooit af van een eerder frame. */
  zet: (t?: Partial<T>) => void;
  nadruk: (n?: Nadruk3d | null) => void;
  verberg: (delen: string[]) => void;
  maat: {lengte: number; breedte: number; hoogte: number};
};
export type Modelopties = {variant?: Variant};
/** De verf van het hoofdvlak: de gewone kleur van het voorwerp, of die van een variant. */
export const hoofdverf = (kleur: string, variant?: Variant) => stof((variant && VARIANTEN[variant]) || kleur, 'lak');

/** Verzamelt onderdelen. Vaste delen met hetzelfde materiaal gaan per onderdeel samen in één tekenopdracht. */
export const samenstel = () => {
  const groep = new THREE.Group(), delen = new Map<string, THREE.Group>();
  const deel = (naam: string, ...o: THREE.Object3D[]) => {
    let d = delen.get(naam);
    if (!d) { d = new THREE.Group(); d.name = naam; delen.set(naam, d); groep.add(d); }
    if (o.length) d.add(...o);
    return d;
  };
  const maak = <T extends object>(maat: Model['maat'], zet: (t: Partial<T>) => void = () => undefined): Model<T> => {
    for (const d of delen.values()) bundel(d);
    const meshes = [...delen].flatMap(([naam, d]) => { const uit: {naam: string; mesh: THREE.Mesh; gewoon: THREE.Material; eigen?: THREE.Material}[] = []; d.traverse((o) => { if (o instanceof THREE.Mesh) uit.push({naam, mesh: o, gewoon: o.material as THREE.Material}); }); return uit; });
    const model: Model<T> = {
      groep, delen: [...delen.keys()], maat,
      zet: (t = {}) => zet(t),
      nadruk: (n) => {
        if (n && !delen.has(n.deel)) throw new Error(`Onderdeel "${n.deel}" bestaat niet. Kies uit ${[...delen.keys()].join(', ')}.`);
        for (const m of meshes) {
          const g = m.gewoon as THREE.MeshStandardMaterial;
          if (!n || n.u <= 0 || !g.color) { m.mesh.material = g; continue; }
          const e = (m.eigen ??= g.clone()) as THREE.MeshStandardMaterial, aan = m.naam === n.deel, u = klem(n.u);
          e.color.copy(g.color).lerp(new THREE.Color(aan ? PALET.rood : '#E4E9ED'), aan ? u * 0.92 : u * 0.45);
          m.mesh.material = e;
        }
      },
      verberg: (weg) => { for (const [naam, d] of delen) d.visible = !weg.includes(naam); },
    };
    model.zet();
    return model;
  };
  return {groep, deel, maak};
};
/** Laat een model in- of uitkomen: het groeit uit zijn voet, zonder doorzichtige tussenstand waarin je door de wanden kijkt. */
export const verschijn = (m: Model, u: number) => { const e = 1 - (1 - klem(u)) ** 3; m.groep.visible = u > 0.002; m.groep.scale.setScalar(Math.max(0.001, 0.7 + 0.3 * e)); m.groep.scale.y *= Math.max(0.001, e); };
