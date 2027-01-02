import {Composition, registerRoot} from 'remotion';
import {BREED, FPS, HOOG} from '../../maten.ts';
import {Haven, T as HAVEN} from './haven.tsx';
import {A_DUUR, Overzicht} from './overzicht.tsx';
import {B_DUUR, Kaartobjecten} from './kaartobjecten.tsx';
import {ProefKaart} from './proef-kaart.tsx';
import {Werkblad3d, WERKBLADEN} from './werkblad-3d.tsx';
const vast = {width: BREED, height: HOOG, fps: FPS};
const sec = (s: number) => Math.round(s * FPS);
registerRoot(() => <>
  <Composition id="overzicht" component={Overzicht} {...vast} durationInFrames={sec(A_DUUR)} />
  <Composition id="kaartobjecten" component={Kaartobjecten} {...vast} durationInFrames={sec(B_DUUR)} />
  <Composition id="haven" component={Haven} {...vast} durationInFrames={sec(HAVEN.eind)} />
  <Composition id="werkblad-kaart" component={ProefKaart} {...vast} durationInFrames={120} />
  {WERKBLADEN.map((id) => <Composition key={id} id={`werkblad-${id}`} component={Werkblad3d} defaultProps={{id}} width={1600} height={900} fps={FPS} durationInFrames={sec(6)} />)}
</>);
