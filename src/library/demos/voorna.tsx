import {AbsoluteFill, Sequence} from 'remotion';
import type {Schaalklasse} from '../../kaart/schaal.ts';
import type {Bouwsel, Vorm} from '../../kaart/verhaalsoorten.ts';
import {kleuren} from '../../themas/nos/tokens.ts';
import type {KaartId} from '../geography/modellen.ts';
import {Label, Noot, Tekst, Titel, useT} from './huis.tsx';
import {Kaartbeeldje} from './kaartbeeldje.tsx';

/** Demonstratie F. Het bestaande kaartvoorwerp en zijn opvolger op dezelfde maat, plek, achtergrond, hoek en duur. Het platform had geen voorganger. */
export const PAREN: {naam: string; oud: Vorm | Bouwsel; nieuw: KaartId; klasse: Schaalklasse; draai: number}[] = [
  {naam: 'Oil tanker', oud: 'tanker', nieuw: 'oil-tanker', klasse: 'middel', draai: 0}, {naam: 'Container ship', oud: 'schip', nieuw: 'container-ship', klasse: 'middel', draai: 0},
  {naam: 'Passenger aircraft', oud: 'vliegtuig', nieuw: 'passenger-aircraft', klasse: 'middel', draai: 0}, {naam: 'Harbour crane', oud: 'haven', nieuw: 'harbour-crane', klasse: 'groot', draai: 0},
];
const PER = 3.8;
export const F_DUUR = PER * PAREN.length;
const Vak: React.FC<{p: (typeof PAREN)[number]; nieuw: boolean; koers: number}> = ({p, nieuw, koers}) => {
  const wat = nieuw ? {nieuw: {id: p.nieuw, koers, klasse: p.klasse}} : {oud: {vorm: p.oud, koers, klasse: p.klasse}}, z = p.klasse === 'groot' ? 2.4 : 3.4;
  return <div style={{position: 'absolute', left: 0, top: nieuw ? 1070 : 400, width: 1080, height: 660, overflow: 'hidden'}}>
    <Kaartbeeldje breed={1080} hoog={660} zoom={z} {...wat} dx={110} dy={p.klasse === 'groot' ? 80 : 20} kanteling={42} />
    <div style={{position: 'absolute', left: 64, bottom: 30, width: 290, height: 250, outline: '3px solid #fff'}}><Kaartbeeldje breed={290} hoog={250} {...wat} kanteling={42} dx={p.klasse === 'groot' ? -14 : 0} dy={p.klasse === 'groot' ? 38 : 0} /></div>
    <Label x={64} y={24} tekst={nieuw ? 'After' : 'Before'} rood={nieuw} /><Tekst x={64} y={342} maat={26} dik={650}>Real size</Tekst>
  </div>;
};
export const VoorNa: React.FC = () => <>{PAREN.map((p, i) => <Sequence key={p.naam} from={Math.round(i * PER * 30)} durationInFrames={Math.round(PER * 30)}><Deel i={i} /></Sequence>)}</>;
const Deel: React.FC<{i: number}> = ({i}) => { const t = useT(), koers = 62 + 90 * (t / PER); return <AbsoluteFill style={{background: kleuren.achtergrond}}><Titel label="Before and after" naam={PAREN[i].naam} maat={92} op={-9} /><Vak p={PAREN[i]} nieuw={false} koers={koers} /><Vak p={PAREN[i]} nieuw koers={koers} /><Noot tekst="Same scale, angle, background and time" /></AbsoluteFill>; };
