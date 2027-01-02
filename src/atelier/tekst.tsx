import '@fontsource-variable/inter/index.css';
import {CONCEPT} from './kwaliteit.ts';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {kleuren, letter} from '../themas/nos/tokens.ts';
import {klem, loop, uit3} from './gereedschap.ts';
import type {Clip} from './plan.ts';

export const useT = () => useCurrentFrame() / 30;
const basis: React.CSSProperties = {fontFamily: letter.familie, letterSpacing: letter.spatie, color: kleuren.wit, position: 'absolute'};
export const SCHADUW = '0 2px 3px rgba(0,0,0,.45), 0 4px 34px rgba(0,0,0,.55)';
/** Op- en afkomen van een tekst: schuift een klein stukje omhoog en loopt weg zonder veer. */
const spel = (t: number, op: number, tot: number, d = 0.35) => { const i = uit3(klem((t - op) / d)), u = loop(t, tot - 0.25, tot); return {opacity: i * (1 - u), transform: `translateY(${(1 - i) * 26}px)`}; };

/** Het kleine rood-witte kaartje met plaats en datum, zoals in de rest van de serie. */
export const Plaats: React.FC<{kop: string; sub: string; op: number; tot: number; y?: number}> = ({kop, sub, op, tot, y = 176}) => {
  const t = useT(); if (t < op || t >= tot) return null; const o = loop(t, op, op + 0.35, uit3), w = loop(t, tot - 0.2, tot);
  return <div style={{...basis, left: 64, top: y, opacity: 1 - w, clipPath: `inset(0 ${100 - 100 * o}% 0 0)`, whiteSpace: 'nowrap'}}>
    <div style={{display: 'inline-block', background: kleuren.rood, fontWeight: letter.kop, fontSize: 44, padding: '7px 18px 9px'}}>{kop}</div><br />
    <div style={{display: 'inline-block', background: kleuren.wit, color: kleuren.tekst, fontWeight: letter.sterk, fontSize: 32, padding: '6px 18px 8px'}}>{sub}</div>
  </div>;
};
/** Een groot cijfer of woord met één regel uitleg eronder. */
export const Groot: React.FC<{tekst: string; onder?: React.ReactNode; bron?: string; op: number; tot: number; x?: number; y: number; maat?: number; kleur?: string; rechts?: boolean; onderMaat?: number}> = ({tekst, onder, bron, op, tot, x = 64, y, maat = 210, kleur = kleuren.wit, rechts, onderMaat = 52}) => {
  const t = useT(); if (t < op || t >= tot) return null;
  return <div style={{...basis, ...(rechts ? {right: x, textAlign: 'right'} : {left: x}), top: y, textShadow: SCHADUW, ...spel(t, op, tot)}}>
    <div style={{fontWeight: 800, fontSize: maat, lineHeight: 0.92, color: kleur, letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums'}}>{tekst}</div>
    {onder && <div style={{fontWeight: letter.kop, fontSize: onderMaat, lineHeight: 1.1, marginTop: 12}}>{onder}</div>}
    {bron && <div style={{fontWeight: letter.sterk, fontSize: 28, marginTop: 12, opacity: 0.86, letterSpacing: '-0.01em'}}>{bron}</div>}
  </div>;
};
export const Klein: React.FC<{tekst: string; op: number; tot: number; x?: number; y: number; rechts?: boolean}> = ({tekst, op, tot, x = 64, y, rechts}) => {
  const t = useT(); if (t < op || t >= tot) return null;
  return <div style={{...basis, ...(rechts ? {right: x} : {left: x}), top: y, ...spel(t, op, tot), fontWeight: letter.sterk, fontSize: 28, letterSpacing: '-0.005em', background: 'rgba(16,20,25,.66)', padding: '7px 14px 9px'}}>{tekst}</div>;
};
/** Een naam bij een punt in de scène, met een korte steel. x en y zijn het punt zelf. */
export const Naam: React.FC<{tekst: string; sub?: string; x: number; y: number; op: number; tot: number; kant?: 'links' | 'rechts' | 'midden'; maat?: number}> = ({tekst, sub, x, y, op, tot, kant = 'midden', maat = 44}) => {
  const t = useT(); if (t < op || t >= tot) return null; const s = spel(t, op, tot);
  const dx = kant === 'midden' ? '-50%' : kant === 'links' ? '-100%' : '0%';
  return <div style={{...basis, left: x, top: y, opacity: s.opacity, transform: `translate(${dx}, -100%)`, whiteSpace: 'nowrap', textAlign: kant === 'links' ? 'right' : kant === 'rechts' ? 'left' : 'center'}}>
    <div style={{display: 'inline-block', background: kleuren.wit, color: kleuren.tekst, fontWeight: letter.kop, fontSize: maat, padding: '5px 16px 8px', lineHeight: 1.1}}>{tekst}{sub && <span style={{display: 'block', fontSize: maat * 0.66, fontWeight: letter.sterk, color: kleuren.rood}}>{sub}</span>}</div>
  </div>;
};
/** Donkere verlopen boven en onder, zodat tekst overal leesbaar blijft. */
export const Verloop: React.FC<{boven?: number; onder?: number; hoogte?: number}> = ({boven = 0.55, onder = 0.45, hoogte = 560}) => <AbsoluteFill style={{pointerEvents: 'none'}}>
  <div style={{position: 'absolute', inset: `0 0 auto 0`, height: hoogte, background: `linear-gradient(rgba(6,10,16,${boven}), rgba(6,10,16,0))`}} />
  <div style={{position: 'absolute', inset: `auto 0 0 0`, height: 640, background: `linear-gradient(rgba(6,10,16,0), rgba(6,10,16,${onder}))`}} />
</AbsoluteFill>;
/** Een beeldvullende clip, uit losse frames die scripts/atelierbouw.py klaarzet. Een langzame, doorlopende zoom en verder niets. */
export const Beeldvullend: React.FC<{clip: Clip; concept?: boolean; /** Hoogte van de bronregel, als bovenin het onderwerp staat. */ y?: number}> = ({clip, concept = CONCEPT, y = 60}) => {
  const t = useT(); if (t < clip.op - 1e-6 || t >= clip.tot - 1e-6) return null;
  const n = Math.round((t - clip.op) * 30) + 1; const u = (t - clip.op) / (clip.tot - clip.op); const s = (clip.schaal ?? 1) * (clip.zoom ? clip.zoom[0] + (clip.zoom[1] - clip.zoom[0]) * u : 1 + 0.035 * u);
  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <Img src={staticFile(clip.bestand.endsWith('.jpg') ? `beeld/atelier/prive/bron/${clip.bestand}` : `beeld/atelier/prive/${clip.id}/${String(n).padStart(4, '0')}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${100 * (clip.x ?? 0.5)}% ${100 * (clip.y ?? 0.5)}%`, transform: `scale(${s})`, transformOrigin: `${100 * (clip.x ?? 0.5)}% ${100 * (clip.y ?? 0.5)}%`, filter: clip.kleur}} />
    {concept && <div style={{...basis, right: 40, top: y, fontSize: 24, fontWeight: letter.kop, letterSpacing: '0.02em', background: '#F2A93B', color: '#181A1D', padding: '4px 12px 6px'}}>CONCEPT</div>}
    <div style={{...basis, right: 40, top: concept ? y + 46 : y, fontSize: 24, fontWeight: letter.sterk, letterSpacing: 0, ...(clip.bronvlak ? {background: 'rgba(24,26,29,.72)', padding: '4px 10px 6px'} : {textShadow: SCHADUW})}}>{clip.bron}</div>
  </AbsoluteFill>;
};
