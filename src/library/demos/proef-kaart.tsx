import {Kaartbeeld} from './kaart-basis.tsx';
import {useCurrentFrame} from 'remotion';
import type {Kaartobject} from '../geography/tekenen.ts';

/** Werkblad: alle kaartuitvoeringen in vijf koersen en drie maten. */
const IDS = ['oil-tanker', 'container-ship', 'passenger-aircraft', 'offshore-platform', 'harbour-crane'] as const;
export const ProefKaart: React.FC = () => {
  const f = useCurrentFrame();
  const objecten: Kaartobject[] = IDS.flatMap((id, r) => [0, 1, 2].map((k): Kaartobject => ({id, plaats: [-33 + k * 2.55, 32.4 - r * 2.1], koers: [90, 40, 200][k] + f * 5, klasse: (['groot', 'middel', 'klein'] as const)[k]})));
  return <Kaartbeeld stand={{lon: -30.2, lat: 28, breedte: 900, kanteling: [30, 0, 45, 30][Math.floor(f / 30) % 4], hoogte: 0.5}} objecten={objecten} />;
};
