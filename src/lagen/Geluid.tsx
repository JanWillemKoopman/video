import {Audio} from '@remotion/media';
import {Sequence, staticFile} from 'remotion';
import type {Merkklank} from '../branding.ts';
import {clipVolume, type Accent, type Bronklank} from '../geluid.ts';
import {FPS} from '../maten.ts';

/**
 * Accenten, origineel clipgeluid en het merkgeluid, voor de voorvertoning in de Studio. De stem speelt los hiervan.
 * De film zelf krijgt de mix van scripts/geluid.ts. Alleen daar zakt het merkgeluid weg voor de stem.
 */
export const Geluid: React.FC<{accenten: Accent[]; bronnen: Bronklank[]; branding?: Merkklank[]}> = ({accenten, bronnen, branding = []}) => (
  <>
    {branding.map((k) => (
      <Sequence key={k.deel} from={Math.round(k.start * FPS)} name={`Merkgeluid ${k.deel}`} layout="none">
        <Audio src={staticFile(k.pad)} volume={k.volume} />
      </Sequence>
    ))}
    {accenten.map((a) => (
      <Sequence key={`${a.scene}${a.soort}${a.frame}`} from={a.frame} name={`${a.soort} bij ${a.bij}`} layout="none">
        <Audio src={staticFile(a.pad)} volume={a.volume} />
      </Sequence>
    ))}
    {bronnen.map((b) => (
      <Sequence key={`${b.scene}${b.beeld}`} from={b.frame} durationInFrames={Math.max(1, b.tot - b.frame)} name={`Origineel geluid ${b.beeld}`} layout="none">
        <Audio src={staticFile(b.pad)} volume={(f) => clipVolume(b, b.frame + f)} />
      </Sequence>
    ))}
  </>
);
