import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Voorwerp3d} from '../drie.ts';
import {kaartmodel, maakRoute, maatVan, opRoute} from '../kaart.ts';
import {Kaartbeeld} from './kaart-basis.tsx';

/** Het kleinste voorbeeld van beide uitvoeringen, gelijk aan dat in docs/library/usage.md. Begin hier met een nieuwe demonstratie. */
const ROUTE: [number, number][] = [[1.9, 52.1], [3.0, 52.0], [3.9, 51.99]];
export const VoorbeeldKaart: React.FC = () => {
  const f = useCurrentFrame(), {durationInFrames} = useVideoConfig();
  const breedte = 420; // kilometers in beeld
  const schip = opRoute(maakRoute(ROUTE), f / durationInFrames, maatVan(kaartmodel('container-ship'), 'middel') * breedte);
  return <Kaartbeeld stand={{lon: 3.4, lat: 52, breedte, kanteling: 36}} objecten={[
    {id: 'container-ship', plaats: schip.plaats, koers: schip.koers, spoor: schip.spoor, klasse: 'middel'},
  ]} />;
};
export const Voorbeeld3d: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return <AbsoluteFill><Voorwerp3d id="oil-tanker" kijk={{draai: 30 + t * 4, op: 20}} toestand={{lading: 1}} nadruk={{deel: 'laadpunt', u: Math.min(1, t)}} vaart={1} /></AbsoluteFill>;
};
