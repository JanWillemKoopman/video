import {AbsoluteFill, Sequence} from 'remotion';
import {kleuren} from '../../themas/nos/tokens.ts';
import {overslag, Voorwerp3d, type Kijk, type ModelId} from '../drie.ts';
import {klem, meng} from '../shared/b3/gereedschap.ts';
import {Noot, Titel, useT} from './huis.tsx';
import {VIJF} from './objecten.ts';

/** Demonstratie A. Elk voorwerp draait eerst in zijn geheel en laat daarna van dichtbij een bewegend deel zien. */
const DRAAI = 2.9, DICHT = 2.7;
export const A_DUUR = (DRAAI + DICHT) * VIJF.length;
type Scene = {heel: (u: number) => Kijk; dicht: (u: number) => Kijk; stand: (u: number, dicht: boolean) => object; vaart?: number};
/** Een wit vliegtuig en een ranke kraan vragen iets meer toon achter zich dan het wit van de studio. */
export const LUCHT = {boven: '#DDE7EE', onder: '#F4F6F8', horizon: 0.5};
const ZEE = new Set(['oil-tanker', 'container-ship', 'offshore-platform']);
const gl = (u: number) => u * u * (3 - 2 * u);
const SCENES: Record<(typeof VIJF)[number]['id'], Scene> = {
  'oil-tanker': {vaart: 0.9, heel: (u) => ({draai: meng(58, 24, gl(u)), op: 26, ruimte: 1.05}), dicht: (u) => ({draai: meng(62, 44, u), op: meng(27, 22, u), naar: [meng(-14, 4, u), 12, 0], kader: 98}), stand: (u) => ({deining: Math.sin(u * 3)})},
  'container-ship': {vaart: 0.9, heel: (u) => ({draai: meng(20, 56, gl(u)), op: 26, ruimte: 1.05}), dicht: (u) => ({draai: meng(40, 58, u), op: 18, naar: [56, 36, 0], kader: 108}), stand: (u) => ({deining: Math.sin(u * 3)})},
  'passenger-aircraft': {heel: (u) => ({draai: meng(62, 22, gl(u)), op: 24}), dicht: (u) => ({draai: meng(46, 32, u), op: 9, naar: [8.5, 3.1, 2], kader: 15}), stand: () => ({onderstel: 1})},
  'offshore-platform': {heel: (u) => ({draai: meng(62, 30, gl(u)), op: 18, ruimte: 1.06}), dicht: (u) => ({draai: meng(128, 106, u), op: 16, naar: [-6, 50, 0], kader: 62}), stand: (u, d) => ({kraan: meng(38, 12, gl(u)), boor: d ? meng(0.15, 0.85, gl(u)) : 0.3})},
  'harbour-crane': {heel: (u) => ({draai: meng(64, 34, gl(u)), op: 14, ruimte: 1.24}), dicht: (u) => ({draai: meng(56, 50, u), op: 5, naar: [meng(24, 10, u), 38, 0], kader: 46}), stand: (u, d) => (d ? overslag(meng(5.6, 9.6, u), {van: [30, 20], naar: [-12, 0]}).kraan : {giek: 1 - gl(klem(u * 1.15)), kar: -6, hijs: 42})},
};
const Deel: React.FC<{i: number}> = ({i}) => {
  const t = useT(), v = VIJF[i], s = SCENES[v.id], d = t >= DRAAI, u = d ? (t - DRAAI) / DICHT : t / DRAAI;
  return <>
    <Voorwerp3d id={v.id as ModelId} kijk={d ? s.dicht(u) : s.heel(u)} toestand={s.stand(u, d) as never} vaart={s.vaart} achtergrond={ZEE.has(v.id) ? undefined : LUCHT} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 560, background: 'linear-gradient(#F7F8F9 55%, #F7F8F900)', opacity: d || !ZEE.has(v.id) ? 0 : 1}} />
    {!d && <Titel label={`${i + 1} of 5`} naam={v.naam} sub={v.maat} />}
  </>;
};
export const Overzicht: React.FC = () => <AbsoluteFill style={{background: kleuren.achtergrond}}>
  {VIJF.map((v, i) => <Sequence key={v.id} from={Math.round(i * (DRAAI + DICHT) * 30)} durationInFrames={Math.round((DRAAI + DICHT) * 30)}><Deel i={i} /></Sequence>)}
  <Noot tekst="Graphics Library 1.0, detailed models, generic design" />
</AbsoluteFill>;
