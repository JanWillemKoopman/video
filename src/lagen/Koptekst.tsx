import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {BREED, kleur, letter, schaduw, veilig} from '../thema.ts';

const zichtbaar = (f: number, van: number, tot: number) =>
  interpolate(f, [van, van + 14, tot - 8, tot], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** Donker verloop achter de kop. Ligt onder de plaatsnamen, zodat die helder blijven. */
export const Kopverloop: React.FC<{van: number; tot: number}> = ({van, tot}) => (
  <div style={{position: 'absolute', inset: '0 0 auto 0', height: 640, opacity: zichtbaar(useCurrentFrame(), van, tot), background: 'linear-gradient(rgba(4,11,20,.88) 20%, rgba(4,11,20,.55) 62%, transparent)'}} />
);

export const Koptekst: React.FC<{tekst: string; van: number; tot: number; nummer: number; aantal: number}> = ({tekst, van, tot, nummer, aantal}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const zicht = zichtbaar(f, van, tot);
  const schuif = interpolate(f, [van, van + 18], [28, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
      <div style={{position: 'absolute', left: veilig.links, top: veilig.boven, width: BREED - veilig.links - 90, opacity: zicht}}>
        <div style={{display: 'flex', gap: 10}}>
          {Array.from({length: aantal}, (_, i) => (
            <div key={i} style={{height: 8, flex: 1, borderRadius: 4, background: i < nummer ? kleur.oranje : 'rgba(255,243,223,.28)'}} />
          ))}
        </div>
        <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: 104, lineHeight: 0.98, color: kleur.creme, textShadow: schaduw, marginTop: 30, textWrap: 'balance', transform: `translateY(${schuif}px)`}}>{tekst}</div>
      </div>
  );
};
