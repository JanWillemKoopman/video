import {fitText} from '@remotion/layout-utils';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import type {Inhoud} from '../aflevering.ts';
import {BREED, FPS, HOOG, kleur, letter, schaduw, veilig} from '../thema.ts';

const bronstijl: React.CSSProperties = {fontFamily: letter.tekst, fontWeight: 600, fontSize: 28, color: kleur.staal};
const labelstijl: React.CSSProperties = {fontFamily: letter.tekst, fontWeight: 600, fontSize: 40, lineHeight: 1.2, color: kleur.creme};

/** Blauw is koeler dan gemiddeld, rood is warmer. Zelfde leesrichting als bij het KNMI. */
export const streepkleur = (v: number) => {
  const stops: [number, number[]][] = [[-1.7, [8, 48, 107]], [-0.8, [66, 146, 198]], [0, [222, 235, 247]], [0.5, [252, 187, 161]], [1.3, [239, 59, 44]], [2.4, [115, 0, 16]]];
  const i = Math.max(1, stops.findIndex(([x]) => v <= x));
  const j = v > 2.4 ? stops.length - 1 : i;
  const [a, ka] = stops[j - 1];
  const [b, kb] = stops[j];
  const p = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return `rgb(${ka.map((c, k) => Math.round(c + (kb[k] - c) * p)).join(',')})`;
};

/** Het getal in een tekst als "€ 1,5 mln" op weg naar zijn waarde, met evenveel decimalen. */
const oplopend = (waarde: string, p: number) =>
  waarde.replace(/\d[\d.]*(,\d+)?/, (g, na: string | undefined) => {
    const n = na ? na.length - 1 : 0;
    return (Number(g.replaceAll('.', '').replace(',', '.')) * p).toLocaleString('nl-NL', {minimumFractionDigits: n, maximumFractionDigits: n});
  });

export type Jaarreeks = {jaar: number; graden: number}[];

export const Infokaart: React.FC<{kaart: Inhoud; van: number; tot: number; reeks?: Jaarreeks; geteld?: number}> = ({kaart, van, tot, reeks, geteld}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const zicht = interpolate(f, [van, van + 8, tot - 7, tot], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const y = interpolate(f, [van, van + 14], [36, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const waarde = kaart.soort === 'cijfer' ? (kaart.oploopt ? oplopend(kaart.waarde, interpolate(f, [van, van + 34], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)})) : kaart.waarde) : '';
  // Een bedrag dat de kern van het bericht is krijgt de hele breedte, met eenheid en ingangsdatum erbij.
  if (kaart.soort === 'cijfer' && kaart.overname) {
    const breed = BREED - veilig.links - veilig.rechts;
    const maat = Math.min(330, fitText({text: kaart.waarde, withinWidth: breed, fontFamily: letter.kop, fontWeight: 800}).fontSize);
    const groei = interpolate(f, [van, van + 9], [0.86, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}) + 0.012 * ((f - van) / FPS);
    return (
      <div style={{position: 'absolute', left: veilig.links, width: breed, top: 560, opacity: zicht, textShadow: schaduw, transform: `scale(${groei})`, transformOrigin: '0 40%'}}>
        {kaart.vanaf && <div style={{display: 'inline-block', fontFamily: letter.tekst, fontWeight: 700, fontSize: 52, color: kleur.inkt, background: kleur.creme, borderRadius: 12, padding: '4px 24px 10px', textShadow: 'none'}}>{kaart.vanaf}</div>}
        <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: maat, lineHeight: 0.95, color: kleur.oranje, whiteSpace: 'nowrap', marginTop: 20}}>{waarde}</div>
        {kaart.per && <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: 170, lineHeight: 0.95, color: kleur.creme}}>{kaart.per}</div>}
        <div style={{...labelstijl, fontWeight: 700, fontSize: 46, marginTop: 26}}>{kaart.onder}</div>
        <div style={{...bronstijl, color: kleur.creme, marginTop: 10}}>Bron: {kaart.bron}</div>
      </div>
    );
  }
  // Een groot getal staat los op de kaart, linksboven waar bij Nederland de zee ligt.
  if (kaart.soort === 'cijfer' && kaart.groot) {
    const passend = Math.min(kaart.maat, fitText({text: kaart.waarde, withinWidth: BREED - veilig.links - veilig.rechts, fontFamily: letter.kop, fontWeight: 800}).fontSize);
    const maat = interpolate(f, [van, van + 12], [0.6, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6))});
    return (
      <div style={{position: 'absolute', left: veilig.links, top: 430 + (400 - kaart.maat) * 0.2, opacity: zicht, textShadow: schaduw}}>
        <div style={{...labelstijl, fontWeight: 700, fontSize: 56}}>{kaart.boven}</div>
        <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: passend, lineHeight: 0.86, whiteSpace: 'nowrap', fontVariantNumeric: kaart.oploopt ? 'tabular-nums' : undefined, color: kleur.oranje, transform: `scale(${maat})`, transformOrigin: '0 60%', margin: '8px 0 16px -8px'}}>{geteld ?? waarde}</div>
        <div style={{...labelstijl, fontWeight: 700, fontSize: 56}}>{kaart.onder}</div>
        <div style={{...bronstijl, color: kleur.creme, marginTop: 8}}>Bron: {kaart.bron}</div>
      </div>
    );
  }
  return (
    <div style={{position: 'absolute', left: veilig.links, right: veilig.rechts, bottom: HOOG - 1262, opacity: zicht, transform: `translateY(${y}px)`}}>
      <div style={{background: 'rgba(8,20,32,.9)', borderRadius: 20, borderLeft: `10px solid ${kleur.oranje}`, padding: '26px 34px 24px'}}>
        {'boven' in kaart && kaart.boven && <div style={labelstijl}>{kaart.boven}</div>}
        {kaart.soort === 'cijfer' && (
          <>
            <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: 170, lineHeight: 1, color: kleur.oranje}}>{kaart.waarde}</div>
            <div style={labelstijl}>{kaart.onder}</div>
          </>
        )}
        {kaart.soort === 'camerabril' && <Camerabril f={f - van} />}
        {kaart.soort === 'klimaatstreepjes' && reeks && <Streepjes reeks={reeks} f={f - van} />}
        {'bron' in kaart && <div style={{...bronstijl, marginTop: 12}}>Bron: {kaart.bron}</div>}
      </div>
    </div>
  );
};

/** Korte samenvatting van een melding, met afzender en datum. Geen letterlijk citaat. */
export const Bronkaart: React.FC<{kaart: Extract<Inhoud, {soort: 'bronkaart'}>}> = ({kaart}) => (
  <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, background: kleur.creme, borderRadius: 22, overflow: 'hidden', boxShadow: '0 24px 70px rgba(3,9,16,.75)', fontFamily: letter.tekst, color: kleur.inkt}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 16, background: kleur.oranje, padding: '14px 30px 18px'}}>
      <div style={{fontWeight: 700, fontSize: 46, flex: 1}}>{kaart.afzender}</div>
      <div style={{fontWeight: 700, fontSize: 32}}>{kaart.datum}</div>
    </div>
    <div style={{padding: '24px 30px 26px'}}>
      <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: 76, lineHeight: 1.02, textWrap: 'balance'}}>{kaart.tekst}</div>
      {kaart.regel && <div style={{fontWeight: 600, fontSize: 40, lineHeight: 1.25, marginTop: 18, textWrap: 'balance'}}>{kaart.regel}</div>}
      <div style={{fontWeight: 600, fontSize: 28, marginTop: 16, color: '#4A5A66'}}>Samenvatting van de melding</div>
    </div>
  </div>
);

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
