import {Composition, registerRoot} from 'remotion';
import {BREED, FPS, HOOG} from '../../maten.ts';
import {Belasting} from './belasting.tsx';
import {BLADEN} from './bladen.tsx';
import {C_DUUR, Detail} from './detail.tsx';
import {Haven} from './haven.tsx';
import {T as HAVEN} from './havenplan.ts';
import {E_DUUR, Niveaus} from './niveaus.tsx';
import {A_DUUR, Overzicht} from './overzicht.tsx';
import {B_DUUR, Kaartobjecten} from './kaartobjecten.tsx';
import {ProefKaart} from './proef-kaart.tsx';
import {F_DUUR, VoorNa} from './voorna.tsx';
import {Voorbeeld3d, VoorbeeldKaart} from './voorbeeld.tsx';
import {Werkblad3d, WERKBLADEN} from './werkblad-3d.tsx';
const vast = {width: BREED, height: HOOG, fps: FPS};
const sec = (s: number) => Math.round(s * FPS);
registerRoot(() => <>
  <Composition id="overzicht" component={Overzicht} {...vast} durationInFrames={sec(A_DUUR)} />
  <Composition id="kaartobjecten" component={Kaartobjecten} {...vast} durationInFrames={sec(B_DUUR)} />
  <Composition id="haven" component={Haven} {...vast} durationInFrames={sec(HAVEN.eind)} />
  <Composition id="detail" component={Detail} {...vast} durationInFrames={sec(C_DUUR)} />
  <Composition id="niveaus" component={Niveaus} {...vast} durationInFrames={sec(E_DUUR)} />
  <Composition id="voorna" component={VoorNa} {...vast} durationInFrames={sec(F_DUUR)} />
  <Composition id="belasting" component={Belasting} defaultProps={{wijze: 'kaart', aantal: 5}} {...vast} durationInFrames={60} />
  <Composition id="voorbeeld-kaart" component={VoorbeeldKaart} {...vast} durationInFrames={120} />
  <Composition id="voorbeeld-3d" component={Voorbeeld3d} {...vast} durationInFrames={120} />
  <Composition id="werkblad-kaart" component={ProefKaart} {...vast} durationInFrames={120} />
  {Object.entries(BLADEN).map(([id, [component, width, height]]) => <Composition key={id} id={id} component={component} width={width} height={height} fps={FPS} durationInFrames={1} />)}
  {WERKBLADEN.map((id) => <Composition key={id} id={`werkblad-${id}`} component={Werkblad3d} defaultProps={{id}} width={1600} height={900} fps={FPS} durationInFrames={sec(6)} />)}
</>);
