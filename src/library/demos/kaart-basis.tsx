import '@fontsource-variable/inter/index.css';
import {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, useDelayRender} from 'remotion';
import {laadAtlas, type Atlas} from '../../kaart/atlas.ts';
import type {Stand} from '../../kaart/camera.ts';
import {maakLens} from '../../kaart/projectie.ts';
import {Kaart} from '../../themas/nos/Kaart.tsx';
import {kleuren} from '../../themas/nos/tokens.ts';
import {Kaartlaag} from '../geography/Kaartlaag.tsx';
import type {Kaartobject} from '../geography/tekenen.ts';

const GEEN: never[] = [];
/** De bestaande kaart van het thema NOS met voorwerpen uit de bibliotheek erop, zonder aflevering eromheen. */
export const Kaartbeeld: React.FC<{stand: Partial<Stand> & {lon: number; lat: number; breedte: number}; objecten: Kaartobject[]; /** Tussen de kaart en de voorwerpen, zoals een route. */ onder?: React.ReactNode; children?: React.ReactNode}> = ({stand, objecten, onder, children}) => {
  const [atlas, zet] = useState<Atlas | null>(null);
  const {delayRender, continueRender} = useDelayRender();
  const [wacht] = useState(() => delayRender('Atlas laden'));
  useEffect(() => { laadAtlas().then(zet); }, []);
  useEffect(() => { if (atlas) continueRender(wacht); }, [atlas, wacht, continueRender]);
  const {lon, lat, breedte, kanteling = 30, hoogte = 0.5, draaiing = 0} = stand;
  const lens = useMemo(() => maakLens({lon, lat, breedte, kanteling, hoogte, draaiing}), [lon, lat, breedte, kanteling, hoogte, draaiing]);
  return <AbsoluteFill style={{background: kleuren.achtergrond}}>
    {atlas && <Kaart lens={lens} atlas={atlas} nadruk={GEEN} ringenVan={Infinity} />}
    {onder}
    <Kaartlaag lens={lens} objecten={objecten} />
    {children}
  </AbsoluteFill>;
};
