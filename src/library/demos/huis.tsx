import '@fontsource-variable/inter/index.css';
import {createContext, useContext} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {kleuren, letter, vorm} from '../../themas/nos/tokens.ts';
import {klem, uit3} from '../shared/b3/gereedschap.ts';

/** Teksten voor de demonstraties, met de letter en kleuren van de huisstijl. */
/** Zet de tijd vast, zodat een blad meer momenten naast elkaar kan tonen. */
export const Moment = createContext<number | null>(null);
export const useT = () => { const vast = useContext(Moment), t = useCurrentFrame() / useVideoConfig().fps; return vast ?? t; };
export const in_ = (t: number, op: number, duur = 0.45) => uit3(klem((t - op) / duur));
const basis: React.CSSProperties = {position: 'absolute', fontFamily: letter.familie, color: kleuren.tekst, letterSpacing: letter.spatie};
export const Titel: React.FC<{label: string; naam: string; sub?: string; op?: number; y?: number; maat?: number}> = ({label, naam, sub, op = 0, y = 150, maat = 104}) => {
  const t = useT(), rij = (i: number): React.CSSProperties => ({opacity: in_(t, op + i * 0.07, 0.3), transform: `translateY(${(1 - in_(t, op + i * 0.07)) * 26}px)`});
  return <div style={{...basis, left: 64, top: y, right: 64}}>
    <div style={{display: 'inline-block', background: kleuren.rood, color: '#fff', fontWeight: letter.kop, fontSize: 34, lineHeight: 1, padding: '9px 18px 12px', clipPath: `inset(0 ${100 - 100 * in_(t, op)}% 0 0)`}}>{label}</div>
    <div style={{fontWeight: 800, fontSize: maat, lineHeight: 0.98, letterSpacing: '-0.05em', marginTop: 16, marginLeft: -5, ...rij(1)}}>{naam}</div>
    {sub && <div style={{fontWeight: letter.gewoon, fontSize: 36, lineHeight: 1.25, letterSpacing: '-0.01em', color: kleuren.tekst2, marginTop: 14, ...rij(2)}}>{sub}</div>}
  </div>;
};
export const Noot: React.FC<{tekst: string; y?: number}> = ({tekst, y = 1800}) => <div style={{...basis, left: 64, top: y, fontWeight: letter.gewoon, fontSize: 28, letterSpacing: 0, color: kleuren.tekst2, background: 'rgba(247,248,249,.82)', padding: '4px 10px 6px', marginLeft: -10}}>{tekst}</div>;
/** Een label bij een punt op het scherm. */
export const Label: React.FC<{x: number; y: number; tekst: string; rood?: boolean; u?: number; maat?: number; midden?: boolean}> = ({x, y, tekst, rood, u = 1, maat = 38, midden}) => u <= 0 ? null : <div style={{...basis, left: x, top: y, transform: midden ? 'translateX(-50%)' : undefined, whiteSpace: 'nowrap', background: rood ? kleuren.rood : kleuren.wit, color: rood ? '#fff' : kleuren.tekst, fontWeight: letter.kop, fontSize: maat, lineHeight: 1.1, padding: '8px 18px 11px', boxShadow: vorm.schaduw, clipPath: `inset(-20px ${100 - 100 * klem(u)}% -20px -20px)`}}>{tekst}</div>;
export const Tekst: React.FC<{x: number; y: number; maat?: number; dik?: number; kleur?: string; breed?: number; midden?: boolean; children: React.ReactNode}> = ({x, y, maat = 32, dik = letter.gewoon, kleur = kleuren.tekst, breed, midden, children}) => <div style={{...basis, left: x, top: y, width: breed, fontSize: maat, fontWeight: dik, color: kleur, lineHeight: 1.25, letterSpacing: '-0.015em', transform: midden ? 'translateX(-50%)' : undefined, textAlign: midden ? 'center' : 'left', whiteSpace: breed ? 'normal' : 'nowrap'}}>{children}</div>;
