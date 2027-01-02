import {fitText} from '@remotion/layout-utils';
import {interpolate, useCurrentFrame} from 'remotion';
import merk from '../../../config/merk.json';
import {VORM} from '../../lagen/Verhaal.tsx';
import type {Ondertitel} from '../../ondertitels.ts';
import type {Plan} from '../../plan.ts';
import {DRUK} from '../../format.ts';
import {FPS} from '../../maten.ts';
import {bol, projecteer, type Lens} from '../../kaart/projectie.ts';
import {beweging, kleuren, letter, maten, raster, vorm, zone} from './tokens.ts';

/** De schermlagen van het thema NOS: effen vlakken, zwarte letters, één rood accent en links één vaste lijn. */
const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const basis: React.CSSProperties = {fontFamily: letter.familie, color: kleuren.tekst, letterSpacing: letter.spatie};
export const passend = (tekst: string, breed: number, max: number, min: number) => Math.max(min, Math.min(max, fitText({text: tekst, withinWidth: breed, fontFamily: letter.familie, fontWeight: letter.kop, letterSpacing: letter.spatie, validateFontIsLoaded: false}).fontSize));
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
  const {zelf} = nu;
  return (
    <div style={{...basis, position: 'absolute', left: raster.links, width: raster.breed, top: raster.ondertitel, height: 86, display: 'flex', justifyContent: 'center'}}>
      {/* Wie zelf aan het woord is, krijgt een donker vlak met aanhalingstekens. Zo is ook zonder geluid duidelijk dat de nieuwslezer zwijgt. */}
      {zelf && <div style={{position: 'absolute', top: -34, background: kleuren.rood, color: kleuren.wit, height: 38, padding: '0 16px', display: 'flex', alignItems: 'center', fontWeight: letter.sterk, fontSize: 28, whiteSpace: 'nowrap', zIndex: 1}}>{zelf.taal ? `Translated from ${zelf.taal}` : 'Original voice'}</div>}
      <div data-meet="ondertitel|ondertitel" style={{background: zelf ? kleuren.donker : kleuren.wit, height: 86, padding: '0 26px', display: 'flex', alignItems: 'center', fontWeight: letter.kop, fontSize: maten.ondertitel, whiteSpace: 'pre', boxShadow: '0 2px 12px rgba(32,44,56,.16)'}}>
        {zelf?.eerste && <span style={{color: kleuren.wit}}>“</span>}
        {woorden.map((w, i) => {
          const begin = Math.round(w.begin * FPS);
          return <span key={i} style={{color: zelf ? (f < begin - 1 ? '#A9B2BA' : kleuren.wit) : f < begin - 1 ? '#9AA3AB' : accent.has(begin) ? kleuren.rood : kleuren.tekst}}>{i ? ' ' : ''}{w.woord}</span>;
        })}
        {zelf?.laatste && <span style={{color: kleuren.wit}}>”</span>}
      </div>
    </div>
  );
};

const AFKORTING = /^(EU|US|USA|UK|UN|NATO|NAVO|VN|VS|AI|WHO|FBI|CIA|ICC|G7|G20|TV|KNMI|NS)$/;
/** Een kop in alleen hoofdletters leest rustiger in gewone schrijfwijze. De woorden zelf veranderen niet. */
export const gewoon = (s: string) => (s === s.toUpperCase() && /\p{L}{5}/u.test(s) ? s.split(' ').map((w) => (AFKORTING.test(w) ? w : w[0] + w.slice(1).toLowerCase())).join(' ') : s);
type Voortgang = {nummer: number; aantal: number};
/** De kop van een bericht: rood vlak met de plek, wit vlak met het nieuws. Bij een wissel vegen de vlakken vanaf links open en staat erboven welk bericht dit is. */
export const Begin: React.FC<{bovenregel: string; kop: string; klok: boolean; van?: number; tot: number; voortgang?: Voortgang}> = ({bovenregel, kop, klok, van = -100, tot, voortgang}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const open = (i: number) => (voortgang ? {clipPath: `inset(-40px ${100 - 104 * interpolate(f, [van + i * 3, van + i * 3 + 9], [0, 1], {...vast, easing: beweging.in})}% -40px -40px)`} : {});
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
    <div data-meet={`kop|${kop}`} style={{...basis, position: 'absolute', left: raster.links, top: zone.boven + 16, whiteSpace: 'nowrap', opacity: 1 - weg, transform: `translateX(${-30 * weg}px)`}}>
      {voortgang && <div style={{display: 'flex', gap: 8, marginBottom: 14}}>
        {Array.from({length: voortgang.aantal}, (_, i) => <div key={i} style={{width: 84, height: 12, background: kleuren.lijn, boxShadow: '0 1px 5px rgba(32,44,56,.3)'}}>
          <div style={{height: 12, background: kleuren.rood, width: `${100 * (i < voortgang.nummer - 1 ? 1 : i > voortgang.nummer - 1 ? 0 : interpolate(f, [van + 4, van + 18], [0, 1], {...vast, easing: beweging.wissel}))}%`}} />
        </div>)}
      </div>}
      <div style={{display: 'inline-block', background: kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, fontSize: 50, lineHeight: 1, padding: '11px 24px 15px', ...open(0)}}>{bovenregel}</div>
      <div />
      {regels.map((regel, i) => <div key={i} style={{display: 'table', background: kleuren.wit, fontWeight: letter.kop + 50, fontSize: maat, lineHeight: 1, letterSpacing: '-0.03em', padding: '6px 26px 20px 20px', boxShadow: vorm.schaduw, ...open(i + 1)}}>{regel}</div>)}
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

/**
 * De serietitel van de intro en de outro. Hij staat achter de aardbol, net als in de eerste aflevering van de serie: bij de duik
 * schuift de horizon ervoor en aan het eind komt hij er weer achter vandaan. Deze laag hoort daarom onder de kaart.
 */
export const Serietitel: React.FC<{naam: string; regel: string; van: number; tot: number; /** Lost aan het eind op in plaats van achter de aarde te blijven. */ zacht?: boolean}> = ({naam, regel, van, tot, zacht}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  // In de intro al op het eerste frame leesbaar. In de outro komt hij achter de bol vandaan omhoog.
  const y = interpolate(f, [van, van + (van ? 22 : 16)], [van ? 190 : 34, 0], {...vast, easing: beweging.in});
  const op = van ? interpolate(f, [van, van + 8], [0, 1], vast) : zacht ? interpolate(f, [tot - 7, tot], [1, 0], vast) : 1;
  const regels = naam.split('\n');
  const maat = Math.min(...regels.map((t) => passend(t, 952, 230, 90)));
  return (
    <div style={{...basis, position: 'absolute', left: raster.links, top: zone.boven + 16, transform: `translateY(${y}px)`, opacity: op, whiteSpace: 'nowrap'}}>
      <div style={{display: 'inline-block', background: kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, fontSize: 50, lineHeight: 1, padding: '11px 24px 15px'}}>{regel}</div>
      <div style={{fontWeight: letter.kop + 50, fontSize: maat, letterSpacing: '-0.045em', lineHeight: 0.94, marginTop: 20, marginLeft: -6}}>
        {regels.map((t, i) => <div key={i}>{t}{i === regels.length - 1 && <span style={{color: kleuren.rood}}>.</span>}</div>)}
      </div>
    </div>
  );
};

/** De berichten van deze week als genummerde stippen op de bol, één voor één. De eerste blijft staan tot de camera er is. */
export const Weekpunten: React.FC<{punten: [number, number][]; lens: Lens; tot: number}> = ({punten, lens, tot}) => {
  const f = useCurrentFrame();
  if (f >= tot) return null;
  return <>{punten.map((p, i) => {
    const q = projecteer(lens, bol(...p));
    if (!q) return null;
    const van = 2 + i * 5;
    const op = interpolate(f, [van, van + 4], [0, 1], vast) * interpolate(f, i ? [28, 36] : [tot - 12, tot - 2], [1, 0], vast);
    const schaal = interpolate(f, [van, van + 9], [0.3, 1], {...vast, easing: beweging.in});
    const ring = interpolate(f, [van + 3, van + 22], [0, 1], {...vast, easing: beweging.in});
    return <div key={i} style={{position: 'absolute', left: q[0], top: q[1], opacity: op}}>
      <div style={{position: 'absolute', width: 190 * ring, height: 190 * ring, marginLeft: -95 * ring, marginTop: -95 * ring, boxSizing: 'border-box', borderRadius: '50%', border: `5px solid ${kleuren.rood}`, opacity: 1 - ring}} />
      <div style={{...basis, position: 'absolute', width: 66, height: 66, margin: -33, borderRadius: '50%', background: kleuren.rood, color: kleuren.wit, border: `5px solid ${kleuren.wit}`, boxSizing: 'border-box', boxShadow: vorm.schaduw, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: letter.kop, fontSize: 38, lineHeight: 1, transform: `scale(${schaal})`}}>{i + 1}</div>
    </div>;
  })}</>;
};

const Volgknop: React.FC<{van: number; druk: number}> = ({van, druk}) => {
  const f = useCurrentFrame();
  const gevolgd = f >= druk;
  const hand = interpolate(f, [van + 6, druk - 2], [1, 0], {...vast, easing: beweging.wissel});
  const knop = interpolate(f, [van, van + 10], [0, 1], {...vast, easing: beweging.in});
  return (
    <>
      <div style={{...basis, position: 'absolute', left: raster.links, top: 1420, minWidth: 420, textAlign: 'center', boxSizing: 'border-box', padding: '20px 48px 26px', borderRadius: vorm.radius, background: gevolgd ? kleuren.tekst : kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, fontSize: 60, lineHeight: 1.1, opacity: knop, transform: `translateY(${24 * (1 - knop)}px) scale(${1 - 0.05 * Math.exp(-(((f - druk) / 3) ** 2))})`}}>{gevolgd ? '✓ Following' : 'Follow'}</div>
      <svg viewBox="0 0 24 24" width={100} height={100} style={{position: 'absolute', left: 440 + 110 * hand, top: 1500 + 150 * hand, opacity: knop, filter: 'drop-shadow(0 3px 6px rgba(32,44,56,.35))'}}>
        <path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l5.6 1.1c1.4.3 2.4 1.5 2.4 2.9 0 3.6-1.6 8-5.5 8H12c-1.6 0-2.8-.7-3.7-2L4.6 14.7c-.9-1.3.8-2.9 2.1-1.9L9 14.6z" fill="#fff" stroke={kleuren.tekst} strokeWidth="1.2" />
      </svg>
    </>
  );
};

/** De outro onder de serietitel: waar de bronnen staan en de volgknop, die er pas komt als de stem erom vraagt. */
export const Outro: React.FC<{van: number; knopVan: number; regel?: string}> = ({van, knopVan, regel}) => {
  const f = useCurrentFrame();
  if (f < van) return null;
  const op = interpolate(f, [van + 26, van + 38], [0, 1], {...vast, easing: beweging.in});
  return (
    <>
      {regel && <div style={{...basis, position: 'absolute', left: raster.links, top: 1330, background: kleuren.wit, padding: '8px 20px 12px', fontWeight: letter.sterk, fontSize: 42, lineHeight: 1.1, whiteSpace: 'nowrap', boxShadow: '0 2px 12px rgba(32,44,56,.16)', opacity: op, transform: `translateY(${18 * (1 - op)}px)`}}>{regel}</div>}
      {f >= knopVan && <Volgknop van={knopVan} druk={knopVan + DRUK} />}
    </>
  );
};

/** Het volgscherm: de lichte bol, een zwarte kop en één rode knop die wordt ingedrukt. */
export const Slot: React.FC<{van: number; volgnaam?: string}> = ({van, volgnaam}) => {
  const f = useCurrentFrame();
  if (f < van) return null;
  const regel = (i: number) => interpolate(f, [van + 4 + i * 4, van + 13 + i * 4], [0, 1], {...vast, easing: beweging.in});
  const naam = volgnaam || merk.naam || 'for more';
  return (
    <>
      <div style={{...basis, position: 'absolute', left: raster.links, top: zone.boven + 20, fontWeight: letter.kop + 50, letterSpacing: '-0.035em', lineHeight: 0.98, whiteSpace: 'nowrap'}}>
        {['Follow', naam].map((t, i) => <div key={i} style={{overflow: 'hidden', paddingBottom: 14, marginBottom: -8}}><div style={{fontSize: i ? passend(naam, 860, 160, 60) : 160, transform: `translateY(${110 * (1 - regel(i))}%)`}}>{t}{i === 1 && <span style={{color: kleuren.rood}}>.</span>}</div></div>)}
      </div>
      <Volgknop van={van + 8} druk={van + 32} />
    </>
  );
};

/** Alleen tijdens het ontwerpen: de randen waar de apps hun eigen knoppen en tekst zetten. */
export const Zones: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, border: '0 solid rgba(227,6,19,.22)', borderTopWidth: zone.boven, borderBottomWidth: zone.onder, borderLeftWidth: zone.links, borderRightWidth: zone.rechts, boxSizing: 'border-box'}} />
);
