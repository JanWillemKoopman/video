import {AbsoluteFill, Sequence} from 'remotion';
import {kleuren} from '../../themas/nos/tokens.ts';
import {overslag, Voorwerp3d, type Kijk, type ModelId, type Nadruk3d} from '../drie.ts';
import {klem, loop, meng} from '../shared/b3/gereedschap.ts';
import {Label, Noot, Titel, useT} from './huis.tsx';
import {LUCHT} from './overzicht.tsx';

/** Demonstratie C. Wat een explainer met de modellen kan: laden, uitlichten, onder water kijken, vliegen en hijsen. */
type Scene = {id: ModelId; naam: string; duur: number; kijk: (u: number) => Kijk; stand?: (t: number, u: number) => object; opties?: object; nadruk?: (t: number) => Nadruk3d | null; labels: {tekst: string; van: number; tot: number; rood?: boolean}[]; vaart?: number; grond?: 'zee' | 'vloer' | 'geen' | 'zeeblok'; lucht?: boolean};
const gl = (u: number) => u * u * (3 - 2 * u), puls = (t: number, a: number, b: number) => loop(t, a, a + 0.4) * (1 - loop(t, b - 0.35, b));
const SCENES: Scene[] = [
  {id: 'oil-tanker', naam: 'How a tanker loads', duur: 5, kijk: (u) => ({draai: meng(64, 38, gl(u)), op: meng(20, 30, u), naar: [meng(-6, 2, gl(u)), 14, 0], kader: meng(250, 130, gl(u))}), stand: (t) => ({lading: loop(t, 0.4, 4.6)}), nadruk: (t) => (t < 2.6 ? {deel: 'laadpunt', u: puls(t, 0.9, 2.5)} : {deel: 'leidingen', u: puls(t, 2.6, 4.9)}), labels: [{tekst: 'Loading point', van: 1, tot: 2.5, rood: true}, {tekst: 'Pipes to the tanks', van: 2.7, tot: 4.9, rood: true}]},
  {id: 'container-ship', naam: 'From empty to full', duur: 5, opties: {vulling: 1}, kijk: (u) => ({draai: meng(52, 34, u), op: 27, ruimte: meng(1.12, 1, u)}), stand: (t) => ({geladen: loop(t, 0.3, 3.4, (x) => x), diepgang: loop(t, 0.3, 3.4)}), nadruk: (t) => ({deel: 'lading-midden', u: puls(t, 3.6, 5)}), labels: [{tekst: 'Loading, layer by layer', van: 0.4, tot: 3.4}, {tekst: 'One block of cargo', van: 3.7, tot: 5, rood: true}]},
  {id: 'passenger-aircraft', naam: 'In flight', duur: 4.6, grond: 'geen', lucht: true, kijk: (u) => ({draai: meng(150, 38, gl(u)), op: meng(16, 12, u), ruimte: 1.02}), stand: (t) => ({onderstel: 1 - loop(t, 0.5, 2), helling: 14 * puls(t, 1.9, 4.5), stijging: 7 * (1 - loop(t, 2, 4))}), nadruk: (t) => ({deel: 'motoren', u: puls(t, 3, 4.5)}), labels: [{tekst: 'Landing gear retracts', van: 0.6, tot: 2.1}, {tekst: 'Engines', van: 3.1, tot: 4.5, rood: true}]},
  {id: 'offshore-platform', naam: 'Down to the seabed', duur: 5.2, opties: {onderwater: 75}, grond: 'zeeblok', kijk: (u) => ({draai: meng(38, 62, u), op: meng(20, 11, gl(u)), naar: [0, meng(36, -14, gl(u)), 0], kader: meng(128, 196, gl(u))}), stand: (t) => ({kraan: 20 + t * 5, boor: 0.2 + 0.12 * t}), nadruk: (t) => (t < 2.4 ? {deel: 'boortoren', u: puls(t, 0.8, 2.4)} : {deel: 'boorbuizen', u: puls(t, 2.6, 5.1)}), labels: [{tekst: 'Derrick', van: 0.9, tot: 2.3, rood: true}, {tekst: 'Wells to the seabed', van: 2.8, tot: 5.1, rood: true}]},
  {id: 'harbour-crane', naam: 'How a crane works', duur: 5, lucht: true, kijk: (u) => ({draai: meng(60, 47, u), op: 9, naar: [meng(24, 14, u), 38, 0], kader: 98}), stand: (t) => overslag(3.4 + t * 1.3, {van: [34, 16], naar: [-12, 0]}).kraan, nadruk: (t) => (t < 2.6 ? {deel: 'grijper', u: puls(t, 0.5, 2.5)} : {deel: 'kraanwagen', u: puls(t, 2.7, 4.9)}), labels: [{tekst: 'Spreader', van: 0.6, tot: 2.4, rood: true}, {tekst: 'Trolley', van: 2.8, tot: 4.9, rood: true}]},
];
export const C_DUUR = SCENES.reduce((s, x) => s + x.duur, 0);
const Deel: React.FC<{s: Scene}> = ({s}) => {
  const t = useT(), u = klem(t / s.duur), l = s.labels.find((q) => t >= q.van && t < q.tot);
  return <>
    <Voorwerp3d id={s.id} kijk={s.kijk(u)} opties={s.opties as never} toestand={s.stand?.(t, u) as never} nadruk={s.nadruk?.(t)} grond={s.grond} vaart={s.vaart} achtergrond={s.lucht ? LUCHT : undefined} />
    {!s.lucht && <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 520, background: 'linear-gradient(#F7F8F9 55%, #F7F8F900)'}} />}
    <Titel label="Detailed 3D" naam={s.naam} maat={92} />
    {l && <Label x={64} y={1560} tekst={l.tekst} rood={l.rood} u={(t - l.van) / 0.3} maat={48} />}
  </>;
};
export const Detail: React.FC = () => { let op = 0; return <AbsoluteFill style={{background: kleuren.achtergrond}}>{SCENES.map((s) => { const van = op; op += s.duur; return <Sequence key={s.id} from={Math.round(van * 30)} durationInFrames={Math.round(s.duur * 30)}><Deel s={s} /></Sequence>; })}<Noot tekst="Illustration, generic design" /></AbsoluteFill>; };
