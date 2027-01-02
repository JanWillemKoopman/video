import {AbsoluteFill} from 'remotion';
import type {Tijdlijn} from '../aflevering.ts';
import {Ondertitels} from '../themas/nos/Lagen.tsx';
import {kleuren, letter} from '../themas/nos/tokens.ts';
import {opScherm, opTijd} from './camera.ts';
import {Drie} from './drie.tsx';
import {loop, uit3} from './gereedschap.ts';
import a1 from './inhoud/proef-a1.json' with {type: 'json'};
import a2 from './inhoud/proef-a2.json' with {type: 'json'};
import opname from './inhoud/stem-proef-a-tijdlijn.json' with {type: 'json'};
import {ondertiteling, type Montage} from './plan.ts';
import {BOLNACHT, CARACAS, DAL, DOELEN, NEWYORK, spiraal, vlucht} from './proefa-plan.ts';
import {opTerrein, terrein} from './terrein.ts';
import {Beeldvullend, Klein, Naam, Plaats, SCHADUW, useT, Verloop} from './tekst.tsx';
import {bolPunt, wereldbol} from './wereldbol.ts';

/** De centrale vraag, groot, met de serienaam erboven. De regels komen snel na elkaar op. */
const Vraag: React.FC<{op: number; tot: number; y?: number}> = ({op, tot, y = 190}) => {
  const t = useT(); if (t < op || t >= tot) return null; const weg = loop(t, tot - 0.35, tot);
  const regel = (i: number) => uit3(Math.min(1, Math.max(0, (t - op - 0.05 - i * 0.11) / 0.42)));
  return <div style={{position: 'absolute', left: 64, top: y, fontFamily: letter.familie, color: kleuren.wit, opacity: 1 - weg, transform: `translateY(${-40 * weg}px)`}}>
    <div style={{display: 'inline-block', background: kleuren.rood, fontWeight: letter.kop, fontSize: 38, letterSpacing: letter.spatie, padding: '8px 18px 10px', clipPath: `inset(0 ${100 - 100 * regel(0)}% 0 0)`}}>The World Explained</div>
    {['Why did the', 'US attack', 'Venezuela?'].map((r, i) => <div key={r} style={{overflow: 'hidden', marginTop: i ? -14 : 12, paddingBottom: 14}}><div style={{fontWeight: 800, fontSize: 168, lineHeight: 1, letterSpacing: '-0.05em', textShadow: SCHADUW, transform: `translateY(${(1 - regel(i + 1)) * 110}%)`}}>{r}</div></div>)}
  </div>;
};
type Tijden = {titel: [number, number]; duik: number; dal: [number, number]; pinnen: number[]; boog: [number, number]; plaatsen: {kop: string; sub: string; op: number; tot: number}[]; regels: {tekst: string; op: number; tot: number; y: number}[]};
const maak = (M: Montage, T: Tijden, vanaf: 'snede' | 'duik'): React.FC => {
  const plan = BOLNACHT({titel: T.titel[0], duik: T.duik, boog: T.boog[0]}); const bol = wereldbol(plan); const camera = (vanaf === 'duik' ? spiraal : vlucht)(T.dal[0]); const doelen = DOELEN(T.pinnen); const dal = terrein(DAL, {camera, punten: doelen}); const O = ondertiteling(M, opname as unknown as Tijdlijn);
  return () => {
    const t = useT(); const overgang = vanaf === 'duik' ? loop(t, T.dal[0], T.dal[0] + 0.45) : 1; const inDal = t >= T.dal[0] && t < T.dal[1]; const inBol = (t >= T.titel[0] && t < T.duik + 1.9) || (t >= T.boog[0] && t < T.boog[1]);
    const [c, n] = [bolPunt(plan.camera, t, CARACAS, 0.004), bolPunt(plan.camera, t, NEWYORK, 0.004)];
    return <AbsoluteFill style={{background: '#050b16'}}>
      {inBol && <Drie key="bol" bouw={bol} t={t} />}
      {inDal && <AbsoluteFill style={{opacity: overgang}}><Drie key="dal" bouw={dal} t={t} /></AbsoluteFill>}
      {M.beelden.map((k) => <Beeldvullend key={k.id} clip={k} />)}
      <Verloop boven={inBol && t < T.boog[0] ? 0.5 : 0.35} onder={0.35} />
      <Vraag op={T.titel[0]} tot={T.titel[1]} />
      {inDal && <><Plaats kop="Confirmed targets" sub="Three of the sites hit, January 3, 2026" op={T.pinnen[0] - 0.1} tot={T.dal[1]} />
        {doelen.map((d, i) => { const p = opScherm(opTijd(camera, t), opTerrein(DAL, d.plek, d.hoog + 3.2 / 1.7)); return <Naam key={d.naam} tekst={d.naam} sub={d.soort} x={p.x} y={p.y + 4} op={T.pinnen[i] + 0.15} tot={T.dal[1]} maat={38} kant={p.x > 900 ? 'links' : p.x < 190 ? 'rechts' : 'midden'} />; })}
        <Klein tekst="Satellite image: February 12, 2026, for orientation" op={T.dal[0] + 0.5} tot={T.dal[1]} y={1625} /></>}
      {t >= T.boog[0] && t < T.boog[1] && <><Naam tekst="Caracas" x={c.x + 34} y={c.y + 34} op={T.boog[0] + 0.1} tot={T.boog[1]} kant="rechts" maat={46} /><Naam tekst="New York" sub="about 3,400 km away" x={n.x + 34} y={n.y + 20} op={T.boog[0] + 1.4} tot={T.boog[1]} kant="rechts" maat={46} /><Klein tekst="Schematic link, not the actual route" op={T.boog[0] + 0.5} tot={T.boog[1]} y={1625} /></>}
      {T.plaatsen.map((p) => <Plaats key={p.op} {...p} />)}{T.regels.map((r) => <Klein key={r.op} {...r} />)}
      <Ondertitels blokken={O.blokken} accent={O.accent} van={0} tot={Math.round(M.duur * 30)} />
    </AbsoluteFill>;
  };
};
export const ProefA1 = maak(a1 as unknown as Montage, {titel: [4.2, 6.2], duik: 5.85, dal: [8.8, 11.75], pinnen: [9.25, 9.55, 9.85], boog: [11.75, 14.5],
  plaatsen: [{kop: 'Venezuela', sub: 'January 3, 2026', op: 0.1, tot: 2.65}, {kop: 'Nicolás Maduro', sub: 'In US custody, New York', op: 2.75, tot: 4.2}, {kop: 'Caracas', sub: 'January 3, 2026', op: 7.4, tot: 8.8}, {kop: 'New York', sub: 'Maduro is taken to court, January 5', op: 14.6, tot: 18.07}, {kop: 'Donald Trump', sub: 'January 3, 2026', op: 18.2, tot: 23.3}],
  regels: [{tekst: 'He denies the charges', op: 15.7, tot: 18.07, y: 1625}]}, 'snede');
export const ProefA2 = maak(a2 as unknown as Montage, {titel: [0, 2.35], duik: 2.05, dal: [3.15, 6.9], pinnen: [4.5, 4.8, 5.1], boog: [90, 91], plaatsen: [{kop: 'La Guaira', sub: 'January 3, 2026', op: 7, tot: 8.5}, {kop: 'Nicolás Maduro', sub: 'In US custody, New York', op: 8.6, tot: 10}], regels: []}, 'duik');
