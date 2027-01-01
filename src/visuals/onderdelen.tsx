import {createContext, useContext, useLayoutEffect, useRef} from 'react';
import {cancelRender, Easing, Img, interpolate, interpolateColors, staticFile, useCurrentFrame} from 'remotion';
import type {Beeld} from '../aflevering.ts';
import {uitsnede} from '../lagen/uitsnede.ts';
import {Aanwijzers, Citaatblok, Spot} from './Effecten.tsx';
import {standOp, type Stand} from './composities.ts';
import {duurVanEffect, type Effect, type EffectSoort} from './effecten.ts';
import {IN, UIT} from './leesvenster.ts';
import type {Getoond} from './plan.ts';
import {KAART, useStijl, type Stijl} from './stijl.ts';

/** De gedeelde bouwstenen van alle visuals: het vak, de kaart, bronregel, markeerstift, fotokader, naamlabel en de tekenhulpen. */
export const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const zacht = Easing.bezier(0.22, 1, 0.36, 1);
const wissel = Easing.bezier(0.4, 0, 0.2, 1);

/** Een effect met zijn frames. `p` loopt van 0 naar 1 bij het opkomen, `weg` van 0 naar 1 bij het verdwijnen. */
export type Lopend<E extends Effect = Effect> = E & {nr: number; van: number; einde: number; p: number; weg: number; aan: number};
type Klok = {f: number; h: Getoond; s: Stijl; /** Voortgang van een onderdeel. Het volgt zijn woord, en anders de volgorde. */ stap: (nr: number, bij?: string, duur?: number) => number; /** Voortgang vanaf een vast aantal frames na het begin. */ na: (frames: number, duur?: number) => number;
  /** De effecten van deze visual, met waar ze nu zijn. */ effecten: Lopend[]; /** De maat die de compositie nu geeft. Zonder compositie kiest een visual zelf. */ ruimte?: Stand & {rust: number}; effect: <K extends EffectSoort>(soort: K) => Lopend<Extract<Effect, {soort: K}>> | undefined;
  /** Hoe helder een deel van een grafiek is. Heeft een ander deel de focus, dan wordt dit deel rustiger. */ licht: (deel: string) => number};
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
  const ruimte = h.baan && standOp({...h, baan: h.baan}, f, s.vak);
  const schaal = ruimte?.k ?? s.vak.breed / KAART;
  useLayoutEffect(() => {
    const el = doos.current;
    if (!el) return;
    const fout = (t: string) => cancelRender(new Error(`Visual "${h.v.soort}" in "${h.scene}": ${t}`));
    if (!ruimte && el.offsetHeight * schaal > s.vak.hoogst + 1) fout(`${Math.round(el.offsetHeight * schaal)} pixels hoog, er passen er ${s.vak.hoogst}. Kort de tekst in.`);
    for (const e of el.querySelectorAll<HTMLElement>('[data-past]')) if (e.scrollWidth > e.clientWidth + 1.5) fout(`"${e.textContent}" loopt buiten zijn vlak.`);
    for (const t of el.querySelectorAll<SVGTextElement>('svg[data-past] text')) {
      const b = t.getBBox();
      if (t.textContent && (b.x < -8 || b.x + b.width > t.ownerSVGElement!.viewBox.baseVal.width + 8)) fout(`"${t.textContent}" loopt buiten de grafiek.`);
    }
  });
  if (f < h.van || f >= h.tot) return null;
  const p = interpolate(f, [h.van, h.van + IN], [0, 1], {...vast, easing: zacht});
  const weg = interpolate(f, [h.tot - UIT, h.tot], [0, 1], {...vast, easing: wissel});
  const effecten = h.v.effecten.map((e, nr): Lopend => {
    // Een effect begint nooit voordat de visual er staat en stopt nooit later.
    const van = Math.max(h.van + 2, (h.op[e.bij] ?? h.van) - Math.round(e.eerder * 30));
    const einde = Math.min(h.tot, e.tot ? h.op[e.tot] ?? h.tot : h.tot);
    const p = interpolate(f, [van, van + duurVanEffect(e)], [0, 1], {...vast, easing: zacht});
    // Loopt het door tot het eind, dan gaat het met de visual mee weg.
    const weg = einde < h.tot ? interpolate(f, [einde - UIT, einde], [0, 1], {...vast, easing: wissel}) : 0;
    return {...e, nr, van, einde, p, weg, aan: p * (1 - weg)};
  });
  const klok: Klok = {
    f, h, s, effecten, ruimte,
    effect: (soort) => effecten.find((e) => e.soort === soort) as never,
    licht: (deel) => 1 - 0.7 * Math.min(1, effecten.reduce((t, e) => t + (e.soort === 'focus' && e.doel.deel !== deel ? e.aan : 0), 0)),
    stap: (nr, bij, duur = 12) => interpolate(f - (bij && bij in h.op ? h.op[bij] - 3 : h.van + 5 + nr * 5), [0, duur], [0, 1], {...vast, easing: zacht}),
    na: (frames, duur = 14) => interpolate(f - h.van - frames, [0, duur], [0, 1], {...vast, easing: zacht}),
  };
  const citaat = klok.effect('citaat');
  const kant = h.v.kant ?? {portret: 'rechts', foto: 'links', kerncijfer: 'links'}[h.v.soort as string] ?? 'midden';
  const {letter, kleur} = s;
  // Een tweede visual schuift dicht over de eerste heen. Half doorzichtig lopen twee teksten door elkaar.
  const bovenop = h.baan?.rol === 'tweede';
  return (
    <KlokContext.Provider value={klok}>
      <div data-visual={h.v.soort} data-rol={h.baan?.rol} data-rust={ruimte && f >= h.van + IN && f < h.tot - UIT ? ruimte.rust : undefined} style={{position: 'absolute', ...(ruimte
        // De compositie beweegt dit buitenste vlak, het opkomen het vlak daarbinnen en een effect alleen het beeld zelf. Zo zitten bewegingen elkaar nooit in de weg.
        ? {left: ruimte.x, top: ruimte.y, width: ruimte.w, transformOrigin: `${100 * ruimte.ax}% ${100 * ruimte.ay}%`, transform: `translate(${-100 * ruimte.ax}%, ${-100 * ruimte.ay}%) scale(${schaal})`}
        : {left: s.vak.links, bottom: 1920 - s.vak.onder, width: KAART, transformOrigin: 'left bottom', transform: `scale(${schaal})`}), fontFamily: letter.familie, fontWeight: letter.gewoon, color: kleur.tekst, fontSize: 17, lineHeight: 1.2}}>
        <div ref={doos} style={{display: 'flex', flexDirection: 'column', alignItems: {links: 'flex-start', midden: 'center', rechts: 'flex-end'}[kant], opacity: Math.min(1, p * (bovenop ? 8 : 1.5)) * (1 - weg), transform: `translateY(${(1 - p) * (bovenop ? 60 : 13) - weg * 4}px) scale(${0.972 + 0.028 * p})`, transformOrigin: '50% 100%'}}>
          {(h.v.steun || h.v.aard) && <div style={{display: 'flex', alignSelf: 'flex-start', marginBottom: 7}}>
            {h.v.steun && <Strook toon="accent" stijl={{fontSize: 16, fontWeight: letter.sterk, padding: '5px 10px 6px'}}>{h.v.steun}</Strook>}
            {h.v.aard && <Strook toon="label" stijl={{fontSize: 16, fontWeight: letter.sterk, padding: '5px 10px 6px'}}>{h.v.aard}</Strook>}
          </div>}
          <div style={{display: 'contents'}}>{children}</div>
        </div>
        <Aanwijzers dek={Math.min(1, p * 1.5) * (1 - weg)} />
        {citaat && <Citaatblok e={citaat} dek={1 - weg} />}
      </div>
    </KlokContext.Provider>
  );
};

export const Kaart: React.FC<{breed?: number; stijl?: React.CSSProperties; children: React.ReactNode}> = ({breed, stijl, children}) => {
  const s = useStijl();
  const ruimte = useKlok()?.ruimte;
  return <div data-kaart style={{background: s.kleur.vlak, borderRadius: s.radius, boxShadow: s.schaduw, padding: 19, width: breed ?? ruimte?.w ?? KAART, boxSizing: 'border-box', position: 'relative', ...stijl}}>{children}</div>;
};
export const Klein: React.FC<{children: React.ReactNode; stijl?: React.CSSProperties}> = ({children, stijl}) => {
  const s = useStijl();
  // In een compositie is de bron iets groter, want daar staat ze soms ver van de rest.
  return <div data-past style={{fontSize: useKlok()?.ruimte ? 15 : 14, fontWeight: s.letter.gewoon, color: s.kleur.tekst2, lineHeight: 1.3, ...stijl}}>{children}</div>;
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

/**
 * Letterlijke tekst met alle teksteffecten: markeerstift, woordaccent en delen die op hun woord verschijnen.
 * `deel` is de vaste markering van de visual zelf. Een effect `stift` doet hetzelfde op een gekozen woord van de stem.
 * Elk stuk tekst weet bij welke effecten het hoort, zodat een kring of pijl het terugvindt, ook als de regel anders afbreekt.
 */
export const Stift: React.FC<{tekst: string; deel?: string; vanaf?: number}> = ({tekst, deel, vanaf = 10}) => {
  const {f, h, s, effecten} = useKlok();
  type Stuk = {van: number; tot: number; stijl?: React.CSSProperties; nr?: number};
  const stukken: Stuk[] = [];
  const zoek = (t: string, maak: (van: number, tot: number) => Stuk[]) => {
    const van = tekst.indexOf(t);
    if (van >= 0) stukken.push(...maak(van, van + t.length));
  };
  const vlak = {background: s.kleur.markering, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'} as const;
  const stift = (begin: number, eind: number, start: number, nr?: number): Stuk[] => {
    const tot = begin + Math.round(interpolate(f - start, [0, 6 + (eind - begin) * 0.7], [0, eind - begin], vast));
    return [{van: begin, tot, stijl: vlak}, ...(nr === undefined ? [] : [{van: begin, tot: eind, nr}])];
  };
  if (deel) zoek(deel, (a, b) => stift(a, b, h.van + vanaf));
  for (const e of effecten) {
    if (e.soort === 'stift') zoek(e.doel.tekst, (a, b) => (e.weg < 1 ? stift(a, b, e.van, e.nr).map((x) => (x.stijl && e.weg > 0 ? {...x, stijl: undefined} : x)) : []));
    else if (e.soort === 'woord') zoek(e.doel.tekst, (van, tot) => [{van, tot, nr: e.nr, stijl: {color: interpolateColors(e.aan, [0, 1], [s.kleur.tekst, {accent: s.kleur.accent, tweede: s.kleur.tweede, label: s.kleur.tekst}[e.kleur]]), backgroundImage: `linear-gradient(${s.kleur.accent}, ${s.kleur.accent})`, backgroundSize: `${100 * e.aan}% 2.5px`, backgroundPosition: '0 96%', backgroundRepeat: 'no-repeat'}}]);
    else if (e.soort === 'zinsdelen') for (const d of e.delen) zoek(d.tekst, (van, tot) => [{van, tot, stijl: {opacity: interpolate(f, [(h.op[d.bij] ?? h.van) - 3, (h.op[d.bij] ?? h.van) + 5], [0, 1], vast)}}]);
    else if ('doel' in e && 'tekst' in e.doel) zoek(e.doel.tekst, (van, tot) => [{van, tot, nr: e.nr}]);
  }
  if (!stukken.length) return <>{tekst}</>;
  const grens = [...new Set([0, tekst.length, ...stukken.flatMap((x) => [x.van, x.tot])])].sort((x, y) => x - y);
  return <>{grens.slice(1).map((tot, i) => {
    const van = grens[i];
    const hier = stukken.filter((x) => x.van <= van && x.tot >= tot && x.tot > x.van);
    const nrs = hier.flatMap((x) => (x.nr === undefined ? [] : [x.nr]));
    return hier.length ? <span key={van} data-effect={nrs.length ? nrs.join(' ') : undefined} style={Object.assign({}, ...hier.map((x) => x.stijl))}>{tekst.slice(van, tot)}</span> : tekst.slice(van, tot);
  })}</>;
};

export const maker = (b: Beeld) => (b.credit === 'maker onbekend' ? 'Maker unknown' : b.credit);
const Merk: React.FC<{b: Beeld}> = ({b}) => (b.concept ? <Strook toon="label" stijl={{position: 'absolute', left: 9, top: 9, fontSize: 12.5, padding: '3px 7px 4px', opacity: 0.88}}>CONCEPT, niet vrijgegeven</Strook> : null);
type Beeldvak = {focus?: [number, number]; zoom?: number; naar?: {bij: string; focus: [number, number]; zoom: number; duur: number; kring?: number}};
/**
 * Foto of clip met witte rand, op elke maat. Zonder toestemming of bestand staat hier een proefvenster.
 * Het hoofdbeeld van een visual volgt de effecten duw, stil en detail. `naar` is de korte schrijfwijze voor een duw met kring.
 */
export const Fotokader: React.FC<Beeldvak & {b: Beeld; breed: number; hoog: number; rand?: number; merk?: boolean; hoofd?: boolean; /** Eerste frame van dit fragment, als dat later is dan de visual zelf. */ start?: number}> = ({b, breed, hoog, focus = [0.5, 0.5], zoom = 1, naar, rand = 3, merk = true, hoofd = false, start}) => {
  const {f, h, s, effect, effecten, ruimte} = useKlok();
  const {letter, kleur} = s;
  const duw = hoofd ? effect('duw') : undefined;
  const stil = hoofd ? effect('stil') : undefined;
  const detail = hoofd ? effect('detail') : undefined;
  const spots = hoofd && !b.proef ? effecten.filter((e): e is Lopend<Extract<Effect, {soort: 'spot'}>> => e.soort === 'spot' && e.aan > 0) : [];
  const doel = duw ? {van: duw.van, duur: duw.duur, focus: duw.doel.punt, zoom: duw.zoom} : naar && {...naar, van: h.op[naar.bij] ?? h.van};
  // Wijst een effect iets aan in het beeld, dan schuift de foto niet ook nog vanzelf door.
  const rust = hoofd && effecten.some((e) => ['kring', 'pijl', 'spot', 'detail', 'voorna'].includes(e.soort));
  const u = uitsnede({bron: b, titel: '', focus, zoom, naar: doel, van: start ?? h.van, tot: h.tot, stil: stil && [stil.van, stil.einde], rust}, breed, hoog, f);
  // De kring is in beeldpixels opgegeven.
  const straal = (naar?.kring && !duw ? naar.kring : 0) * (KAART / s.vak.breed);
  return (
    <div style={{width: breed, height: hoog, border: `${rand}px solid ${kleur.kader}`, borderRadius: s.radius, boxShadow: s.schaduw, overflow: 'hidden', position: 'relative', flex: 'none', background: kleur.baan, boxSizing: 'content-box', margin: 0}}>
      {b.proef ? (
        <div style={{position: 'absolute', inset: 0, padding: '14px 16px 54px', boxSizing: 'border-box', overflow: 'hidden', background: `repeating-linear-gradient(135deg, ${kleur.baan} 0 18px, ${kleur.vlak} 18px 36px)`, color: kleur.tekst}}>
          <Strook toon="label" stijl={{fontSize: 12.5}}>PROEFVENSTER. {b.proef.status}</Strook>
          {hoog > 140 && <div style={{fontWeight: letter.sterk, fontSize: breed > 300 ? 18 : 15, marginTop: 8, lineHeight: 1.18}}>{b.proef.toont}</div>}
        </div>
      ) : <Img data-hoofdbeeld={hoofd ? '' : undefined} src={staticFile(u.pad)} style={u.stijl} />}
      {straal > 0 && u.kring > 0 && !b.proef && <div style={{position: 'absolute', left: u.x + doel!.focus[0] * u.b - straal, top: u.y + doel!.focus[1] * u.h - straal, width: 2 * straal, height: 2 * straal, borderRadius: '50%', border: `3px solid ${kleur.accent}`, outline: `1.5px solid ${kleur.kader}`, boxSizing: 'border-box', opacity: u.kring, transform: `scale(${1.25 - 0.25 * u.kring})`}} />}
      {spots.map((e) => <Spotvak key={e.nr} e={e} u={u} breed={breed} hoog={hoog} />)}
      {detail && !b.proef && detail.aan > 0 && <Loep e={detail} u={u} breed={breed} hoog={hoog} />}
      {stil && stil.aan > 0 && <Strook toon="label" stijl={{position: 'absolute', right: ruimte ? 24 : 9, top: ruimte ? 14 : 9, fontSize: ruimte ? 15 : 13, opacity: stil.aan}}>{stil.tekst}</Strook>}
      {merk && <Merk b={b} />}
    </div>
  );
};
/** E03 in een foto of clip. */
const Spotvak: React.FC<{e: Lopend<Extract<Effect, {soort: 'spot'}>>; u: ReturnType<typeof uitsnede>; breed: number; hoog: number}> = ({e, u, breed, hoog}) => {
  const d = e.doel;
  if (!('punt' in d || 'vak' in d)) return null;
  const vak = 'vak' in d;
  const straal = vak ? 0 : d.straal * u.b;
  const r = vak ? {x: u.x + d.vak[0] * u.b, y: u.y + d.vak[1] * u.h, b: (d.vak[2] - d.vak[0]) * u.b, h: (d.vak[3] - d.vak[1]) * u.h} : {x: u.x + d.punt[0] * u.b - straal, y: u.y + d.punt[1] * u.h - straal, b: 2 * straal, h: 2 * straal};
  return <svg width={breed} height={hoog} style={{position: 'absolute', inset: 0}}><Spot r={r} vlak={{x: 0, y: 0, b: breed, h: hoog}} sterkte={e.sterkte * e.aan} krap={vak} hoek={0} /></svg>;
};
/** E04. Het detail groeit uit zijn eigen plek naar een vrije hoek. De hele foto blijft staan, met een kader om waar het vandaan komt. */
const Loep: React.FC<{e: Lopend<Extract<Effect, {soort: 'detail'}>>; u: ReturnType<typeof uitsnede>; breed: number; hoog: number}> = ({e, u, breed, hoog}) => {
  const {s} = useKlok();
  const d = e.doel;
  const vak = 'vak' in d ? d.vak : [d.punt[0] - d.straal, d.punt[1] - (d.straal * u.b) / u.h, d.punt[0] + d.straal, d.punt[1] + (d.straal * u.b) / u.h];
  const bron = {x: u.x + vak[0] * u.b, y: u.y + vak[1] * u.h, b: (vak[2] - vak[0]) * u.b, h: (vak[3] - vak[1]) * u.h};
  const factor = Math.min(e.factor, (0.56 * breed) / bron.b, (0.8 * hoog) / bron.h);
  const eind = {b: bron.b * factor, h: bron.h * factor};
  const links = bron.x + bron.b / 2 > breed / 2;
  const doel = {x: links ? 12 : breed - 12 - eind.b, y: 12, ...eind};
  const mix = (a: number, b: number) => a + (b - a) * e.p;
  const [x, y, b, h] = [mix(bron.x, doel.x), mix(bron.y, doel.y), mix(bron.b, doel.b), mix(bron.h, doel.h)];
  const k = b / bron.b;
  const rand = `3px solid ${s.kleur.accent}`;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, e.p * 3) * (1 - e.weg)}}>
      <svg width={breed} height={hoog} style={{position: 'absolute', inset: 0}}><line x1={bron.x + (links ? 0 : bron.b)} y1={bron.y + bron.h / 2} x2={links ? x + b : x} y2={Math.min(Math.max(bron.y + bron.h / 2, y + 8), y + h - 8)} stroke={s.kleur.accent} strokeWidth={2.5} /></svg>
      <div style={{position: 'absolute', left: bron.x, top: bron.y, width: bron.b, height: bron.h, border: rand, boxSizing: 'border-box'}} />
      <div style={{position: 'absolute', left: x, top: y, width: b, height: h, border: rand, boxSizing: 'border-box', overflow: 'hidden', borderRadius: 3, boxShadow: s.schaduw}}>
        <Img src={staticFile(u.pad)} style={{position: 'absolute', maxWidth: 'none', left: -3 - vak[0] * u.b * k, top: -3 - vak[1] * u.h * k, width: u.b * k, height: u.h * k}} />
      </div>
      {e.tekst && <Strook toon="vlak" stijl={{position: 'absolute', left: links ? 12 : undefined, right: links ? undefined : 12, top: 12 + eind.h, fontWeight: s.letter.kop, opacity: Math.max(0, e.p * 2 - 1)}}>{e.tekst}</Strook>}
    </div>
  );
};
/** Naam op een lichte strook met daaronder een donkere of rode strook. Schuift van links open. */
export const Naamlabel: React.FC<{/** Zonder naam staat er alleen de herkomst, bij een venster met een titelbalk. */ naam?: string; onder: {tekst: string; toon: 'label' | 'accent' | 'tweede'}[]; breed: number; maat?: number; klein?: number}> = ({naam, onder, breed, maat = 18, klein = 14}) => {
  const {na, s, ruimte} = useKlok();
  const p = na(4, 10);
  // Een lange naam in een smal vak krijgt twee regels in plaats van kleine letters.
  const past = pas(s, naam ?? '', breed - 18, maat, s.letter.kop, 0, ruimte ? 0 : 12.5);
  const twee = !!ruimte && past < 15;
  // Past het langste woord van de credit niet naast de datum, dan komt de credit eronder. Dat gebeurt alleen in een smal staand venster.
  const breedte = (tekst: string) => tekst.length * klein * 0.56 + 18;
  const stapel = onder.length > 1 && breedte(onder.at(-1)!.tekst.split(' ').reduce((a, b) => (b.length > a.length ? b : a))) > breed - onder.slice(0, -1).reduce((n, o) => n + breedte(o.tekst), 0);
  return (
    <div style={{clipPath: p < 1 ? `inset(-6px ${100 * (1 - p)}% -6px 0)` : undefined, filter: s.objectschaduw, maxWidth: breed}}>
      {naam && <Strook toon="vlak" stijl={{fontSize: twee ? Math.min(maat, 16.5) : past, fontWeight: s.letter.kop, letterSpacing: `${s.letter.spatie}em`, whiteSpace: twee ? 'normal' : 'nowrap'}}>{naam}</Strook>}
      {/* Een lange credit loopt door op een tweede regel. Hij wordt nooit afgekapt. */}
      <div style={{display: 'flex', maxWidth: breed, ...(stapel ? {flexDirection: 'column' as const, alignItems: 'flex-start'} : {})}}>{onder.map((o, i) => <Strook key={i} toon={o.toon} stijl={{display: 'block', fontSize: klein, ...(i < onder.length - 1 ? {whiteSpace: 'nowrap', flex: 'none'} : {minWidth: 0})}}>{o.tekst}</Strook>)}</div>
    </div>
  );
};
/**
 * De balk boven een nieuwsvenster, vanaf versie 4 van het format. Titel en conceptmerk staan zo naast het beeld en niet erin, op
 * een vaste plek die bij een montagesnede niet beweegt. CONCEPT hoort bij precies dit fragment en wisselt mee.
 */
export const Titelbalk: React.FC<{naam: string; concept: boolean; breed: number; hoog: number}> = ({naam, concept, breed, hoog}) => {
  const {s} = useKlok();
  const merk = concept ? 74 : 0;
  return (
    <div style={{width: breed, height: hoog + 2, marginBottom: -2, boxSizing: 'border-box', padding: '0 5px 0 10px', background: s.kleur.vlak, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: `${s.radius}px ${s.radius}px 0 0`, boxShadow: s.schaduw}}>
      <div data-past style={{fontSize: pas(s, naam, breed - merk - 24, 18, s.letter.kop), fontWeight: s.letter.kop, letterSpacing: `${s.letter.spatie}em`, whiteSpace: 'nowrap', color: s.kleur.tekst, lineHeight: 1.15}}>{naam}</div>
      {concept && <Strook toon="label" stijl={{fontSize: 12.5, padding: '3px 7px 4px', flex: 'none'}}>CONCEPT</Strook>}
    </div>
  );
};
/** E07. De hele foto ligt precies achter het uitknipsel en verdwijnt, zodat alleen de persoon op de kaart overblijft. */
const Fotoachter: React.FC<{b: Beeld; vak: [number, number, number, number]; breed: number; hoog: number; p: number; adem: number}> = ({b, vak, breed, hoog, p, adem}) => {
  const {kleur, schaduw, radius} = useStijl();
  const [w, h] = [(vak[2] - vak[0]) * b.breedte, (vak[3] - vak[1]) * b.hoogte];
  const k = Math.min(breed / w, hoog / h);
  // Het kader van de foto om de persoon heen, in de maten van dit vak.
  const [x, y] = [(breed - w * k) / 2, hoog - h * k];
  if (p >= 1) return null;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: breed, height: hoog, overflow: 'hidden', borderRadius: radius, border: `3px solid ${kleur.kader}`, boxSizing: 'border-box', boxShadow: schaduw, opacity: 1 - p}}>
      <Img src={staticFile(b.pad)} style={{position: 'absolute', maxWidth: 'none', left: x - vak[0] * b.breedte * k - 3, top: y - vak[1] * b.hoogte * k - 3, width: b.breedte * k, height: b.hoogte * k, transform: `scale(${adem})`, transformOrigin: `${breed / 2 - x + vak[0] * b.breedte * k}px ${hoog - y + vak[1] * b.hoogte * k}px`}} />
    </div>
  );
};
export type Mens = {b?: Beeld; naam: string; rol?: string; focus?: [number, number]; zoom?: number};
/** Een persoon staat vrij op de kaart als het portret is uitgeknipt. Zonder uitknipsel staat hij in een fotokader. */
export const Persoon: React.FC<Mens & {breed: number; hoog: number; tint?: 'accent' | 'tweede' | 'label'}> = ({b, naam, rol, focus = [0.5, 0.35], zoom = 1, breed, hoog, tint = 'label'}) => {
  const {f, h, s, na, effect, ruimte} = useKlok();
  // Een groot portret krijgt een grotere naam, met dezelfde vloeiende overgang als het portret zelf.
  const groei = ruimte ? Math.min(1, Math.max(0, (hoog - 312) / 160)) : 0;
  const links = ruimte && h.v.soort !== 'duo' ? (ruimte.naam - ruimte.x) / ruimte.k + ruimte.ax * ruimte.w : 8;
  // Een lange credit schuift naar links, zodat hij helemaal in beeld blijft.
  const credit = ruimte && b && h.v.soort !== 'duo' ? Math.min(links, (s.vak.links + s.vak.breed + 56 - ruimte.x) / ruimte.k + ruimte.ax * ruimte.w - maker(b).length * 7.4 - (b.concept ? 90 : 12)) : links;
  const vrij = b?.vrij;
  const uit = vrij ? effect('uitknip') : undefined;
  const los = uit?.wijze === 'losmaken' && vrij?.vak ? uit : undefined;
  const p = uit && !los ? uit.p : na(0, 13);
  const diep = uit && !los ? 90 : 16;
  const adem = 1 + 0.012 * ((f - h.van) / 30);
  return (
    <div style={{position: 'relative', width: breed, height: hoog, flex: 'none', transform: `translateY(${(1 - p) * diep}px)`, opacity: uit && !los ? Math.min(1, p * 2) : 1}}>
      {los && <Fotoachter b={b!} vak={vrij!.vak!} breed={breed} hoog={hoog} p={los.p} adem={adem} />}
      {vrij ? <Img src={staticFile(vrij.pad)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%', filter: `${s.objectschaduw}`, transform: `scale(${adem})`, transformOrigin: '50% 100%'}} />
        : b && !b.proef ? <Fotokader b={b} breed={breed - 6} hoog={hoog - 6} focus={focus} zoom={zoom} merk={false} />
          : <svg viewBox="0 0 215 275" preserveAspectRatio="xMidYMax meet" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', filter: s.objectschaduw}}><g fill={s.kleur.derde} stroke={s.kleur.kader} strokeWidth={3}><ellipse cx={108} cy={68} rx={54} ry={65} /><path d="M3 272Q3 140 108 140T212 272Z" /></g></svg>}
      {b?.concept && !ruimte && <Strook toon="label" stijl={{position: 'absolute', left: 6, top: 8, fontSize: 12.5, padding: '3px 7px 4px'}}>CONCEPT</Strook>}
      {b?.proef && <Strook toon="label" stijl={{position: 'absolute', left: 6, top: 8, fontSize: 12.5, maxWidth: breed - 12}}>PROEF. {b.proef.status}</Strook>}
      {/* Het gezicht. Een tweede visual mag hier nooit overheen, dat meet de render. */}
      {ruimte && b && <div data-vrij="het gezicht" style={{position: 'absolute', left: '32%', width: '36%', top: '8%', height: '36%'}} />}
      <div style={{position: 'absolute', left: links, bottom: ruimte ? 20 : 16}}><Naamlabel naam={naam} onder={rol ? [{tekst: rol, toon: tint}] : []} breed={breed - 4} maat={18 + 8 * groei} klein={14 + 4 * groei} /></div>
      {b && !b.proef && <div data-past={ruimte && h.v.soort !== 'duo' ? '' : undefined} style={{position: 'absolute', left: credit, bottom: -3, fontSize: ruimte ? 14.5 : 12.5, fontWeight: s.letter.gewoon, background: s.kleur.vlak, color: s.kleur.tekst2, padding: '1px 5px 2px', whiteSpace: 'nowrap', maxWidth: ruimte && h.v.soort !== 'duo' ? undefined : breed + (ruimte ? -14 : 20), ...(ruimte ? {overflow: 'hidden', textOverflow: 'ellipsis'} : {})}}>{ruimte && b.concept && <span style={{background: s.kleur.label, color: s.kleur.opLabel, fontWeight: s.letter.sterk, padding: '1px 6px 2px', margin: '0 6px 0 -5px'}}>CONCEPT</span>}{maker(b)}</div>}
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
