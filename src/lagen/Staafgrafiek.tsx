import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {BREED, kleur, letter, schaduw, veilig} from '../thema.ts';
import {streepkleur, type Jaarreeks} from './Infokaart.tsx';

const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const graden = (g: number, n = 1) => g.toFixed(n).replace('.', ',');
const LAATSTE = 7;
/** Het midden van het scherm: onder de kop en boven de ondertitels. */
const VLAK = {top: 470, vrij: 650, onder: 1195};

type Props = {van: number; tot: number; boven: string; bron: string; reeks: Jaarreeks; jaren: {jaar: number; van: number; voorlopig: boolean}[]; overzichtVan?: number};

/**
 * Schermvullende reeks. De jaren bouwen in één beweging op tot het eerste genoemde jaar, daarna zoomt
 * het beeld naar de laatste jaren en licht elk jaar op als het wordt uitgesproken.
 */
export const Staafgrafiek: React.FC<Props> = ({van, tot, boven, bron, reeks, jaren, overzichtVan}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const norm = reeks.filter((r) => r.jaar >= 1961 && r.jaar <= 1990);
  const gemiddeld = norm.reduce((s, r) => s + r.graden, 0) / norm.length;
  const n = reeks.length;
  const eerste = Math.min(...jaren.map((j) => j.van));
  const zacht = {...vast, easing: Easing.bezier(0.45, 0, 0.2, 1)};
  const zoom = interpolate(f, [eerste - 16, eerste + 6], [0, 1], zacht) * (overzichtVan ? interpolate(f, [overzichtVan, overzichtVan + 26], [1, 0], zacht) : 1);
  const gevuld = interpolate(f, [van, eerste - 6], [3, n], {...vast, easing: Easing.bezier(0.3, 0, 0.45, 1)});
  // Na het inzoomen schuift de grafiek langzaam verder naar het genoemde jaar toe.
  const dichterbij = interpolate(f, [eerste, overzichtVan ?? tot], [0, 1.7], vast);
  const links = (n - LAATSTE - 0.35 + dichterbij) * zoom;
  const breed = (BREED - 60 * zoom) / (n - links);
  const zicht = interpolate(f, [van, van + 8, tot - 8, tot], [0, 1, 1, 0], vast);
  const uitslag = Math.max(...reeks.map((r) => r.graden)) - gemiddeld;
  const laagste = gemiddeld - Math.min(...reeks.map((r) => r.graden));
  // Van dichtbij zijn er alleen warme jaren. Dan zakt de nullijn en krijgen de staven alle ruimte.
  const nul = VLAK.vrij + ((VLAK.onder - 50 - VLAK.vrij) * uitslag) / (uitslag + laagste) + zoom * (VLAK.onder - 105 - VLAK.vrij - ((VLAK.onder - 50 - VLAK.vrij) * uitslag) / (uitslag + laagste));
  const schaal = (nul - VLAK.vrij - 30 * zoom) / uitslag;
  const nu = Math.min(n - 1, Math.max(0, Math.floor(gevuld) - 1));
  const teller = interpolate(zoom, [0, 0.35], [1, 0], vast) * (overzichtVan && f >= overzichtVan ? 0 : 1);
  // De meetlijn trekt de waarde van het lopende jaar door langs de andere jaren.
  const lopend = jaren.find((j) => j.voorlopig);
  const meet = lopend ? interpolate(f, [lopend.van + 8, lopend.van + 62], [0, 1], zacht) * Math.max(0, zoom * 3 - 2) : 0;
  const meetY = nul - ((reeks.find((r) => r.jaar === lopend?.jaar)?.graden ?? gemiddeld) - gemiddeld) * schaal;
  // De trend is het gemiddelde over telkens dertig jaar, getekend over de staven.
  const trend = overzichtVan ? interpolate(f, [overzichtVan + 12, overzichtVan + 62], [0, 1], {...vast, easing: Easing.inOut(Easing.quad)}) : 0;
  const trendPunten = trend > 0 ? reeks.flatMap((r, i) => (i < 29 ? [] : [[(i - links + 0.5) * breed, nul - (reeks.slice(i - 29, i + 1).reduce((t, q) => t + q.graden, 0) / 30 - gemiddeld) * schaal]])) : [];
  const trendTot = 1 + trend * (trendPunten.length - 1);
  const zichtbaar = trendPunten.slice(0, Math.floor(trendTot));
  if (trend > 0 && trendTot < trendPunten.length) {
    const [a, b] = [trendPunten[Math.floor(trendTot) - 1], trendPunten[Math.floor(trendTot)]];
    const d = trendTot % 1;
    zichtbaar.push([a[0] + (b[0] - a[0]) * d, a[1] + (b[1] - a[1]) * d]);
  }
  const kop = zichtbaar[zichtbaar.length - 1];
  const jaartal = interpolate(zoom, [0.75, 1], [0, 1], vast);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: zicht}}>
      <svg width={BREED} height={1920} style={{position: 'absolute', inset: 0}}>
        {reeks.map((r, i) => {
          const p = Math.min(1, Math.max(0, gevuld - i));
          const x = (i - links) * breed;
          if (p <= 0 || x + breed < 0) return null;
          const v = r.graden - gemiddeld;
          const j = jaren.find((q) => q.jaar === r.jaar);
          const op = j ? interpolate(f, [j.van, j.van + 9], [0, 1], {...vast, easing: Easing.out(Easing.back(1.6))}) : 0;
          const h = Math.abs(v) * schaal * p;
          const gat = Math.min(8, breed * 0.12);
          const y = v >= 0 ? nul - h : nul;
          const stil = zoom * (1 - Math.min(1, op)) * 0.62;
          return (
            <g key={r.jaar}>
              <rect x={x + gat / 2} y={y} width={breed - gat} height={Math.max(2, h)} fill={streepkleur(v)} opacity={(1 - stil) * (kop ? 1 - 0.62 * Math.min(1, Math.max(0, (kop[0] - x) / 60)) : 1)} />
              {op > 0 && zoom > 0.5 && <rect x={x + gat / 2 - 3} y={y - 3} width={breed - gat + 6} height={h + 6} fill="none" stroke={kleur.creme} strokeWidth={6} opacity={Math.min(1, op) * jaartal} />}
              {jaartal > 0 && <text x={x + breed / 2} y={nul + 46} textAnchor="middle" fontFamily={letter.tekst} fontWeight={700} fontSize={j && op > 0 ? 42 : 32} fill={j && op > 0 ? kleur.creme : kleur.staal} opacity={jaartal}>{r.jaar}</text>}
              {j && op > 0 && (
                <g opacity={Math.min(1, op) * jaartal} transform={`translate(${x + breed / 2} ${y - 22}) scale(${0.6 + 0.4 * op})`}>
                  <text textAnchor="middle" fontFamily={letter.kop} fontWeight={800} fontSize={j.voorlopig ? 118 : 92} fill={j.voorlopig ? kleur.oranje : kleur.creme} stroke={kleur.nacht} strokeWidth={12} paintOrder="stroke">{graden(r.graden)}</text>
                </g>
              )}
              {j?.voorlopig && op > 0 && <text x={Math.min(BREED - 70, x + breed)} y={nul + 88} textAnchor="end" fontFamily={letter.tekst} fontWeight={700} fontSize={36} fill={kleur.oranje} opacity={jaartal}>voorlopig</text>}
            </g>
          );
        })}
        <line x1={0} x2={BREED} y1={nul} y2={nul} stroke={kleur.creme} strokeWidth={4} />
        {meet > 0 && <line x1={BREED} x2={BREED * (1 - meet)} y1={meetY} y2={meetY} stroke={kleur.oranje} strokeWidth={7} strokeDasharray="22 14" />}
        {kop && (
          <g>
            <polyline points={zichtbaar.map((q) => q.join(',')).join(' ')} fill="none" stroke={kleur.nacht} strokeWidth={20} strokeLinejoin="round" strokeLinecap="round" />
            <polyline points={zichtbaar.map((q) => q.join(',')).join(' ')} fill="none" stroke={kleur.oranje} strokeWidth={11} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={kop[0]} cy={kop[1]} r={17} fill={kleur.creme} stroke={kleur.oranje} strokeWidth={8} />
          </g>
        )}
        <g opacity={1 - Math.min(1, zoom * 3)} fontFamily={letter.tekst} fontWeight={700} fontSize={42} fill={kleur.creme}>
          <text x={veilig.links} y={VLAK.onder - 8}>{reeks[0].jaar}</text>
          {gevuld >= n && <text x={BREED - 60} y={VLAK.onder - 8} textAnchor="end">{reeks[n - 1].jaar}</text>}
        </g>
      </svg>
      <div style={{position: 'absolute', left: veilig.links, top: VLAK.top - 10, fontFamily: letter.tekst, fontWeight: 700, fontSize: 44, color: kleur.creme, textShadow: schaduw}}>{boven}</div>
      {trend > 0 && <div style={{position: 'absolute', left: veilig.links, top: VLAK.top + 52, opacity: Math.min(1, trend * 5), fontFamily: letter.tekst, fontWeight: 700, fontSize: 38, color: kleur.oranje, textShadow: schaduw}}>Gemiddelde over telkens 30 jaar</div>}
      {teller > 0 && (
        <div style={{position: 'absolute', left: veilig.links, top: VLAK.top + 40, opacity: teller, fontFamily: letter.kop, fontWeight: 800, color: kleur.creme, textShadow: schaduw, fontVariantNumeric: 'tabular-nums'}}>
          <span style={{fontSize: 210, lineHeight: 0.95}}>{reeks[nu].jaar}</span>
        </div>
      )}
      <div style={{position: 'absolute', left: veilig.links, right: 60, top: VLAK.onder + 8, fontFamily: letter.tekst, fontWeight: 600, fontSize: 28, whiteSpace: 'nowrap', lineHeight: 1.25, color: kleur.creme, textShadow: schaduw}}>
        Graden Celsius. Lijn: gemiddelde 1961 tot en met 1990 ({graden(gemiddeld)}). Bron: {bron}
      </div>
    </div>
  );
};
