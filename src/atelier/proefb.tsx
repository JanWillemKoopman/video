import {AbsoluteFill} from 'remotion';
import type {Tijdlijn} from '../aflevering.ts';
import {Ondertitels} from '../themas/nos/Lagen.tsx';
import {kleuren, letter} from '../themas/nos/tokens.ts';
import {opScherm, opTijd} from './camera.ts';
import {Drie} from './drie.tsx';
import {klem, loop} from './gereedschap.ts';
import opname from './inhoud/stem-proef-b-tijdlijn.json' with {type: 'json'};
import montage from './inhoud/proef-b.json' with {type: 'json'};
import {olieveld} from './olieveld.ts';
import {ondertiteling, type Montage} from './plan.ts';
import {BOL, PLAN} from './proefb-plan.ts';
import {bolPunt, wereldbol} from './wereldbol.ts';
import {Beeldvullend, Groot, Klein, Naam, Plaats, SCHADUW, useT, Verloop} from './tekst.tsx';

const bouw = olieveld(PLAN); const bol = wereldbol(BOL); const M = montage as unknown as Montage; const O = ondertiteling(M, opname as unknown as Tijdlijn);
const punt = (t: number, p: [number, number, number]) => opScherm(opTijd(PLAN.camera, t), p);
/** De drie dingen die ontbreken. Elk woord staat er zodra het klinkt en dooft als de pompen stilvallen. */
const Tekort: React.FC<{woorden: [string, number][]; uit: number; tot: number}> = ({woorden, uit, tot}) => {
  const t = useT(); if (t >= tot) return null;
  return <div style={{position: 'absolute', left: 64, top: 190, fontFamily: letter.familie, fontWeight: 800, fontSize: 148, lineHeight: 1.02, letterSpacing: '-0.045em', color: kleuren.wit, textShadow: SCHADUW, opacity: 1 - loop(t, tot - 0.3, tot)}}>
    {woorden.map(([w, op], i) => { const k = loop(t, op, op + 0.3), d = loop(t, uit + i * 0.3, uit + i * 0.3 + 0.35); return <div key={w} style={{opacity: k, transform: `translateY(${(1 - k) * 24}px)`, position: 'relative', width: 'fit-content'}}><span style={{opacity: 1 - 0.62 * d}}>{w}</span><div style={{position: 'absolute', left: -6, top: '56%', height: 12, width: `calc(${100 * d}% + ${12 * d}px)`, background: kleuren.rood}} /></div>; })}
  </div>;
};
export const ProefB: React.FC = () => {
  const t = useT(); const clip = M.beelden.at(-1); const van3d = clip ? clip.tot : 0; const g = bolPunt(BOL.camera, t, [-64.8, 9]);
  const tel = Math.round(17 * klem((t - PLAN.voorraad.kleur) / 0.62)); 
  const [licht, zwaar] = [punt(t, [0.55, -8.1, 9]), punt(t, [4.65, -8.1, 9])];
  return <AbsoluteFill style={{background: '#000'}}>
    {t >= van3d - 0.001 && <Drie key="veld" bouw={bouw} t={t} />}
    {clip && t < clip.op && <><Drie key="bol" bouw={bol} t={t} /><Naam tekst="Orinoco Belt" sub="approximate area" x={g.x} y={g.y - 40} op={0.7} tot={clip.op} maat={54} /></>}
    {M.beelden.map((c) => <Beeldvullend key={c.id} clip={c} />)}
    <Verloop boven={0.42 + 0.5 * loop(t, 4.6, 5.6) * (1 - loop(t, 18, 18.8))} hoogte={700} />
    {clip && <Plaats kop="Cabimas, Venezuela" sub="Oil field, September 2026" op={clip.op + 0.05} tot={clip.tot} />}
    <Groot tekst="100 barrels" onder="= all the oil reserves on Earth" op={5.5} tot={7.75} y={150} maat={150} onderMaat={50} />
    <Groot tekst={`${tel}%`} onder="of the world’s oil reserves are Venezuela’s" bron="Reported reserves, 2023. Source: EIA" op={7.85} tot={10.2} y={120} maat={190} onderMaat={46} />
    <Groot tekst="100 barrels" onder="= all the oil pumped on Earth" op={11.3} tot={13.45} y={150} maat={150} onderMaat={50} />
    <Groot tekst="1.1%" onder="of the world’s oil production is Venezuela’s" bron="Crude oil, 2025. Source: EIA" op={13.5} tot={15} y={120} maat={190} onderMaat={46} />
    <Naam tekst="Light oil" x={licht.x} y={licht.y - 14} op={15.7} tot={18.4} maat={40} /><Naam tekst="Extra-heavy oil" sub="most of Venezuela’s reserves" x={zwaar.x + 20} y={zwaar.y - 14} op={15.95} tot={18.4} maat={40} />
    <Tekort woorden={[['Money', 18.9], ['Machines', 19.2], ['Experts', 19.9]]} uit={21.3} tot={23.2} />
    <Groot tekst="17%" onder="of world reserves" op={24} tot={40} x={430} y={775} maat={170} onderMaat={46} />
    <Groot tekst="1.1%" onder="of world production" op={25.55} tot={40} x={430} y={96} maat={150} onderMaat={46} />
    <Klein tekst="Illustration, not to scale" op={4.4} tot={40} y={1625} />
    <Ondertitels blokken={O.blokken} accent={O.accent} van={0} tot={Math.round(M.duur * 30)} />
  </AbsoluteFill>;
};
