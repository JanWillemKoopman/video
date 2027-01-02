import {AbsoluteFill} from 'remotion';
import type {Tijdlijn} from '../../aflevering.ts';
import {Ondertitels} from '../../themas/nos/Lagen.tsx';
import {opScherm, opTijd} from '../camera.ts';
import {Drie} from '../drie.tsx';
import {loop} from '../gereedschap.ts';
import montage from '../inhoud/b3-b.json' with {type: 'json'};
import opname from '../inhoud/stem-b3-b-tijdlijn.json' with {type: 'json'};
import {ondertiteling, type Montage} from '../plan.ts';
import {Beeldvullend, Plaats, useT} from '../tekst.tsx';
import {bolPunt} from '../wereldbol.ts';
import {aarde} from './aarde.ts';
import {B3} from './licht.ts';
import {olie} from './olie.ts';
import {KAART, OLIE, SLOT, STUDIO, T} from './scene-b-plan.ts';
import {reeksHoogte, reeksJaar, studio} from './studio.ts';
import {Cijfer, Noot, Vraagkop, Wijs} from './tekst.tsx';

const M = montage as unknown as Montage; const O = ondertiteling(M, opname as unknown as Tijdlijn);
const kaart = aarde(KAART), veld = olie(OLIE), zaal = studio(STUDIO), slot = aarde(SLOT); const R = STUDIO.reeks!;
/** De echte jaknikker heeft zijn kop rechts. Het model staat daarom in spiegelbeeld, zodat ze op elkaar passen. Het nieuwsbeeld zelf wordt nooit gespiegeld. */
const spiegel = ({x, y}: {x: number; y: number}) => ({x: 1080 - x, y});
const punt = (t: number, p: [number, number, number]) => opScherm(opTijd(STUDIO.camera, t), p);
export const SceneB: React.FC = () => {
  const t = useT(); const g = bolPunt(KAART.camera, t, [-64.6, 8.45], 0.03);
  const jaar = reeksJaar(R, t); const [l, z] = [punt(t, [20.38, 3.3, 22]), punt(t, [23.62, 3.3, 22])];
  return <AbsoluteFill style={{background: B3.studio}}>
    {t < T.clip && <Drie key="kaart" bouw={kaart} t={t} />}
    {t >= T.veld - 1e-6 && t < T.vaten && <AbsoluteFill style={{transform: 'scaleX(-1)'}}><Drie key="veld" bouw={veld} t={t} /></AbsoluteFill>}
    {t >= T.vaten - 0.2 && t < T.vraag && <AbsoluteFill style={{opacity: loop(t, T.vaten - 0.17, T.vaten + 0.03)}}><Drie key="zaal" bouw={zaal} t={Math.max(t, T.vaten)} /></AbsoluteFill>}
    {t >= T.vraag - 0.3 && <AbsoluteFill style={{opacity: loop(t, T.vraag - 0.3, T.vraag + 0.1), background: B3.studio}}><Drie key="slot" bouw={slot} t={t} /></AbsoluteFill>}
    {M.beelden.map((k) => <Beeldvullend key={k.id} clip={k} y={1214} />)}
    <Wijs naam="Orinoco Belt" sub="most of the oil, approximate area" x={g.x} y={g.y} dy={130} op={1.9} tot={T.clip} maat={46} />
    <Plaats kop="Venezuela" sub="Oil well, aired February 2026" op={T.clip + 0.05} tot={T.veld} y={1210} />
    <Wijs naam="Oil between grains of sand" {...spiegel(opScherm(opTijd(OLIE.camera, t), [3.35, -17.7, 3.9]))} dy={-50} op={T.lens + 0.55} tot={T.vaten - 0.15} maat={46} />
    <Cijfer kop={'All reported oil reserves\n= 100 barrels'} y={166} op={T.vaten + 1.1} tot={12.7} kopMaat={68} />
    <Cijfer kop="Share of reported oil reserves, 2023" cijfer="17%" onder="is Venezuela’s" bron="Source: EIA" y={166} op={12.75} tot={T.productie + 0.3} />
    <Cijfer kop={'All crude oil pumped in 2025\n= 100 barrels'} y={166} op={T.productie + 0.9} tot={18.4} kopMaat={64} />
    <Cijfer kop="Share of world crude oil production, 2025" cijfer="1.1%" onder="came from Venezuela" bron="Source: EIA" y={166} op={18.4} tot={T.samen + 0.2} kopMaat={46} />
    {t >= T.samen + 0.8 && t < T.glazen + 0.3 && <><Cijfer kop={"Reported\nreserves, 2023"} cijfer="17%" x={620} y={250} op={T.samen + 0.8} tot={T.glazen + 0.25} maat={190} kopMaat={40} /><Cijfer kop={"World oil\nproduction, 2025"} cijfer="1.1%" y={960} x={620} op={T.samen + 1} tot={T.glazen + 0.25} maat={190} kopMaat={40} /></>}
    <Cijfer kop="Light oil" x={l.x - 108} y={190} op={T.glazen + 1.3} tot={T.reeks + 0.1} kopMaat={52} /><Cijfer kop="Extra-heavy oil" x={z.x - 200} y={190} op={T.glazen + 1.5} tot={T.reeks + 0.1} kopMaat={52} />
    <Cijfer kop={'Nearly 20,000\nworkers fired'} x={64} y={730} op={T.reeks + 3.3} tot={T.reeks + 5.7} kopMaat={58} />
    <Cijfer kop={'Active drilling rigs\n74 in 2014, 32 in 2018'} x={64} y={700} op={T.reeks + 7.4} tot={T.reeks + 9.5} kopMaat={58} />
    <Cijfer kop={'2019\nUS oil sanctions'} x={470} y={545} op={T.reeks + 10.4} tot={T.einde + 0.1} kopMaat={58} />
    <Cijfer kop={`Venezuela’s oil output in ${Math.round(jaar)}`} cijfer={`${(reeksHoogte(R, Math.round(jaar)) / R.hoog).toFixed(1)} million`} onder="barrels a day" y={150} op={T.reeks + 1} tot={T.vraag - 0.1} maat={168} kopMaat={48} />
    <Noot tekst="Schematic, not to scale" op={T.veld + 1.3} tot={T.vaten - 0.2} />
    <Noot tekst="Schematic comparison" op={T.glazen + 1.4} tot={T.reeks} />
    <Noot tekst="Sources: EIA (oil, workers), Baker Hughes (rigs)" op={T.reeks + 1.2} tot={T.vraag - 0.2} />
    <Vraagkop regels={['Was oil', 'the reason?']} op={T.vraag + 0.3} tot={99} />
    <Ondertitels blokken={O.blokken} accent={O.accent} van={0} tot={Math.round(M.duur * 30)} />
  </AbsoluteFill>;
};
