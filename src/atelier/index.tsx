import {Composition, registerRoot} from 'remotion';
import a1 from './inhoud/proef-a1.json' with {type: 'json'};
import a2 from './inhoud/proef-a2.json' with {type: 'json'};
import b from './inhoud/proef-b.json' with {type: 'json'};
import {ProefA1, ProefA2} from './proefa.tsx';
import {ProefB} from './proefb.tsx';
import {StijlB1} from './stijl-b1.tsx';
const vast = {width: 1080, height: 1920, fps: 30};
const lang = (s: number) => Math.round(s * 30);
const Root = () => <>
  <Composition id="proef-a1" component={ProefA1} {...vast} durationInFrames={lang(a1.duur)} />
  <Composition id="proef-a2" component={ProefA2} {...vast} durationInFrames={lang(a2.duur)} />
  <Composition id="proef-b" component={ProefB} {...vast} durationInFrames={lang(b.duur)} />
  <Composition id="stijl-b1" component={StijlB1} {...vast} durationInFrames={150} />
</>;
registerRoot(Root);
