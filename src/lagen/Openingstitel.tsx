import {fitText} from '@remotion/layout-utils';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {BREED, FPS, HOOG, kleur, letter} from '../thema.ts';

/** Staat achter de aardbol, dus de horizon schuift er vanzelf voor als de camera daalt. */
export const Openingstitel: React.FC<{bovenregel: string; kop: string; onderregel?: string; tot: number; horizon: number}> = ({bovenregel, kop, onderregel, tot, horizon}) => {
  const frame = useCurrentFrame();
  const weg = interpolate(frame, [tot - 0.5 * FPS, tot], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const op = interpolate(frame, [0, 20], [onderregel ? 0 : 70, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  if (weg <= 0) return null;
  const regels = kop.toUpperCase().split('\n');
  const maat = Math.min(330, ...regels.map((r) => fitText({text: r, withinWidth: BREED - 130, fontFamily: letter.kop, fontWeight: 800}).fontSize));
  // Met een onderregel staat de kop al in het eerste frame volledig vrij van de aarde.
  if (onderregel) {
    return (
      <div style={{position: 'absolute', left: 60, right: 60, top: 215, opacity: weg}}>
        <div style={{display: 'inline-block', fontFamily: letter.tekst, fontWeight: 700, fontSize: 56, color: kleur.inkt, background: kleur.oranje, borderRadius: 12, padding: '4px 24px 10px'}}>{bovenregel}</div>
        <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: Math.min(250, maat), lineHeight: 0.9, color: kleur.creme, whiteSpace: 'pre', marginTop: 22}}>{regels.join('\n')}</div>
        <div style={{fontFamily: letter.tekst, fontWeight: 700, fontSize: 48, color: kleur.creme, marginTop: 20}}>{onderregel}</div>
      </div>
    );
  }
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: HOOG - horizon - maat * 0.155, textAlign: 'center', opacity: weg, transform: `translateY(${op}px)`}}>
      <div style={{fontFamily: letter.tekst, fontWeight: 700, fontSize: 46, color: kleur.oranje}}>{bovenregel}</div>
      <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: maat, lineHeight: 0.88, color: kleur.creme, whiteSpace: 'pre', marginTop: 14}}>{regels.join('\n')}</div>
    </div>
  );
};
