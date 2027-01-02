import {Composition, registerRoot} from 'remotion';
import a1 from './inhoud/proef-a1.json' with {type: 'json'};
import a2 from './inhoud/proef-a2.json' with {type: 'json'};
import b from './inhoud/proef-b.json' with {type: 'json'};
import {ProefA1, ProefA2} from './proefa.tsx';
import {ProefB} from './proefb.tsx';
import {StijlB1} from './stijl-b1.tsx';
import b3b from './inhoud/b3-b.json' with {type: 'json'};
import b3a from './inhoud/b3-a.json' with {type: 'json'};
import {SceneA} from './b3/scene-a.tsx';
import {SceneB} from './b3/scene-b.tsx';
import {FILMS} from './films/register.ts';
import {MAAT, Toonbank} from './b3/toonbank.tsx';
const vast = {width: 1080, height: 1920, fps: 30};
const lang = (s: number) => Math.round(s * 30);
const Root = () => <>
  <Composition id="proef-a1" component={ProefA1} {...vast} durationInFrames={lang(a1.duur)} />
  <Composition id="proef-a2" component={ProefA2} {...vast} durationInFrames={lang(a2.duur)} />
  <Composition id="proef-b" component={ProefB} {...vast} durationInFrames={lang(b.duur)} />
  <Composition id="stijl-b1" component={StijlB1} {...vast} durationInFrames={150} />
  <Composition id="b3-a" component={SceneA} {...vast} durationInFrames={lang(b3a.duur)} />
  <Composition id="b3-b" component={SceneB} {...vast} durationInFrames={lang(b3b.duur)} />
  {FILMS.map((f) => <Composition key={f.id} id={f.id} component={f.component} {...vast} durationInFrames={lang(f.duur)} />)}
  <Composition id="b3-voorwerpen" component={Toonbank} width={MAAT.breed} height={MAAT.hoog} fps={30} durationInFrames={1} />
</>;
registerRoot(Root);
