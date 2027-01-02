import type * as THREE from 'three';
import {stof as maak} from '../shared/b3/licht.ts';

/** De oppervlakken van stijl B3, één keer gemaakt per kleur. Gedeelde materialen houden het aantal tekenopdrachten laag. */
type Soort = NonNullable<Parameters<typeof maak>[1]>;
const vast = new Map<string, THREE.MeshStandardMaterial>();
export const stof = (kleur: string, soort: Soort = 'mat') => { const k = `${kleur}|${soort}`; let m = vast.get(k); if (!m) vast.set(k, (m = maak(kleur, soort))); return m; };
/** Ruiten: donker en glad, met een zachte weerspiegeling van de lucht. Nooit echt doorzichtig, want erachter zit niets. */
export const ruit = () => { const k = 'ruit'; let m = vast.get(k); if (!m) { vast.set(k, (m = maak('#33485A', 'lak'))); m.roughness = 0.16; m.metalness = 0.25; m.roughnessMap = null; } return m; };
