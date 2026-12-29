import {Easing, interpolate, useCurrentFrame} from 'remotion';
import type {Kaartje} from '../aflevering.ts';
import {FPS, HOOG, kleur, letter, veilig} from '../thema.ts';

const bronstijl: React.CSSProperties = {fontFamily: letter.tekst, fontWeight: 600, fontSize: 28, color: kleur.staal};
const labelstijl: React.CSSProperties = {fontFamily: letter.tekst, fontWeight: 600, fontSize: 40, lineHeight: 1.2, color: kleur.creme};

/** Blauw is koeler dan gemiddeld, rood is warmer. Zelfde leesrichting als bij het KNMI. */
const streepkleur = (v: number) => {
  const stops: [number, number[]][] = [[-1.7, [8, 48, 107]], [-0.8, [66, 146, 198]], [0, [222, 235, 247]], [0.5, [252, 187, 161]], [1.3, [239, 59, 44]], [2.4, [115, 0, 16]]];
  const i = Math.max(1, stops.findIndex(([x]) => v <= x));
  const j = v > 2.4 ? stops.length - 1 : i;
  const [a, ka] = stops[j - 1];
  const [b, kb] = stops[j];
  const p = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return `rgb(${ka.map((c, k) => Math.round(c + (kb[k] - c) * p)).join(',')})`;
};

export type Jaarreeks = {jaar: number; graden: number}[];

export const Infokaart: React.FC<{kaart: Kaartje; van: number; tot: number; reeks?: Jaarreeks}> = ({kaart, van, tot, reeks}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const zicht = interpolate(f, [van, van + 8, tot - 7, tot], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const y = interpolate(f, [van, van + 14], [36, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <div style={{position: 'absolute', left: veilig.links, right: veilig.rechts, bottom: HOOG - 1262, opacity: zicht, transform: `translateY(${y}px)`}}>
      <div style={{background: 'rgba(8,20,32,.9)', borderRadius: 20, borderLeft: `10px solid ${kleur.oranje}`, padding: '26px 34px 24px'}}>
        {kaart.boven && <div style={labelstijl}>{kaart.boven}</div>}
        {kaart.soort === 'cijfer' && (
          <>
            <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: 148, lineHeight: 1, color: kleur.oranje}}>{kaart.waarde}</div>
            <div style={labelstijl}>{kaart.onder}</div>
          </>
        )}
        {kaart.soort === 'camerabril' && <Camerabril f={f - van} />}
        {kaart.soort === 'klimaatstreepjes' && reeks && <Streepjes reeks={reeks} f={f - van} />}
        <div style={{...bronstijl, marginTop: 12}}>Bron: {kaart.bron}</div>
      </div>
    </div>
  );
};

const Streepjes: React.FC<{reeks: Jaarreeks; f: number}> = ({reeks, f}) => {
  const norm = reeks.filter((r) => r.jaar >= 1961 && r.jaar <= 1990);
  const gemiddeld = norm.reduce((s, r) => s + r.graden, 0) / norm.length;
  const b = 800 / reeks.length;
  const tot = interpolate(f, [4, 1.6 * FPS], [0, reeks.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  return (
    <svg viewBox="0 0 800 246" style={{width: '100%', display: 'block', marginTop: 16}}>
      {reeks.map((r, i) => (i < tot ? <rect key={r.jaar} x={i * b} y={0} width={b + 0.5} height={200} fill={streepkleur(r.graden - gemiddeld)} /> : null))}
      <text x={0} y={238} fontFamily={letter.tekst} fontWeight={600} fontSize={32} fill={kleur.creme}>{reeks[0].jaar}</text>
      <text x={800} y={238} textAnchor="end" fontFamily={letter.tekst} fontWeight={600} fontSize={32} fill={kleur.creme}>{reeks[reeks.length - 1].jaar}</text>
    </svg>
  );
};

/** Eigen tekening van een bril met camera, zonder merkbeeld. */
const Camerabril: React.FC<{f: number}> = ({f}) => {
  const aan = Math.floor(f / 18) % 2 === 0;
  return (
    <svg viewBox="0 0 800 270" style={{width: '100%', display: 'block'}}>
      <g fill="none" stroke={kleur.creme} strokeWidth={20} strokeLinejoin="round" strokeLinecap="round">
        <path d="M110 70 h230 q22 0 18 30 l-12 84 q-6 42 -50 42 h-120 q-44 0 -52 -42 l-18 -84 q-6 -30 4 -30z" />
        <path d="M460 70 h230 q10 0 4 30 l-18 84 q-8 42 -52 42 h-120 q-44 0 -50 -42 l-12 -84 q-4 -30 18 -30z" />
        <path d="M356 104 q44 -30 88 0 M106 78 L40 56 M694 78 L760 56" />
      </g>
      <circle cx={128} cy={72} r={24} fill={kleur.inkt} stroke={kleur.oranje} strokeWidth={9} />
      <circle cx={128} cy={72} r={8} fill={kleur.oranje} />
      <circle cx={672} cy={72} r={13} fill={aan ? '#FFFFFF' : '#50616E'} />
    </svg>
  );
};
