import {random} from 'remotion';
import {BREED, HOOG, kleur} from '../thema.ts';

const sterren = Array.from({length: 150}, (_, i) => ({
  x: random(`x${i}`) * BREED, y: random(`y${i}`) * HOOG * 0.6, r: 0.6 + random(`r${i}`) ** 4 * 1.6, a: 0.2 + random(`a${i}`) * 0.6,
}));

export const Sterren: React.FC = () => (
  <svg width={BREED} height={HOOG} style={{position: 'absolute', inset: 0, background: kleur.nacht}}>
    {sterren.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#DCE9F5" opacity={s.a} />)}
  </svg>
);
