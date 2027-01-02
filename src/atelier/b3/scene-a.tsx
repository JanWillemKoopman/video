import {AbsoluteFill, Img, staticFile} from 'remotion';
import type {Tijdlijn} from '../../aflevering.ts';
import {Ondertitels} from '../../themas/nos/Lagen.tsx';
import {kleuren, letter, vorm} from '../../themas/nos/tokens.ts';
import {CONCEPT} from '../kwaliteit.ts';
import {opScherm, opTijd} from '../camera.ts';
import {Drie} from '../drie.tsx';
import {loop, uit3} from '../gereedschap.ts';
import montage from '../inhoud/b3-a.json' with {type: 'json'};
import opname from '../inhoud/stem-b3-a-tijdlijn.json' with {type: 'json'};
import {ondertiteling, type Clip, type Montage} from '../plan.ts';
import {CARACAS, NEWYORK} from '../proefa-plan.ts';
import {Beeldvullend, Plaats, useT} from '../tekst.tsx';
import {aarde, aardePunt} from './aarde.ts';
import {B3} from './licht.ts';
import {BOOG, PLEKKEN, STAD, STADMIDDEN, T, VRAAG} from './scene-a-plan.ts';
import {stad, topVan} from './stad.ts';
import {Noot, Vraagkop, Wijs} from './tekst.tsx';

const M = montage as unknown as Montage; const O = ondertiteling(M, opname as unknown as Tijdlijn); const clip = (id: string) => M.beelden.find((k) => k.id === id)!;
const vraag = aarde(VRAAG), caracas = stad(STAD), boog = aarde(BOOG);
/** Een vast venster op licht papier, voor een bron die te klein is om het hele scherm te vullen. `uit` is de uitsnede in beeldpunten van de bron. */
export const Venster: React.FC<{clip: Clip; bron: [number, number]; uit: [number, number, number, number]; x?: number; y: number; breed: number}> = ({clip: k, bron, uit: [ux, uy, ub, uh], x = (1080 - 0) / 2, y, breed}) => {
  const t = useT(); if (t < k.op - 1e-6 || t >= k.tot - 1e-6) return null; const s = breed / ub; const u = loop(t, k.op, k.op + 0.4, uit3); const n = Math.round((t - k.op) * 30) + 1;
  return <div style={{position: 'absolute', left: x - breed / 2, top: y, width: breed, height: uh * s, overflow: 'hidden', background: '#111', boxShadow: vorm.schaduw, opacity: Math.min(1, u * 2), transform: `translateY(${(1 - u) * 60}px)`}}>
    <Img src={staticFile(`beeld/atelier/prive/${k.id}/${String(n).padStart(4, '0')}.jpg`)} style={{position: 'absolute', left: -ux * s, top: -uy * s, width: bron[0] * s, height: bron[1] * s}} />
    <div style={{position: 'absolute', right: 16, top: 14, textAlign: 'right', fontFamily: letter.familie, fontSize: 24, color: '#fff', fontWeight: letter.sterk}}>{CONCEPT && <><span style={{background: '#F2A93B', color: '#181A1D', padding: '3px 10px 5px', fontWeight: letter.kop}}>CONCEPT</span><br /></>}<span style={{display: 'inline-block', marginTop: 8, background: 'rgba(24,26,29,.55)', padding: '3px 8px 4px'}}>{k.bron}</span></div>
  </div>;
};
export const SceneA: React.FC = () => {
  const t = useT(); const inStad = t >= T.stad - 0.05 && t < T.carlota; const inBoog = t >= T.boog && t < T.newyork + 0.35; const ny = aardePunt(BOOG, t, NEWYORK, 0.005), ca = aardePunt(BOOG, t, CARACAS, 0.005), c1 = aardePunt(VRAAG, t, CARACAS, 0.005); const hel = clip('b3a-heliport');
  return <AbsoluteFill style={{background: B3.studio}}>
    {t >= T.vraag && t < T.stad + 0.25 && <Drie key="vraag" bouw={vraag} t={t} />}
    {inStad && <AbsoluteFill style={{opacity: loop(t, T.stad - 0.05, T.stad + 0.2)}}><Drie key="stad" bouw={caracas} t={t} /></AbsoluteFill>}
    {inBoog && <Drie key="boog" bouw={boog} t={t} />}
    {M.beelden.filter((k) => !['b3a-heliport', 'b3a-trump'].includes(k.id)).map((k) => <Beeldvullend key={k.id} clip={k} />)}
    <AbsoluteFill style={{clipPath: `circle(${2250 * loop(t, hel.op, hel.op + 0.55, (x) => x * x)}px at ${ny.x}px ${ny.y}px)`}}><Beeldvullend clip={hel} /></AbsoluteFill>
    <Plaats kop="Venezuela" sub="January 3, 2026" op={0.1} tot={2.55} /><Plaats kop="Nicolás Maduro" sub="In US custody, New York, January 5" op={2.6} tot={T.vraag} y={1290} />
    <Vraagkop regels={['Why did the', 'US attack', 'Venezuela?']} op={T.vraag} tot={T.duik + 0.25} />
    <Wijs naam="Caracas" sub="Capital of Venezuela" x={c1.x} y={c1.y} dy={-130} op={T.duik + 0.95} tot={T.stad - 0.35} maat={50} />
    {inStad && PLEKKEN.map((p, i) => { const q = opScherm(opTijd(STAD.camera, t), topVan(STADMIDDEN, {...p, op: 0}, p.grond)); return <Wijs key={p.naam} naam={p.naam} sub={p.soort} x={q.x} y={q.y} dx={0} dy={-0.01} op={T.plekken[i] + 0.15} tot={T.carlota} maat={42} />; })}
    <Noot tekst="Reconstruction, heights exaggerated. © OpenStreetMap" op={T.stad + 1} tot={T.carlota} />
    <Plaats kop="Confirmed targets" sub="Three of the sites hit, January 3, 2026" op={T.plekken[0] - 0.1} tot={T.carlota} />
    <Plaats kop="Caracas" sub="January 3, 2026" op={T.carlota} tot={T.boog} />
    <Wijs naam="Caracas" x={ca.x} y={ca.y} dx={-110} dy={-70} op={T.boog + 0.1} tot={T.boog + 1.25} maat={46} /><Wijs naam="New York" sub="about 3,400 km away" x={ny.x} y={ny.y} dx={90} dy={-120} op={T.boog + 1.1} tot={T.newyork} maat={50} />
    <Noot tekst="Schematic link, not the actual route or aircraft" op={T.boog + 0.4} tot={T.newyork} />
    <Plaats kop="New York" sub="Maduro is taken to court, January 5" op={hel.op + 0.5} tot={T.trump} y={150} /><Noot tekst="He denies the charges" op={17.9} tot={T.trump} />
    {t >= T.trump && <><Vraagkop serie="Same day, Mar-a-Lago" regels={['Trump talks', 'about oil']} maat={140} op={T.trump + 0.05} tot={99} /><Venster clip={clip('b3a-trump')} bron={[1920, 1080]} uit={[490, 0, 1060, 868]} y={596} breed={952} /><div style={{position: 'absolute', left: 64, top: 1390, fontFamily: letter.familie, fontSize: 30, color: kleuren.tekst2, fontWeight: letter.sterk}}>Donald Trump, US president. January 3, 2026</div></>}
    <Ondertitels blokken={O.blokken} accent={O.accent} van={0} tot={Math.round(M.duur * 30)} />
  </AbsoluteFill>;
};
