import {fitText} from '@remotion/layout-utils';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import type {Inhoud} from '../aflevering.ts';
import {BREED, FPS, kleur, letter, schaduw, veilig} from '../thema.ts';

const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** Zelfde vlak als de staafgrafiek: onder de kop en boven de ondertitels. */
const VLAK = {top: 460, hoogste: 700, nul: 1130, links: veilig.links, rechts: BREED - veilig.rechts};
/** Tot dit aantal krijgt elke staaf zijn naam, daarboven alleen de eerste, de laatste en de genoemde. */
const ALLEMAAL = 6;

type Props = {kaart: Extract<Inhoud, {soort: 'grafiek'}>; punten: {naam: string; waarde: number; hoofd: boolean; voorlopig: boolean; van?: number}[]; van: number; tot: number};

/**
 * Schermvullende vergelijking of ontwikkeling. De staven bouwen van links naar rechts op tot het eerste
 * genoemde punt. Elk genoemd punt is op zijn woord al zichtbaar met waarde, en het hele beeld blijft daarna staan.
 */
export const Grafiek: React.FC<Props> = ({kaart, punten, van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const n = punten.length;
  const top = Math.max(...punten.map((p) => p.waarde)) || 1;
  const breed = (VLAK.rechts - VLAK.links) / n;
  const gat = Math.min(26, breed * 0.18);
  const genoemd = punten.flatMap((p) => p.van ?? []);
  const eerste = genoemd.length ? Math.min(...genoemd) : van + 1.6 * FPS;
  // Is er weinig tijd voor het eerste woord, dan loopt de opbouw iets door.
  const gevuld = interpolate(f, [van, Math.max(van + 10, eerste - 4)], [0, n], {...vast, easing: Easing.bezier(0.3, 0, 0.45, 1)});
  const zicht = interpolate(f, [van, van + 6, tot - 8, tot], [0, 1, 1, 0], vast);
  const getal = (w: number) => new Intl.NumberFormat('nl-NL', {minimumFractionDigits: kaart.decimalen, maximumFractionDigits: kaart.decimalen}).format(w);
  const maat = (tekst: string, ruimte: number, hoogst: number) => Math.min(hoogst, fitText({text: tekst, withinWidth: ruimte, fontFamily: letter.kop, fontWeight: 800}).fontSize);
  const uitgelicht = genoemd.some((v) => f >= v);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: zicht}}>
      <svg width={BREED} height={1920} style={{position: 'absolute', inset: 0}}>
        {punten.map((p, i) => {
          const op = p.van === undefined ? 0 : interpolate(f, [p.van - 7, p.van], [0, 1], {...vast, easing: Easing.out(Easing.quad)});
          // Een genoemd punt staat er op zijn woord helemaal, ook als de opbouw nog bezig is.
          const deel = Math.max(op, Math.min(1, Math.max(0, gevuld - i)));
          if (deel <= 0) return null;
          const x = VLAK.links + i * breed;
          const midden = x + breed / 2;
          const h = Math.max(2, (p.waarde / top) * (VLAK.nul - VLAK.hoogste) * deel);
          const tekst = getal(p.waarde);
          const ruimte = Math.max(n <= ALLEMAAL ? breed - 12 : 210, 60);
          const kant = midden - ruimte / 2 < VLAK.links ? 'start' : midden + ruimte / 2 > VLAK.rechts ? 'end' : 'middle';
          const tx = kant === 'start' ? Math.max(VLAK.links, x) : kant === 'end' ? Math.min(VLAK.rechts, x + breed) : midden;
          const naam = n <= ALLEMAAL || i === 0 || i === n - 1 || op > 0;
          return (
            <g key={p.naam}>
              <rect x={x + gat / 2} y={VLAK.nul - h} width={breed - gat} height={h} fill={p.hoofd && op > 0 ? kleur.oranje : op > 0 ? kleur.creme : kleur.staal} opacity={op > 0 ? 1 : uitgelicht ? 0.45 : 0.85} strokeDasharray={p.voorlopig ? '14 10' : undefined} stroke={p.voorlopig ? kleur.creme : 'none'} strokeWidth={p.voorlopig ? 5 : 0} />
              {op > 0 && <text x={tx} y={VLAK.nul - h - 24} textAnchor={kant} fontFamily={letter.kop} fontWeight={800} fontSize={maat(tekst, ruimte, p.hoofd ? 150 : 110)} fill={p.hoofd ? kleur.oranje : kleur.creme} stroke={kleur.nacht} strokeWidth={12} paintOrder="stroke" opacity={op}>{tekst}</text>}
              {naam && <text x={tx} y={VLAK.nul + 46} textAnchor={kant} fontFamily={letter.tekst} fontWeight={700} fontSize={Math.min(40, maat(p.naam, ruimte, 40))} fill={op > 0 ? kleur.creme : kleur.staal}>{p.naam}</text>}
              {p.voorlopig && op > 0 && <text x={tx} y={VLAK.nul + 88} textAnchor={kant} fontFamily={letter.tekst} fontWeight={700} fontSize={34} fill={kleur.oranje} opacity={op}>voorlopig</text>}
            </g>
          );
        })}
        <line x1={VLAK.links} x2={VLAK.rechts} y1={VLAK.nul} y2={VLAK.nul} stroke={kleur.creme} strokeWidth={4} />
      </svg>
      <div style={{position: 'absolute', left: VLAK.links, right: veilig.rechts, top: VLAK.top, fontFamily: letter.tekst, color: kleur.creme, textShadow: schaduw}}>
        <div style={{fontWeight: 700, fontSize: 44, lineHeight: 1.15, textWrap: 'balance'}}>{kaart.boven}</div>
        <div style={{fontWeight: 700, fontSize: 38, color: kleur.oranje, marginTop: 4}}>{kaart.eenheid}</div>
      </div>
      <div style={{position: 'absolute', left: VLAK.links, right: 60, top: VLAK.nul + 104, fontFamily: letter.tekst, fontWeight: 600, fontSize: 28, whiteSpace: 'nowrap', color: kleur.creme, textShadow: schaduw}}>Bron: {kaart.bron}</div>
    </div>
  );
};
