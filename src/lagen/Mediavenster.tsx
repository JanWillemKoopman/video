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

const BALK = 74;
const VOET = 54;

type Props = Omit<Venster, 'bij' | 'tot' | 'naar' | 'alternatief'> & {
  lens: Lens; van: number; tot: number; bron: Beeld;
  naar?: Omit<NonNullable<Venster['naar']>, 'bij'> & {van: number};
};

/** Foto of videofragment boven de kaart, met titel, label en naamsvermelding. */
export const Mediavenster: React.FC<Props> = ({lens, van, tot, bron, plek, titel, label, uitleg, vanPlaats, focus, zoom, naar}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const breed = vak[plek].width;
  const hoog = vak[plek].height - BALK - VOET;
  const p = naar ? interpolate(f, [naar.van, naar.van + naar.duur * FPS], [0, 1], {...vast, easing: Easing.bezier(0.45, 0, 0.2, 1)}) : 0;
  const mix = (a: number, b: number) => a + (b - a) * p;
  // Een foto schuift ook in rust heel licht door. Een video beweegt zelf al.
  const adem = bron.soort === 'foto' ? 1 + 0.035 * ((f - van) / Math.max(1, tot - van)) : 1;
  const punt = [mix(focus[0], naar?.focus[0] ?? 0), mix(focus[1], naar?.focus[1] ?? 0)];
  const schaal = Math.max(breed / bron.breedte, hoog / bron.hoogte) * (naar ? zoom * Math.pow(naar.zoom / zoom, p) : zoom) * adem;
  const b = bron.breedte * schaal;
  const h = bron.hoogte * schaal;
  const x = Math.min(0, Math.max(breed - b, breed / 2 - punt[0] * b));
  const y = Math.min(0, Math.max(hoog - h, hoog / 2 - punt[1] * h));
  // Is het fragment korter dan het venster open is, dan blijft het laatste beeld staan.
  const pad = bron.soort === 'video' ? `${bron.pad}/${String(Math.min(bron.frames ?? 1, f - van + 1)).padStart(4, '0')}.jpg` : bron.pad;
  const kring = naar?.kring ? interpolate(f, [naar.van + 0.55 * naar.duur * FPS, naar.van + naar.duur * FPS + 6], [0, 1], {...vast, easing: Easing.out(Easing.cubic)}) : 0;
  return (
    <Opening lens={lens} vanPlaats={vanPlaats} plek={plek} van={van} tot={tot}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', background: kleur.inkt, border: `4px solid ${kleur.creme}`, boxShadow: '0 24px 70px rgba(3,9,16,.75)', boxSizing: 'border-box'}}>
        <div style={{height: BALK - 4, display: 'flex', alignItems: 'center', gap: 16, padding: '0 22px', fontFamily: letter.tekst, color: kleur.creme, whiteSpace: 'nowrap'}}>
          <div style={{width: 14, height: 38, background: kleur.oranje, borderRadius: 3}} />
          <div style={{fontWeight: 700, fontSize: 38, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis'}}>{titel}</div>
          {label && <div style={{fontWeight: 700, fontSize: 30, color: kleur.inkt, background: kleur.creme, borderRadius: 8, padding: '2px 14px 5px'}}>{label}{uitleg ? ` ${uitleg}` : ''}</div>}
        </div>
        <div style={{position: 'relative', height: hoog, overflow: 'hidden', background: '#000'}}>
          <Img src={staticFile(pad)} style={{position: 'absolute', left: x, top: y, width: b, height: h, maxWidth: 'none'}} />
          {naar?.kring && kring > 0 && (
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
