import {AbsoluteFill, Sequence} from 'remotion';
import {kleuren} from '../../themas/nos/tokens.ts';
import {Voorwerp3d} from '../drie.ts';
import {kaartmodel, type KaartId} from '../geography/modellen.ts';
import {meng} from '../shared/b3/gereedschap.ts';
import {Label, Tekst, Titel, useT} from './huis.tsx';
import {Kaartbeeldje} from './kaartbeeldje.tsx';
import {VIJF} from './objecten.ts';
import {LUCHT} from './overzicht.tsx';

/** Demonstratie E. Boven de kaartuitvoering, op ware maat en vergroot. Onder de gedetailleerde, met dezelfde draaiing. */
export const WAT: Record<KaartId, {weg: string; erbij: string}> = {
  'oil-tanker': {weg: 'No railings, valves or windows', erbij: 'Adds tanks, valves, rails, lifeboats, bridge'},
  'container-ship': {weg: 'Stacks are blocks, no lashing bridges', erbij: 'Adds every container, lashing bridges, windows'},
  'passenger-aircraft': {weg: 'No doors, gear or engine fans', erbij: 'Adds doors, windows, fans, landing gear'},
  'offshore-platform': {weg: 'Two decks, few pipes, no stairs', erbij: 'Adds deck levels, pipes, stairs, rails, lifeboats'},
  'harbour-crane': {weg: 'No cables between parts, no stairs', erbij: 'Adds cables, cabin, stairs, wheels, spreader'},
};
/** Aantal vlakken van de kaartuitvoering, geteld in het model zelf. */
export const kaartvlakken = (id: KaartId) => kaartmodel(id).delen.reduce((n, d) => n + d.zijden.length, 0);
const PER = 3.4;
export const E_DUUR = PER * VIJF.length;
const Deel: React.FC<{i: number}> = ({i}) => {
  const t = useT(), v = VIJF[i], draai = meng(58, 22, t / PER), boven = v.id === 'passenger-aircraft' || v.id === 'harbour-crane';
  const koers = 90 + draai, klasse = v.id === 'harbour-crane' ? 'groot' as const : 'middel' as const;
  return <AbsoluteFill style={{background: kleuren.achtergrond}}>
    <div style={{position: 'absolute', left: 0, top: 400, width: 1080, height: 620, overflow: 'hidden'}}>
      <Kaartbeeldje breed={1080} hoog={620} zoom={klasse === 'groot' ? 2.2 : v.id === 'offshore-platform' ? 2.6 : 3.1} kanteling={52} nieuw={{id: v.id, koers, klasse}} dx={130} dy={klasse === 'groot' ? 80 : v.id === 'offshore-platform' ? 70 : 20} />
      <div style={{position: 'absolute', left: 64, bottom: 30, width: 290, height: 250, outline: '3px solid #fff'}}><Kaartbeeldje breed={290} hoog={250} nieuw={{id: v.id, koers, klasse}} kanteling={52} dx={klasse === 'groot' ? -14 : 0} dy={klasse === 'groot' ? 38 : 0} /></div>
    </div>
    <div style={{position: 'absolute', left: 0, top: 1030, width: 1080, height: 890, overflow: 'hidden'}}><Voorwerp3d id={v.id} breed={1080} hoog={890} kijk={{draai, op: 24, ruimte: 1.04}} toestand={(v.id === 'harbour-crane' ? {kar: 30, hijs: 22} : undefined) as never} achtergrond={boven ? LUCHT : undefined} /></div>
    <Titel label="Levels of detail" naam={v.naam} maat={92} op={-9} />
    <Label x={64} y={424} tekst="Map" /><Tekst x={200} y={430} maat={32} dik={650}>{WAT[v.id].weg}</Tekst>
    <Tekst x={64} y={690} maat={26} dik={650}>Real size</Tekst>
    <Label x={64} y={1054} tekst="Detailed" /><Tekst x={290} y={1060} maat={32} dik={650}>{WAT[v.id].erbij}</Tekst>
  </AbsoluteFill>;
};
export const Niveaus: React.FC = () => <>{VIJF.map((v, i) => <Sequence key={v.id} from={Math.round(i * PER * 30)} durationInFrames={Math.round(PER * 30)}><Deel i={i} /></Sequence>)}</>;
