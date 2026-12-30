import {fitText} from '@remotion/layout-utils';
import {Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import merk from '../../config/merk.json';
import type {Beeld, Inhoud, Scene, Tijdlijn} from '../aflevering.ts';
import {bol, projecteer, type Lens} from '../kaart/projectie.ts';
import {FPS, kleur, letter} from '../thema.ts';

/**
 * De schermlagen van het verhaaltemplate. Vaste indeling, van boven naar onder:
 * ondertitel, de handeling op de kaart, eventueel een headline, en het venster met foto, clip, getal of grafiek.
 */
const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** Vrij van de knoppen rechts en de tekst onderin bij TikTok en Reels. */
export const VENSTER = {left: 130, top: 1010, width: 780, height: 482};
const BALK = 52;
const FEL = '#FF6A1F';
const DIEP = '0 3px 5px rgba(3,9,16,.95), 0 0 22px rgba(3,9,16,.85)';
/** Komt snel op met een kleine sprong en vervaagt terwijl het volgende al verschijnt. */
const inUit = (f: number, van: number, tot: number, uit = 7) => ({
  op: interpolate(f, [van, van + 6], [0, 1], vast) * interpolate(f, [tot, tot + uit], [1, 0], vast),
  schaal: interpolate(f, [van, van + 11], [0.9, 1], {...vast, easing: Easing.out(Easing.back(2.2))}),
});

/** Donker boven en iets donkerder onder, zodat tekst ook op een witte vlag of sneeuw leesbaar is. */
export const Leesrand: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(rgba(4,11,20,.8) 0, rgba(4,11,20,.58) 330px, rgba(4,11,20,0) 470px, rgba(4,11,20,0) 1450px, rgba(4,11,20,.45) 1920px)'}} />
);

const kaal = (s: string) => s.toLowerCase().replace(/^[^\p{L}\p{N}$£€]+|[^\p{L}\p{N}%]+$/gu, '').replace(/['’]s$/, '');
export type Woordgroep = {van: number; tot: number; woorden: {tekst: string; van: number; accent: boolean}[]};
/** Hooguit drie woorden tegelijk. Een groep breekt op een leesteken en is weg zodra de volgende begint. */
export const maakWoordgroepen = (scenes: Pick<Scene, 'accent'>[], tijdlijn: Tijdlijn): Woordgroep[] => {
  const uit: Woordgroep[] = [];
  tijdlijn.scenes.forEach((s, i) => {
    const fel = new Set(scenes[i].accent.flatMap((a) => a.split(/\s+/)).map(kaal));
    for (const z of s.zinnen) {
      let nu: Woordgroep | undefined;
      for (const w of z.woorden) {
        const lang = nu ? nu.woorden.reduce((n, x) => n + x.tekst.length + 1, 0) + w.woord.length : 0;
        if (!nu || nu.woorden.length === 3 || lang > 21 || /[,.;:?!]$/.test(nu.woorden.at(-1)!.tekst)) uit.push((nu = {van: Math.round(w.begin * FPS), tot: 0, woorden: []}));
        nu.woorden.push({tekst: w.woord, van: Math.round(w.begin * FPS), accent: fel.has(kaal(w.woord))});
        nu.tot = Math.round((w.eind + 0.3) * FPS);
      }
    }
  });
  uit.forEach((g, i) => (g.tot = uit[i + 1] ? Math.min(g.tot, uit[i + 1].van) : g.tot));
  return uit;
};
export const Woorden: React.FC<{groepen: Woordgroep[]; tot: number}> = ({groepen, tot}) => {
  const f = useCurrentFrame();
  const g = f < tot ? groepen.find((x) => f >= x.van - 2 && f < x.tot - 2) : undefined;
  if (!g) return null;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 268, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: letter.tekst, fontWeight: 700, fontSize: 62, lineHeight: 1.1, letterSpacing: -0.5, textShadow: DIEP}}>
      {g.woorden.map((w, i) => (
        <span key={i} style={{color: w.accent ? '#FF8A47' : '#FFFFFF', opacity: interpolate(f, [w.van - 3, w.van + 1], [0.32, 1], vast)}}>{i ? ' ' : ''}{w.tekst}</span>
      ))}
    </div>
  );
};

/** Naam op de kaart. Een land in hoofdletters zonder stip, een stad of plek kleiner met stip. */
export const Plaatslabel: React.FC<{lens: Lens; naam: string; plaats: [number, number]; klein: boolean; boven: boolean; van: number; tot: number; onderregel?: string; onderregelVan: number}> = ({lens, naam, plaats, klein, boven, van, tot, onderregel, onderregelVan}) => {
  const f = useCurrentFrame();
  const p = projecteer(lens, bol(...plaats));
  if (!p || f < van || f >= tot + 7) return null;
  const {op, schaal} = inUit(f, van, tot);
  // Een naam mag niet van het scherm lopen of achter de ondertitel komen.
  if (p[0] < 40 || p[0] > 1040 || p[1] < 330 || p[1] > 1900) return null;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, opacity: op, transform: `translate(${p[0]}px, ${p[1]}px)`}}>
      {klein && <div style={{position: 'absolute', left: -9, top: -9, width: 18, height: 18, borderRadius: 9, background: FEL, border: '3px solid #fff', boxSizing: 'border-box', boxShadow: DIEP.split(', 0 0')[0]}} />}
      <div style={{position: 'absolute', transform: `translate(-50%, ${klein ? (boven ? '-150%' : '30%') : '-50%'}) scale(${schaal})`, whiteSpace: 'nowrap', textAlign: 'center', fontFamily: letter.tekst, fontWeight: 700, fontSize: klein ? 38 : 48, letterSpacing: klein ? 3 : 6, color: '#FFFFFF', textShadow: DIEP, textTransform: 'uppercase'}}>
        {naam}
        {onderregel && <div style={{fontSize: 30, letterSpacing: 2, color: '#FFD9C2', opacity: interpolate(f, [onderregelVan, onderregelVan + 8], [0, 1], vast)}}>{onderregel}</div>}
      </div>
    </div>
  );
};

const PROEF = 'repeating-linear-gradient(135deg, #17293A 0 34px, #1F3447 34px 68px)';
export type Mediabeeld = {bron: Beeld; titel: string; label?: string; uitleg?: string; focus: [number, number]; zoom: number; naar?: {van: number; duur: number; focus: [number, number]; zoom: number; kring?: number}; van: number; tot: number};
/** Het vaste venster. De balk zegt wat je ziet en van wie het is, ook als het archief is. */
export const Venster: React.FC<Mediabeeld> = ({bron, titel, label, uitleg, focus, zoom, naar, van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot + 7) return null;
  const {op, schaal} = inUit(f, van, tot);
  const [breed, hoog] = [VENSTER.width, VENSTER.height - BALK];
  const p = naar ? interpolate(f, [naar.van, naar.van + naar.duur * FPS], [0, 1], {...vast, easing: Easing.bezier(0.45, 0, 0.2, 1)}) : 0;
  const mix = (a: number, b: number) => a + (b - a) * p;
  // Een foto schuift zichtbaar door, zodat ook dit deel van het scherm nooit stilstaat.
  const adem = bron.soort === 'video' ? 1 : 1.02 + 0.035 * ((f - van) / FPS);
  const maat = Math.max(breed / bron.breedte, hoog / bron.hoogte) * (naar ? zoom * Math.pow(naar.zoom / zoom, p) : zoom) * adem;
  const [b, h] = [bron.breedte * maat, bron.hoogte * maat];
  const x = Math.min(0, Math.max(breed - b, breed / 2 - mix(focus[0], naar?.focus[0] ?? 0) * b));
  const y = Math.min(0, Math.max(hoog - h, hoog / 2 - mix(focus[1], naar?.focus[1] ?? 0) * h));
  const stijl: React.CSSProperties = {position: 'absolute', left: x, top: y, width: b, height: h, maxWidth: 'none'};
  const pad = bron.soort === 'video' ? `${bron.pad}/${String(Math.min(bron.frames ?? 1, f - van + 1)).padStart(4, '0')}.jpg` : bron.pad;
  const kring = naar?.kring ? interpolate(f, [naar.van + 0.55 * naar.duur * FPS, naar.van + naar.duur * FPS + 6], [0, 1], vast) : 0;
  return (
    <div style={{position: 'absolute', ...VENSTER, opacity: op, transform: `scale(${schaal})`, borderRadius: 14, overflow: 'hidden', background: '#05090E', boxShadow: '0 18px 60px rgba(2,6,11,.75)'}}>
      <div style={{height: BALK, display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px', fontFamily: letter.tekst, whiteSpace: 'nowrap', color: '#fff'}}>
        <div style={{width: 13, height: 13, borderRadius: 7, background: FEL, opacity: 0.55 + 0.45 * Math.cos(f / 6)}} />
        <div style={{flex: 1, fontWeight: 700, fontSize: 27, letterSpacing: 1, textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis'}}>{titel}</div>
        <div style={{fontWeight: 600, fontSize: 21, letterSpacing: 1.5, color: '#A9B8C4', textTransform: 'uppercase', maxWidth: 330, overflow: 'hidden', textOverflow: 'ellipsis'}}>{[label === 'File' || label === 'Archiefbeeld' ? `File${uitleg ? ` ${uitleg}` : ''}` : label === 'Illustrative image' ? 'Illustrative' : uitleg, bron.credit === 'maker onbekend' ? 'Maker unknown' : bron.credit].filter(Boolean).join(' · ')}</div>
      </div>
      <div style={{position: 'relative', height: hoog, overflow: 'hidden', background: '#000'}}>
        {bron.proef ? (
          <>
            <div style={{...stijl, background: PROEF}} />
            <div style={{position: 'absolute', inset: '0 28px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12, fontFamily: letter.tekst, color: kleur.creme}}>
              <div style={{alignSelf: 'flex-start', fontWeight: 700, fontSize: 30, color: kleur.inkt, background: kleur.oranje, borderRadius: 8, padding: '4px 16px 7px'}}>PROEFVENSTER. {bron.proef.status}</div>
              <div style={{fontWeight: 700, fontSize: 38, lineHeight: 1.16}}>{bron.proef.toont}</div>
              <div style={{fontWeight: 600, fontSize: 26, opacity: 0.85}}>{bron.proef.herkomst}</div>
            </div>
          </>
        ) : <Img src={staticFile(pad)} style={stijl} />}
        {bron.concept && <div style={{position: 'absolute', left: 16, top: 14, fontFamily: letter.tekst, fontWeight: 700, fontSize: 28, color: kleur.inkt, background: kleur.oranje, borderRadius: 8, padding: '3px 14px 6px'}}>CONCEPT, niet vrijgegeven</div>}
        {naar?.kring && kring > 0 && !bron.proef && <div style={{position: 'absolute', left: x + naar.focus[0] * b - naar.kring, top: y + naar.focus[1] * h - naar.kring, width: 2 * naar.kring, height: 2 * naar.kring, borderRadius: '50%', border: `9px solid ${FEL}`, boxSizing: 'border-box', opacity: kring, transform: `scale(${1.6 - 0.6 * kring})`}} />}
      </div>
    </div>
  );
};

/** Telt op naar de waarde en houdt daarbij de schrijfwijze aan, zoals $1.5M, 13,000 of 85%. */
export const telOp = (waarde: string, p: number) => {
  const m = waarde.match(/\d[\d,]*(\.\d+)?/);
  if (!m || p >= 1) return waarde;
  const eind = Number(m[0].replaceAll(',', ''));
  const na = m[1] ? m[1].length - 1 : 0;
  const nu = eind * (0.35 + 0.65 * p);
  return waarde.replace(m[0], nu.toLocaleString('en-US', {minimumFractionDigits: na, maximumFractionDigits: na, useGrouping: m[0].includes(',')}));
};
const Getal: React.FC<{kaart: Extract<Inhoud, {soort: 'cijfer'}>; f: number; van: number}> = ({kaart, f, van}) => {
  const p = interpolate(f, [van, van + 20], [0, 1], {...vast, easing: Easing.out(Easing.cubic)});
  const maat = Math.min(210, 1500 / Math.max(4, kaart.waarde.length));
  return (
    <div style={{position: 'absolute', inset: '-40px -130px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', background: 'radial-gradient(closest-side, rgba(3,8,14,.9) 0, rgba(3,8,14,.78) 45%, rgba(3,8,14,0) 100%)', fontFamily: letter.tekst, fontWeight: 700, color: '#fff', textShadow: DIEP}}>
      {kaart.boven && <div style={{fontSize: 44, lineHeight: 1.1}}>{kaart.boven}</div>}
      <div style={{fontWeight: 800, fontFamily: letter.kop, fontSize: maat, lineHeight: 0.98, color: FEL, fontVariantNumeric: 'tabular-nums', letterSpacing: -1, transform: `scale(${1 + 0.05 * Math.exp(-Math.max(0, f - van - 20) / 5) * (p >= 1 ? 1 : 0) + 0.008 * Math.sin(f / 12)})`}}>{telOp(kaart.waarde, p)}</div>
      <div style={{fontSize: 44, lineHeight: 1.12, maxWidth: 760}}>{kaart.onder}{kaart.per ? ` ${kaart.per}` : ''}</div>
      <div style={{marginTop: 10, fontWeight: 600, fontSize: 24, color: '#A9B8C4', textShadow: 'none'}}>{kaart.bron}</div>
    </div>
  );
};

type Punt = {naam: string; waarde: number; van?: number; hoofd: boolean};
const Balken: React.FC<{kaart: Extract<Inhoud, {soort: 'grafiek'}>; punten: Punt[]; f: number; van: number}> = ({kaart, punten, f, van}) => {
  const top = Math.max(...punten.map((p) => p.waarde));
  const rij = Math.min(84, 330 / punten.length);
  return (
    <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: 'rgba(5,10,16,.9)', boxShadow: '0 18px 60px rgba(2,6,11,.75)', padding: '22px 28px', boxSizing: 'border-box', fontFamily: letter.tekst, color: '#fff', display: 'flex', flexDirection: 'column'}}>
      <div style={{fontWeight: 700, fontSize: 33, lineHeight: 1.12}}>{kaart.boven}</div>
      <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10}}>
        {punten.map((p, i) => {
          const begin = p.van ?? van + 5 + i * 5;
          const q = interpolate(f, [begin, begin + 18], [0, 1], {...vast, easing: Easing.out(Easing.cubic)});
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, height: rij - 10}}>
              <div style={{width: 210, fontWeight: 700, fontSize: 31, lineHeight: 1, textAlign: 'right', opacity: 0.45 + 0.55 * q}}>{p.naam}</div>
              <div style={{width: 330, height: '78%'}}><div style={{height: '100%', width: `${(100 * p.waarde * q) / top}%`, borderRadius: 5, background: p.hoofd ? FEL : '#7F93A3'}} /></div>
              <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: 46, whiteSpace: 'nowrap', opacity: q}}>{(p.waarde * q).toLocaleString('en-US', {minimumFractionDigits: kaart.decimalen, maximumFractionDigits: kaart.decimalen})}</div>
            </div>
          );
        })}
      </div>
      <div style={{fontWeight: 600, fontSize: 24, color: '#A9B8C4'}}>{kaart.eenheid} · {kaart.bron}</div>
    </div>
  );
};

/** Getal of grafiek op dezelfde plek als het venster, dus in de film wisselen ze elkaar af. */
export const Vlakkaart: React.FC<{kaart: Inhoud; punten: Punt[]; van: number; tot: number}> = ({kaart, punten, van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot + 7) return null;
  const {op, schaal} = inUit(f, van, tot);
  return (
    <div style={{position: 'absolute', ...VENSTER, opacity: op, transform: `scale(${schaal})`}}>
      {kaart.soort === 'cijfer' ? <Getal kaart={kaart} f={f} van={van} /> : kaart.soort === 'grafiek' ? <Balken kaart={kaart} punten={punten} f={f} van={van} /> : null}
    </div>
  );
};

const MAAND = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export type Headline = {uitgever: string; datum: string; kop: string; markeer: string; van: number; tot: number};
/** De kop van het artikel, boven het venster. Een markeerstift loopt over de woorden waar het om gaat. */
export const Artikel: React.FC<Headline & {alleen: boolean}> = ({uitgever, datum, kop, markeer, van, tot, alleen}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot + 7) return null;
  const {op, schaal} = inUit(f, van, tot);
  const [j, m, d] = datum.split('-').map(Number);
  const begin = kop.indexOf(markeer);
  const stift = interpolate(f, [van + 8, van + 14 + markeer.length * 0.9], [0, markeer.length], vast);
  return (
    <div style={{position: 'absolute', left: 90, width: 860, ...(alleen ? {top: 1090} : {bottom: 1920 - VENSTER.top + 14}), opacity: op, transform: `scale(${schaal}) translateY(${(1 - op) * 24}px)`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 18px 60px rgba(2,6,11,.7)', fontFamily: letter.tekst}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#05090E', color: '#fff', padding: '9px 24px 11px', fontWeight: 700, fontSize: 28, letterSpacing: 1}}>
        <span style={{textTransform: 'uppercase'}}>{uitgever}</span>
        <span style={{fontWeight: 600, fontSize: 22, color: '#A9B8C4'}}>{d} {MAAND[m - 1]} {j}</span>
      </div>
      <div style={{background: '#FBFAF7', color: '#10181F', padding: '11px 24px 14px'}}>
        <div style={{fontWeight: 700, fontSize: kop.length > 70 ? 37 : 44, lineHeight: 1.14}}>
          {[...kop].map((c, i) => <span key={i} style={i >= begin && i < begin + stift ? {background: '#FFC9A3'} : undefined}>{c}</span>)}
        </div>
      </div>
    </div>
  );
};

const VORM: Record<Scene['tekens'][number]['teken'], React.ReactNode> = {
  vraag: <><path d="M36 40a15 15 0 1 1 20 14c-4 2-6 4-6 10" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" /><circle cx="50" cy="78" r="6.5" /></>,
  klok: <><circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="8" /><path d="M50 34v17l12 7" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" /></>,
  hamer: <><rect x="34" y="24" width="30" height="20" rx="3" transform="rotate(35 49 34)" /><rect x="46" y="42" width="9" height="36" rx="4" transform="rotate(35 50 44)" /><rect x="50" y="74" width="28" height="7" rx="3" /></>,
  stem: <><rect x="24" y="50" width="52" height="28" rx="3" /><path d="M37 50V24h26v26" /><path d="M43 37l5 5 9-10" fill="none" stroke="#fff" strokeWidth="5" /></>,
  vliegtuig: <path d="M50 18c4 0 5 5 5 11v9l25 16v7l-25-7v15l8 6v5l-13-4-13 4v-5l8-6V54l-25 7v-7l25-16v-9c0-6 1-11 5-11z" />,
  huis: <path d="M50 21L20 48h9v30h15V60h12v18h15V48h9z" />,
  slot: <><rect x="28" y="45" width="44" height="34" rx="5" /><path d="M36 45V36a14 14 0 0 1 28 0v9" fill="none" stroke="currentColor" strokeWidth="8" /></>,
  vink: <path d="M27 52l16 16 31-35" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />,
  kalender: <><rect x="24" y="28" width="52" height="50" rx="6" fill="none" stroke="currentColor" strokeWidth="7" /><rect x="24" y="28" width="52" height="15" /><path d="M36 20v12M64 20v12" stroke="currentColor" strokeWidth="7" /></>,
  telefoon: <path d="M31 24l12-3 7 17-8 6c3 8 8 13 15 16l6-8 16 8-3 12c-1 4-4 6-8 6C46 78 24 56 24 33c0-5 3-8 7-9z" />,
  geld: <text x="50" y="72" textAnchor="middle" fontSize="62" fontWeight="800" fontFamily={letter.kop}>$</text>,
  ambassade: <path d="M50 20L20 38v6h60v-6zM26 49h9v21h-9zM45 49h10v21H45zM65 49h9v21h-9zM20 73h60v7H20z" />,
};
/** Rond pictogram linksboven de handeling, zodat een besluit of twijfel ook zonder geluid te zien is. */
export const Teken: React.FC<{teken: keyof typeof VORM; verbod: boolean; tekst?: string; van: number; tot: number}> = ({teken, verbod, tekst, van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot + 7) return null;
  const {op, schaal} = inUit(f, van, tot);
  const streep = interpolate(f, [van + 7, van + 15], [0, 1], vast);
  return (
    <svg viewBox="0 0 100 100" width={176} height={176} style={{position: 'absolute', left: 72, top: 390, opacity: op, transform: `scale(${schaal * (1 + 0.02 * Math.sin(f / 9))}) rotate(${2.5 * Math.sin(f / 13)}deg)`, color: '#10181F', fill: 'currentColor', filter: 'drop-shadow(0 8px 18px rgba(2,6,11,.6))'}}>
      <circle cx="50" cy="50" r="46" fill="#fff" stroke={FEL} strokeWidth="6" />
      {VORM[teken]}
      {teken === 'kalender' && tekst && <text x="50" y="68" textAnchor="middle" fontSize="21" fontWeight="800" fontFamily={letter.tekst}>{tekst}</text>}
      {verbod && <path d={`M18 18L${18 + 64 * streep} ${18 + 64 * streep}`} stroke={FEL} strokeWidth="8" />}
    </svg>
  );
};

const metaal: React.CSSProperties = {background: 'linear-gradient(#FFFFFF 15%, #C3D0DA 60%, #7C92A3)', WebkitBackgroundClip: 'text', color: 'transparent'};
const groot = (tekst: string, breed: number, max: number) => Math.min(max, fitText({text: tekst, withinWidth: breed, fontFamily: letter.kop, fontWeight: 800}).fontSize);
/** Het eerste beeld: de grootste gebeurtenis in een paar woorden, half achter de aarde. Vanaf het eerste frame leesbaar. */
export const Begin: React.FC<{bovenregel: string; kop: string; klok: boolean; tot: number}> = ({bovenregel, kop, klok, tot}) => {
  const f = useCurrentFrame();
  if (f >= tot) return null;
  const weg = interpolate(f, [tot - 9, tot], [0, 1], vast);
  const p = Math.min(1, f / Math.max(1, tot - 8));
  const min = Math.round(24 * 60 * (1 - p));
  const tijd = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top: 178, textAlign: 'center', opacity: 1 - weg, transform: `translateY(${-60 * weg}px) scale(${1 + 0.03 * p})`, color: '#fff'}}>
      <div style={{fontFamily: letter.tekst, fontWeight: 700, fontSize: 48, letterSpacing: 9, textTransform: 'uppercase'}}>{bovenregel}</div>
      <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: groot(kop, 940, 400), lineHeight: 0.98, whiteSpace: 'nowrap', ...metaal}}>{kop}</div>
      {klok && <div style={{display: 'inline-block', marginTop: 6, padding: '4px 30px 10px', border: `5px solid ${FEL}`, borderRadius: 16, background: 'rgba(5,10,16,.8)', color: FEL, fontFamily: letter.kop, fontWeight: 800, fontSize: 108, lineHeight: 1, fontVariantNumeric: 'tabular-nums', textShadow: `0 0 26px ${FEL}`}}>{tijd}</div>}
    </div>
  );
};

/** Het volgscherm achter en onder de draaiende aarde. Zonder naam in config/merk.json blijft het neutraal. */
export const Volgtitel: React.FC<{van: number}> = ({van}) => {
  const f = useCurrentFrame();
  if (f < van) return null;
  const p = interpolate(f, [van, van + 14], [0, 1], {...vast, easing: Easing.out(Easing.cubic)});
  const naam = merk.naam || 'FOR MORE';
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top: 170, textAlign: 'center', opacity: p, transform: `translateY(${70 * (1 - p)}px)`, color: '#fff'}}>
      <div style={{fontFamily: letter.tekst, fontWeight: 700, fontSize: 52, letterSpacing: 12}}>FOLLOW</div>
      <div style={{fontFamily: letter.kop, fontWeight: 800, fontSize: groot(naam, 940, 330), lineHeight: 1, whiteSpace: 'nowrap', ...metaal}}>{naam}</div>
    </div>
  );
};
export const Volgknop: React.FC<{van: number}> = ({van}) => {
  const f = useCurrentFrame();
  if (f < van) return null;
  const p = interpolate(f, [van + 5, van + 16], [0, 1], {...vast, easing: Easing.out(Easing.back(1.8))});
  const druk = van + 32;
  const gevolgd = f >= druk;
  const hand = interpolate(f, [van + 12, druk - 2], [1, 0], {...vast, easing: Easing.inOut(Easing.cubic)});
  return (
    <>
      <div style={{position: 'absolute', left: 290, width: 500, top: 1330, textAlign: 'center', padding: '18px 0 26px', borderRadius: 60, background: gevolgd ? '#24323F' : FEL, color: '#fff', fontFamily: letter.tekst, fontWeight: 700, fontSize: 58, opacity: p, transform: `scale(${p * (1 - 0.09 * Math.exp(-(((f - druk) / 3) ** 2)))})`, boxShadow: '0 14px 44px rgba(2,6,11,.6)'}}>{gevolgd ? '✓ Following' : '+ Follow'}</div>
      <svg viewBox="0 0 24 24" width={110} height={110} style={{position: 'absolute', left: 640 + 90 * hand, top: 1400 + 200 * hand, opacity: p, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.6))'}}>
        <path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l5.6 1.1c1.4.3 2.4 1.5 2.4 2.9 0 3.6-1.6 8-5.5 8H12c-1.6 0-2.8-.7-3.7-2L4.6 14.700c-.9-1.300.8-2.900 2.100-1.900L9 14.600z" fill="#fff" stroke="#10181F" strokeWidth="1" />
      </svg>
    </>
  );
};
