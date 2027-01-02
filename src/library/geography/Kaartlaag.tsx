import {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {pakPenseel} from '../../kaart/penseel.ts';
import type {Lens} from '../../kaart/projectie.ts';
import {BREED, HOOG} from '../../maten.ts';
import {penseelFijn} from '../../themas/nos/objecten.ts';
import {tekenObjecten, type Kaartobject} from './tekenen.ts';

/** Alle voorwerpen uit de bibliotheek op één doek, boven de kaart van het thema NOS. Gebruik dezelfde `lens` als de kaart. */
export const Kaartlaag: React.FC<{lens: Lens; objecten: Kaartobject[]}> = ({lens, objecten}) => {
  const f = useCurrentFrame();
  const doek = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const x = doek.current!.getContext('2d')!;
    x.clearRect(0, 0, BREED, HOOG);
    pakPenseel(penseelFijn);
    tekenObjecten(x, lens, objecten);
  }, [f, lens, objecten]);
  return <canvas ref={doek} width={BREED} height={HOOG} style={{position: 'absolute', inset: 0}} />;
};
