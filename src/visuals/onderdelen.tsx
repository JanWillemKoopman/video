import {createContext, useContext, useLayoutEffect, useRef} from 'react';
import {cancelRender, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import type {Beeld} from '../aflevering.ts';
import {uitsnede} from '../lagen/uitsnede.ts';
import type {Getoond} from './plan.ts';
import {KAART, useStijl, type Stijl} from './stijl.ts';

/** De gedeelde bouwstenen van alle visuals: het vak, de kaart, bronregel, markeerstift, fotokader, naamlabel en de tekenhulpen. */
export const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const zacht = Easing.bezier(0.22, 1, 0.36, 1);
const wissel = Easing.bezier(0.4, 0, 0.2, 1);
const IN = 10;
const UIT = 6;

type Klok = {f: number; h: Getoond; s: Stijl; /** Voortgang van een onderdeel. Het volgt zijn woord, en anders de volgorde. */ stap: (nr: number, bij?: string, duur?: number) => number; /** Voortgang vanaf een vast aantal frames na het begin. */ na: (frames: number, duur?: number) => number};
const KlokContext = createContext<Klok | null>(null);
export const useKlok = () => useContext(KlokContext)!;

let doek: CanvasRenderingContext2D | null = null;
/** Lettergrootte waarop een regel in de breedte past. Onder de ondergrens stopt de render, want dan is het op een telefoon niet te lezen. */
export const pas = (s: Stijl, tekst: string, breed: number, maat: number, dikte = s.letter.kop, spatie = 0, minst = 12.5) => {
  doek ??= document.createElement('canvas').getContext('2d')!;
  doek.font = `${dikte} 100px ${s.letter.familie}`;
  const past = (breed / (doek.measureText(tekst).width + tekst.length * spatie * 100)) * 100;
  if (past < minst) throw new Error(`"${tekst}" past niet. Maak de tekst korter.`);
  return Math.min(maat, past);
};

/** Zet een visual op zijn vaste plek, laat hem opkomen en weggaan en bewaakt dat alles erin past. */
export const Vak: React.FC<{h: Getoond; children: React.ReactNode}> = ({h, children}) => {
  const f = useCurrentFrame();
  const s = useStijl();
  const doos = useRef<HTMLDivElement>(null);
  const schaal = s.vak.breed / KAART;
  useLayoutEffect(() => {
    const el = doos.current;
    if (!el) return;
    const fout = (t: string) => cancelRender(new Error(`Visual "${h.v.soort}" in "${h.scene}": ${t}`));
    if (el.offsetHeight * schaal > s.vak.hoogst + 1) fout(`${Math.round(el.offsetHeight * schaal)} pixels hoog, er passen er ${s.vak.hoogst}. Kort de tekst in.`);
    for (const e of el.querySelectorAll<HTMLElement>('[data-past]')) if (e.scrollWidth > e.clientWidth + 1.5) fout(`"${e.textContent}" loopt buiten zijn vlak.`);
    for (const t of el.querySelectorAll<SVGTextElement>('svg[data-past] text')) {
      const b = t.getBBox();
      if (t.textContent && (b.x < -8 || b.x + b.width > t.ownerSVGElement!.viewBox.baseVal.width + 8)) fout(`"${t.textContent}" loopt buiten de grafiek.`);
    }
  });
  if (f < h.van || f >= h.tot) return null;
  const p = interpolate(f, [h.van, h.van + IN], [0, 1], {...vast, easing: zacht});
  const weg = interpolate(f, [h.tot - UIT, h.tot], [0, 1], {...vast, easing: wissel});
  const klok: Klok = {
    f, h, s,
    stap: (nr, bij, duur = 12) => interpolate(f - (bij && bij in h.op ? h.op[bij] - 3 : h.van + 5 + nr * 5), [0, duur], [0, 1], {...vast, easing: zacht}),
    na: (frames, duur = 14) => interpolate(f - h.van - frames, [0, duur], [0, 1], {...vast, easing: zacht}),
  };
  const kant = h.v.kant ?? {portret: 'rechts', foto: 'links', kerncijfer: 'links'}[h.v.soort as string] ?? 'midden';
  const {letter, kleur} = s;
  return (
    <KlokContext.Provider value={klok}>
      <div data-visual={h.v.soort} style={{position: 'absolute', left: s.vak.links, bottom: 1920 - s.vak.onder, width: KAART, transformOrigin: 'left bottom', transform: `scale(${schaal})`, fontFamily: letter.familie, fontWeight: letter.gewoon, color: kleur.tekst, fontSize: 17, lineHeight: 1.2}}>
        <div ref={doos} style={{display: 'flex', flexDirection: 'column', alignItems: {links: 'flex-start', midden: 'center', rechts: 'flex-end'}[kant], opacity: Math.min(1, p * 1.5) * (1 - weg), transform: `translateY(${(1 - p) * 13 - weg * 4}px) scale(${0.972 + 0.028 * p})`, transformOrigin: '50% 100%'}}>
          {h.v.steun && <Strook toon="accent" stijl={{marginBottom: 7, fontSize: 16, fontWeight: letter.sterk, padding: '5px 10px 6px', alignSelf: 'flex-start'}}>{h.v.steun}</Strook>}
          {children}
        </div>
      </div>
    </KlokContext.Provider>
  );
};

export const Kaart: React.FC<{breed?: number; stijl?: React.CSSProperties; children: React.ReactNode}> = ({breed = KAART, stijl, children}) => {
  const s = useStijl();
  return <div style={{background: s.kleur.vlak, borderRadius: s.radius, boxShadow: s.schaduw, padding: 19, width: breed, boxSizing: 'border-box', position: 'relative', ...stijl}}>{children}</div>;
};
export const Klein: React.FC<{children: React.ReactNode; stijl?: React.CSSProperties}> = ({children, stijl}) => {
  const s = useStijl();
  return <div data-past style={{fontSize: 14, fontWeight: s.letter.gewoon, color: s.kleur.tekst2, lineHeight: 1.3, ...stijl}}>{children}</div>;
};
export const Kop: React.FC<{maat?: number; children: React.ReactNode; stijl?: React.CSSProperties}> = ({maat = 21, children, stijl}) => {
  const s = useStijl();
  return <div data-past style={{fontSize: maat, fontWeight: s.letter.kop, letterSpacing: `${s.letter.spatie}em`, lineHeight: 1.16, ...stijl}}>{children}</div>;
};
export const Rij: React.FC<{children: React.ReactNode; stijl?: React.CSSProperties}> = ({children, stijl}) => <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, ...stijl}}>{children}</div>;
export const Titel: React.FC<{a: string; b?: string}> = ({a, b}) => <Rij stijl={{alignItems: 'baseline'}}><Kop stijl={{flex: 1}}>{a}</Kop>{b && <Klein stijl={{flex: 'none'}}>{b}</Klein>}</Rij>;
export const Lijn: React.FC = () => <div style={{borderTop: `1px solid ${useStijl().kleur.lijn}`, margin: '12px 0 9px'}} />;
export const Bron: React.FC<{children: React.ReactNode; lijn?: boolean}> = ({children, lijn = true}) => <>{lijn && <Lijn />}<Klein>{children}</Klein></>;
/** Het grote getal in de accentkleur. */
export const Groot: React.FC<{tekst: string; /** De eindstand, zodat de maat tijdens het tellen gelijk blijft. */ eind: string; breed: number; maat?: number; kleur?: string}> = ({tekst, eind, breed, maat = 66, kleur}) => {
  const s = useStijl();
  return <div style={{fontSize: pas(s, eind, breed, maat, s.letter.kop, -0.045), fontWeight: s.letter.kop, color: kleur ?? s.kleur.accent, letterSpacing: '-0.045em', lineHeight: 1.1, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>{tekst}</div>;
};
export const Strook: React.FC<{toon: 'vlak' | 'label' | 'accent' | 'tweede'; stijl?: React.CSSProperties; children: React.ReactNode}> = ({toon, stijl, children}) => {
  const {kleur, letter} = useStijl();
  const [a, b] = {vlak: [kleur.vlak, kleur.tekst], label: [kleur.label, kleur.opLabel], accent: [kleur.accent, kleur.opAccent], tweede: [kleur.tweede, kleur.opTweede]}[toon];
  return <div data-past style={{display: 'table', background: a, color: b, fontSize: 14, fontWeight: letter.sterk, padding: '4px 8px 5px', lineHeight: 1.15, ...stijl}}>{children}</div>;
};

/** Tekst met een markeerstift die meeloopt. */
export const Stift: React.FC<{tekst: string; deel?: string; vanaf?: number}> = ({tekst, deel, vanaf = 10}) => {
  const {f, h, s} = useKlok();
  const begin = deel ? tekst.indexOf(deel) : -1;
  if (!deel || begin < 0) return <>{tekst}</>;
  const tot = begin + Math.round(interpolate(f - h.van - vanaf, [0, 6 + deel.length * 0.7], [0, deel.length], vast));
  return <>{tekst.slice(0, begin)}<span style={{background: s.kleur.markering, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{tekst.slice(begin, tot)}</span>{tekst.slice(tot)}</>;
};

export const maker = (b: Beeld) => (b.credit === 'maker onbekend' ? 'Maker unknown' : b.credit);
const Merk: React.FC<{b: Beeld}> = ({b}) => (b.concept ? <Strook toon="label" stijl={{position: 'absolute', left: 9, top: 9, fontSize: 12.5, padding: '3px 7px 4px', opacity: 0.88}}>CONCEPT, niet vrijgegeven</Strook> : null);
type Beeldvak = {focus?: [number, number]; zoom?: number; naar?: {bij: string; focus: [number, number]; zoom: number; duur: number; kring?: number}};
/** Foto of clip met witte rand, op elke maat. Zonder toestemming of bestand staat hier een proefvenster. */
export const Fotokader: React.FC<Beeldvak & {b: Beeld; breed: number; hoog: number; rand?: number; merk?: boolean}> = ({b, breed, hoog, focus = [0.5, 0.5], zoom = 1, naar, rand = 3, merk = true}) => {
  const {f, h, s} = useKlok();
  const {letter, kleur} = s;
  const doel = naar && {...naar, van: h.op[naar.bij] ?? h.van};
  const u = uitsnede({bron: b, titel: '', focus, zoom, naar: doel, van: h.van, tot: h.tot}, breed, hoog, f);
  // De kring is in beeldpixels opgegeven.
  const straal = (doel?.kring ?? 0) * (KAART / s.vak.breed);
  return (
    <div style={{width: breed, height: hoog, border: `${rand}px solid ${kleur.kader}`, borderRadius: s.radius, boxShadow: s.schaduw, overflow: 'hidden', position: 'relative', flex: 'none', background: kleur.baan, boxSizing: 'content-box', margin: 0}}>
      {b.proef ? (
        <div style={{position: 'absolute', inset: 0, padding: '14px 16px 54px', boxSizing: 'border-box', overflow: 'hidden', background: `repeating-linear-gradient(135deg, ${kleur.baan} 0 18px, ${kleur.vlak} 18px 36px)`, color: kleur.tekst}}>
          <Strook toon="label" stijl={{fontSize: 12.5}}>PROEFVENSTER. {b.proef.status}</Strook>
          {hoog > 140 && <div style={{fontWeight: letter.sterk, fontSize: breed > 300 ? 18 : 15, marginTop: 8, lineHeight: 1.18}}>{b.proef.toont}</div>}
        </div>
      ) : <Img src={staticFile(u.pad)} style={u.stijl} />}
      {straal > 0 && u.kring > 0 && !b.proef && <div style={{position: 'absolute', left: u.x + doel!.focus[0] * u.b - straal, top: u.y + doel!.focus[1] * u.h - straal, width: 2 * straal, height: 2 * straal, borderRadius: '50%', border: `3px solid ${kleur.accent}`, outline: `1.5px solid ${kleur.kader}`, boxSizing: 'border-box', opacity: u.kring, transform: `scale(${1.25 - 0.25 * u.kring})`}} />}
      {merk && <Merk b={b} />}
    </div>
  );
};
/** Naam op een lichte strook met daaronder een donkere of rode strook. Schuift van links open. */
export const Naamlabel: React.FC<{naam: string; onder: {tekst: string; toon: 'label' | 'accent' | 'tweede'}[]; breed: number; maat?: number}> = ({naam, onder, breed, maat = 18}) => {
  const {na, s} = useKlok();
  const p = na(4, 10);
  return (
    <div style={{clipPath: p < 1 ? `inset(-6px ${100 * (1 - p)}% -6px 0)` : undefined, filter: s.objectschaduw, maxWidth: breed}}>
      <Strook toon="vlak" stijl={{fontSize: pas(s, naam, breed - 18, maat), fontWeight: s.letter.kop, letterSpacing: `${s.letter.spatie}em`, whiteSpace: 'nowrap'}}>{naam}</Strook>
      <div style={{display: 'flex', maxWidth: breed}}>{onder.map((o, i) => <Strook key={i} toon={o.toon} stijl={{display: 'block', whiteSpace: onder.length > 1 ? 'nowrap' : undefined}}>{o.tekst}</Strook>)}</div>
    </div>
  );
};
export type Mens = {b?: Beeld; naam: string; rol?: string; focus?: [number, number]; zoom?: number};
/** Een persoon staat vrij op de kaart als het portret is uitgeknipt. Zonder uitknipsel staat hij in een fotokader. */
export const Persoon: React.FC<Mens & {breed: number; hoog: number; tint?: 'accent' | 'tweede' | 'label'}> = ({b, naam, rol, focus = [0.5, 0.35], zoom = 1, breed, hoog, tint = 'label'}) => {
  const {f, h, s, na} = useKlok();
  const p = na(0, 13);
  const vrij = b?.vrij;
  const adem = 1 + 0.012 * ((f - h.van) / 30);
  return (
    <div style={{position: 'relative', width: breed, height: hoog, flex: 'none', transform: `translateY(${(1 - p) * 16}px)`}}>
      {vrij ? <Img src={staticFile(vrij.pad)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%', filter: `${s.objectschaduw}`, transform: `scale(${adem})`, transformOrigin: '50% 100%'}} />
        : b && !b.proef ? <Fotokader b={b} breed={breed - 6} hoog={hoog - 6} focus={focus} zoom={zoom} merk={false} />
          : <svg viewBox="0 0 215 275" preserveAspectRatio="xMidYMax meet" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', filter: s.objectschaduw}}><g fill={s.kleur.derde} stroke={s.kleur.kader} strokeWidth={3}><ellipse cx={108} cy={68} rx={54} ry={65} /><path d="M3 272Q3 140 108 140T212 272Z" /></g></svg>}
      {b?.concept && <Strook toon="label" stijl={{position: 'absolute', left: 6, top: 8, fontSize: 12.5, padding: '3px 7px 4px'}}>CONCEPT</Strook>}
      {b?.proef && <Strook toon="label" stijl={{position: 'absolute', left: 6, top: 8, fontSize: 12.5, maxWidth: breed - 12}}>PROEF. {b.proef.status}</Strook>}
      <div style={{position: 'absolute', left: 8, bottom: 16}}><Naamlabel naam={naam} onder={rol ? [{tekst: rol, toon: tint}] : []} breed={breed - 4} /></div>
      {b && !b.proef && <div style={{position: 'absolute', left: 8, bottom: -3, fontSize: 12.5, fontWeight: s.letter.gewoon, background: s.kleur.vlak, color: s.kleur.tekst2, padding: '1px 5px 2px', whiteSpace: 'nowrap', maxWidth: breed + 20}}>{maker(b)}</div>}
    </div>
  );
};

/** Tekenhulpen voor de grafieken, op een vlak van 420 breed. */
export const Grafiek: React.FC<{hoog: number; children: React.ReactNode; stijl?: React.CSSProperties}> = ({hoog, children, stijl}) => <svg data-past width="100%" viewBox={`0 0 420 ${hoog}`} style={{display: 'block', overflow: 'visible', ...stijl}}>{children}</svg>;
type T = {x: number; y: number; t: string; maat?: number; kleur?: string; anker?: 'start' | 'middle' | 'end'; dikte?: number; breed?: number; op?: number};
export const Txt: React.FC<T> = ({x, y, t, maat = 16, kleur, anker = 'middle', dikte, breed, op = 1}) => {
  const s = useStijl();
  const d = dikte ?? s.letter.kop;
  return <text x={x} y={y} fill={kleur ?? s.kleur.tekst} textAnchor={anker} fontSize={breed ? pas(s, t, breed, maat, d) : maat} fontWeight={d} opacity={op} style={{fontVariantNumeric: 'tabular-nums'}}>{t}</text>;
};
/** Een blokje met een naam, zoals een partij of een voorwaarde. */
export const Blokje: React.FC<{x: number; y: number; t: string; breed?: number; actief?: boolean; op?: number}> = ({x, y, t, breed = 128, actief = false, op = 1}) => {
  const {kleur} = useStijl();
  return <g opacity={op} transform={`translate(0 ${(1 - op) * 6})`}><rect x={x - breed / 2} y={y - 17} width={breed} height={34} rx={4} fill={actief ? kleur.accent : kleur.blauwvlak} /><Txt x={x} y={y + 5.5} t={t} maat={15.5} breed={breed - 12} kleur={actief ? kleur.opAccent : kleur.tekst} /></g>;
};
