import {Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import type {Lens} from '../../kaart/projectie.ts';
import {plekVan, type Label} from './labels.ts';
import {beweging, kaart, kleuren, letter, maten} from './tokens.ts';

const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** Dunne lichte rand om losse letters, zodat ze ook op een lijn of rivier leesbaar blijven. */
const HALO = `0 0 5px ${kaart.land}, 0 0 5px ${kaart.land}, 0 0 9px ${kaart.land}, 0 0 9px ${kaart.land}`;

const Stip: React.FC<{hoofdstad?: boolean; actief: boolean; ring: number}> = ({hoofdstad, actief, ring}) => (
  <>
    {actief && ring > 0 && ring < 1 && <div style={{position: 'absolute', left: -46, top: -46, width: 92, height: 92, borderRadius: 46, border: `4px solid ${kleuren.rood}`, boxSizing: 'border-box', transform: `scale(${0.2 + 0.8 * ring})`, opacity: 1 - ring}} />}
    <div style={{position: 'absolute', left: actief ? -12 : -6, top: actief ? -12 : -6, width: actief ? 24 : 12, height: actief ? 24 : 12, borderRadius: 12, boxSizing: 'border-box', background: actief ? kleuren.rood : hoofdstad ? kleuren.wit : kaart.naam, border: actief ? '4px solid #fff' : hoofdstad ? `3px solid ${kaart.naam}` : 'none', boxShadow: actief ? '0 1px 5px rgba(32,44,56,.45)' : undefined}} />
  </>
);

export const Labels: React.FC<{labels: Label[]; lens: Lens}> = ({labels, lens}) => {
  const f = useCurrentFrame();
  return labels.map((l) => {
    const beurt = l.beurten.find(([a, b]) => f >= a && f < b);
    const q = beurt && plekVan(l, lens);
    if (!q) return null;
    const [van, tot] = beurt;
    // Wat er op het eerste frame al staat, staat er meteen helemaal.
    const p = van <= 0 ? 1 : interpolate(f, [van, van + beweging.kop], [0, 1], {...vast, easing: beweging.in});
    const op = p * interpolate(f, [tot - beweging.uit, tot], [1, 0], vast);
    const [mx, my] = q.midden;
    const actief = l.soort === 'stad';
    const meet = `${l.soort === 'land' || actief ? 'naam' : 'omgeving'}|${l.naam}`;
    return (
      <div key={l.id} style={{position: 'absolute', left: 0, top: 0, opacity: op, fontFamily: letter.familie, whiteSpace: 'nowrap'}}>
        {(actief || l.soort === 'contextstad') && <div style={{position: 'absolute', transform: `translate(${q.punt[0]}px, ${q.punt[1]}px)`}}>{actief && <div data-meet={`stip|${l.naam}`} style={{position: 'absolute', left: -9, top: -9, width: 18, height: 18}} />}<Stip hoofdstad={l.hoofdstad} actief={actief} ring={(f - van) / 26} /></div>}
        {!l.eigen && (l.lijn || (l.soort === 'land' && Math.hypot(mx - q.punt[0], my - q.punt[1]) > (l.klein ? 60 : 170))) && (
          <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}><line x1={q.punt[0]} y1={q.punt[1]} x2={mx} y2={my} stroke={kleuren.tekst} strokeWidth={2.5} /><circle cx={q.punt[0]} cy={q.punt[1]} r={5} fill={kleuren.tekst} /></svg>
        )}
        <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${mx}px, ${my + (1 - p) * 14}px) translate(-50%, -50%)`}}>
          {l.soort === 'land' ? (
            <div data-meet={meet} style={{display: 'flex', width: 'fit-content', margin: l.dx > 8 ? 0 : l.dx < -8 ? '0 0 0 auto' : '0 auto', alignItems: 'center', gap: 14, background: kleuren.wit, padding: '0 20px', height: l.kaal ?? l.hoog, boxShadow: '0 2px 10px rgba(32,44,56,.18)', clipPath: p < 1 ? `inset(-20px ${100 * (1 - p)}% -20px -20px)` : undefined}}>
              {l.vlag && <Img src={staticFile(l.vlag)} style={{width: 46, height: 34, objectFit: 'cover', outline: '1px solid rgba(32,33,36,.18)'}} />}
              <div style={{fontWeight: letter.kop, fontSize: maten.land, lineHeight: 1, letterSpacing: letter.spatie, color: kleuren.tekst}}>{l.naam}</div>
            </div>
          ) : (
            <div data-meet={meet} style={{textAlign: l.dx > 8 ? 'left' : l.dx < -8 ? 'right' : 'center', textShadow: HALO, lineHeight: 1.08, ...(l.soort === 'context'
              ? {fontWeight: letter.gewoon, fontSize: maten.context, color: kaart.naam, letterSpacing: '0.16em', marginRight: '-0.16em'}
              : l.soort === 'contextstad' ? {fontWeight: letter.gewoon, fontSize: maten.context, color: kleuren.tekst2}
                : {fontWeight: letter.kop, fontSize: maten.stad, color: kleuren.tekst, letterSpacing: letter.spatie, textShadow: 'none', background: kleuren.wit, padding: '4px 13px 7px', width: 'fit-content', margin: l.dx > 8 ? 0 : l.dx < -8 ? '0 0 0 auto' : '0 auto', boxShadow: '0 2px 8px rgba(32,44,56,.16)'})}}>
              {l.naam}
            </div>
          )}
          {l.onderregel && <div data-meet={`naam|${l.naam}`} style={{display: 'table', whiteSpace: 'nowrap', fontWeight: letter.gewoon, fontSize: maten.context, lineHeight: 1.1, color: kleuren.wit, background: kleuren.donker, padding: '4px 13px 6px', margin: l.dx > 8 ? 0 : l.dx < -8 ? '0 0 0 auto' : '0 auto', opacity: interpolate(f, [l.onderregelVan!, l.onderregelVan! + 8], [0, 1], vast) * (l.onderregelTot === undefined ? 1 : interpolate(f, [l.onderregelTot, l.onderregelTot + 6], [1, 0], vast))}}>{l.onderregel}</div>}
        </div>
      </div>
    );
  });
};
