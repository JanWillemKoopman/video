import {AbsoluteFill} from 'remotion';
import * as THREE from 'three';
import {GEBOUWEN, VORMEN} from '../../kaart/verhaalsoorten.ts';
import {CONTAINERS, PALET, VARIANTEN, type Variant} from '../materials/palet.ts';
import {CATALOGUS} from '../catalog/index.ts';
import {letter, kleuren} from '../../themas/nos/tokens.ts';
import {maakModel, type Kijk, type ModelId} from '../drie.ts';
import {gewoneMaat, klasseVan, OMVANG, schaalVan} from '../../kaart/schaal.ts';
import {kaartmodel, maatVan, type KaartId} from '../kaart.ts';
import {Foto3d, Fototoneel} from './foto3d.tsx';
import {havenbouw, STAPPEN} from './haven.tsx';
import {T as HAVEN} from './havenplan.ts';
import {Kaartbeeldje} from './kaartbeeldje.tsx';
import {Kaartmoment} from './kaartobjecten.tsx';
import {kaartvlakken, WAT} from './niveaus.tsx';
import {VIJF} from './objecten.ts';
import {LUCHT} from './overzicht.tsx';
import {PAREN} from './voorna.tsx';

/** De ontwerpbladen A tot en met H. Alles erop is getekend door de componenten zelf, niets is bijgewerkt. */
const T: React.FC<{x: number; y: number; m?: number; d?: number; k?: string; b?: number; c?: boolean; children: React.ReactNode}> = ({x, y, m = 26, d = letter.sterk, k = kleuren.tekst, b, c, children}) => <div style={{position: 'absolute', left: x, top: y, width: b, fontFamily: letter.familie, fontSize: m, fontWeight: d, color: k, lineHeight: 1.28, letterSpacing: '-0.015em', textAlign: c ? 'center' : 'left', whiteSpace: b ? 'normal' : 'nowrap'}}>{children}</div>;
const Kop: React.FC<{blad: string; titel: string; sub: string}> = ({blad, titel, sub}) => <>
  <div style={{position: 'absolute', left: 60, top: 50, background: kleuren.rood, color: '#fff', fontFamily: letter.familie, fontWeight: letter.kop, fontSize: 30, lineHeight: 1, padding: '9px 16px 11px'}}>{`Sheet ${blad}`}</div>
  <T x={56} y={100} m={76} d={800}>{titel}</T><T x={60} y={204} m={30} d={letter.gewoon} k={kleuren.tekst2}>{sub}</T>
</>;
const Vak: React.FC<{x: number; y: number; w: number; h: number; children: React.ReactNode}> = ({x, y, w, h, children}) => <div style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden'}}>{children}</div>;
const Vel: React.FC<{children: React.ReactNode}> = ({children}) => <AbsoluteFill style={{background: kleuren.achtergrond}}>{children}</AbsoluteFill>;
const lucht = (id: ModelId) => (['passenger-aircraft', 'harbour-crane', 'container'].includes(id) ? LUCHT : undefined);
const klasse = (id: string) => (id === 'harbour-crane' || id === 'haven' ? 'groot' as const : 'middel' as const);
const stand = (id: ModelId) => (id === 'harbour-crane' ? {kar: 30, hijs: 24} : id === 'offshore-platform' ? {kraan: 25, boor: 0.4} : undefined) as never;

/** De vergroting waarbij een bestaand voorwerp zijn vak vult. */
const oudZoom = (v: keyof typeof OMVANG) => { const s = schaalVan(9)!, k = klasseVan(v, 1); return 205 / (gewoneMaat(v, 1, {klein: s[k], middel: s[k], groot: s[k]}) * 1080 * Math.hypot(...OMVANG[v]) * 0.9); };
export const BladA: React.FC = () => {
  const oud = [...VORMEN, ...GEBOUWEN], per = 8, w = 285, h = 214, naam = (id: string) => CATALOGUS.find((i) => i.id === id)!.naam;
  const lijst = (type: string) => CATALOGUS.filter((i) => i.type === type && i.waar === 'hier'), elders = CATALOGUS.filter((i) => i.waar !== 'hier');
  const kolom = (x: number, y: number, kop: string, rij: string[], b = 430) => <><T x={x} y={y} m={30} d={750}>{kop}</T>{rij.map((r, i) => <T key={r + i} x={x} y={y + 48 + i * 30} m={22} d={500} b={b}>{r}</T>)}</>;
  return <Vel><Kop blad="A" titel="Complete inventory" sub={`${CATALOGUS.length} entries in the catalogue. Drawn objects below, all other graphics by name`} />
    {oud.map((v, i) => { const x = 60 + (i % per) * w, y = 290 + Math.floor(i / per) * (h + 46), g = (GEBOUWEN as readonly string[]).includes(v); return <div key={v}><Vak x={x} y={y} w={w - 14} h={h}><Kaartbeeldje breed={w - 14} hoog={h} zoom={oudZoom(v)} oud={{vorm: v, koers: 115, klasse: g ? 'groot' : 'middel'}} dicht={1.5} dy={g ? 22 : 6} /></Vak><T x={x} y={y + h + 5} m={22}>{naam(v)}</T></div>; })}
    {VIJF.slice(0, 5).map((v, i) => { const x = 60 + i * 466; return <div key={v.id}><Vak x={x} y={1390} w={452} h={270}><Kaartbeeldje breed={452} hoog={270} zoom={klasse(v.id) === 'groot' ? 1.35 : v.id.includes('ship') || v.id === 'oil-tanker' ? 1.7 : 2} nieuw={{id: v.id, koers: 115, klasse: klasse(v.id)}} dicht={1.5} dy={v.id === 'offshore-platform' || v.id === 'harbour-crane' ? 30 : 0} /></Vak><T x={x} y={1666} m={24} d={750} k={kleuren.rood}>{v.naam}</T></div>; })}
    <div style={{position: 'absolute', left: 60, top: 1346}}><T x={0} y={-4} m={28} d={750}>The five reference objects, map version</T></div>
    {kolom(60, 1740, `Geographic effects, ${lijst('geo').length}`, lijst('geo').map((i) => `${i.id}  ${i.naam}`))}
    {kolom(500, 1740, `Visuals, ${lijst('visual').length}`, lijst('visual').slice(0, 19).map((i) => i.naam))}{kolom(780, 1740, '', lijst('visual').slice(19).map((i) => i.naam))}
    {kolom(1070, 1740, `Effects, ${lijst('effect').length}`, lijst('effect').map((i) => `${i.id}  ${i.naam}`))}{kolom(1450, 1740, `Compositions, ${lijst('composition').length}`, lijst('composition').map((i) => `${i.id}  ${i.naam}`))}
    {kolom(1850, 1740, `On the explainer branch, ${elders.length}`, elders.map((i) => i.naam))}
  </Vel>;
};
const HOEK: Record<ModelId, Kijk> = {'oil-tanker': {draai: 34, op: 24}, 'container-ship': {draai: 36, op: 24}, container: {draai: 35, op: 18}, 'passenger-aircraft': {draai: 36, op: 20, ruimte: 1.02}, 'offshore-platform': {draai: 50, op: 17}, 'harbour-crane': {draai: 52, op: 12}};
export const BladB: React.FC = () => <Vel><Kop blad="B" titel="Five reference objects" sub="Detailed versions, same light, materials and palette" />
  {VIJF.map((v, i) => { const boven = i < 2, w = boven ? 1134 : 750, h = boven ? 560 : 780, x = boven ? 60 + i * 1146 : 60 + (i - 2) * 765, y = boven ? 290 : 920; return <div key={v.id}><Vak x={x} y={y} w={w} h={h}><Foto3d id={v.id} breed={w} hoog={h} kijk={HOEK[v.id]} toestand={stand(v.id)} achtergrond={lucht(v.id)} /></Vak><T x={x + 24} y={y + 18} m={34} d={750}>{v.naam}</T><T x={x + 24} y={y + 62} m={24} d={500} k={kleuren.tekst2}>{v.maat}</T></div>; })}
</Vel>;
const driehoeken = new Map<string, {drie: number; stukken: number; stoffen: number}>();
/** Telt driehoeken, tekenopdrachten en materialen in het model zelf. */
export const telModel = (id: ModelId, opties?: object) => {
  const s = id + JSON.stringify(opties ?? {}); let u = driehoeken.get(s);
  if (!u) { const m = maakModel(id, opties as never), st = new Set<THREE.Material>(); u = {drie: 0, stukken: 0, stoffen: 0}; m.groep.traverse((o) => { if (o instanceof THREE.Mesh) { const g = o.geometry as THREE.BufferGeometry; u!.drie += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o instanceof THREE.InstancedMesh ? o.count : 1); u!.stukken++; for (const q of [o.material].flat()) st.add(q as THREE.Material); } }); u.stoffen = st.size; driehoeken.set(s, u); }
  return u;
};
const getal = (n: number) => Math.round(n).toLocaleString('en-US');
export const BladC: React.FC = () => <Vel><Kop blad="C" titel="Levels of detail" sub="Map version at real size in a 1080 pixel frame, enlarged, and the detailed version" />
  {['Real size', 'Enlarged', 'Detailed'].map((r, i) => <T key={r} x={60} y={[300, 580, 1010][i]} m={28} d={750}>{r}</T>)}
  {VIJF.map((v, i) => { const x = 60 + i * 458, w = 444, k = klasse(v.id), q = telModel(v.id); return <div key={v.id}>
    <Vak x={x} y={344} w={w} h={220}><Kaartbeeldje breed={w} hoog={220} nieuw={{id: v.id, koers: 122, klasse: k}} dy={k === 'groot' ? 20 : 8} kanteling={42} /></Vak>
    <Vak x={x} y={624} w={w} h={370}><Kaartbeeldje breed={w} hoog={370} zoom={k === 'groot' ? 1.55 : v.id === 'oil-tanker' || v.id === 'container-ship' ? 1.8 : 2.3} nieuw={{id: v.id, koers: 122, klasse: k}} dicht={1.5} dy={k === 'groot' ? 50 : v.id === 'offshore-platform' ? 50 : 8} kanteling={42} /></Vak>
    <Vak x={x} y={1054} w={w} h={470}><Foto3d id={v.id} breed={w} hoog={470} kijk={{draai: 32, op: 24, ruimte: 1.04}} toestand={stand(v.id)} achtergrond={lucht(v.id)} /></Vak>
    <T x={x} y={1540} m={28} d={750}>{v.naam}</T><T x={x} y={1580} m={21} d={500} b={w - 20}>{`Map: ${WAT[v.id].weg.toLowerCase()}`}</T><T x={x} y={1640} m={21} d={500} b={w - 20}>{`Detailed: ${WAT[v.id].erbij.toLowerCase()}`}</T>
    <T x={x} y={1700} m={21} d={650} k={kleuren.blauw} b={w - 20}>{`${kaartvlakken(v.id)} faces on the map, ${getal(q.drie)} triangles in 3D`}</T></div>; })}
</Vel>;
const DICHTBIJ: Record<KaartId, Kijk> = {'oil-tanker': {draai: 128, op: 14, naar: [-132, 24, 0], kader: 92}, 'container-ship': {draai: 40, op: 16, naar: [58, 34, 0], kader: 90}, 'passenger-aircraft': {draai: 44, op: 8, naar: [9.5, 3.2, 1.6], kader: 13}, 'offshore-platform': {draai: 52, op: 14, naar: [16, 34, 4], kader: 54}, 'harbour-crane': {draai: 52, op: 4, naar: [22, 38, 0], kader: 46}};
export const BladD: React.FC = () => { const w = 446, h = 316; return <Vel><Kop blad="D" titel="Perspectives" sub="Top, side, three-quarter, close-up and on the map" />
  {['Top', 'Side', 'Three-quarter', 'Close-up', 'On the map'].map((k, i) => <T key={k} x={60 + i * 460} y={284} m={26} d={750}>{k}</T>)}
  {VIJF.map((v, r) => { const y = 326 + r * (h + 52); return <div key={v.id}>{([{draai: 90, op: 89.5}, {draai: 90, op: 2}, {draai: 36, op: 24}, DICHTBIJ[v.id]] as Kijk[]).map((k, i) => <Vak key={i} x={60 + i * 460} y={y} w={w} h={h}><Foto3d id={v.id} breed={w} hoog={h} kijk={k} toestand={stand(v.id)} achtergrond={lucht(v.id)} /></Vak>)}
    <Vak x={60 + 4 * 460} y={y} w={w} h={h}><div style={{transform: 'translate(0, -232px) scale(.413)', transformOrigin: '0 0', width: 1080, height: 1920, position: 'relative'}}><Kaartmoment i={r} t={2.6} /></div></Vak>
    <T x={60} y={y + h + 4} m={24} d={750}>{v.naam}</T></div>; })}
</Vel>; };
export const BladE: React.FC = () => {
  const staal = (x: number, y: number, kleur: string, naam: string, w = 150) => <div key={naam + kleur}><div style={{position: 'absolute', left: x, top: y, width: w, height: 96, background: kleur, border: '1px solid #C7CDD2', boxSizing: 'border-box'}} /><T x={x} y={y + 100} m={20} d={650}>{naam}</T><T x={x} y={y + 124} m={18} d={500} k={kleuren.tekst2}>{kleur}</T></div>;
  const basis: [string, string][] = [['rood', 'Brand red'], ['wit', 'White'], ['lichtgrijs', 'Light grey'], ['staal', 'Steel'], ['blauw1', 'Blue grey 1'], ['blauw2', 'Blue grey 2'], ['blauw3', 'Blue grey 3'], ['blauw4', 'Blue grey 4'], ['glas', 'Glass'], ['oker', 'Ochre'], ['dek', 'Deck'], ['menie', 'Primer'], ['reddings', 'Lifeboat'], ['water', 'Water']];
  const proef: [string, ModelId, Kijk, object?][] = [['Paint, steel and glass', 'offshore-platform', {draai: 48, op: 12, naar: [24, 32, 6], kader: 34}], ['Deck, pipes and lifeboat', 'oil-tanker', {draai: 122, op: 20, naar: [-118, 20, 0], kader: 74}], ['Rubber, fan and soft shadow', 'passenger-aircraft', {draai: 36, op: 8, naar: [6, 2.2, 3], kader: 11}], ['Corrugated container', 'container', {draai: 32, op: 16}]];
  return <Vel><Kop blad="E" titel="Materials and colours" sub="House colours from the existing style, muted industrial tones, red only as an accent" />
    {basis.map(([k, n], i) => staal(60 + i * 164, 300, PALET[k as keyof typeof PALET], n))}
    <T x={60} y={480} m={30} d={750}>Container colours</T>{CONTAINERS.map((k, i) => staal(60 + i * 164, 528, k, `Container ${i + 1}`))}
    <T x={1420} y={480} m={30} d={750}>Map shadows: water, ground, air</T>{(['oil-tanker', 'harbour-crane', 'passenger-aircraft'] as const).map((id, i) => <Vak key={id} x={1420 + i * 310} y={528} w={296} h={200}><Kaartbeeldje breed={296} hoog={200} zoom={id === 'harbour-crane' ? 1.1 : id === 'oil-tanker' ? 1.3 : 1.8} nieuw={{id, koers: 120, klasse: klasse(id)}} dicht={2} water={id !== 'harbour-crane'} dy={id === 'harbour-crane' ? 16 : 0} /></Vak>)}
    <T x={60} y={770} m={30} d={750}>Materials in 3D</T>{proef.map(([n, id, k, o], i) => <div key={n}><Vak x={60 + i * 573} y={818} w={560} h={380}><Foto3d id={id} breed={560} hoog={380} kijk={k} opties={o as never} achtergrond={lucht(id)} /></Vak><T x={60 + i * 573} y={1204} m={22}>{n}</T></div>)}
    <T x={60} y={1262} m={30} d={750}>Variants: only the main colour changes</T>{(Object.keys(VARIANTEN) as Variant[]).map((v, i) => <div key={v}><Vak x={60 + i * 458} y={1310} w={446} h={260}><Foto3d id="container-ship" breed={446} hoog={260} kijk={{draai: 40, op: 20, ruimte: 1.02}} opties={{variant: v} as never} /></Vak><T x={60 + i * 458} y={1576} m={22}>{v}</T></div>)}
  </Vel>;
};
/** Lengte en breedte op een telefoon van 360 pixels breed, recht van boven gezien. */
const opTelefoon = (id: KaartId) => { const m = kaartmodel(id), k = maatVan(m, klasse(id)) * 360; return `${Math.round(k * m.omvang[0])} by ${Math.round(k * m.omvang[1])} px`; };
export const BladF: React.FC = () => <Vel><Kop blad="F" titel="Phone size" sub="Frames of 360 by 640 pixels. View this sheet at 100 percent to judge the real size" />
  {[0, 1, 2, 3, 4, 5].map((i) => <Vak key={i} x={60 + i * 380} y={300} w={360} h={640}><div style={{width: 1080, height: 1920, transform: 'scale(.33333)', transformOrigin: '0 0', position: 'relative'}}><Kaartmoment i={i} t={2.6} /></div></Vak>)}
  {VIJF.map((v, i) => <T key={v.id} x={60 + i * 380} y={954} m={23}>{`${v.naam}: ${opTelefoon(v.id)}`}</T>)}<T x={60 + 5 * 380} y={954} m={24}>Small and medium together</T>
  {VIJF.map((v, i) => <Vak key={v.id} x={60 + i * 380} y={1030} w={360} h={640}><div style={{width: 1080, height: 1920, transform: 'scale(.33333)', transformOrigin: '0 0', position: 'relative'}}><Foto3d id={v.id} breed={1080} hoog={1920} kijk={{...HOEK[v.id], ruimte: 1.04}} toestand={stand(v.id)} achtergrond={lucht(v.id)} /></div></Vak>)}
  <Vak x={60 + 5 * 380} y={1030} w={360} h={640}><div style={{width: 1080, height: 1920, transform: 'scale(.33333)', transformOrigin: '0 0', position: 'relative'}}><Fototoneel naam="haven" bouw={havenbouw} t={HAVEN.start + 5.6} breed={1080} hoog={1920} /></div></Vak>
  <T x={60} y={1684} m={24}>Detailed versions, full frame</T>
</Vel>;
export const BladG: React.FC = () => <Vel><Kop blad="G" titel="Before and after" sub="Existing map objects and their successors, same scale, angle and background. The platform had no predecessor" />
  {(['Before', 'After'] as const).map((r, j) => <T key={r} x={60} y={300 + j * 670} m={32} d={750} k={j ? kleuren.rood : undefined}>{r}</T>)}
  {PAREN.map((p, i) => [0, 1].map((j) => { const x = 60 + i * 573, y = 350 + j * 670, wat = j ? {nieuw: {id: p.nieuw, koers: 118, klasse: p.klasse}} : {oud: {vorm: p.oud, koers: 118, klasse: p.klasse}}; return <div key={p.naam + j}><Vak x={x} y={y} w={560} h={560}><Kaartbeeldje breed={560} hoog={560} zoom={p.klasse === 'groot' ? 1.6 : 2.45} {...wat} dicht={1.5} kanteling={42} dx={p.klasse === 'groot' ? 45 : 0} dy={p.klasse === 'groot' ? -50 : -72} /></Vak><div style={{position: 'absolute', left: x + 20, top: y + 340, width: 250, height: 200, outline: '3px solid #fff'}}><Kaartbeeldje breed={250} hoog={200} {...wat} kanteling={42} dx={p.klasse === 'groot' ? -12 : 0} dy={p.klasse === 'groot' ? 32 : 0} /></div><T x={x + 20} y={y + 306} m={20}>Real size</T><T x={x} y={y + 566} m={24} d={650}>{j ? p.naam : `Existing: ${p.oud}`}</T></div>; }))}
</Vel>;
export const BladH: React.FC = () => { const m: [number, string][] = [[1.2, 'Ship arrives, booms are up'], [5, 'Ship lies still'], ...[1.2, 3.2, 5.2, 8.6, 10.6].map((q, i): [number, string] => [HAVEN.start + q, `${i < 2 ? i + 1 : i < 3 ? 4 : i < 4 ? 5 : 6}. ${STAPPEN[i < 2 ? i : i < 3 ? 3 : i < 4 ? 4 : 5]}`]), [HAVEN.klaar + 1.4, 'Overview']]; return <Vel><Kop blad="H" titel="Harbour scene" sub="One ship, three cranes, one container. Every moment comes from the same scene" />
  {m.map(([t, n], i) => { const x = 60 + (i % 4) * 573, y = 300 + Math.floor(i / 4) * 1070; return <div key={n}><Vak x={x} y={y} w={560} h={996}><Fototoneel naam="haven" bouw={havenbouw} t={t} breed={560} hoog={996} /></Vak><T x={x} y={y + 1004} m={26}>{n}</T></div>; })}
</Vel>; };
/** Blad: [component, breedte, hoogte]. */
export const BLADEN: Record<string, [React.FC, number, number]> = {'blad-a-inventaris': [BladA, 2400, 2760], 'blad-b-objecten': [BladB, 2400, 1760], 'blad-c-detailniveaus': [BladC, 2400, 1790], 'blad-d-perspectieven': [BladD, 2400, 2200], 'blad-e-materialen': [BladE, 2400, 1650], 'blad-f-telefoon': [BladF, 2360, 1750], 'blad-g-voor-en-na': [BladG, 2400, 1650], 'blad-h-haven': [BladH, 2400, 2460]};
