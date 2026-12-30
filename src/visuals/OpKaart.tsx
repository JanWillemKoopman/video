import {interpolate, useCurrentFrame} from 'remotion';
import {cirkel} from '../geo/rekenen.ts';
import {bol, projecteer, type Lens} from '../kaart/projectie.ts';
import {doosVan, standOp} from './composities.ts';
import {vast, zacht} from './onderdelen.tsx';
import type {Getoond} from './plan.ts';
import type {Stijl} from './stijl.ts';

/** Wat een visual op de kaart zelf tekent: de lijn naar zijn plek en de echte afstandscirkels. Ligt onder de visual. */
export const OpKaart: React.FC<{rij: Getoond[]; lens: Lens; stijl: Stijl}> = ({rij, lens, stijl}) => {
  const f = useCurrentFrame();
  const {kleur, vak} = stijl;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
      {rij.filter((h) => f >= h.van && f < h.tot).map((h, i) => {
        const op = interpolate(f, [h.tot - 6, h.tot], [1, 0], vast);
        const p = interpolate(f, [h.van + 2, h.van + 16], [0, 1], {...vast, easing: zacht});
        const punt = h.anker && projecteer(lens, bol(...h.anker));
        const v = h.v;
        const doos = h.baan && doosVan(standOp({...h, baan: h.baan}, f, vak));
        const [links, rechts, eind] = doos ? [doos[0], doos[2], doos[1] + 60] : [vak.links, vak.links + vak.breed, vak.onder - 60];
        return (
          <g key={i} opacity={op} fill="none">
            {v.soort === 'bereik' && [...v.ringen].reverse().map((r, k) => {
              const q = cirkel(v.middelpunt, r.km * p).map((c) => projecteer(lens, bol(...c)));
              if (q.some((c) => !c)) return null;
              const binnen = k === v.ringen.length - 1;
              return <polygon key={k} points={q.map((c) => c!.join(',')).join(' ')} fill={binnen ? kleur.accent : kleur.tweede} fillOpacity={0.14} stroke={binnen ? kleur.accent : kleur.tweede} strokeWidth={4} />;
            })}
            {punt && punt[1] < (doos ? doos[1] : vak.onder - 260) && (() => {
              const x = Math.min(rechts - 70, Math.max(links + 70, punt[0]));
              const d = `M${punt[0]} ${punt[1] + 12}L${punt[0] + (x - punt[0]) * p} ${punt[1] + 12 + (eind - punt[1] - 12) * p}`;
              return <><path d={d} stroke={kleur.kader} strokeWidth={8} /><path d={d} stroke={kleur.tekst} strokeWidth={3} /></>;
            })()}
          </g>
        );
      })}
    </svg>
  );
};
