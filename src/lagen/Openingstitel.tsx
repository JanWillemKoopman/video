import {fitText} from '@remotion/layout-utils';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {BREED, FPS, HOOG, kleur, letter} from '../thema.ts';

/** Staat achter de aardbol, dus de horizon schuift er vanzelf voor als de camera daalt. */
export const Openingstitel: React.FC<{bovenregel: string; kop: string; tot: number; horizon: number}> = ({bovenregel, kop, tot, horizon}) => {
  const frame = useCurrentFrame();
  const weg = interpolate(frame, [tot - 0.5 * FPS, tot], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const op = interpolate(frame, [0, 26], [70, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  if (weg <= 0) return null;
  const regels = kop.toUpperCase().split('\n');
  const maat = Math.min(330, ...regels.map((r) => fitText({text: r, withinWidth: BREED - 130, fontFamily: letter.kop, fontWeight: 800}).fontSize));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: HOOG - horizon - maat * 0.155, textAlign: 'center', opacity: weg, transform: `translateY(${op}px)`}}>
      <div style={{fontFamily: letter.tekst, fontWeight: 700, fontSize: 46, color: kleur.oranje}}>{bovenregel}</div>
      <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: maat, lineHeight: 0.88, color: kleur.creme, whiteSpace: 'pre', marginTop: 14}}>{regels.join('\n')}</div>
    </div>
  );
};
