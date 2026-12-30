import {fitText} from '@remotion/layout-utils';
import {interpolate, useCurrentFrame} from 'remotion';
import merk from '../../../config/merk.json';
import {VORM} from '../../lagen/Verhaal.tsx';
import type {Ondertitel} from '../../ondertitels.ts';
import type {Plan} from '../../plan.ts';
import {FPS} from '../../maten.ts';
import {beweging, kleuren, letter, maten, raster, vorm, zone} from './tokens.ts';

/** De schermlagen van het thema NOS: effen vlakken, zwarte letters, één rood accent en links één vaste lijn. */
const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const basis: React.CSSProperties = {fontFamily: letter.familie, color: kleuren.tekst, letterSpacing: letter.spatie};
const passend = (tekst: string, breed: number, max: number, min: number) => Math.max(min, Math.min(max, fitText({text: tekst, withinWidth: breed, fontFamily: letter.familie, fontWeight: letter.kop, letterSpacing: letter.spatie, validateFontIsLoaded: false}).fontSize));
/** Komt snel en strak op en is weg op het afgesproken frame. */
const inUit = (f: number, van: number, tot: number, duur: number = beweging.venster) => {
  const p = interpolate(f, [van, van + duur], [0, 1], {...vast, easing: beweging.in});
  const weg = interpolate(f, [tot - beweging.uit, tot], [0, 1], {...vast, easing: beweging.wissel});
  return {op: Math.min(1, p * 1.6) * (1 - weg), y: (1 - p) * beweging.weg - weg * 10, schaal: 0.975 + 0.025 * p};
};

/** Eén regel als losse laag vlak onder de visual, ook als er alleen kaart is. Wat nog komt is grijs, een kernwoord is rood. */
export const Ondertitels: React.FC<{blokken: Ondertitel[]; accent: Set<number>; van: number; tot: number}> = ({blokken, accent, van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const nu = blokken.find((o) => f >= Math.round(o.begin * FPS) - 2 && f < Math.round(o.eind * FPS) - 2);
  if (!nu) return null;
  const woorden = nu.regels.flat();
  return (
    <div style={{...basis, position: 'absolute', left: raster.links, width: raster.breed, top: raster.ondertitel, height: 86, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: kleuren.wit, height: 86, padding: '0 26px', display: 'flex', alignItems: 'center', fontWeight: letter.kop, fontSize: maten.ondertitel, whiteSpace: 'pre', boxShadow: '0 2px 12px rgba(32,44,56,.16)'}}>
        {woorden.map((w, i) => {
          const begin = Math.round(w.begin * FPS);
          return <span key={i} style={{color: f < begin - 1 ? '#9AA3AB' : accent.has(begin) ? kleuren.rood : kleuren.tekst}}>{i ? ' ' : ''}{w.woord}</span>;
        })}
      </div>
    </div>
  );
};

const AFKORTING = /^(EU|US|USA|UK|UN|NATO|NAVO|VN|VS|AI|WHO|FBI|CIA|ICC|G7|G20|TV|KNMI|NS)$/;
/** Een kop in alleen hoofdletters leest rustiger in gewone schrijfwijze. De woorden zelf veranderen niet. */
export const gewoon = (s: string) => (s === s.toUpperCase() && /\p{L}{5}/u.test(s) ? s.split(' ').map((w) => (AFKORTING.test(w) ? w : w[0] + w.slice(1).toLowerCase())).join(' ') : s);
export const Begin: React.FC<{bovenregel: string; kop: string; klok: boolean; tot: number}> = ({bovenregel, kop, klok, tot}) => {
  const f = useCurrentFrame();
  if (f >= tot) return null;
  const weg = interpolate(f, [tot - 7, tot], [0, 1], {...vast, easing: beweging.wissel});
  const tekst = gewoon(kop);
  // Een kop die ook op de kleinste maat niet op één regel past, krijgt twee regels van ongeveer dezelfde lengte.
  const heel = fitText({text: tekst, withinWidth: 820, fontFamily: letter.familie, fontWeight: letter.kop, letterSpacing: letter.spatie, validateFontIsLoaded: false}).fontSize;
  const woorden = tekst.split(' ');
  const knip = woorden.map((_, i) => Math.abs(woorden.slice(0, i).join(' ').length - tekst.length / 2)).reduce((beste, d, i, rij) => (i && (!beste || d < rij[beste]) ? i : beste), 0);
  const regels = heel < maten.kopMin && knip ? [woorden.slice(0, knip).join(' '), woorden.slice(knip).join(' ')] : [tekst];
  const maat = Math.min(...regels.map((t) => passend(t, 820, maten.kop, maten.kopMin)));
  const min = Math.round(24 * 60 * (1 - Math.min(1, f / Math.max(1, tot - 8))));
  return (
    <div style={{...basis, position: 'absolute', left: raster.links, top: zone.boven + 16, whiteSpace: 'nowrap', opacity: 1 - weg, transform: `translateX(${-30 * weg}px)`}}>
      <div style={{display: 'inline-block', background: kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, fontSize: 50, lineHeight: 1, padding: '11px 24px 15px'}}>{bovenregel}</div>
      <div />
      {regels.map((regel, i) => <div key={i} style={{display: 'table', background: kleuren.wit, fontWeight: letter.kop + 50, fontSize: maat, lineHeight: 1, letterSpacing: '-0.03em', padding: '6px 26px 20px 20px', boxShadow: vorm.schaduw}}>{regel}</div>)}
      {klok && <><div /><div style={{display: 'inline-block', background: kleuren.donker, color: kleuren.wit, fontWeight: letter.kop, fontSize: 76, lineHeight: 1, padding: '10px 24px 14px', fontVariantNumeric: 'tabular-nums'}}>{`${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`}</div></>}
    </div>
  );
};

/** Pictogram in een witte cirkel, rood, zonder rand. */
export const Teken: React.FC<Plan['tekens'][number]> = ({teken, verbod, tekst, van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const {op, y, schaal} = inUit(f, van, tot, beweging.klein + 2);
  const streep = interpolate(f, [van + 6, van + 14], [0, 1], {...vast, easing: beweging.in});
  return (
    <svg viewBox="0 0 100 100" width={160} height={160} style={{position: 'absolute', left: raster.links, top: zone.boven + 16, opacity: op, transform: `translateY(${y}px) scale(${schaal})`, color: kleuren.rood, fill: 'currentColor', filter: 'drop-shadow(0 5px 12px rgba(32,44,56,.2))'}}>
      <circle cx="50" cy="50" r="48" fill="#fff" />
      <g transform="translate(9 9) scale(.82)">{VORM[teken]}</g>
      {teken === 'kalender' && tekst && <text x="50" y="64" textAnchor="middle" fontSize={tekst.length > 3 ? 15 : 18} fontWeight="800" fontFamily={letter.familie}>{tekst}</text>}
      {verbod && <><path d={`M19 19L${19 + 62 * streep} ${19 + 62 * streep}`} stroke="#fff" strokeWidth="13" /><path d={`M19 19L${19 + 62 * streep} ${19 + 62 * streep}`} stroke={kleuren.tekst} strokeWidth="6" /></>}
    </svg>
  );
};

/** Het volgscherm: de lichte bol, een zwarte kop en één rode knop die wordt ingedrukt. */
export const Slot: React.FC<{van: number; volgnaam?: string}> = ({van, volgnaam}) => {
  const f = useCurrentFrame();
  if (f < van) return null;
  const regel = (i: number) => interpolate(f, [van + 4 + i * 4, van + 13 + i * 4], [0, 1], {...vast, easing: beweging.in});
  const naam = volgnaam || merk.naam || 'for more';
  const druk = van + 32;
  const gevolgd = f >= druk;
  const hand = interpolate(f, [van + 14, druk - 2], [1, 0], {...vast, easing: beweging.wissel});
  const knop = interpolate(f, [van + 8, van + 18], [0, 1], {...vast, easing: beweging.in});
  return (
    <>
      <div style={{...basis, position: 'absolute', left: raster.links, top: zone.boven + 20, fontWeight: letter.kop + 50, letterSpacing: '-0.035em', lineHeight: 0.98, whiteSpace: 'nowrap'}}>
        {['Follow', naam].map((t, i) => <div key={i} style={{overflow: 'hidden', paddingBottom: 14, marginBottom: -8}}><div style={{fontSize: i ? passend(naam, 860, 160, 60) : 160, transform: `translateY(${110 * (1 - regel(i))}%)`}}>{t}{i === 1 && <span style={{color: kleuren.rood}}>.</span>}</div></div>)}
      </div>
      <div style={{...basis, position: 'absolute', left: raster.links, top: 1420, minWidth: 420, textAlign: 'center', boxSizing: 'border-box', padding: '20px 48px 26px', borderRadius: vorm.radius, background: gevolgd ? kleuren.tekst : kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, fontSize: 60, lineHeight: 1.1, opacity: knop, transform: `translateY(${24 * (1 - knop)}px) scale(${1 - 0.05 * Math.exp(-(((f - druk) / 3) ** 2))})`}}>{gevolgd ? '✓ Following' : 'Follow'}</div>
      <svg viewBox="0 0 24 24" width={100} height={100} style={{position: 'absolute', left: 440 + 110 * hand, top: 1500 + 150 * hand, opacity: knop, filter: 'drop-shadow(0 3px 6px rgba(32,44,56,.35))'}}>
        <path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l5.6 1.1c1.4.3 2.4 1.5 2.4 2.9 0 3.6-1.6 8-5.5 8H12c-1.6 0-2.8-.7-3.7-2L4.6 14.7c-.9-1.3.8-2.9 2.1-1.9L9 14.6z" fill="#fff" stroke={kleuren.tekst} strokeWidth="1.2" />
      </svg>
    </>
  );
};

/** Alleen tijdens het ontwerpen: de randen waar de apps hun eigen knoppen en tekst zetten. */
export const Zones: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, border: '0 solid rgba(227,6,19,.22)', borderTopWidth: zone.boven, borderBottomWidth: zone.onder, borderLeftWidth: zone.links, borderRightWidth: zone.rechts, boxSizing: 'border-box'}} />
);
