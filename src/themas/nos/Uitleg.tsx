import {interpolate, useCurrentFrame} from 'remotion';
import type {Kopkaart} from '../../wissel.ts';
import {passend} from './Lagen.tsx';
import {beweging, kleuren, letter, raster, vorm, zone} from './tokens.ts';

/**
 * De twee schermlagen die alleen een explainer heeft: de centrale vraag aan het begin en het antwoord aan het eind. Zelfde letter, rood
 * vlak en witte panelen als de koppen van het nieuws, dus beide series horen zichtbaar bij elkaar.
 */
const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const basis: React.CSSProperties = {fontFamily: letter.familie, color: kleuren.tekst, letterSpacing: letter.spatie, position: 'absolute', left: raster.links, top: zone.boven + 16, whiteSpace: 'nowrap'};
const veeg = (f: number, van: number): React.CSSProperties => ({visibility: f < van ? 'hidden' : 'visible', clipPath: `inset(-40px ${100 - 104 * interpolate(f, [van, van + 9], [0, 1], {...vast, easing: beweging.in})}% -40px -40px)`});
const strook: React.CSSProperties = {display: 'inline-block', background: kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, lineHeight: 1};

/** `groot`: de vraag staat er vanaf het eerste frame, in de ruimte waar anders de serietitel staat. Zodra de camera duikt, krijgt ze panelen zodat ze leesbaar blijft. */
export const Vraag: React.FC<Kopkaart & {groot: boolean; vlucht: number}> = ({plek, kop, regels = [], van, tot, groot, vlucht}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const weg = interpolate(f, [tot - 7, tot], [0, 1], {...vast, easing: beweging.wissel});
  const maat = Math.min(...regels.map((r) => passend(r.tekst, groot ? 900 : 860, groot ? 150 : 122, 70)));
  const paneel = groot ? interpolate(f, [vlucht + 2, vlucht + 14], [0, 1], vast) : 1;
  const open = (i: number) => (groot ? {} : veeg(f, van + i * 3));
  return (
    <div data-meet={`kop|${kop}`} style={{...basis, opacity: 1 - weg, transform: `translate(${-30 * weg}px, ${groot ? interpolate(f, [0, 14], [26, 0], {...vast, easing: beweging.in}) : 0}px)`}}>
      <div style={{...strook, fontSize: 42, padding: '11px 22px 14px', ...open(0)}}>{plek}</div>
      {regels.map((r, i) => <div key={i} style={{display: 'table', position: 'relative', fontWeight: letter.kop + 50, fontSize: maat, lineHeight: 1, letterSpacing: '-0.035em', padding: `${i ? 2 : 8}px 24px 14px 18px`, marginLeft: -18 * (1 - paneel), ...open(i + 1)}}>
        <div style={{position: 'absolute', inset: 0, background: kleuren.wit, boxShadow: vorm.schaduw, opacity: paneel}} />
        <span style={{position: 'relative'}}>{i === regels.length - 1 ? <>{r.tekst.replace(/\?$/, '')}<span style={{color: kleuren.rood}}>?</span></> : r.tekst}</span>
      </div>)}
    </div>
  );
};

/** De vraag keert klein terug en het antwoord komt er regel voor regel onder, elk op zijn eigen woord. */
export const Antwoord: React.FC<Kopkaart> = ({kop, regels = [], van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const weg = interpolate(f, [tot - 7, tot], [0, 1], {...vast, easing: beweging.wissel});
  const maat = Math.min(...regels.map((r) => passend(r.tekst, 800, 92, 56)));
  return (
    <div data-meet={`kop|${kop}`} style={{...basis, opacity: 1 - weg, transform: `translateX(${-30 * weg}px)`}}>
      <div style={{...strook, fontSize: passend(kop, 840, 42, 30), padding: '11px 22px 14px', ...veeg(f, van)}}>{kop}</div>
      {regels.map((r, i) => <div key={i} style={{display: 'table', background: kleuren.wit, fontWeight: letter.kop + 50, fontSize: maat, lineHeight: 1, letterSpacing: '-0.03em', padding: '9px 28px 17px 18px', boxShadow: vorm.schaduw, ...veeg(f, r.van + (i ? 0 : 3))}}>{r.tekst}</div>)}
    </div>
  );
};
