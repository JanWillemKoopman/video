import {useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import {maakModel, rond, studio, water, type ModelId} from '../drie.ts';
import {loting} from '../materials/palet.ts';
import {Drie, type Bouwer} from '../shared/b3/drie.tsx';
import {useT} from './huis.tsx';
import {Kaartbeeld} from './kaart-basis.tsx';
import {VIJF} from './objecten.ts';

/** Meetbeeld voor scripts/bibliotheekmeting.ts. Zet `aantal` voorwerpen op de kaart of in 3D, allemaal in beweging. */
export type Meting = {wijze: 'kaart' | '3d'; aantal: number; id?: ModelId; /** Breedte van de schaduwkaart. */ schaduw?: number};
const meetbouw = ({aantal, id, schaduw}: Meting): Bouwer => (r, b, h) => {
  const s = studio(r, b, h, {schaal: 190, vloer: false, kaartmaat: schaduw}), zee = water(1800); s.scene.add(zee.vlak);
  const rij = Array.from({length: aantal}, (_, i) => { const m = maakModel(id ?? VIJF[i % 5].id); m.groep.position.set((i % 3) * 420 - 420, 0, Math.floor(i / 3) * 130); s.scene.add(m.groep); return m; });
  const toneel = s.toneel((t) => { zee.zet(t); for (const m of rij) m.groep.rotation.y = t * 0.2; s.zetStand(rond([aantal > 1 ? 0 : -420, 20, aantal > 1 ? 130 : 0], aantal > 1 ? 2400 : 1500, 50 + t * 4, 28), aantal > 1 ? 700 : 250); });
  // Het tekenen gebeurt in meer rondes. De teller loopt daarom over één heel beeld door.
  return {...toneel, teken: () => { r.info.autoReset = false; r.info.reset(); s.teken(); console.log(`METING ${JSON.stringify({tekenopdrachten: r.info.render.calls, driehoeken: r.info.render.triangles, geometrieen: r.info.memory.geometries, texturen: r.info.memory.textures})}`); }};
};
const Ruim: React.FC<Meting> = (m) => { const bouw = useMemo(() => meetbouw(m), [m.aantal, m.id, m.schaduw]); return <Drie bouw={bouw} t={useT()} />; };
const Kaartmeting: React.FC<Meting> = ({aantal, id}) => {
  const t = useT(), plek = useMemo(() => { const l = loting(3); return Array.from({length: aantal}, () => [-44 + l() * 15, 25 + l() * 20] as [number, number]); }, [aantal]);
  return <Kaartbeeld stand={{lon: -36.5 + t, lat: 34, breedte: 2200}} objecten={plek.map((p, i) => ({id: (id ?? VIJF[i % 5].id) as (typeof VIJF)[number]['id'], plaats: p, koers: i * 37 + t * 20, klasse: 'middel' as const}))} />;
};
export const Belasting: React.FC<Meting> = (m) => <AbsoluteFill>{m.wijze === 'kaart' ? <Kaartmeting {...m} /> : <Ruim {...m} />}</AbsoluteFill>;
