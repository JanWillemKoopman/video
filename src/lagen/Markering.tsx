import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {bol, projecteer, type Lens} from '../kaart/projectie.ts';
import {FPS, kleur, letter, schaduw} from '../thema.ts';

type Props = {lens: Lens; naam: string; plaats: [number, number]; van: number; tot: number; klein: boolean; kant: 'links' | 'rechts'; onderregel?: string; onderregelVan?: number; reeks?: boolean; rustVan?: number; boven?: boolean};

export const Markering: React.FC<Props> = ({lens, naam, plaats, van, tot, klein, kant, onderregel, onderregelVan = van, reeks, rustVan = 1e6, boven}) => {
  const f = useCurrentFrame();
  const punt = f >= van && f < tot ? projecteer(lens, bol(plaats[0], plaats[1])) : null;
  if (!punt) return null;
  const weg = interpolate(f, [tot - 8, tot], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const in_ = interpolate(f, [van, van + 9], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.4))});
  const golf = ((f - van) / (1.8 * FPS)) % 1;
  const r = klein ? 9 : 15;
  const steel = klein ? 0 : 92;
  const basis: React.CSSProperties = {position: 'absolute', left: 0, top: 0, transform: `translate(${punt[0]}px, ${punt[1]}px)`, opacity: weg};
  if (reeks) {
    // Alleen de plaats die nu genoemd wordt is oranje. De vorige blijven als voorbeeld staan.
    const rust = interpolate(f, [rustVan, rustVan + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const zij: React.CSSProperties = boven ? {bottom: 34, left: 0, transform: `translateX(-50%) scale(${in_})`, transformOrigin: '50% 100%'} : {top: -40, [kant === 'rechts' ? 'left' : 'right']: 34, transform: `scale(${in_})`, transformOrigin: kant === 'rechts' ? '0 50%' : '100% 50%'};
    return (
      <div style={basis}>
        {rust < 1 && <div style={{position: 'absolute', left: -90, top: -90, width: 180, height: 180, borderRadius: '50%', border: `7px solid ${kleur.oranje}`, boxSizing: 'border-box', transform: `scale(${0.2 + golf * 0.8})`, opacity: (1 - golf) * (1 - rust)}} />}
        <div style={{position: 'absolute', left: -18, top: -18, width: 36, height: 36, borderRadius: '50%', background: kleur.oranje, border: `5px solid ${kleur.creme}`, boxSizing: 'border-box', transform: `scale(${in_ * (1 - 0.25 * rust)})`}} />
        <div style={{position: 'absolute', ...zij}}>
          <div style={{position: 'relative', borderRadius: 12, padding: '4px 22px 10px', background: kleur.creme, boxShadow: '0 8px 26px rgba(3,9,16,.55)', fontFamily: letter.kop, fontWeight: 800, fontSize: 68, lineHeight: 1, color: kleur.inkt, whiteSpace: 'nowrap'}}>
            <div style={{position: 'absolute', inset: 0, borderRadius: 12, background: kleur.oranje, opacity: 1 - rust}} />
            <span style={{position: 'relative'}}>{naam}</span>
          </div>
        </div>
      </div>
    );
  }
  if (klein) {
    return (
      <div style={basis}>
        <div style={{position: 'absolute', left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: kleur.oranje, border: `3px solid ${kleur.creme}`, boxSizing: 'border-box', transform: `scale(${in_})`}} />
        <div style={{position: 'absolute', ...(boven ? {bottom: 46, left: -14} : {top: -26, [kant === 'rechts' ? 'left' : 'right']: 20}), fontFamily: letter.tekst, fontWeight: 700, fontSize: 38, lineHeight: '52px', color: kleur.creme, textShadow: schaduw, whiteSpace: 'nowrap', opacity: Math.min(1, in_)}}>{naam}</div>
      </div>
    );
  }
  const extra = onderregel ? interpolate(f, [onderregelVan, onderregelVan + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}) : 0;
  return (
    <div style={basis}>
      {/* Laat de puls na drie keer los, daarna rust het beeld. */}
      {f - van < 5.4 * FPS && (
        <div style={{position: 'absolute', left: -80, top: -80, width: 160, height: 160, borderRadius: '50%', border: `5px solid ${kleur.oranje}`, boxSizing: 'border-box', transform: `scale(${0.2 + golf * 0.8})`, opacity: (1 - golf) * 0.9}} />
      )}
      <div style={{position: 'absolute', left: -2.5, top: -steel, width: 5, height: steel, background: kleur.creme, transformOrigin: '50% 100%', transform: `scaleY(${Math.min(1, in_)})`}} />
      <div style={{position: 'absolute', left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: kleur.oranje, border: `4px solid ${kleur.creme}`, boxSizing: 'border-box', transform: `scale(${in_})`}} />
      <div style={{position: 'absolute', bottom: steel - 2, left: 0, transform: `translateX(-50%) scale(${in_})`, transformOrigin: '50% 100%', background: kleur.creme, borderRadius: 14, padding: '8px 30px 12px', whiteSpace: 'nowrap', textAlign: 'center', boxShadow: '0 10px 34px rgba(3,9,16,.5)'}}>
        <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: 92, lineHeight: 1, color: kleur.inkt}}>{naam}</div>
        {onderregel && (
          <div style={{height: 46 * extra, overflow: 'hidden', opacity: extra}}>
            <div style={{fontFamily: letter.tekst, fontWeight: 600, fontSize: 38, lineHeight: '46px', color: '#A34300'}}>{onderregel}</div>
          </div>
        )}
      </div>
    </div>
  );
};
