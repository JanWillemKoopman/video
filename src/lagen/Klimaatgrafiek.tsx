import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {BREED, FPS, kleur, letter, schaduw, veilig} from '../thema.ts';
import {streepkleur, type Jaarreeks} from './Infokaart.tsx';

const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LAATSTE = 9;
const graden = (g: number) => g.toFixed(1).replace('.', ',');

type Props = {van: number; tot: number; boven: string; bron: string; reeks: Jaarreeks; jaren: {jaar: number; van: number; voorlopig: boolean}[]; overzichtVan?: number; vanPunt: [number, number] | null};

/** Streepjes over de volle breedte. Zoomt in op de laatste jaren zodra die worden genoemd. */
export const Klimaatgrafiek: React.FC<Props> = ({van, tot, boven, bron, reeks, jaren, overzichtVan, vanPunt}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const norm = reeks.filter((r) => r.jaar >= 1961 && r.jaar <= 1990);
  const gemiddeld = norm.reduce((s, r) => s + r.graden, 0) / norm.length;
  const n = reeks.length;
  const zoomVan = Math.min(...jaren.map((j) => j.van)) - 10;
  const zacht = {...vast, easing: Easing.bezier(0.45, 0, 0.2, 1)};
  const in_ = jaren.length ? interpolate(f, [zoomVan, zoomVan + 20], [0, 1], zacht) * (overzichtVan ? interpolate(f, [overzichtVan, overzichtVan + 22], [1, 0], zacht) : 1) : 0;
  const links = (n - LAATSTE) * in_;
  const b = BREED / (n + 0.35 * in_ - links);
  const gevuld = interpolate(f, [van + 5, van + 1.3 * FPS], [0, n], {...vast, easing: Easing.inOut(Easing.quad)});
  const open = interpolate(f, [van, van + 14], [0, 1], {...vast, easing: Easing.out(Easing.cubic)});
  const dicht = interpolate(f, [tot - 8, tot], [1, 0], vast);
  const [top, hoog] = [650, 440];
  const label = interpolate(in_, [0.75, 1], [0, 1], vast);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, open * 3) * dicht}}>
      <div style={{position: 'absolute', left: veilig.links, top: 545, fontFamily: letter.tekst, fontWeight: 700, fontSize: 46, color: kleur.creme, textShadow: schaduw}}>{boven}</div>
      <svg width={BREED} height={700} viewBox={`0 0 ${BREED} 700`} style={{position: 'absolute', left: 0, top: top - 40, transform: `scale(${0.1 + 0.9 * open})`, transformOrigin: vanPunt ? `${vanPunt[0]}px ${vanPunt[1] - top + 40}px` : '50% 50%'}}>
        <rect x={0} y={40} width={BREED} height={hoog} fill={kleur.inkt} />
        {reeks.map((r, i) => {
          if (i >= gevuld || i + 1 < links) return null;
          const j = jaren.find((x) => x.jaar === r.jaar);
          const op = j ? interpolate(f, [j.van, j.van + 9], [0, 1], {...vast, easing: Easing.out(Easing.back(1.3))}) * in_ : 0;
          const x = (i - links) * b;
          return (
            <g key={r.jaar}>
              <rect x={x} y={40 - 34 * op} width={b + 0.6} height={hoog + 34 * op} fill={streepkleur(r.graden - gemiddeld)} />
              {label > 0 && !j && <rect x={x} y={40} width={b + 0.6} height={hoog} fill={kleur.nacht} opacity={0.45 * label} />}
              {label > 0 && <text x={x + b / 2} y={40 + hoog + 50} textAnchor="middle" fontFamily={letter.tekst} fontWeight={700} fontSize={j ? 44 : 34} fill={j ? kleur.creme : kleur.staal} opacity={label}>{r.jaar}</text>}
              {j && op > 0 && (
                <g opacity={Math.min(1, op)}>
                  <text x={x + b / 2} y={40 + hoog / 2 + 24} textAnchor="middle" fontFamily={letter.kop} fontWeight={800} fontSize={84} fill={kleur.creme}>{graden(r.graden)}</text>
                  {j.voorlopig && <text x={x + b - 6} y={40 + hoog + 96} textAnchor="end" fontFamily={letter.tekst} fontWeight={700} fontSize={36} fill={kleur.oranje}>voorlopig</text>}
                </g>
              )}
            </g>
          );
        })}
        <g opacity={1 - Math.min(1, in_ * 4)} fontFamily={letter.tekst} fontWeight={700} fontSize={46} fill={kleur.creme}>
          <text x={veilig.links} y={40 + hoog + 58}>{reeks[0].jaar}</text>
          <text x={BREED - 60} y={40 + hoog + 58} textAnchor="end">{reeks[n - 1].jaar}</text>
        </g>
      </svg>
      <div style={{position: 'absolute', left: veilig.links, top: 1192, fontFamily: letter.tekst, fontWeight: 600, fontSize: 30, color: kleur.creme, textShadow: schaduw}}>Blauw is koeler, rood is warmer. Graden Celsius. Bron: {bron}</div>
    </div>
  );
};
