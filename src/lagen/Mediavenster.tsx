import {Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import type {Beeld, Venster} from '../aflevering.ts';
import {bol, projecteer, type Lens} from '../kaart/projectie.ts';
import {FPS, kleur, letter, vak, type Plek} from '../thema.ts';

const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Opent vanuit de plek op de kaart en sluit weer. Gedeeld door het venster en de bronkaart. */
export const Opening: React.FC<{lens: Lens; vanPlaats?: [number, number]; plek: Plek; van: number; tot: number; children: React.ReactNode}> = ({lens, vanPlaats, plek, van, tot, children}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const {left, top, width, height} = vak[plek];
  const p = vanPlaats ? projecteer(lens, bol(...vanPlaats)) : null;
  const bron: [number, number] = p ? [p[0] - left, p[1] - top] : [width / 2, height * 0.7];
  const open = interpolate(f, [van, van + 13], [0, 1], {...vast, easing: Easing.bezier(0.2, 0.9, 0.25, 1)});
  const dicht = interpolate(f, [tot - 8, tot], [0, 1], {...vast, easing: Easing.in(Easing.quad)});
  const schaal = (p ? 0.05 + 0.95 * open : 0.92 + 0.08 * open) * (1 - 0.06 * dicht);
  const zicht = Math.min(1, open * (p ? 5 : 2)) * (1 - dicht);
  const boven = p && p[1] < top;
  return (
    <>
      {p && boven && <div style={{position: 'absolute', left: p[0] - 3, top: p[1], width: 6, height: (top - p[1]) * open, background: kleur.oranje, opacity: 1 - dicht}} />}
      <div style={{position: 'absolute', left, top, width, height, opacity: zicht, transform: `scale(${schaal})`, transformOrigin: `${bron[0]}px ${bron[1]}px`}}>{children}</div>
    </>
  );
};

/** Donkere sluier over de kaart, zodat het beeld eroverheen alle aandacht krijgt. */
export const Sluier: React.FC<{blokken: {van: number; tot: number; sterkte: number}[]}> = ({blokken}) => {
  const f = useCurrentFrame();
  const s = Math.max(0, ...blokken.map((b) => b.sterkte * interpolate(f, [b.van, b.van + 12, b.tot - 8, b.tot], [0, 1, 1, 0], vast)));
  return s > 0 ? <div style={{position: 'absolute', inset: 0, background: `rgba(4,11,20,${s})`}} /> : null;
};

/** Schermvullend beeld. De kop, de ondertitels en de naamsvermelding liggen eroverheen. */
const Schermvullend: React.FC<{van: number; tot: number; children: React.ReactNode; regel: string; titel: string; label?: string}> = ({van, tot, children, regel, titel, label}) => {
  const f = useCurrentFrame();
  const dicht = interpolate(f, [tot - 12, tot], [0, 1], {...vast, easing: Easing.in(Easing.quad)});
  const op = van <= 0 ? 1 : interpolate(f, [van, van + 5], [0, 1], vast);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity: op, clipPath: dicht > 0 ? `inset(0 0 ${100 * dicht}% 0)` : undefined}}>
      {children}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(rgba(4,11,20,.9) 8%, rgba(4,11,20,.6) 24%, transparent 38%, transparent 48%, rgba(4,11,20,.72) 61%, rgba(4,11,20,.8) 80%)'}} />
      <div style={{position: 'absolute', left: 72, top: 1180, display: 'flex', alignItems: 'center', gap: 16, fontFamily: letter.tekst, color: kleur.creme, whiteSpace: 'nowrap'}}>
        <div style={{width: 12, height: 74, background: kleur.oranje, borderRadius: 3}} />
        <div>
          <div style={{fontWeight: 700, fontSize: 40}}>{titel}{label ? <span style={{marginLeft: 16, fontSize: 28, color: kleur.inkt, background: kleur.creme, borderRadius: 8, padding: '2px 12px 5px'}}>{label}</span> : null}</div>
          <div style={{fontWeight: 600, fontSize: 27}}>{regel}</div>
        </div>
      </div>
    </div>
  );
};

/** Rond portret met accentcirkel. Staat vast op het scherm, want de plek van de persoon is geen nieuws. */
const Portret: React.FC<{van: number; tot: number; children: React.ReactNode; maat: number; plek: Plek; naam: string; rol: string; regel: string}> = ({van, tot, children, maat, plek, naam, rol, regel}) => {
  const f = useCurrentFrame();
  const open = interpolate(f, [van, van + 14], [0, 1], {...vast, easing: Easing.bezier(0.2, 0.9, 0.25, 1)});
  const tekst = interpolate(f, [van + 7, van + 18], [0, 1], {...vast, easing: Easing.out(Easing.cubic)});
  const zicht = Math.min(1, open * 2) * interpolate(f, [tot - 8, tot], [1, 0], vast);
  const omtrek = Math.PI * (maat - 12);
  return (
    <div style={{position: 'absolute', left: vak[plek].left, top: vak[plek].top, width: vak[plek].width, height: vak[plek].height, display: 'flex', alignItems: 'center', opacity: zicht}}>
      <div style={{position: 'relative', width: maat, height: maat, flexShrink: 0, transform: `scale(${0.82 + 0.18 * open})`}}>
        <div style={{position: 'absolute', inset: 16, borderRadius: '50%', overflow: 'hidden', background: kleur.inkt, boxShadow: '0 24px 70px rgba(3,9,16,.75)'}}>{children}</div>
        <svg width={maat} height={maat} style={{position: 'absolute', inset: 0}}>
          <circle cx={maat / 2} cy={maat / 2} r={maat / 2 - 6} fill="none" stroke={kleur.oranje} strokeWidth={12} strokeDasharray={omtrek} strokeDashoffset={omtrek * (1 - open)} transform={`rotate(-90 ${maat / 2} ${maat / 2})`} />
        </svg>
      </div>
      <div style={{marginLeft: -38, background: kleur.creme, color: kleur.inkt, borderRadius: 14, padding: '14px 28px 18px 34px', opacity: tekst, transform: `translateX(${-30 * (1 - tekst)}px)`, boxShadow: '0 10px 34px rgba(3,9,16,.5)'}}>
        <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: 68, lineHeight: 1}}>{naam}</div>
        <div style={{fontFamily: letter.tekst, fontWeight: 600, fontSize: 34, lineHeight: 1.2, marginTop: 6}}>{rol}</div>
        <div style={{fontFamily: letter.tekst, fontWeight: 600, fontSize: 24, lineHeight: 1.2, marginTop: 10, opacity: 0.75}}>{regel}</div>
      </div>
    </div>
  );
};

const PROEF = 'repeating-linear-gradient(135deg, #17293A 0 34px, #1F3447 34px 68px)';
/** Plaats van een beeld dat nog niet is vrijgegeven. Zelfde maat en beweging, maar nooit het beeld zelf. */
const Proefvlak: React.FC<{bron: Beeld; stijl: React.CSSProperties; vol: boolean}> = ({bron, stijl, vol}) => (
  <>
    <div style={{...stijl, background: PROEF}} />
    <div style={{position: 'absolute', left: vol ? 72 : 28, right: vol ? 140 : 28, top: vol ? 620 : 0, bottom: vol ? 760 : 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14, fontFamily: letter.tekst, color: kleur.creme}}>
      <div style={{alignSelf: 'flex-start', fontWeight: 700, fontSize: 34, color: kleur.inkt, background: kleur.oranje, borderRadius: 8, padding: '4px 18px 8px'}}>PROEFVENSTER. {bron.proef!.status}</div>
      <div style={{fontWeight: 700, fontSize: 42, lineHeight: 1.16}}>{bron.proef!.toont}</div>
      <div style={{fontWeight: 600, fontSize: 29, lineHeight: 1.2, opacity: 0.85}}>{bron.proef!.herkomst}</div>
    </div>
  </>
);

const BALK = 74;
const VOET = 54;

type Props = Omit<Venster, 'bij' | 'tot' | 'naar' | 'alternatief' | 'eerder' | 'gebruik'> & {
  lens: Lens; van: number; tot: number; bron: Beeld;
  naar?: Omit<NonNullable<Venster['naar']>, 'bij'> & {van: number};
};

/** Foto of videofragment boven de kaart, met titel, label en naamsvermelding. */
export const Mediavenster: React.FC<Props> = ({lens, van, tot, bron, plek, titel, label, uitleg, vanPlaats, focus, zoom, naar, rol}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const vol = plek === 'vol';
  const maat = Math.min(520, vak[plek].height);
  const breed = rol ? maat - 32 : vak[plek].width;
  const hoog = rol ? maat - 32 : vak[plek].height - (vol ? 0 : BALK + VOET);
  const p = naar ? interpolate(f, [naar.van, naar.van + naar.duur * FPS], [0, 1], {...vast, easing: Easing.bezier(0.45, 0, 0.2, 1)}) : 0;
  const mix = (a: number, b: number) => a + (b - a) * p;
  // Een foto schuift ook in rust zichtbaar door. Een video beweegt zelf al.
  const adem = bron.soort !== 'video' ? 1 + (vol ? 0.09 : 0.06) * ((f - van) / Math.max(1, tot - van)) : 1;
  const punt = [mix(focus[0], naar?.focus[0] ?? 0), mix(focus[1], naar?.focus[1] ?? 0)];
  const schaal = Math.max(breed / bron.breedte, hoog / bron.hoogte) * (naar ? zoom * Math.pow(naar.zoom / zoom, p) : zoom) * adem;
  const b = bron.breedte * schaal;
  const h = bron.hoogte * schaal;
  const x = Math.min(0, Math.max(breed - b, breed / 2 - punt[0] * b));
  const y = Math.min(0, Math.max(hoog - h, hoog / 2 - punt[1] * h));
  // Is het fragment korter dan het venster open is, dan blijft het laatste beeld staan.
  const pad = bron.soort === 'video' ? `${bron.pad}/${String(Math.min(bron.frames ?? 1, f - van + 1)).padStart(4, '0')}.jpg` : bron.pad;
  const kring = naar?.kring ? interpolate(f, [naar.van + 0.55 * naar.duur * FPS, naar.van + naar.duur * FPS + 6], [0, 1], {...vast, easing: Easing.out(Easing.cubic)}) : 0;
  const stijl: React.CSSProperties = {position: 'absolute', left: x, top: y, width: b, height: h, maxWidth: 'none'};
  const inhoud = bron.proef ? <Proefvlak bron={bron} stijl={stijl} vol={vol} /> : <Img src={staticFile(pad)} style={stijl} />;
  // Een concept is altijd als concept te herkennen, ook als iemand er een schermafbeelding van maakt.
  const merk = bron.concept && (
    <div style={{position: 'absolute', left: vol ? 72 : 18, top: vol ? 560 : rol ? hoog / 2 - 24 : 16, fontFamily: letter.tekst, fontWeight: 700, fontSize: rol ? 26 : 30, color: kleur.inkt, background: kleur.oranje, borderRadius: 8, padding: '3px 14px 6px'}}>CONCEPT, niet vrijgegeven</div>
  );
  if (rol) {
    return (
      <Portret van={van} tot={tot} maat={maat} plek={plek} naam={titel} rol={rol} regel={`${label ? `${label}${uitleg ? ` ${uitleg}` : ''}. ` : ''}${bron.soort === 'video' ? 'Video' : 'Foto'}: ${bron.credit}`}>
        {inhoud}
        {merk}
      </Portret>
    );
  }
  if (vol) {
    return (
      <Schermvullend van={van} tot={tot} titel={titel} label={label ? `${label}${uitleg ? ` ${uitleg}` : ''}` : undefined} regel={`${bron.soort === 'video' ? 'Video' : 'Foto'}: ${bron.credit}`}>
        {inhoud}
        {merk}
      </Schermvullend>
    );
  }
  return (
    <Opening lens={lens} vanPlaats={vanPlaats} plek={plek} van={van} tot={tot}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', background: kleur.inkt, border: `4px solid ${kleur.creme}`, boxShadow: '0 24px 70px rgba(3,9,16,.75)', boxSizing: 'border-box'}}>
        <div style={{height: BALK - 4, display: 'flex', alignItems: 'center', gap: 16, padding: '0 22px', fontFamily: letter.tekst, color: kleur.creme, whiteSpace: 'nowrap'}}>
          <div style={{width: 14, height: 38, background: kleur.oranje, borderRadius: 3}} />
          <div style={{fontWeight: 700, fontSize: 38, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis'}}>{titel}</div>
          {label && <div style={{fontWeight: 700, fontSize: 30, color: kleur.inkt, background: kleur.creme, borderRadius: 8, padding: '2px 14px 5px'}}>{label}{uitleg ? ` ${uitleg}` : ''}</div>}
        </div>
        <div style={{position: 'relative', height: hoog, overflow: 'hidden', background: '#000'}}>
          {inhoud}
          {merk}
          {naar?.kring && kring > 0 && !bron.proef && (
            <div style={{position: 'absolute', left: x + naar.focus[0] * b - naar.kring, top: y + naar.focus[1] * h - naar.kring, width: 2 * naar.kring, height: 2 * naar.kring, borderRadius: '50%', border: `10px solid ${kleur.oranje}`, boxSizing: 'border-box', boxShadow: '0 0 0 3px rgba(4,11,20,.55), 0 0 40px rgba(255,122,31,.7)', opacity: kring, transform: `scale(${1.6 - 0.6 * kring})`}} />
          )}
        </div>
        <div style={{height: VOET - 4, display: 'flex', alignItems: 'center', padding: '0 22px', fontFamily: letter.tekst, fontWeight: 600, fontSize: 27, color: kleur.creme, whiteSpace: 'nowrap', overflow: 'hidden'}}>
          {bron.soort === 'video' ? 'Video' : 'Foto'}: {bron.credit}
        </div>
      </div>
    </Opening>
  );
};
