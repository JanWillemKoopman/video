import {interpolate, useCurrentFrame} from 'remotion';
import {kleur, letter, veilig} from '../thema.ts';

export const Slot: React.FC<{kop: string; regel: string; van: number}> = ({kop, regel, van}) => {
  const f = useCurrentFrame();
  if (f < van) return null;
  const zicht = interpolate(f, [van, van + 14], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: veilig.links, right: veilig.rechts, top: veilig.boven, opacity: zicht}}>
      <div style={{position: 'absolute', inset: '-210px -140px -260px -72px', background: 'linear-gradient(rgba(4,11,20,.9) 30%, transparent)'}} />
      <div style={{position: 'relative', fontFamily: letter.kop, fontWeight: 800, fontSize: 120, lineHeight: 0.96, color: kleur.creme, textWrap: 'balance'}}>{kop}</div>
      <div style={{position: 'relative', fontFamily: letter.tekst, fontWeight: 600, fontSize: 44, lineHeight: 1.25, color: kleur.creme, marginTop: 22, textWrap: 'balance'}}>{regel}</div>
    </div>
  );
};
