import {Audio} from '@remotion/media';
import {Sequence, staticFile} from 'remotion';
import {clipVolume, type Accent, type Bronklank} from '../geluid.ts';

/** Accenten en origineel clipgeluid op hun eigen frame. De stem speelt los hiervan. */
export const Geluid: React.FC<{accenten: Accent[]; bronnen: Bronklank[]}> = ({accenten, bronnen}) => (
  <>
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
