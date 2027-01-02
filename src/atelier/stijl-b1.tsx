import {AbsoluteFill} from 'remotion';
import {kleuren, letter} from '../themas/nos/tokens.ts';
import {Drie} from './drie.tsx';
import {klem, uit3} from './gereedschap.ts';
import {infoblok} from './infoblok.ts';
import {useT} from './tekst.tsx';

/** De lichte ontwerprichting B1, alleen als stijlproef. De gekozen richting is B2, zie proefb.tsx. */
const bouw = infoblok({lagen: 0.1, kleur: 2.3, deel: 17});
export const StijlB1: React.FC = () => {
  const t = useT(); const op = (a: number) => { const u = uit3(klem((t - a) / 0.4)); return {opacity: u, transform: `translateY(${(1 - u) * 24}px)`}; };
  return <AbsoluteFill style={{fontFamily: letter.familie, color: kleuren.tekst}}>
    <Drie bouw={bouw} t={t} />
    <div style={{position: 'absolute', left: 64, top: 170, ...op(1.9)}}>
      <div style={{fontWeight: 800, fontSize: 210, lineHeight: 0.92, letterSpacing: '-0.045em', color: kleuren.rood}}>{Math.round(17 * klem((t - 2.3) / 0.7))}%</div>
      <div style={{fontWeight: letter.kop, fontSize: 52, marginTop: 12, letterSpacing: letter.spatie}}>of the world’s oil reserves</div>
      <div style={{fontWeight: letter.sterk, fontSize: 28, marginTop: 10, color: kleuren.donker}}>Reported reserves, 2023. Source: EIA</div>
    </div>
    <div style={{position: 'absolute', left: 64, top: 1770, fontWeight: letter.sterk, fontSize: 28, ...op(0.4)}}>Illustration, not to scale</div>
  </AbsoluteFill>;
};
