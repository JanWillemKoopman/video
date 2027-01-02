import {useMemo} from 'react';
import {Sequence} from 'remotion';
import type {Plek} from '../../geo/rekenen.ts';
import {projecteer, bol, maakLens} from '../../kaart/projectie.ts';
import {maakRoute, maatVan, opRoute, kaartmodel, type Kaartobject} from '../kaart.ts';
import {klem, loop, meng} from '../shared/b3/gereedschap.ts';
import {overslag, OVERSLAG_DUUR} from '../animations/overslag.ts';
import {Noot, Titel, in_, useT} from './huis.tsx';
import {Kaartbeeld} from './kaart-basis.tsx';

/**
 * Demonstratie B. De voorwerpen op de bestaande wereldkaart, op de goedgekeurde maten van MVP 6.2. De routes zijn schematisch en
 * horen niet bij een echte reis.
 */
type Stand = {lon: number; lat: number; breedte: number; kanteling: number; hoogte: number; draaiing: number};
const reis = (a: Stand, b: Stand, u: number): Stand => ({lon: meng(a.lon, b.lon, u), lat: meng(a.lat, b.lat, u), breedte: Math.exp(meng(Math.log(a.breedte), Math.log(b.breedte), u)), kanteling: meng(a.kanteling, b.kanteling, u), hoogte: meng(a.hoogte, b.hoogte, u), draaiing: 0});
export const ROUTES: Record<'golf' | 'maas' | 'atlantisch' | 'noordzee', Plek[]> = {
  golf: [[51.2, 27.4], [53.6, 26.2], [55.3, 26.05], [56.35, 26.62], [56.85, 26.1], [57.6, 25.2], [59.6, 24.2]],
  maas: [[1.9, 52.35], [2.7, 52.18], [3.35, 52.06], [3.86, 52.0]],
  atlantisch: [[4.76, 52.31], [-8, 56.2], [-28, 57.2], [-50, 51.5], [-73.78, 40.64]],
  noordzee: [[-0.6, 54.9], [1.2, 55.3], [3.2, 55.0], [4.6, 54.4]],
};
/** Schepen op een route, met de lengte van het schip voor koers en kielzog. */
const opWeg = (id: 'oil-tanker' | 'container-ship' | 'passenger-aircraft', route: Plek[], u: number, breedte: number, rest: Partial<Kaartobject> = {}): Kaartobject => { const klasse = rest.klasse ?? 'middel', {plaats, koers, helling, spoor} = opRoute(maakRoute(route), u, maatVan(kaartmodel(id), klasse) * breedte); return {id, plaats, koers, ...(id === 'passenger-aircraft' ? {helling} : {spoor}), ...rest} as Kaartobject; };
/** De route zelf, als rustige lijn met een lichter deel dat nog moet komen. */
const Route: React.FC<{stand: Stand; route: Plek[]; u: number}> = ({stand, route, u}) => {
  const lens = maakLens(stand), l = maakRoute(route), n = 120, p = Array.from({length: n + 1}, (_, i) => projecteer(lens, bol(...opRoute(l, i / n, 1).plaats)));
  const pad = (van: number, tot: number) => p.slice(Math.round(van * n), Math.round(tot * n) + 1).filter((q) => q).map((q, i) => `${i ? 'L' : 'M'}${q![0].toFixed(1)} ${q![1].toFixed(1)}`).join('');
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}><path d={pad(0, 1)} fill="none" stroke="#fff" strokeOpacity={0.9} strokeWidth={5} strokeDasharray="3 15" strokeLinecap="round" />{u > 0.01 && <path d={pad(0, u)} fill="none" stroke="#245673" strokeWidth={6} strokeLinecap="round" strokeOpacity={0.9} />}</svg>;
};
const Scene: React.FC<{nr: number; duur: number; naam: string; sub: string; van: Stand; naar: Stand; route?: Plek[]; voorwerpen: (t: number, u: number, stand: Stand) => Kaartobject[]; u?: (t: number) => number}> = ({nr, duur, naam, sub, van, naar, route, voorwerpen, u: gang = (t) => meng(0.08, 0.86, t / duur)}) => {
  const t = useT(), stand = reis(van, naar, loop(t, 0, duur, (x) => x * x * (3 - 2 * x))), u = gang(t), o = voorwerpen(t, u, stand);
  return <Kaartbeeld stand={stand} objecten={o} onder={route && <Route stand={stand} route={route} u={u} />}>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 560, background: 'linear-gradient(#F7F8F9 55%, #F7F8F900)'}} />
    <Titel label={`Map objects, ${nr} of 6`} naam={naam} sub={sub} maat={92} />
    <Noot tekst="Schematic routes, illustration only" />
  </Kaartbeeld>;
};
const DUUR = [4.2, 4.6, 4.2, 3.6, 4.6, 5];
export const B_DUUR = DUUR.reduce((a, b) => a + b, 0);
const st = (lon: number, lat: number, breedte: number, kanteling = 32): Stand => ({lon, lat, breedte, kanteling, hoogte: 0.5, draaiing: 0});
/** De kade staat op de Tweede Maasvlakte en wijst naar het water. */
const KADE: Plek = [4.005, 51.965];
export const SCENES = [
  {naam: 'Oil tanker', sub: 'Follows a route and turns smoothly', van: st(55.6, 25.9, 1500), naar: st(56.2, 25.8, 1000), route: ROUTES.golf, voorwerpen: (_: number, u: number, s: Stand) => [opWeg('oil-tanker', ROUTES.golf, u, s.breedte)]},
  {naam: 'Container ship', sub: 'Approaches a harbour', van: st(2.9, 52.05, 420), naar: st(3.35, 52.0, 210), route: ROUTES.maas, voorwerpen: (t: number, u: number, s: Stand): Kaartobject[] => [opWeg('container-ship', ROUTES.maas, u, s.breedte), {id: 'harbour-crane', plaats: KADE, koers: 292, klasse: 'klein', opties: {slag: 0.5 + 0.4 * Math.sin(t), last: false}}], u: (t: number) => 0.1 + 0.62 * (1 - (1 - klem(t / 4.6)) ** 1.7)},
  {naam: 'Passenger aircraft', sub: 'Banks in a turn, shadow on the ground', van: st(-22, 47, 7600, 24), naar: st(-36, 46, 7000, 24), route: ROUTES.atlantisch, voorwerpen: (_: number, u: number, s: Stand) => [opWeg('passenger-aircraft', ROUTES.atlantisch, u, s.breedte)]},
  {naam: 'Offshore platform', sub: 'Stands at sea, readable when small', van: st(2.6, 55.6, 1300), naar: st(2.7, 55.9, 640), voorwerpen: (t: number): Kaartobject[] => [{id: 'offshore-platform', plaats: [2.2, 56.4], koers: 118, klasse: 'middel', zicht: in_(t, 0.3)}, {id: 'offshore-platform', plaats: [3.6, 55.5], koers: 60, klasse: 'klein', zicht: in_(t, 0.7)}]},
  {naam: 'Harbour crane', sub: 'Unloads on the quay', van: st(3.9, 51.98, 74, 38), naar: st(3.95, 51.975, 46, 38), voorwerpen: (t: number): Kaartobject[] => { const q = overslag(t * (OVERSLAG_DUUR / 4.6), {van: [46, 20], naar: [-12, 0]}); return [{id: 'harbour-crane', plaats: KADE, koers: 292, klasse: 'groot', opties: {slag: klem((q.kraan.kar + 20) / 76), hijs: klem((43 - q.kraan.hijs) / 41), last: !q.los}}]; }},
  {naam: 'All together', sub: 'Five types, one scale', van: st(1.9, 54.0, 1150), naar: st(1.9, 54.1, 980), voorwerpen: (_: number, u: number, s: Stand): Kaartobject[] => [
    {id: 'harbour-crane', plaats: [4.1, 51.98], koers: 300, klasse: 'klein', opties: {last: false}}, {id: 'offshore-platform', plaats: [1.6, 57.3], koers: 118, klasse: 'klein'}, {id: 'offshore-platform', plaats: [3.6, 56.6], koers: 70, klasse: 'klein'},
    opWeg('oil-tanker', ROUTES.noordzee, u, s.breedte), opWeg('container-ship', [[3.4, 54.2], [2.9, 53.4], [3.1, 52.7], [3.6, 52.25]], u * 0.9, s.breedte, {klasse: 'klein'}),
    opWeg('container-ship', [[1.9, 51.4], [2.4, 52.2], [2.2, 53.4], [1.2, 54.3]], u, s.breedte, {klasse: 'klein', opties: {vulling: 0.35, zaad: 4}}), opWeg('passenger-aircraft', [[5.9, 52.6], [5.4, 54.2], [5.9, 56.0], [7.4, 57.8]], u, s.breedte)]},
] as const;
export const Kaartobjecten: React.FC = () => { const op = useMemo(() => DUUR.map((_, i) => DUUR.slice(0, i).reduce((a, b) => a + b, 0)), []); return <>{SCENES.map((s, i) => <Sequence key={s.naam} from={Math.round(op[i] * 30)} durationInFrames={Math.round(DUUR[i] * 30)}><Scene {...(s as unknown as Parameters<typeof Scene>[0])} nr={i + 1} duur={DUUR[i]} /></Sequence>)}</>; };
