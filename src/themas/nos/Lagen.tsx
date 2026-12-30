import {fitText} from '@remotion/layout-utils';
import {Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import merk from '../../../config/merk.json';
import type {Inhoud} from '../../aflevering.ts';
import {bol, projecteer, type Lens} from '../../kaart/projectie.ts';
import {uitsnede} from '../../lagen/uitsnede.ts';
import {telOp, VORM} from '../../lagen/Verhaal.tsx';
import type {Ondertitel} from '../../ondertitels.ts';
import type {Plan} from '../../plan.ts';
import {FPS} from '../../maten.ts';
import {inUit, ONDER_ARTIKEL, smalheid, vakVan, type Bericht, type Hoofd} from './regie.ts';
import {beweging, kleuren, letter, maten, raster, vorm, zone} from './tokens.ts';

/** De schermlagen van het thema NOS: effen vlakken, zwarte letters, één rood accent en links één vaste lijn. */
const vast = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const basis: React.CSSProperties = {fontFamily: letter.familie, color: kleuren.tekst, letterSpacing: letter.spatie};
const passend = (tekst: string, breed: number, max: number, min: number) => Math.max(min, Math.min(max, fitText({text: tekst, withinWidth: breed, fontFamily: letter.familie, fontWeight: letter.kop, letterSpacing: letter.spatie, validateFontIsLoaded: false}).fontSize));
/** Een vlak dat van links openschuift, zoals de naambalk in een nieuwsvideo. */
const open = (p: number) => (p < 1 ? `inset(-4px ${100 * (1 - p)}% -4px 0)` : undefined);

/** Het effen onderste deel van het scherm, voor getallen en artikelen. */
export const Onderhelft: React.FC<{vlak: [number, number][]}> = ({vlak}) => {
  const f = useCurrentFrame();
  const nu = vlak.find(([a, b]) => f >= a - 3 && f < b + 5);
  if (!nu) return null;
  const y = interpolate(f, [nu[0] - 3, nu[0] + 8], [1, 0], {...vast, easing: beweging.in}) + interpolate(f, [nu[1] - 5, nu[1] + 5], [0, 1], {...vast, easing: beweging.wissel});
  return <div style={{position: 'absolute', left: 0, right: 0, top: raster.naad, bottom: 0, background: kleuren.wit, transform: `translateY(${100 * Math.min(1, y)}%)`}} />;
};

const PROEF = `repeating-linear-gradient(135deg, ${kleuren.vlak} 0 34px, #E3E8EC 34px 68px)`;
/** Foto of clip, met onder in beeld een naambalk: zwart op wit wat je ziet, in rood wat voor beeld het is. */
export const Venster: React.FC<{h: Extract<Hoofd, {soort: 'venster'}>; lens: Lens}> = ({h, lens}) => {
  const f = useCurrentFrame();
  if (f < h.van || f >= h.tot) return null;
  const {bron, titel, label, uitleg, naar} = h.venster;
  const v = vakVan(h, f);
  const vol = h.opzet === 'breed' ? 1 : smalheid(h, f);
  const {p, weg, op} = inUit(f, h.van, h.tot);
  const {x, y, b, h: hoog, stijl, pad, kring} = uitsnede({...h.venster, van: h.van}, v.width, v.height, f);
  const balk = h.van <= 0 ? 1 : interpolate(f, [h.van + 5, h.van + 14], [0, 1], {...vast, easing: beweging.in});
  const archief = label === 'File' || label === 'Archiefbeeld';
  const aard = [archief ? 'File' : label === 'Illustrative image' ? 'Illustrative' : null, uitleg].filter(Boolean).join(' ');
  const punt = h.plek && h.opzet === 'plek' && vol < 0.5 ? projecteer(lens, bol(...h.plek)) : null;
  const lijnX = punt ? Math.min(v.left + v.width - 60, Math.max(v.left + 60, punt[0])) : 0;
  // Volle breedte schuift van onderen op, een los venster komt licht van dieper.
  const begin = h.van <= 0 ? 1 : p;
  const beweeg = vol > 0.5 && h.opzet === 'breed' ? `translateY(${(1 - begin) * 140 + weg * 40}px)` : `translateY(${(1 - begin) * beweging.weg}px) scale(${0.975 + 0.025 * begin})`;
  const zicht = h.van <= 0 ? 1 - weg : op;
  const onder = h.opzet === 'breed' ? Math.max(20, v.top + v.height - raster.onderkant) : 20;
  const links = Math.max(0, raster.links - v.left) * (vol > 0.5 ? 1 : 0);
  const straal = vorm.radius * (1 - vol);
  return (
    <>
      {punt && punt[1] < v.top && <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity: zicht}}>
        <path d={`M${punt[0]} ${punt[1] + 14}L${lijnX} ${punt[1] + 14 + (v.top - punt[1] - 14) * begin}`} stroke="#fff" strokeWidth={8} /><path d={`M${punt[0]} ${punt[1] + 14}L${lijnX} ${punt[1] + 14 + (v.top - punt[1] - 14) * begin}`} stroke={kleuren.tekst} strokeWidth={3} />
      </svg>}
      <div style={{position: 'absolute', ...v, opacity: zicht, transform: beweeg}}>
        <div style={{position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: straal, background: kleuren.vlak, boxShadow: vol > 0.5 ? undefined : vorm.schaduw, outline: vol > 0.5 ? undefined : `6px solid ${kleuren.wit}`}}>
          {bron.proef ? (
            <>
              <div style={{...stijl, background: PROEF}} />
              <div style={{...basis, position: 'absolute', inset: '60px 40px 110px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12}}>
                <div style={{alignSelf: 'flex-start', fontWeight: letter.sterk, fontSize: 28, color: kleuren.wit, background: kleuren.donker, padding: '4px 14px 6px'}}>PROEFVENSTER. {bron.proef.status}</div>
                <div style={{fontWeight: letter.sterk, fontSize: 38, lineHeight: 1.16}}>{bron.proef.toont}</div>
                <div style={{fontWeight: letter.gewoon, fontSize: 26, color: kleuren.tekst2}}>{bron.proef.herkomst}</div>
              </div>
            </>
          ) : <Img src={staticFile(pad)} style={stijl} />}
          {naar?.kring && kring > 0 && !bron.proef && <div style={{position: 'absolute', left: x + naar.focus[0] * b - naar.kring, top: y + naar.focus[1] * hoog - naar.kring, width: 2 * naar.kring, height: 2 * naar.kring, borderRadius: '50%', border: `6px solid ${kleuren.rood}`, outline: '3px solid #fff', boxSizing: 'border-box', opacity: kring, transform: `scale(${1.25 - 0.25 * kring})`}} />}
        </div>
        {bron.concept && <div style={{...basis, position: 'absolute', left: links || 20, top: vol > 0.5 ? 56 : 18, fontWeight: letter.sterk, fontSize: 24, letterSpacing: 0, color: kleuren.wit, background: 'rgba(32,33,36,.82)', padding: '4px 12px 5px'}}>CONCEPT, niet vrijgegeven</div>}
        <div style={{...basis, position: 'absolute', left: links || (h.opzet === 'breed' ? raster.links : 0), bottom: onder, maxWidth: raster.tekstbreed, clipPath: open(balk)}}>
          <div style={{display: 'inline-block', background: kleuren.wit, padding: '5px 18px 8px', fontWeight: letter.kop, fontSize: maten.titel, lineHeight: 1.12}}>{titel}</div>
          <div style={{display: 'flex'}}>
            {aard && <div style={{background: kleuren.rood, color: kleuren.wit, padding: '4px 18px 6px', fontWeight: letter.sterk, fontSize: maten.bron, lineHeight: 1.15}}>{aard}</div>}
            <div style={{background: kleuren.donker, color: kleuren.wit, padding: '4px 18px 6px', fontWeight: letter.gewoon, fontSize: maten.bron, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 620}}>{bron.credit === 'maker onbekend' ? 'Maker unknown' : bron.credit}</div>
          </div>
        </div>
      </div>
    </>
  );
};

/** Bij een verandering in procenten: de oude hoogte en de nieuwe, vanaf nul en op dezelfde schaal. */
const Verschil: React.FC<{deel: number; p: number; hoog: number}> = ({deel, p, hoog}) => {
  const top = Math.max(1, 1 + deel);
  const [voor, na] = [hoog / top, (hoog * (1 + deel * p)) / top];
  return (
    <svg width={250} height={hoog + 4} style={{flex: 'none'}}>
      <rect x={0} y={hoog - voor} width={100} height={voor} fill={kleuren.lijn} />
      <rect x={130} y={hoog - na} width={100} height={na} fill={kleuren.rood} />
      <line x1={0} x2={240} y1={hoog - voor} y2={hoog - voor} stroke={kleuren.tekst2} strokeWidth={2.5} strokeDasharray="7 7" />
      <line x1={0} x2={240} y1={hoog + 1.5} y2={hoog + 1.5} stroke={kleuren.tekst} strokeWidth={3} />
    </svg>
  );
};
/** Een jaartal telt niet op, want onderweg zou er een verkeerd jaar staan. */
const JAAR = /^(19|20)\d\d$/;
const Getal: React.FC<{kaart: Extract<Inhoud, {soort: 'cijfer'}>; f: number; van: number; smal: number; hoog: number}> = ({kaart, f, van, smal, hoog}) => {
  const p = interpolate(f, [van + 1, van + beweging.cijfer + 4], [0, 1], {...vast, easing: beweging.in});
  const procent = kaart.waarde.match(/^([+\-−])(\d+(?:\.\d+)?)%$/);
  const deel = procent ? ((procent[1] === '+' ? 1 : -1) * Number(procent[2])) / 100 : 0;
  const grafiek = !!procent && deel >= -1 && deel <= 3;
  const max = maten.cijfer + (maten.cijferCompact - maten.cijfer) * smal;
  const maat = passend(kaart.waarde, raster.tekstbreed - (grafiek ? 290 : 0), max, 70);
  return (
    <div style={{...basis, position: 'absolute', inset: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 30}}>
      <div style={{flex: 1}}>
        {kaart.boven && <div style={{fontWeight: letter.sterk, fontSize: maten.uitleg - 6 * smal, lineHeight: 1.1}}>{kaart.boven}</div>}
        <div style={{fontWeight: letter.kop + 50, fontSize: maat, lineHeight: 1.02, letterSpacing: '-0.035em', whiteSpace: 'nowrap', color: kleuren.rood, fontVariantNumeric: 'tabular-nums', marginLeft: -maat * 0.035}}>{JAAR.test(kaart.waarde) ? kaart.waarde : telOp(kaart.waarde, p)}</div>
        <div style={{fontWeight: letter.sterk, fontSize: maten.uitleg - 6 * smal, lineHeight: 1.12, textWrap: 'balance', marginTop: 4}}>{kaart.onder}{kaart.per ? ` ${kaart.per}` : ''}</div>
        <div style={{fontWeight: letter.gewoon, fontSize: maten.bron, lineHeight: 1.2, letterSpacing: 0, color: kleuren.tekst2, marginTop: 14 - 6 * smal}}>{kaart.bron}</div>
      </div>
      {grafiek && <Verschil deel={deel} p={p} hoog={hoog * 0.8} />}
    </div>
  );
};

type Kaartje = Extract<Hoofd, {soort: 'kaartje'}>['kaartje'];
const Balken: React.FC<{kaart: Extract<Inhoud, {soort: 'grafiek'}>; punten: Kaartje['punten']; f: number; van: number; hoog: number}> = ({kaart, punten, f, van, hoog}) => {
  const top = Math.max(...punten.map((p) => p.waarde));
  const rij = Math.min(86, (hoog - 120) / punten.length);
  const getal = (n: number) => n.toLocaleString('en-US', {minimumFractionDigits: kaart.decimalen, maximumFractionDigits: kaart.decimalen});
  return (
    <div style={{...basis, position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column'}}>
      <div style={{fontWeight: letter.kop, fontSize: 40, lineHeight: 1.12, textWrap: 'balance'}}>{kaart.boven}</div>
      <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        {punten.map((p, i) => {
          const begin = p.van ?? van + 5 + i * 4;
          const q = interpolate(f, [begin, begin + beweging.cijfer], [0, 1], {...vast, easing: beweging.in});
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', height: rij, borderLeft: `3px solid ${kleuren.tekst}`, marginLeft: 220, position: 'relative'}}>
              <div style={{position: 'absolute', right: '100%', marginRight: 18, width: 200, textAlign: 'right', fontWeight: p.hoofd ? letter.kop : letter.gewoon, fontSize: 32, lineHeight: 1, opacity: 0.4 + 0.6 * q}}>{p.naam}</div>
              <div style={{height: '64%', width: (430 * p.waarde * q) / top, background: p.hoofd ? kleuren.rood : kleuren.context}} />
              <div style={{marginLeft: 16, fontWeight: letter.kop, fontSize: 40, color: p.hoofd ? kleuren.rood : kleuren.tekst, fontVariantNumeric: 'tabular-nums', opacity: q}}>{getal(p.waarde * q)}</div>
            </div>
          );
        })}
      </div>
      <div style={{fontWeight: letter.gewoon, fontSize: maten.bron, letterSpacing: 0, color: kleuren.tekst2}}>{kaart.eenheid} · {kaart.bron}</div>
    </div>
  );
};
export const Vlakkaart: React.FC<{h: Extract<Hoofd, {soort: 'kaartje'}>}> = ({h}) => {
  const f = useCurrentFrame();
  if (f < h.van || f >= h.tot) return null;
  const v = vakVan(h, f);
  const {op, y} = inUit(f, h.van, h.tot, beweging.kop);
  const {kaart, punten} = h.kaartje;
  return (
    <div style={{position: 'absolute', ...v, opacity: op, transform: `translateY(${y}px)`}}>
      {kaart.soort === 'cijfer' ? <Getal kaart={kaart} f={f} van={h.van} smal={smalheid(h, f)} hoog={v.height} /> : kaart.soort === 'grafiek' ? <Balken kaart={kaart} punten={punten} f={f} van={h.van} hoog={v.height} /> : null}
    </div>
  );
};

const MAAND = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** De kop van het artikel als citaat: links een rode lijn, bron en datum klein, de kop groot. */
export const Artikel: React.FC<{a: Bericht}> = ({a}) => {
  const f = useCurrentFrame();
  if (f < a.van || f >= a.tot) return null;
  const {uitgever, datum, kop, markeer} = a.kaart;
  const {p, op, y} = inUit(f, a.van, a.tot, beweging.kaart);
  const [j, m, d] = datum.split('-').map(Number);
  const begin = kop.indexOf(markeer);
  const stift = interpolate(f, [a.van + 9, a.van + 14 + markeer.length * 0.8], [0, markeer.length], vast);
  const maat = a.onder ? (kop.length > 78 ? maten.kaartkopMin + 6 : kop.length > 60 ? 43 : maten.kaartkop) : kop.length > 90 ? 58 : kop.length > 66 ? 66 : 72;
  return (
    <div style={{...basis, position: 'absolute', left: raster.links, width: raster.tekstbreed, ...(a.onder ? {top: ONDER_ARTIKEL} : {top: (raster.naad + raster.onderkant) / 2 + 22}), opacity: op, transform: `translateY(${y}px)${a.onder ? '' : ' translateY(-50%)'}`, paddingLeft: 26, boxSizing: 'border-box'}}>
      <div style={{position: 'absolute', left: 0, top: 4, bottom: 4, width: 7, background: kleuren.rood, transformOrigin: 'top', transform: `scaleY(${p})`}} />
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: a.onder ? 27 : 32, lineHeight: 1.15}}>
        <span style={{fontWeight: letter.kop}}>{uitgever}</span>
        <span style={{fontWeight: letter.gewoon, color: kleuren.tekst2, letterSpacing: 0}}>{d} {MAAND[m - 1]} {j}</span>
      </div>
      <div style={{fontWeight: letter.kop, fontSize: maat, lineHeight: 1.13, marginTop: a.onder ? 6 : 14, textWrap: 'balance'}}>
        {[[0, begin], [begin, begin + stift], [begin + stift, kop.length]].map(([q, r], i) => <span key={i} style={i === 1 ? {background: `linear-gradient(transparent 6%, ${kleuren.zachtrood} 6% 94%, transparent 94%)`} : undefined}>{kop.slice(Math.round(q), Math.round(r))}</span>)}
      </div>
    </div>
  );
};

/** Eén regel, altijd op dezelfde plek op de naad tussen kaart en beeld. Wat nog komt is grijs, een kernwoord is rood. */
export const Ondertitels: React.FC<{blokken: Ondertitel[]; accent: Set<number>; van: number; tot: number}> = ({blokken, accent, van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const nu = blokken.find((o) => f >= Math.round(o.begin * FPS) - 2 && f < Math.round(o.eind * FPS) - 2);
  if (!nu) return null;
  const woorden = nu.regels.flat();
  return (
    <div style={{...basis, position: 'absolute', left: 0, right: 0, top: raster.naad - 43, height: 86, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: kleuren.wit, height: 86, padding: '0 26px', display: 'flex', alignItems: 'center', fontWeight: letter.kop, fontSize: maten.ondertitel, whiteSpace: 'pre', boxShadow: '0 2px 12px rgba(32,44,56,.16)'}}>
        {woorden.map((w, i) => {
          const begin = Math.round(w.begin * FPS);
          return <span key={i} style={{color: f < begin - 1 ? '#9AA3AB' : accent.has(begin) ? kleuren.rood : kleuren.tekst}}>{i ? ' ' : ''}{w.woord}</span>;
        })}
      </div>
    </div>
  );
};

const AFKORTING = /^(EU|US|USA|UK|UN|NATO|NAVO|VN|VS|AI|WHO|FBI|CIA|ICC|G7|G20|TV|KNMI|NS)$/;
/** Een kop in alleen hoofdletters leest rustiger in gewone schrijfwijze. De woorden zelf veranderen niet. */
export const gewoon = (s: string) => (s === s.toUpperCase() && /\p{L}{5}/u.test(s) ? s.split(' ').map((w) => (AFKORTING.test(w) ? w : w[0] + w.slice(1).toLowerCase())).join(' ') : s);
export const Begin: React.FC<{bovenregel: string; kop: string; klok: boolean; tot: number}> = ({bovenregel, kop, klok, tot}) => {
  const f = useCurrentFrame();
  if (f >= tot) return null;
  const weg = interpolate(f, [tot - 7, tot], [0, 1], {...vast, easing: beweging.wissel});
  const tekst = gewoon(kop);
  const maat = passend(tekst, 820, maten.kop, maten.kopMin);
  const min = Math.round(24 * 60 * (1 - Math.min(1, f / Math.max(1, tot - 8))));
  return (
    <div style={{...basis, position: 'absolute', left: raster.links, top: zone.boven + 16, whiteSpace: 'nowrap', opacity: 1 - weg, transform: `translateX(${-30 * weg}px)`}}>
      <div style={{display: 'inline-block', background: kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, fontSize: 50, lineHeight: 1, padding: '11px 24px 15px'}}>{bovenregel}</div>
      <div />
      <div style={{display: 'inline-block', background: kleuren.wit, fontWeight: letter.kop + 50, fontSize: maat, lineHeight: 1, letterSpacing: '-0.03em', padding: '6px 26px 20px 20px', boxShadow: vorm.schaduw}}>{tekst}</div>
      {klok && <><div /><div style={{display: 'inline-block', background: kleuren.donker, color: kleuren.wit, fontWeight: letter.kop, fontSize: 76, lineHeight: 1, padding: '10px 24px 14px', fontVariantNumeric: 'tabular-nums'}}>{`${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`}</div></>}
    </div>
  );
};

/** Pictogram in een witte cirkel, rood, zonder rand. */
export const Teken: React.FC<Plan['tekens'][number]> = ({teken, verbod, tekst, van, tot}) => {
  const f = useCurrentFrame();
  if (f < van || f >= tot) return null;
  const {op, y, schaal} = inUit(f, van, tot, beweging.klein + 2);
  const streep = interpolate(f, [van + 6, van + 14], [0, 1], {...vast, easing: beweging.in});
  return (
    <svg viewBox="0 0 100 100" width={160} height={160} style={{position: 'absolute', left: raster.links, top: zone.boven + 16, opacity: op, transform: `translateY(${y}px) scale(${schaal})`, color: kleuren.rood, fill: 'currentColor', filter: 'drop-shadow(0 5px 12px rgba(32,44,56,.2))'}}>
      <circle cx="50" cy="50" r="48" fill="#fff" />
      <g transform="translate(9 9) scale(.82)">{VORM[teken]}</g>
      {teken === 'kalender' && tekst && <text x="50" y="64" textAnchor="middle" fontSize="18" fontWeight="800" fontFamily={letter.familie}>{tekst}</text>}
      {verbod && <><path d={`M19 19L${19 + 62 * streep} ${19 + 62 * streep}`} stroke="#fff" strokeWidth="13" /><path d={`M19 19L${19 + 62 * streep} ${19 + 62 * streep}`} stroke={kleuren.tekst} strokeWidth="6" /></>}
    </svg>
  );
};

/** Het volgscherm: de lichte bol, een zwarte kop en één rode knop die wordt ingedrukt. */
export const Slot: React.FC<{van: number}> = ({van}) => {
  const f = useCurrentFrame();
  if (f < van) return null;
  const regel = (i: number) => interpolate(f, [van + 4 + i * 4, van + 13 + i * 4], [0, 1], {...vast, easing: beweging.in});
  const naam = merk.naam || 'for more';
  const druk = van + 32;
  const gevolgd = f >= druk;
  const hand = interpolate(f, [van + 14, druk - 2], [1, 0], {...vast, easing: beweging.wissel});
  const knop = interpolate(f, [van + 8, van + 18], [0, 1], {...vast, easing: beweging.in});
  return (
    <>
      <div style={{...basis, position: 'absolute', left: raster.links, top: zone.boven + 20, fontWeight: letter.kop + 50, letterSpacing: '-0.035em', lineHeight: 0.98, whiteSpace: 'nowrap'}}>
        {['Follow', naam].map((t, i) => <div key={i} style={{overflow: 'hidden', paddingBottom: 14, marginBottom: -8}}><div style={{fontSize: i ? passend(naam, 860, 160, 80) : 160, transform: `translateY(${110 * (1 - regel(i))}%)`}}>{t}{i === 1 && <span style={{color: kleuren.rood}}>.</span>}</div></div>)}
      </div>
      <div style={{...basis, position: 'absolute', left: raster.links, top: 1420, minWidth: 420, textAlign: 'center', boxSizing: 'border-box', padding: '20px 48px 26px', borderRadius: vorm.radius, background: gevolgd ? kleuren.tekst : kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, fontSize: 60, lineHeight: 1.1, opacity: knop, transform: `translateY(${24 * (1 - knop)}px) scale(${1 - 0.05 * Math.exp(-(((f - druk) / 3) ** 2))})`}}>{gevolgd ? '✓ Following' : 'Follow'}</div>
      <svg viewBox="0 0 24 24" width={100} height={100} style={{position: 'absolute', left: 440 + 110 * hand, top: 1500 + 150 * hand, opacity: knop, filter: 'drop-shadow(0 3px 6px rgba(32,44,56,.35))'}}>
        <path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l5.6 1.1c1.4.3 2.4 1.5 2.4 2.9 0 3.6-1.6 8-5.5 8H12c-1.6 0-2.8-.7-3.7-2L4.6 14.7c-.9-1.3.8-2.9 2.1-1.9L9 14.6z" fill="#fff" stroke={kleuren.tekst} strokeWidth="1.2" />
      </svg>
    </>
  );
};

/** Alleen tijdens het ontwerpen: de randen waar de apps hun eigen knoppen en tekst zetten. */
export const Zones: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, border: '0 solid rgba(227,6,19,.22)', borderTopWidth: zone.boven, borderBottomWidth: zone.onder, borderLeftWidth: zone.links, borderRightWidth: zone.rechts, boxSizing: 'border-box'}} />
);
