import {useLayoutEffect, useMemo, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import type {Atlas} from '../kaart/atlas.ts';
import {pakPenseel, type Penseel} from '../kaart/penseel.ts';
import type {Lens} from '../kaart/projectie.ts';
import {BREED, HOOG} from '../maten.ts';
import type {Plan} from '../plan.ts';
import type {Stijl} from '../visuals/stijl.ts';
import {alleLabels, labelsVan, LETTER, STROOK, strookVan} from './labels.ts';
import {gezetteLabels, type Geoplan} from './plaatsing.ts';
import type {Bestanden} from './plan.ts';
import {kleurschaal, tekenGeo} from './teken.ts';

type Props = {scenes: Plan['scenes']; lens: Lens; atlas: Atlas; geo: Bestanden; stijl: Stijl};
export const heeftGeo = (scenes: {geo: unknown[]}[]) => scenes.some((s) => s.geo.length > 0);

/** Wat op de grond ligt: vlakken, lijnen, stromen en tekens. Eén doek voor alle effecten, onder de losse voorwerpen. */
export const GeoKaart: React.FC<Props & {penseel: Penseel; levend?: boolean}> = ({scenes, lens, atlas, geo, stijl, penseel, levend}) => {
  const f = useCurrentFrame();
  const doek = useRef<HTMLCanvasElement>(null);
  const rij = useMemo(() => scenes.flatMap((s) => s.geo), [scenes]);
  useLayoutEffect(() => {
    pakPenseel(penseel);
    const x = doek.current!.getContext('2d')!;
    x.clearRect(0, 0, BREED, HOOG);
    tekenGeo({x, lens, f, atlas, geo, stijl, levend}, rij);
  }, [f, lens, rij, atlas, geo, stijl, penseel, levend]);
  return <canvas ref={doek} width={BREED} height={HOOG} style={{position: 'absolute', inset: 0}} />;
};

/** De getallen en namen bij een effect, en de strook met titel, tijd, zekerheid en bron. */
export const GeoTekst: React.FC<Props & {/** Zolang de openingstitel er staat, wacht de strook. */ vrijVan: (f: number) => number; /** De vaste plekken van de getallen, als namen en getallen samen zijn geplaatst. */ geoplan?: Geoplan; /** Landnamen bij een lijn staan op hun land, vanaf versie 10 van het format. */ thuis?: boolean}> = ({scenes, lens, atlas, geo, stijl, vrijVan, geoplan, thuis}) => {
  const f = useCurrentFrame();
  const {letter, kleur} = stijl;
  const rij = useMemo(() => scenes.flatMap((s) => s.geo), [scenes]);
  const labels = geoplan ? gezetteLabels(rij.flatMap((t) => labelsVan(t, f, lens, atlas, geo, true, thuis)), geoplan, f) : alleLabels(rij, f, lens, atlas, geo, stijl.vak.strook, vrijVan(f)).reverse();
  const s = strookVan(rij, f, vrijVan(f));
  const tint = s?.klassen && kleurschaal(stijl, s.klassen.schaal, s.klassen.grenzen.length + 1);
  const tekst = {fontFamily: letter.familie, letterSpacing: `${letter.spatie * 0.7}em`};
  return (
    <>
      {labels.some((l) => l.lijn) && (
        <svg width={BREED} height={HOOG} style={{position: 'absolute', left: 0, top: 0}}>
          {labels.map((l) => l.lijn && <g key={l.id} opacity={l.dekking}><line x1={l.lijn[0]} y1={l.lijn[1]} x2={l.lijn[2]} y2={l.lijn[3]} stroke={kleur.tekst} strokeWidth={2.5} /><circle cx={l.lijn[0]} cy={l.lijn[1]} r={5} fill={kleur.tekst} /></g>)}
        </svg>
      )}
      {labels.map((l) => (
        <div key={l.id} data-meet={`getal|${l.boven ? `${l.boven} ` : ''}${l.tekst}`} style={{...tekst, position: 'absolute', left: l.x, top: l.y, transform: 'translate(-50%,-50%)', opacity: l.dekking, whiteSpace: 'nowrap', textAlign: 'center', lineHeight: 1.12,
          ...(l.vorm === 'kaart' ? {background: l.nadruk ? kleur.accent : kleur.vlak, color: l.nadruk ? kleur.opAccent : kleur.tekst, padding: '5px 13px 7px', borderRadius: stijl.radius, boxShadow: '0 3px 10px rgba(32,44,56,.2)'} : {color: '#FFFFFF', textShadow: '0 1px 4px rgba(40,8,8,.45)'})}}>
          {l.boven && <div style={{fontSize: LETTER.naam, fontWeight: letter.sterk}}>{l.boven}</div>}
          <div style={{fontSize: LETTER.waarde, fontWeight: letter.kop, fontVariantNumeric: 'tabular-nums'}}>{l.tekst}</div>
          {l.klein && <div style={{fontSize: LETTER.naam, fontWeight: letter.gewoon}}>{l.klein}</div>}
        </div>
      ))}
      {s && (
        <div data-meet={`strook|${s.titel}`} style={{...tekst, position: 'absolute', left: STROOK.links, top: stijl.vak.strook, maxWidth: STROOK.breed, opacity: s.dekking, background: kleur.vlak, color: kleur.tekst, padding: '11px 20px 13px 18px', borderLeft: `7px solid ${kleur.accent}`, boxShadow: '0 4px 14px rgba(32,44,56,.18)', boxSizing: 'border-box'}}>
          {s.tijd && <div style={{fontSize: LETTER.tijd, fontWeight: letter.kop, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums'}}>{s.tijd}</div>}
          {s.momenten && (
            <div style={{display: 'flex', gap: 7, margin: '5px 0 9px'}}>
              {s.momenten.namen.map((n, i) => <div key={n} style={{width: Math.min(70, 380 / s.momenten!.namen.length), height: 9, background: i <= s.momenten!.nu ? kleur.accent : kleur.baan}} />)}
            </div>
          )}
          <div style={{fontSize: LETTER.titel, fontWeight: letter.kop, lineHeight: 1.2}}>{s.titel}</div>
          {tint && s.klassen && (
            <div style={{margin: '8px 0 4px', width: 460}}>
              <div style={{display: 'flex', height: 20}}>{tint.map((k, i) => <div key={i} style={{flex: 1, background: k}} />)}{s.klassen.leeg && <div style={{width: 84, marginLeft: 12, background: 'repeating-linear-gradient(135deg,#AEB6BC 0 3px,#E4E6E8 3px 10px)'}} />}</div>
              <div style={{position: 'relative', height: 32, fontSize: 25, fontWeight: letter.sterk, marginRight: s.klassen.leeg ? 96 : 0}}>
                {s.klassen.grenzen.map((g, i) => <span key={g} style={{position: 'absolute', left: `${((i + 1) * 100) / tint.length}%`, transform: 'translateX(-50%)', top: 1}}>{g}</span>)}
                {s.klassen.leeg && <span style={{position: 'absolute', right: -96, width: 88, top: 1, whiteSpace: 'nowrap'}}>no data</span>}
              </div>
            </div>
          )}
          {s.regel && <div style={{fontSize: LETTER.regel, fontWeight: letter.sterk, lineHeight: 1.25, color: kleur.tekst}}>{s.regel}</div>}
          {s.bron && <div style={{fontSize: LETTER.regel, fontWeight: letter.gewoon, lineHeight: 1.25, color: kleur.tekst2}}>{s.bron}</div>}
        </div>
      )}
    </>
  );
};
