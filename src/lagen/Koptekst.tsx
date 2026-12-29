import {fitText} from '@remotion/layout-utils';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {BREED, kleur, letter, schaduw, veilig} from '../thema.ts';

const zichtbaar = (f: number, van: number, tot: number) =>
  interpolate(f, [van, van + 14, tot - 8, tot], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** Donker verloop achter de kop. Ligt onder de plaatsnamen, zodat die helder blijven. */
export const Kopverloop: React.FC<{van: number; tot: number}> = ({van, tot}) => (
  <div style={{position: 'absolute', inset: '0 0 auto 0', height: 640, opacity: zichtbaar(useCurrentFrame(), van, tot), background: 'linear-gradient(rgba(4,11,20,.88) 20%, rgba(4,11,20,.55) 62%, transparent)'}} />
);

/** Verdeelt de kop over hooguit twee regels en maakt de letters alleen kleiner als dat nodig is, zodat een venster eronder altijd vrij ligt. */
const tweeRegels = (tekst: string, breed: number) => {
  const past = (t: string) => fitText({text: t, withinWidth: breed, fontFamily: letter.kop, fontWeight: 800}).fontSize;
  const w = tekst.split(' ');
  const keuzes = [[tekst], ...w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')])];
  const rij = keuzes.map((regels) => ({regels, maat: Math.min(104, ...regels.map(past)), scheef: regels.length > 1 ? Math.abs(regels[0].length - regels[1].length) : 0}));
  return rij.sort((a, b) => b.maat - a.maat || a.regels.length - b.regels.length || a.scheef - b.scheef)[0];
};

export const Koptekst: React.FC<{passend?: boolean; tekst: string; van: number; tot: number; nummer: number; aantal: number}> = ({tekst, van, tot, nummer, aantal, passend}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const zicht = zichtbaar(f, van, tot);
  const kop = passend ? tweeRegels(tekst, BREED - veilig.links - 90) : {regels: [tekst], maat: 104};
  const schuif = interpolate(f, [van, van + 18], [28, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
      <div style={{position: 'absolute', left: veilig.links, top: veilig.boven, width: BREED - veilig.links - 90, opacity: zicht}}>
        <div style={{display: 'flex', gap: 10}}>
          {Array.from({length: aantal}, (_, i) => (
            <div key={i} style={{height: 8, flex: 1, borderRadius: 4, background: i < nummer ? kleur.oranje : 'rgba(255,243,223,.28)'}} />
          ))}
        </div>
        <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: kop.maat, lineHeight: 0.98, color: kleur.creme, textShadow: schaduw, marginTop: 30, ...(passend ? {whiteSpace: 'pre'} : {textWrap: 'balance'}), transform: `translateY(${schuif}px)`}}>{kop.regels.join('\n')}</div>
      </div>
  );
};
