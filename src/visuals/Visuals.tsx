import {useLayoutEffect, useRef} from 'react';
import {cancelRender, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {telOp} from '../lagen/Verhaal.tsx';
import type {Kader, Vlak} from '../kaart/blok.ts';
import {penseel, STANDAARD, pakPenseel} from '../kaart/penseel.ts';
import {gebouwVlakken, vlakken, type Bouwsel, type Vorm} from '../kaart/vormen.ts';
import {GEBOUWEN} from '../kaart/verhaalsoorten.ts';
import {Blokje, Bron, Fotokader, Grafiek, Groot, Kaart, Klein, Kop, Lijn, maker, Naamlabel, pas, Persoon, Rij, Stift, Strook, Titel, Titelbalk, Txt, useKlok, Vak, vast, zacht} from './onderdelen.tsx';
import {Uitspraak} from './Uitspraak.tsx';
import {VOLGORDE} from './leesvenster.ts';
import {datumEn, type Getoond} from './plan.ts';
import {FPS} from '../maten.ts';
import {KNIP_EERDER, procentVan, resterend, toon, type Soort, type Van} from './soorten.ts';
import {KAART, StijlContext, type Stijl} from './stijl.ts';

/** De 36 visuals. De nummers verwijzen naar het ontwerp, de tabel met de koppeling staat in docs/visuals.md. */
type V<K extends Soort> = React.FC<{v: Van<K>}>;
const JAAR = /^(19|20)\d\d$/;

/** 01 en 02. Eén mediacomponent voor breed, vierkant en staand beeld. */
const Media: React.FC<{v: Van<'video'> | Van<'foto'>}> = ({v: heel}) => {
  const {f, h, s, na, effect, ruimte} = useKlok();
  // Na een montagesnede toont hetzelfde venster een ander fragment, dat vooraan begint.
  const knip = heel.soort === 'video' ? (heel.knippen ?? []).map((k) => ({...k, van: h.op[k.bij] - Math.round(KNIP_EERDER * FPS)})).findLast((k) => f >= k.van) : undefined;
  const v = knip ? {...heel, beeld: knip.beeld, titel: knip.titel, label: knip.label, uitleg: knip.uitleg, focus: knip.focus, zoom: knip.zoom, naar: undefined} : heel;
  const b = h.beelden[v.beeld];
  const vorm = b.breedte / b.hoogte;
  const aard = [v.label === 'File' ? 'File' : v.label ? 'Illustrative' : null, v.uitleg].filter(Boolean).join(' ');
  const bijschrift = v.soort === 'foto' ? v.bijschrift : undefined;
  if (!ruimte && (vorm < 0.9 || bijschrift)) {
    const [breed, hoog] = [236, 300];
    return (
      <div style={{position: 'relative', width: 420, height: hoog + 6}}>
        <Fotokader hoofd b={b} breed={breed} hoog={hoog} focus={v.focus} zoom={v.zoom} naar={v.naar} />
        <Kaart breed={222} stijl={{position: 'absolute', right: 0, bottom: 26, padding: 14, opacity: na(5, 9), transform: `translateX(${14 * (1 - na(5, 9))}px)`}}>
          {aard && <Strook toon="accent" stijl={{marginBottom: 9}}>{aard}</Strook>}
          <Kop maat={(bijschrift ?? v.titel).length > 60 ? 18 : 21}>{bijschrift ?? v.titel}</Kop>
          <Klein stijl={{marginTop: 8}}>{maker(b)}</Klein>
        </Kaart>
      </div>
    );
  }
  const breed = ruimte ? ruimte.w - 6 : (v.groot ? 952 / (s.vak.breed / KAART) : KAART) - 6;
  // Een vierkante foto blijft vierkant genoeg om te herkennen, maar wordt nooit hoger dan het vak.
  const balk = ruimte?.balk ?? 0;
  const hoog = ruimte ? ruimte.h - balk - 6 : Math.min(v.groot ? 316 : 286, breed / Math.max(1.5, Math.min(1.78, vorm)));
  // Staat er onderin een tweede visual, dan staat de titel boven. Tijdens een wissel gaat hij onder weg en komt boven terug, zodat hij nooit half achter de tweede visual vandaan schuift.
  const t = ruimte?.label ?? 0;
  const vn = effect('voorna');
  // Hoeveel van de breedte nog het eerste beeld toont. De scheiding schuift van rechts naar haar vaste plek.
  const deel = vn ? 1 - (1 - vn.eind) * vn.p : 1;
  return (
    <div style={{position: 'relative', alignSelf: 'flex-start'}}>
      {balk > 0 && <Titelbalk naam={v.titel} concept={!!b.concept} breed={breed + 6} hoog={balk} />}
      <Fotokader hoofd={!knip} start={knip?.van} b={b} breed={breed} hoog={hoog} focus={v.focus} zoom={v.zoom} naar={v.naar} merk={!balk} />
      {vn && h.beelden[vn.beeld] && <>
        <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${100 * deel}%)`}}><Fotokader hoofd b={h.beelden[vn.beeld]} breed={breed} hoog={hoog} focus={v.focus} zoom={v.zoom} /></div>
        {vn.p > 0 && deel > 0.01 && <div style={{position: 'absolute', top: 0, bottom: 0, left: `calc(${100 * deel}% - 2px)`, width: 4, background: s.kleur.kader, boxShadow: s.schaduw}} />}
        <Strook toon="label" stijl={{position: 'absolute', left: 12, top: b.concept ? 36 : 12, fontSize: 16, opacity: Math.min(1, deel * 4)}}>{vn.voor}</Strook>
        <Strook toon="accent" stijl={{position: 'absolute', right: 12, top: 12, fontSize: 16, opacity: Math.max(0, vn.p * 2 - 1)}}>{vn.na}</Strook>
      </>}
      <div style={{position: 'absolute', left: balk ? 3 : 14, ...(balk ? {bottom: 3} : t > 0.5 ? {top: 14 + (b.concept ? 26 : 0)} : {bottom: 14}), ...(t > 0 && t < 1 ? {opacity: t > 0.5 ? Math.max(0, t * 2.5 - 1.5) : Math.max(0, 1 - t * 5)} : {})}}><Naamlabel naam={balk ? undefined : v.titel} breed={breed - (balk ? 12 : 28)} onder={[...(aard ? [{tekst: aard, toon: 'accent' as const}] : []), {tekst: [...new Set([b, ...(vn && h.beelden[vn.beeld] ? [h.beelden[vn.beeld]] : [])].map(maker))].join(' · '), toon: 'label' as const}]} /></div>
    </div>
  );
};

const Portret: V<'portret'> = ({v}) => {
  const {h, ruimte} = useKlok();
  return <Persoon b={h.beelden[v.beeld]} naam={v.naam} rol={v.rol} focus={v.focus} zoom={v.zoom} breed={ruimte?.w ?? 262} hoog={ruimte?.h ?? 312} />;
};
const Duo: V<'duo'> = ({v}) => {
  const {h, ruimte} = useKlok();
  const breed = ruimte?.w ?? KAART;
  return <Rij stijl={{width: breed, gap: 8}}>{([[v.links, 'accent'], [v.rechts, 'tweede']] as const).map(([p, tint], i) => <Persoon key={i} b={h.beelden[p.beeld]} naam={p.naam} rol={p.rol} focus={p.focus} zoom={p.zoom} breed={(breed - 8) / 2} hoog={ruimte?.h ?? 288} tint={tint} />)}</Rij>;
};
const Quote: V<'quote'> = ({v}) => {
  const {h, s, ruimte} = useKlok();
  const b = v.beeld ? h.beelden[v.beeld] : undefined;
  const n = v.citaat.length;
  // Een functie van twee regels duwt de naam omhoog. De kaart schuift dan mee, anders ligt ze over de naam.
  // Alleen een letterlijk of vertaald citaat krijgt een aanhalingsteken. Een samenvatting van ons zegt dat ook.
  const teken = v.vorm === 'parafrase' ? <Strook toon="label" stijl={{marginBottom: 9}}>In our words</Strook> : <div style={{fontSize: 68, height: 34, lineHeight: 1, color: s.kleur.accent, fontWeight: s.letter.kop}}>“</div>;
  const herkomst = v.vorm === 'vertaald' ? `Translated from ${v.uitTaal} · ${v.bron}` : v.bron;
  if (!b && h.baan?.rol === 'tweede') return (
    // Naast een portret staat de naam al bij de persoon. De kaart zegt dan alleen waar en waarvandaan.
    <Kaart stijl={{padding: '16px 17px 14px'}}>
      {teken}
      <Kop maat={n > 100 ? 21 : n > 64 ? 24 : n > 32 ? 28 : 36}><Stift tekst={v.citaat} deel={v.markeer} /></Kop>
      <Klein stijl={{marginTop: 10}}>{h.naast ? '' : `${v.spreker}. `}{v.rol ? `${v.rol}. ` : ''}{herkomst}</Klein>
    </Kaart>
  );
  if (!b) return (
    <Kaart>
      {teken}
      <Kop maat={(n > 90 ? 24 : 28) - (ruimte && ruimte.w < 330 ? 3 : 0)}><Stift tekst={v.citaat} deel={v.markeer} /></Kop>
      <Lijn />
      <Rij><div><b style={{fontWeight: s.letter.kop}}>{v.spreker}</b>{v.rol && <Klein>{v.rol}</Klein>}</div><Klein stijl={{textAlign: 'right', maxWidth: 190}}>{herkomst}</Klein></Rij>
    </Kaart>
  );
  return (
    <div style={{position: 'relative', width: KAART, height: 300}}>
      <div style={{position: 'absolute', right: 0, bottom: 0}}><Persoon b={b} naam={v.spreker} rol={v.rol} focus={v.focus} zoom={v.zoom} breed={228} hoog={300} /></div>
      <Kaart breed={262} stijl={{position: 'absolute', left: 0, bottom: (v.rol?.length ?? 0) > 26 ? 98 : 74, padding: '16px 17px 14px'}}>
        {teken}
        <Kop maat={n > 100 ? 18.5 : n > 64 ? 21 : n > 32 ? 25 : 33}><Stift tekst={v.citaat} deel={v.markeer} /></Kop>
        <Klein stijl={{marginTop: 9}}>{herkomst}</Klein>
      </Kaart>
    </div>
  );
};

/** Het voorwerp uit de kaartbibliotheek, groot en stil voor de kijker. */
const vormVlakken = (vorm: Vorm | Bouwsel, f: number, op: number, kleur?: string): Vlak[] => {
  const gebouw = (GEBOUWEN as readonly string[]).includes(vorm);
  const [draai, kantel, maat] = gebouw ? [0.62, 0.52, 250] : [0.4, 0.62, 390];
  const kader: Kader = (v, r, hoog = 0) => {
    const x = v * Math.cos(draai) - r * Math.sin(draai);
    const y = v * Math.sin(draai) + r * Math.cos(draai);
    return [230 + x * maat, (gebouw ? 200 : 158) + (y * Math.sin(kantel) - hoog * Math.cos(kantel)) * maat];
  };
  const vorig = penseel;
  pakPenseel(STANDAARD);
  const rij = gebouw ? gebouwVlakken(vorm as Bouwsel, kader, op) : vlakken(vorm as Vorm, kader, 0, f, 0, kleur);
  pakPenseel(vorig);
  return rij;
};
const Voorwerp: V<'object'> = ({v}) => {
  const {h, s, f, stap, na} = useKlok();
  const b = v.beeld ? h.beelden[v.beeld] : undefined;
  const rij = v.labels.map((l, nr) => ({...l, nr, x: l.punt[0] * 460, y: l.punt[1] * 290, breed: pas(s, l.tekst, 218, 16) && Math.min(218, 24 + l.tekst.length * 9)})).sort((p, q) => p.y - q.y);
  const boven = rij.slice(0, Math.ceil(rij.length / 2));
  // Labels staan in een rij boven en een rij onder het voorwerp, zo dicht mogelijk bij hun punt en nooit over elkaar.
  const zet = (r: typeof rij) => {
    const q = [...r].sort((p, w) => p.x - w.x).map((l) => ({...l, mid: Math.min(460 - l.breed / 2, Math.max(l.breed / 2, l.x))}));
    if (q.length === 2 && q[1].mid - q[0].mid < (q[0].breed + q[1].breed) / 2 + 8) {
      q[0].mid = Math.max(q[0].breed / 2, Math.min(q[0].mid, 460 - q[1].breed - 8 - q[0].breed / 2));
      q[1].mid = Math.max(q[1].mid, q[0].mid + (q[0].breed + q[1].breed) / 2 + 8);
    }
    return q;
  };
  return (
    <div style={{position: 'relative', width: 460, height: 290 + (v.titel ? 34 : 0)}}>
      {v.titel && <Strook toon="vlak" stijl={{fontSize: 18, fontWeight: s.letter.kop}}>{v.titel}</Strook>}
      <svg viewBox="0 0 460 290" width={460} height={290} style={{position: 'absolute', left: 0, bottom: 0, overflow: 'visible'}}>
        <g style={{filter: s.objectschaduw}} strokeLinejoin="round">
          {v.vorm && vormVlakken(v.vorm, f - h.van, na(0, 16), v.kleur).map((w, i) => <polygon key={i} points={w.punten.map((q) => q.join(',')).join(' ')} fill={w.kleur} stroke={s.kleur.kader} strokeWidth={1.6} />)}
        </g>
        {b && !b.proef && <foreignObject x={60} y={36} width={340} height={218}><Img src={staticFile((b.vrij ?? b).pad)} style={{width: '100%', height: '100%', objectFit: 'contain'}} /></foreignObject>}
        {[...zet(boven).map((l) => [l, 34] as const), ...zet(rij.slice(boven.length)).map((l) => [l, 256] as const)].map(([l, y]) => {
          const p = stap(l.nr + 1, l.bij);
          return (
            <g key={l.nr} data-deel={l.tekst} opacity={Math.min(1, p * 2)}>
              <path d={`M${l.x} ${l.y}L${l.x + (l.mid - l.x) * p} ${l.y + (y - l.y) * p}`} stroke={s.kleur.kader} strokeWidth={5} /><path d={`M${l.x} ${l.y}L${l.x + (l.mid - l.x) * p} ${l.y + (y - l.y) * p}`} stroke={s.kleur.accent} strokeWidth={2.4} />
              <circle cx={l.x} cy={l.y} r={6.5} fill={s.kleur.accent} stroke={s.kleur.kader} strokeWidth={2} />
              <g opacity={Math.max(0, p * 2 - 1)} style={{filter: s.objectschaduw}}><rect x={l.mid - l.breed / 2} y={y - 32 + (y > 100 ? 32 : 0)} width={l.breed} height={32} rx={2} fill={s.kleur.vlak} /></g>
              <Txt x={l.mid} y={y - 10.5 + (y > 100 ? 32 : 0)} t={l.tekst} maat={16} breed={l.breed - 14} op={Math.max(0, p * 2 - 1)} />
            </g>
          );
        })}
      </svg>
      {b && <div style={{position: 'absolute', right: 0, top: 0}}><Klein stijl={{background: s.kleur.vlak, padding: '2px 6px'}}>{b.proef ? `PROEF. ${b.proef.status}` : `${b.concept ? 'CONCEPT. ' : ''}${maker(b)}`}</Klein></div>}
    </div>
  );
};

const Post: V<'post'> = ({v}) => {
  const {h, s, ruimte} = useKlok();
  // In een smal vak krijgt het platform een eigen regel, zodat de naam niet klein hoeft.
  const smal = !!ruimte && ruimte.w < 340;
  const b = v.beeld ? h.beelden[v.beeld] : undefined;
  const n = v.bericht.length;
  return (
    <Kaart stijl={smal ? {padding: '16px 17px 14px'} : undefined}>
      {smal && <Strook toon="label" stijl={{marginBottom: 10}}>Post on {v.platform}</Strook>}
      <Rij>
        <svg viewBox="0 0 48 48" width={46} height={46} style={{flex: 'none'}}><circle cx={24} cy={24} r={24} fill={s.kleur.baan} /><Txt x={24} y={32} t={v.auteur[0]} maat={22} /></svg>
        <div style={{flex: 1, minWidth: 0}}><Kop maat={v.auteur.length > 20 ? 18 : 21}>{v.auteur}</Kop>{v.account && <Klein>{v.account}</Klein>}</div>
        {!smal && <Strook toon="label">Post on {v.platform}</Strook>}
      </Rij>
      <div style={{display: 'flex', gap: 14, margin: '12px 0', alignItems: 'center'}}>
        <div style={{flex: 1, fontSize: n > 160 ? 17 : n > 90 || b ? 19 : 22, lineHeight: 1.27, letterSpacing: '-0.015em'}}><Stift tekst={v.bericht} deel={v.markeer} /></div>
        {b && <Fotokader b={b} breed={134} hoog={112} rand={0} merk={false} />}
      </div>
      <Klein>{v.tijd ? `${v.tijd} · ` : ''}{datumEn(v.datum)}{v.ingekort ? ' · shortened' : ''}{b ? ` · ${b.concept ? 'CONCEPT. ' : ''}Photo: ${maker(b)}` : ''}</Klein>
    </Kaart>
  );
};
const Artikel: V<'artikel'> = ({v}) => {
  const {h, s} = useKlok();
  const b = v.beeld ? h.beelden[v.beeld] : undefined;
  const n = v.kop.length;
  return (
    <Kaart>
      <Rij><b style={{fontWeight: s.letter.kop, fontSize: 18}}>{v.uitgever}</b><Klein>{datumEn(v.datum)}{v.ingekort ? ' · headline shortened' : ''}</Klein></Rij>
      <Lijn />
      <div style={{display: 'flex', gap: 14, alignItems: 'center'}}>
        <Kop maat={b ? (n > 80 ? 20 : n > 50 ? 24 : 28) : n > 95 ? 24 : n > 60 ? 27 : 31} stijl={{flex: 1, letterSpacing: '-0.03em', lineHeight: 1.14}}><Stift tekst={v.kop} deel={v.markeer} /></Kop>
        {b && <Fotokader b={b} breed={142} hoog={120} rand={0} merk={false} />}
      </div>
      {b && <Klein stijl={{marginTop: 9}}>{b.concept ? 'CONCEPT. ' : ''}{v.beeldlabel ? `${v.beeldlabel} · ` : 'Photo: '}{maker(b)}</Klein>}
    </Kaart>
  );
};
const Balkjes: React.FC<{aantal: number; laatste?: number}> = ({aantal, laatste = 100}) => {
  const {kleur} = useKlok().s;
  return <>{Array.from({length: aantal}, (_, i) => <div key={i} style={{background: kleur.baan, height: 8, margin: '9px 0', width: i === aantal - 1 ? `${laatste}%` : undefined}} />)}</>;
};
const Document: V<'document'> = ({v}) => {
  const {s, ruimte} = useKlok();
  return (
    <Kaart breed={ruimte ? ruimte.w - 18 : 440} stijl={{transform: 'rotate(-1deg)'}}>
      <Rij><b style={{fontWeight: s.letter.kop, fontSize: 18}}>{v.organisatie}</b><Klein>{datumEn(v.datum)}</Klein></Rij>
      {v.titel && <Klein stijl={{marginTop: 3}}>{v.titel}</Klein>}
      <Balkjes aantal={v.passage.length > 110 ? 1 : 2} />
      <Kop maat={v.passage.length > 110 ? 20 : 23} stijl={{margin: '13px 0', lineHeight: 1.28}}><Stift tekst={v.passage} deel={v.markeer ?? v.passage} /></Kop>
      <Balkjes aantal={v.passage.length > 110 ? 1 : 2} laatste={70} />
      <Klein>{v.pagina}{v.ingekort ? ' · shortened' : ''}</Klein>
    </Kaart>
  );
};
const Bronnen: V<'bronnen'> = ({v}) => {
  const {s, stap} = useKlok();
  return (
    <div style={{width: KAART}}>
      {v.koppen.map((k, i) => {
        const p = stap(i * VOLGORDE.bronnen, k.bij);
        return (
          <Kaart key={i} stijl={{padding: '10px 16px 11px', marginTop: i ? 9 : 0, borderLeft: `5px solid ${i === v.hoofd ? s.kleur.accent : s.kleur.vlak}`, opacity: p, transform: `translateX(${(1 - p) * -16}px)`}}>
            <Klein><b style={{fontWeight: s.letter.kop, color: s.kleur.tekst}}>{k.uitgever}</b> · {datumEn(k.datum)}</Klein>
            <Kop maat={k.kop.length > 55 ? 18 : 21} stijl={{marginTop: 2}}><Stift tekst={k.kop} deel={i === v.hoofd ? k.kop : undefined} vanaf={18 + i * 6} /></Kop>
          </Kaart>
        );
      })}
    </div>
  );
};
/** 11. Losse stroken die zich naar de tekst voegen, met een punt in de accentkleur. */
const Openingskop: V<'kop'> = ({v}) => {
  const {s, stap, ruimte} = useKlok();
  const maat = Math.min(...v.regels.map((r) => pas(s, `${r}.`, (ruimte?.w ?? KAART) - 24, 50, s.letter.kop, -0.04)));
  const open = (p: number) => ({clipPath: p < 1 ? `inset(0 ${100 * (1 - p)}% 0 0)` : undefined});
  return (
    <div style={{filter: s.objectschaduw, alignSelf: 'flex-start'}}>
      <Strook toon="accent" stijl={{fontSize: 21, fontWeight: s.letter.kop, padding: '5px 10px 6px', ...open(stap(-1))}}>{v.onderwerp}</Strook>
      {v.regels.map((r, i) => <Strook key={i} toon="vlak" stijl={{fontSize: maat, fontWeight: s.letter.kop, letterSpacing: '-0.04em', lineHeight: 1.12, padding: '3px 10px 6px', whiteSpace: 'nowrap', ...open(stap(i * 0.8))}}>{r}{i === v.regels.length - 1 && <span style={{color: s.kleur.accent}}>.</span>}</Strook>)}
    </div>
  );
};
const Tijdlijn: V<'tijdlijn'> = ({v}) => {
  const {s, stap, licht} = useKlok();
  const n = v.punten.length;
  const hoog = n > 3 ? 54 : 62;
  return (
    <Kaart>
      {v.titel && <Kop stijl={{marginBottom: 6}}>{v.titel}</Kop>}
      {v.punten.map((p, i) => {
        const q = stap(i * VOLGORDE.tijdlijn, p.bij);
        const nu = i === v.nu;
        return (
          <div key={i} data-deel={p.tijd} style={{display: 'flex', alignItems: 'center', height: hoog, position: 'relative', opacity: licht(p.tijd)}}>
            <div style={{width: 84, fontSize: pas(s, p.tijd, 78, 20), fontWeight: s.letter.kop, color: nu ? s.kleur.accent : s.kleur.tekst, opacity: q}}>{p.tijd}</div>
            <div style={{width: 3, height: '100%', position: 'relative'}}>
              {i < n - 1 && <div style={{position: 'absolute', left: 0, width: 3, top: '50%', height: hoog, background: s.kleur.rest, transformOrigin: 'top', transform: `scaleY(${stap((i + 1) * VOLGORDE.tijdlijn, v.punten[i + 1].bij)})`}} />}
              <div style={{position: 'absolute', left: -7, top: hoog / 2 - 8.5, width: 17, height: 17, borderRadius: '50%', background: nu ? s.kleur.accent : s.kleur.label, transform: `scale(${q})`, zIndex: 1}} />
            </div>
            <Kop maat={p.tekst.length > 28 ? 18 : 20.5} stijl={{flex: 1, paddingLeft: 22, opacity: q}}>{p.tekst}</Kop>
          </div>
        );
      })}
    </Kaart>
  );
};

const Kerncijfer: V<'kerncijfer'> = ({v}) => {
  const {s, na, effect, ruimte} = useKlok();
  const wijze = effect('getal')?.wijze ?? 'onthul';
  const anders = effect('verandering');
  const geheel = effect('deelgeheel');
  const q = anders?.p ?? 1;
  const vlak = ruimte?.w ?? KAART - 25;
  const breed = vlak - 38;
  // Een teller is grijs zolang hij loopt en krijgt pas kleur als het echte getal er staat.
  const p = JAAR.test(v.waarde) || wijze !== 'tel' ? 1 : na(1, 19);
  const op = Math.min(1, na(1, 8) * 1.4);
  const maat = wijze === 'groei' ? 0.86 + 0.14 * na(1, 16) : 1;
  return (
    <Kaart breed={vlak}>
      {v.boven && <Kop>{v.boven}</Kop>}
      {anders && <div style={{display: 'flex', alignItems: 'baseline', gap: 9, height: 28, opacity: q}}><b style={{fontWeight: s.letter.kop, fontSize: 24, color: s.kleur.tekst2, fontVariantNumeric: 'tabular-nums'}}>{anders.oud}</b><Klein>{anders.label}</Klein></div>}
      <div style={{position: 'relative'}}>
        {anders && q < 1 && <div style={{position: 'absolute', inset: 0, opacity: 1 - Math.min(1, q * 1.7), transform: `translateY(${-26 * q}px) scale(${1 - 0.35 * q})`, transformOrigin: '0 0'}}><Groot tekst={anders.oud} eind={anders.oud} breed={breed} maat={72} kleur={s.kleur.tekst} /><Kop>{anders.label}</Kop></div>}
        <div style={{opacity: op * Math.max(0, q * 1.7 - 0.7), transform: `translateY(${18 * (1 - q)}px) scale(${maat})`, transformOrigin: '0 70%'}}><Groot tekst={p < 1 ? telOp(v.waarde, p) : v.waarde} eind={v.waarde} breed={breed} maat={72} kleur={p < 1 ? s.kleur.derde : undefined} /></div>
      </div>
      <Kop stijl={{margin: '3px 0 11px', opacity: Math.max(0, q * 1.7 - 0.7)}}>{v.eenheid}</Kop>
      {geheel && <div style={{margin: '0 0 11px', opacity: Math.min(1, geheel.aan * 2)}}>
        <div style={{height: 17, background: s.kleur.baan, borderRadius: 3, overflow: 'hidden'}}><div data-deelgeheel style={{height: '100%', width: `${(100 * geheel.deel * geheel.aan) / geheel.geheel}%`, background: s.kleur.accent}} /></div>
        <Klein stijl={{marginTop: 5, color: s.kleur.tekst, fontWeight: s.letter.sterk}}>{geheel.tekst}</Klein>
      </div>}
      <Klein>{v.bron}</Klein>
    </Kaart>
  );
};
const Groei: V<'groei'> = ({v}) => {
  const {s, na} = useKlok();
  const p = na(2, 18);
  const pct = procentVan(v)!;
  const [a, b] = v.begin !== undefined && v.eind !== undefined ? [v.begin, v.eind] : [100, 100 + pct];
  const top = Math.max(a, b);
  const H = 126;
  const [ha, hb] = [(a / top) * H, ((a + (b - a) * p) / top) * H];
  const waarden = v.begin !== undefined;
  const schrijf = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}%`;
  return (
    <Kaart>
      <Rij stijl={{alignItems: 'flex-end'}}>
        <div style={{flex: 1, minWidth: 0}}>
          <Kop>{v.boven}</Kop>
          <Groot tekst={schrijf(pct)} eind={schrijf(pct)} breed={262} maat={76} />
          {waarden && <Kop maat={17}>From {toon(a, v.maat)} to {toon(b, v.maat)}</Kop>}
          <Klein stijl={{marginTop: 3}}>{v.periode}</Klein>
        </div>
        <svg width={132} height={H + 22} viewBox={`0 0 132 ${H + 22}`} style={{flex: 'none'}}>
          <rect x={6} y={H + 18 - ha} width={52} height={ha} fill={s.kleur.rest} /><rect x={72} y={H + 18 - hb} width={52} height={hb} fill={s.kleur.accent} />
          <line x1={6} x2={128} y1={H + 18 - ha} y2={H + 18 - ha} stroke={s.kleur.tekst2} strokeWidth={1.4} strokeDasharray="4 4" />
          <line x1={0} x2={132} y1={H + 19} y2={H + 19} stroke={s.kleur.tekst} strokeWidth={2} />
        </svg>
      </Rij>
      <Bron>{v.bron}</Bron>
    </Kaart>
  );
};
const Trend: V<'trend'> = ({v}) => {
  const {s, h, f, na, licht} = useKlok();
  const w = v.punten.map((q) => q.waarde);
  const [laag, hoog] = [Math.min(...w), Math.max(...w)];
  // Een as die niet bij nul begint, noemt zijn onderste en bovenste waarde.
  const onder = laag >= 0 && laag < 0.4 * hoog ? 0 : laag;
  const X = (i: number) => 5 + (i / (w.length - 1)) * 335;
  const Y = (n: number) => 142 - ((n - onder) / (hoog - onder || 1)) * 112;
  // Met woorden loopt de lijn steeds door tot het punt dat de stem noemt. Zonder woorden in één keer.
  const haltes = v.punten.flatMap((q, i) => (q.bij && q.bij in h.op ? [{i, op: h.op[q.bij] - 3}] : []));
  if (haltes.length && haltes.at(-1)!.i < w.length - 1) haltes.push({i: w.length - 1, op: haltes.at(-1)!.op + 14});
  const vol = haltes.length ? haltes.reduce((t, q) => t + (q.i - t) * interpolate(f, [q.op, q.op + 14], [0, 1], {...vast, easing: zacht}), 0) : na(4, 34) * (w.length - 1);
  const n = Math.min(w.length - 2, Math.floor(vol));
  const [x, y] = [X(vol), Y(w[n] + (w[n + 1] - w[n]) * (vol - n))];
  // Naast de lijn staat alleen een gemeten waarde. Onderweg staat er dus geen getal.
  const klaar = Math.min(1, Math.max(0, (vol - (w.length - 1) + 0.12) / 0.12));
  const doelen = v.punten.flatMap((q, i) => (licht(q.naam) > licht('') + 0.05 ? [{...q, i}] : []));
  return (
    <Kaart>
      <Titel a={v.boven} b={v.eenheid} />
      <Grafiek hoog={172} stijl={{marginTop: 6}}>
        {[onder, (onder + hoog) / 2, hoog].map((g, i) => <line key={i} x1={5} x2={340} y1={Y(g)} y2={Y(g)} stroke={s.kleur.lijn} strokeWidth={2} />)}
        <g opacity={licht('')}>
          <path d={`M${w.slice(0, n + 1).map((q, i) => `${X(i)} ${Y(q)}`).join('L')}L${x} ${y}`} stroke={s.kleur.accent} strokeWidth={5} fill="none" strokeLinejoin="round" />
          <circle cx={x} cy={y} r={8} fill={s.kleur.accent} />
          <Txt x={352} y={Math.max(24, y + 8)} t={toon(w.at(-1)!, v.maat)} maat={24} kleur={s.kleur.accent} anker="start" breed={66} op={klaar} />
          <circle cx={5} cy={Y(w[0])} r={5} fill={s.kleur.accent} /><Txt x={0} y={Y(w[0]) + (w[1] > w[0] ? -13 : Y(w[0]) > 40 ? -13 : 27)} t={toon(w[0], v.maat)} maat={17} anker="start" />
        </g>
        {/* Onzichtbare ankers, zodat een kring of pijl elk meetpunt kan vinden. */}
        {v.punten.map((q, i) => <circle key={i} data-deel={q.naam} cx={X(i)} cy={Y(q.waarde)} r={11} fill="transparent" />)}
        {doelen.map((q) => <g key={q.i} opacity={(licht(q.naam) - licht('')) / 0.7}><circle cx={X(q.i)} cy={Y(q.waarde)} r={9} fill={s.kleur.accent} stroke={s.kleur.vlak} strokeWidth={3} /><Txt x={Math.min(330, Math.max(22, X(q.i)))} y={Y(q.waarde) > 45 ? Y(q.waarde) - 17 : Y(q.waarde) + 32} t={toon(q.waarde, v.maat)} maat={22} /></g>)}
        <Txt x={5} y={166} t={v.punten[0].naam} maat={14.5} kleur={s.kleur.tekst2} anker="start" dikte={s.letter.gewoon} /><Txt x={340} y={166} t={v.punten.at(-1)!.naam} maat={14.5} kleur={s.kleur.tekst2} anker="end" dikte={s.letter.gewoon} />
      </Grafiek>
      <Bron>{onder > 0 ? `Scale starts at ${toon(onder, v.maat)} · ` : ''}{v.bron}</Bron>
    </Kaart>
  );
};
const Versus: V<'versus'> = ({v}) => {
  const {s, stap, licht} = useKlok();
  return (
    <Kaart>
      <div style={{display: 'flex'}}>
        {[v.links, v.rechts].map((q, i) => {
          const p = stap(i * VOLGORDE.versus, q.bij);
          return (
            <div key={i} data-deel={q.naam} style={{flex: 1, minWidth: 0, opacity: Math.min(1, p * 2) * licht(q.naam), ...(i ? {borderLeft: `2px solid ${s.kleur.lijn}`, paddingLeft: 20} : {paddingRight: 12})}}>
              <Kop maat={q.naam.length > 16 ? 17 : 21}>{q.naam}</Kop>
              <Groot tekst={toon(q.waarde, v.maat)} eind={toon(q.waarde, v.maat)} breed={186} kleur={i ? s.kleur.tweede : undefined} />
              <b style={{fontWeight: s.letter.kop}}>{v.eenheid}</b>
            </div>
          );
        })}
      </div>
      <Bron>{v.bron}</Bron>
    </Kaart>
  );
};
const Ranglijst: V<'ranglijst'> = ({v}) => {
  const {s, stap, licht} = useKlok();
  const top = Math.max(...v.rijen.map((q) => q.waarde)) || 1;
  const hoofd = v.rijen.some((q) => q.hoofd);
  const krap = v.rijen.length > 4;
  return (
    <Kaart stijl={{paddingBottom: 15}}>
      <Titel a={v.boven} b={v.eenheid} />
      {v.rijen.map((q, i) => {
        const p = stap(i * VOLGORDE.ranglijst, q.bij);
        const kleur = hoofd ? (q.hoofd ? s.kleur.accent : s.kleur.derde) : [s.kleur.accent, s.kleur.tweede][i] ?? s.kleur.derde;
        return (
          <div key={i} data-deel={q.naam} style={{marginTop: krap ? 6 : 12, opacity: licht(q.naam), ...(q.verwacht ? {borderTop: `2px dashed ${s.kleur.derde}`, paddingTop: krap ? 5 : 10} : {})}}>
            <Rij stijl={{fontSize: krap ? 15 : 16.5, fontWeight: s.letter.kop, lineHeight: 1.15}}><span style={q.verwacht ? {display: 'flex', alignItems: 'center', gap: 8} : undefined}>{q.naam}{q.verwacht && <Strook toon="label" stijl={{fontSize: 13, padding: '1px 6px 2px'}}>Expected</Strook>}</span><span style={{fontVariantNumeric: 'tabular-nums', opacity: Math.min(1, p * 1.6)}}>{toon(q.waarde, v.maat)}</span></Rij>
            <div style={{height: krap ? 8 : 11, background: s.kleur.blauwvlak, marginTop: 3}}><div style={{height: '100%', width: `${(100 * q.waarde * p) / top}%`, background: kleur}} /></div>
          </div>
        );
      })}
      <Klein stijl={{marginTop: 11}}>{v.bron}</Klein>
    </Kaart>
  );
};
const Aandeel: V<'aandeel'> = ({v}) => {
  const {s, h, f} = useKlok();
  const breed = Math.min(30, 420 / v.totaal - 4);
  const tel = Math.max(0, Math.min(v.deel, Math.floor((f - h.van - 5) / Math.max(1, 14 / v.totaal))));
  return (
    <Kaart>
      <Kop>{v.boven}</Kop>
      <div style={{margin: '6px 0'}}><Groot tekst={`${v.deel} of ${v.totaal}`} eind={`${v.deel} of ${v.totaal}`} breed={400} maat={54} /></div>
      <Rij stijl={{gap: 4}}>{Array.from({length: v.totaal}, (_, i) => <svg key={i} viewBox="0 0 30 53" width={breed} style={{flex: 'none'}} fill={i < tel ? s.kleur.accent : s.kleur.rest}>{v.teken === 'vat' ? <path fillRule="evenodd" d="M1 8Q15 2 29 8V15L27 17V27L29 29V31L27 33V43L29 45V49Q15 54 1 49V45L3 43V33L1 31V29L3 27V17L1 15ZM15 20Q21 29 21 33A6 6 0 0 1 9 33Q9 29 15 20Z" /> : <><circle cx={15} cy={7} r={6.5} /><path d="M2 32V22Q2 15 10 15H20Q28 15 28 22V32H23V52H16V34H14V52H7V32Z" /></>}</svg>)}</Rij>
      <Bron>{v.bron}</Bron>
    </Kaart>
  );
};

const Reisroute: V<'reisroute'> = ({v}) => {
  const {s, stap} = useKlok();
  const n = v.haltes.length;
  const ruim = {2: 190, 3: 122, 4: 90}[n]!;
  const X = (i: number) => 18 + (i / (n - 1)) * 381;
  const p = stap(1, v.haltes[v.nu].bij, 20);
  return (
    <Kaart>
      <Titel a={v.titel} b="Schematic" />
      <Grafiek hoog={116} stijl={{marginTop: 4}}>
        <line x1={18} x2={399} y1={60} y2={60} stroke={s.kleur.rest} strokeWidth={5} /><line x1={18} x2={18 + (X(v.nu) - 18) * p} y1={60} y2={60} stroke={s.kleur.accent} strokeWidth={5} />
        {v.haltes.map((q, i) => {
          const anker = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
          const x = i === 0 ? 6 : i === n - 1 ? 414 : X(i);
          return <g key={i}><circle cx={X(i)} cy={60} r={10} fill={i <= v.nu ? s.kleur.accent : s.kleur.tweede} stroke={s.kleur.vlak} strokeWidth={2} /><Txt x={x} y={36} t={q.tijd} maat={21} anker={anker} kleur={i === v.nu ? s.kleur.accent : undefined} breed={ruim} /><Txt x={x} y={98} t={q.plaats} maat={17} anker={anker} breed={ruim} /></g>;
        })}
      </Grafiek>
      <Klein>{v.tijdzone} · {v.bron}</Klein>
    </Kaart>
  );
};
const Omleiding: V<'omleiding'> = ({v}) => {
  const {s, na} = useKlok();
  const p = na(5, 24);
  return (
    <Kaart>
      <Titel a={v.titel} b="Schematic" />
      <Grafiek hoog={146}>
        <path d="M28 103H392" stroke={s.kleur.derde} strokeWidth={4} strokeDasharray="8 6" />
        <path d="M28 103C105 103 83 35 159 35H261C337 35 315 103 392 103" stroke={s.kleur.accent} strokeWidth={5} fill="none" pathLength={1} strokeDasharray={`${p} 1`} />
        <Blokje x={210} y={35} t={`+ ${v.om - v.gewoon} min`} breed={112} actief op={na(14, 9)} />
        <circle cx={28} cy={103} r={10} fill={s.kleur.tweede} /><circle cx={392} cy={103} r={10} fill={s.kleur.tweede} /><circle cx={210} cy={103} r={14} fill={s.kleur.label} /><line x1={203} x2={217} y1={103} y2={103} stroke={s.kleur.opLabel} strokeWidth={4} />
        <Txt x={18} y={136} t={v.van} anker="start" breed={130} /><Txt x={402} y={136} t={v.naar} anker="end" breed={130} /><Txt x={210} y={136} t={v.dicht} maat={15} breed={120} />
      </Grafiek>
      <Bron>{v.gewoon} min becomes {v.om} min · {v.bron}</Bron>
    </Kaart>
  );
};
/** 21. De ringen in dit vak zijn onderling op schaal. De echte cirkels tekent Kaartringen op de kaart zelf. */
const Bereik: V<'bereik'> = ({v}) => {
  const {s, stap} = useKlok();
  const top = v.ringen.at(-1)!.km;
  return (
    <Kaart>
      <Titel a={v.titel} />
      <Grafiek hoog={165}>
        {[...v.ringen].reverse().map((q, k) => {
          const i = v.ringen.length - 1 - k;
          const p = stap(i * 2);
          const r = (74 * q.km) / top;
          const buiten = i > 0;
          const y = v.ringen.length === 1 ? 74 : buiten ? 122 : 40;
          return (
            <g key={i}>
              <circle cx={96} cy={86} r={r * p} fill={buiten ? s.kleur.blauwvlak : s.kleur.markering} stroke={buiten ? s.kleur.tweede : s.kleur.accent} strokeWidth={1.5} />
              <g opacity={p}><line x1={96 + r * 0.72} y1={86 + r * (buiten ? 0.5 : -0.69)} x2={222} y2={y - 6} stroke={buiten ? s.kleur.tweede : s.kleur.accent} strokeWidth={1.5} /><Txt x={232} y={y} t={`${q.km.toLocaleString('en-US')} km`} maat={25} anker="start" kleur={buiten ? s.kleur.tweede : s.kleur.accent} /><Txt x={232} y={y + 22} t={q.tekst} maat={15} anker="start" dikte={s.letter.gewoon} breed={186} /></g>
            </g>
          );
        })}
        <circle cx={96} cy={86} r={7} fill={s.kleur.accent} stroke={s.kleur.vlak} strokeWidth={2} />
      </Grafiek>
      <Klein>{v.bron}</Klein>
    </Kaart>
  );
};
const Netwerk: V<'netwerk'> = ({v}) => {
  const {s, stap, licht} = useKlok();
  const plek = {2: [[70, 89], [350, 89]], 3: [[70, 39], [350, 39], [210, 148]], 4: [[70, 39], [350, 39], [70, 139], [350, 139]]}[v.partijen.length]!;
  return (
    <Kaart>
      <Titel a={v.titel} />
      <Grafiek hoog={176}>
        {v.partijen.map((q, i) => {
          const p = stap(i * VOLGORDE.netwerk + 1, q.bij);
          const [x, y] = plek[i];
          return <g key={i} data-deel={q.naam} opacity={licht(q.naam)}><line x1={210} y1={89} x2={210 + (x - 210) * p} y2={89 + (y - 89) * p} stroke={s.kleur.derde} strokeWidth={2.5} /><Blokje x={x} y={y} t={q.naam} breed={136} op={p} />{q.relatie && <Txt x={x} y={y + 33} t={q.relatie} maat={13.5} dikte={s.letter.gewoon} kleur={s.kleur.tekst2} breed={136} op={p} />}</g>;
        })}
        <Blokje x={210} y={89} t={v.midden} breed={116} actief />
      </Grafiek>
      <Klein stijl={{marginTop: 4}}>{v.bron}</Klein>
    </Kaart>
  );
};
/** 23. De dikte van elke stroom is precies zijn deel van het totaal. */
const Geldstromen: V<'geldstromen'> = ({v}) => {
  const {s, stap, licht} = useKlok();
  const n = v.delen.length;
  const H = 104;
  const lucht = n > 3 ? 12 : 18;
  const start = 92 - (H + lucht * (n - 1)) / 2;
  let [links, rechts] = [92 - H / 2, start];
  // Bij dunne stromen krijgen de namen toch genoeg ruimte om los van elkaar te staan.
  let plek = start;
  const midden = v.delen.map((q) => {
    const d = (H * q.waarde) / v.totaal;
    plek += d + lucht;
    return plek - lucht - d / 2;
  });
  const naamY = [...midden];
  for (let i = 1; i < n; i++) naamY[i] = Math.max(naamY[i], naamY[i - 1] + 23);
  const over = Math.max(0, naamY[n - 1] - 170);
  for (let i = n - 1; i >= 0; i--) naamY[i] = Math.min(naamY[i], i === n - 1 ? naamY[i] - over : naamY[i + 1] - 23);
  return (
    <Kaart>
      <Titel a={v.titel} b={v.eenheid} />
      <Grafiek hoog={180}>
        {v.delen.map((q, i) => {
          const d = (H * q.waarde) / v.totaal;
          const [y, Y] = [links + d / 2, rechts + d / 2];
          links += d;
          rechts += d + lucht;
          const p = stap(i * VOLGORDE.geldstromen + 0.5, q.bij, 18);
          const kleur = [s.kleur.accent, s.kleur.tweede, s.kleur.derde, s.kleur.rest][i];
          return <g key={i} opacity={licht(q.naam)}><path d={`M83 ${y}C150 ${y} 168 ${Y} 236 ${Y}`} stroke={kleur} strokeWidth={d} fill="none" pathLength={1} strokeDasharray={`${p} 1.01`} opacity={p > 0 ? 1 : 0} /><rect x={235} y={Y - d / 2} width={6} height={d} fill={s.kleur.tekst} opacity={p} />{Math.abs(naamY[i] - Y) > 3 && <path d={`M241 ${Y}L250 ${naamY[i]}`} stroke={s.kleur.derde} strokeWidth={1.4} opacity={p} />}<g data-deel={q.naam}><Txt x={253} y={naamY[i] + 5.5} t={q.naam} maat={15.5} anker="start" op={p} breed={104} /><Txt x={418} y={naamY[i] + 6} t={toon(q.waarde, v.maat)} maat={18} anker="end" kleur={i === 0 ? s.kleur.accent : undefined} op={p} breed={58} /></g></g>;
        })}
        <rect x={76} y={92 - H / 2} width={7} height={H} fill={s.kleur.tekst} /><Txt x={68} y={100} t={toon(v.totaal, v.maat)} maat={24} anker="end" breed={66} />
      </Grafiek>
      <Klein>{v.periode} · {v.bron}</Klein>
    </Kaart>
  );
};
/** 24. Zijden volgen de wortel, dus de vlakken kloppen als oppervlakte. */
const Schaal: V<'schaal'> = ({v}) => {
  const {s, stap} = useKlok();
  const a = 128;
  const b = a * Math.sqrt(v.b.waarde / v.a.waarde);
  const keer = v.a.waarde / v.b.waarde;
  const m = {na: ` ${v.eenheid}`, decimalen: v.decimalen};
  const [p, q] = [stap(0), stap(2)];
  const naast = b > 74;
  const xb = 16 + a;
  const xt = xb + Math.max(b, 24) + 18;
  return (
    <Kaart>
      <Titel a={v.titel} />
      <Grafiek hoog={168}>
        <rect x={4} y={148 - a * p} width={a * p} height={a * p} fill={s.kleur.accent} /><rect x={xb} y={148 - b * q} width={b * q} height={b * q} fill={s.kleur.tweede} />
        <Txt x={68} y={90} t={toon(v.a.waarde, m)} maat={22} kleur={s.kleur.opAccent} breed={114} op={p} />
        {naast && <Txt x={xb + b / 2} y={154 - b / 2} t={toon(v.b.waarde, m)} maat={18} kleur={s.kleur.opTweede} breed={b - 10} op={q} />}
        <Txt x={68} y={166} t={v.a.naam} maat={14.5} breed={128} /><Txt x={xb + Math.max(b, 24) / 2 + (naast ? 0 : 14)} y={166} t={v.b.naam} maat={14.5} breed={naast ? b : 110} />
        <Txt x={xt} y={68} t={`${keer < 10 ? Number(keer.toFixed(1)) : Math.round(keer)}×`} maat={naast ? 40 : 50} anker="start" kleur={s.kleur.accent} breed={412 - xt} op={q} />
        <Txt x={xt} y={92} t="the area of" maat={16} anker="start" breed={412 - xt} op={q} /><Txt x={xt} y={113} t={v.b.naam} maat={16} anker="start" breed={412 - xt} op={q} />
        {!naast && <Txt x={xt} y={134} t={toon(v.b.waarde, m)} maat={15} anker="start" kleur={s.kleur.tweede} breed={412 - xt} op={q} />}
      </Grafiek>
      <Klein stijl={{marginTop: 5}}>Same scale · {v.bron}</Klein>
    </Kaart>
  );
};

const Ring: V<'ring'> = ({v}) => {
  const {s, na, stap, licht} = useKlok();
  const p = na(4, 24);
  // Zonder woorden vult de ring in één keer. Met woorden komt elk deel er op zijn eigen woord bij.
  const perWoord = v.delen.some((q) => q.bij);
  const kleuren = [s.kleur.accent, s.kleur.tweede, s.kleur.derde, s.kleur.rest];
  let tot = 0;
  const hoog = Math.max(2, v.delen.length) * 38;
  return (
    <Kaart>
      <Titel a={v.titel} />
      <Grafiek hoog={178}>
        <circle cx={89} cy={89} r={61} fill="none" stroke={s.kleur.baan} strokeWidth={23} />
        {v.delen.map((q, i) => {
          const deel = (100 * q.waarde) / v.totaal;
          const begin = tot;
          tot += deel;
          const eigen = perWoord ? stap(i * 1.5, q.bij, 16) : 1;
          const zicht = perWoord ? deel * eigen : Math.max(0, Math.min(deel, 100 * p - begin));
          const y = 89 - hoog / 2 + i * 38 + 19;
          return <g key={i} opacity={licht(q.naam)}>{zicht > 0 && <circle cx={89} cy={89} r={61} fill="none" stroke={kleuren[i]} strokeWidth={23} pathLength={100} strokeDasharray={`${zicht} ${100 - zicht}`} strokeDashoffset={-begin} transform="rotate(-90 89 89)" />}<g data-deel={q.naam} opacity={eigen}><rect x={196} y={y - 7} width={14} height={14} fill={kleuren[i]} /><Txt x={220} y={y + 6} t={q.naam} maat={18} anker="start" breed={116} /><Txt x={414} y={y + 6} t={`${q.waarde.toLocaleString('en-US')}${v.eenheid === '%' ? '%' : ` ${v.eenheid}`}`} maat={18} anker="end" breed={70} /></g></g>;
        })}
        <Txt x={89} y={v.eenheid === '%' ? 97 : 92} t={`${v.totaal.toLocaleString('en-US')}${v.eenheid === '%' ? '%' : ''}`} maat={23} breed={84} />{v.eenheid !== '%' && <Txt x={89} y={110} t={v.eenheid} maat={14} dikte={s.letter.gewoon} breed={80} />}
      </Grafiek>
      <Klein>{v.bron}</Klein>
    </Kaart>
  );
};
/** Ronde stappen voor een as die het hele bereik toont. */
export const streepjes = (laag: number, hoog: number): number[] => {
  const ruw = (hoog - laag) / 2;
  const macht = 10 ** Math.floor(Math.log10(ruw));
  const stap = [1, 2, 2.5, 5, 10].map((q) => q * macht).find((q) => q >= ruw * 0.999)!;
  const eerste = Math.floor(laag / stap + 1e-9) - (Math.abs(laag / stap - Math.round(laag / stap)) < 1e-9 ? 1 : 0);
  const uit = [];
  for (let i = eerste; uit.length < 7 && (uit.length < 2 || uit.at(-1)! < hoog + stap * 0.001); i++) uit.push(Number((i * stap).toPrecision(12)));
  return uit;
};
const Raming: V<'raming'> = ({v}) => {
  const {s, na} = useKlok();
  const as = streepjes(v.min, v.max);
  const X = (n: number) => 20 + ((n - as[0]) / (as.at(-1)! - as[0])) * 380;
  const p = na(9, 16);
  const [a, m, b] = [X(v.min), X(v.raming), X(v.max)];
  return (
    <Kaart>
      <Titel a={v.titel} b="Estimate" />
      <Grafiek hoog={134}>
        <line x1={20} x2={400} y1={82} y2={82} stroke={s.kleur.baan} strokeWidth={6} />
        <rect x={m + (a - m) * p} y={69} width={(b - a) * p} height={26} fill={s.kleur.markering} />{[a, b].map((x, i) => <line key={i} x1={m + (x - m) * p} x2={m + (x - m) * p} y1={64} y2={100} stroke={s.kleur.accent} strokeWidth={3} />)}
        <circle cx={m} cy={82} r={10 * na(3, 9)} fill={s.kleur.accent} /><Txt x={Math.min(300, Math.max(120, m))} y={44} t={toon(v.raming, v.maat)} maat={34} kleur={s.kleur.accent} breed={236} />
        {as.map((n, i) => <Txt key={i} x={X(n)} y={124} t={n.toLocaleString('en-US')} maat={15.5} breed={380 / as.length} />)}
      </Grafiek>
      <Klein stijl={{color: s.kleur.tekst, fontWeight: s.letter.sterk}}>Between {toon(v.min, v.maat)} and {toon(v.max, v.maat)}</Klein>
      <Klein>{v.definitie} · {v.bron}</Klein>
    </Kaart>
  );
};
const Intensiteit: V<'intensiteit'> = ({v}) => {
  const {s, na} = useKlok();
  const [n, m] = [v.kolommen.length, v.rijen.length];
  const top = Math.max(...v.rijen.flatMap((q) => q.waarden.map((w) => w ?? 0))) || 1;
  const breed = 372 / n;
  const leeg = v.rijen.some((q) => q.waarden.includes(null));
  return (
    <Kaart>
      <Titel a={v.titel} b={v.eenheid} />
      <Grafiek hoog={34 + 45 * m}>
        {v.kolommen.map((k, i) => <Txt key={i} x={48 + breed * (i + 0.5)} y={24} t={k} maat={15} breed={breed - 2} />)}
        {v.rijen.map((q, j) => <g key={j}><Txt x={0} y={60 + 45 * j} t={q.naam} maat={15} anker="start" breed={44} />{q.waarden.map((w, i) => {
          const deel = (w ?? 0) / top;
          const [vlak, tekst] = w === null ? ['none', s.kleur.tekst2] : w === top ? [s.kleur.accent, s.kleur.opAccent] : deel >= 0.65 ? [s.kleur.tweede, s.kleur.opTweede] : deel >= 0.4 ? [s.kleur.rest, s.kleur.tekst] : [s.kleur.blauwvlak, s.kleur.tekst];
          return <g key={i} opacity={na(3 + 1.4 * (i + j), 8)}><rect x={50 + breed * i} y={34 + 45 * j} width={breed - 4} height={41} rx={3} fill={vlak} stroke={w === null ? s.kleur.rest : 'none'} strokeDasharray="4 3" /><Txt x={48 + breed * (i + 0.5)} y={60 + 45 * j} t={w === null ? '–' : w.toLocaleString('en-US')} maat={15} kleur={tekst} breed={breed - 8} /></g>;
        })}</g>)}
      </Grafiek>
      <Klein stijl={{marginTop: 7}}>Red is the peak{leeg ? ' · – not measured' : ''} · {v.bron}</Klein>
    </Kaart>
  );
};
const Waterval: V<'waterval'> = ({v}) => {
  const {s, stap, licht} = useKlok();
  const n = v.mutaties.length + 2;
  let stand = v.begin.waarde;
  const kolommen = [{...v.begin, bij: undefined, laag: 0, hoog: stand, soort: 'vast'}, ...v.mutaties.map((q) => {
    const oud = stand;
    stand += q.waarde;
    return {...q, laag: Math.min(oud, stand), hoog: Math.max(oud, stand), soort: q.waarde < 0 ? 'min' : 'plus'};
  }), {...v.eind, bij: undefined, laag: 0, hoog: v.eind.waarde, soort: 'vast'}];
  const top = Math.max(...kolommen.map((k) => k.hoog)) || 1;
  const H = (w: number) => (108 * w) / top;
  const vak = 420 / n;
  let niveau = 0;
  return (
    <Kaart>
      <Titel a={v.titel} b={v.eenheid} />
      <Grafiek hoog={174}>
        {kolommen.map((k, i) => {
          const p = stap(i * VOLGORDE.waterval, k.bij);
          const x = vak * i + vak * 0.19;
          const breed = vak * 0.62;
          niveau = k.soort === 'min' ? k.laag : k.hoog;
          const teken = k.soort === 'vast' ? toon(k.waarde, v.maat) : `${k.waarde > 0 ? '+' : ''}${toon(k.waarde, v.maat)}`;
          return <g key={i} data-deel={k.naam} opacity={Math.min(1, p * 2) * licht(k.naam)}><rect x={x} y={144 - H(k.soort === 'min' ? k.hoog : k.laag) - (k.soort === 'min' ? 0 : H(k.hoog - k.laag) * p)} width={breed} height={H(k.hoog - k.laag) * p} fill={k.soort === 'vast' ? s.kleur.tweede : k.soort === 'plus' ? s.kleur.accent : s.kleur.derde} /><Txt x={x + breed / 2} y={137 - H(k.hoog)} t={teken} maat={19} breed={vak - 6} /><Txt x={x + breed / 2} y={166} t={k.naam} maat={15} breed={vak - 6} />{i < n - 1 && <line x1={x + breed} x2={x + vak} y1={144 - H(niveau)} y2={144 - H(niveau)} stroke={s.kleur.derde} strokeDasharray="4 3" />}</g>;
        })}
        <line x1={0} x2={420} y1={144} y2={144} stroke={s.kleur.rest} strokeWidth={2} />
      </Grafiek>
      <Klein>{v.bron}</Klein>
    </Kaart>
  );
};
const Positie: V<'positie'> = ({v}) => {
  const {s, na, licht} = useKlok();
  const n = v.toen.length;
  const rij = n > 3 ? 34 : 46;
  const p = na(6, 20);
  const Y = (i: number) => 54 + rij * i;
  return (
    <Kaart>
      <Titel a={v.titel} />
      <Grafiek hoog={54 + rij * (n - 1) + 24}>
        <Txt x={0} y={24} t={v.toenLabel} maat={15} anker="start" kleur={s.kleur.tekst2} /><Txt x={420} y={24} t={v.nuLabel} maat={15} anker="end" kleur={s.kleur.tekst2} />
        {v.toen.map((t, i) => ({t, i})).sort((a, b) => Number(a.t === v.hoofd) - Number(b.t === v.hoofd)).map(({t, i}) => {
          const j = v.nu.indexOf(t);
          const hoofd = t === v.hoofd;
          const kleur = hoofd ? s.kleur.accent : j < i ? s.kleur.tweede : s.kleur.derde;
          const letter = hoofd ? s.kleur.accent : s.kleur.tekst;
          return <g key={t} opacity={licht(t)}><line x1={136} y1={Y(i)} x2={136 + 148 * p} y2={Y(i) + (Y(j) - Y(i)) * p} stroke={kleur} strokeWidth={hoofd ? 5 : 3.5} /><circle cx={136} cy={Y(i)} r={6} fill={kleur} /><circle cx={136 + 148 * p} cy={Y(i) + (Y(j) - Y(i)) * p} r={6} fill={kleur} /><Txt x={0} y={Y(i) + 6} t={`${i + 1}  ${t}`} maat={16.5} anker="start" kleur={letter} breed={122} /><Txt x={420} y={Y(j) + 6} t={`${t}  ${j + 1}`} maat={16.5} anker="end" kleur={letter} breed={122} op={na(20, 8)} /></g>;
        })}
      </Grafiek>
      <Klein>{v.bron}</Klein>
    </Kaart>
  );
};
/** De metingen per groep. Gelijke waarden staan op elkaar, dus geen stip verdwijnt. */
export const groepen = (waarden: number[], stap: number) => {
  const eerste = Math.floor(Math.min(...waarden) / stap);
  const n = Math.floor(Math.max(...waarden) / stap) - eerste + 1;
  return Array.from({length: n}, (_, i) => ({van: Number(((eerste + i) * stap).toPrecision(12)), aantal: waarden.filter((w) => Math.floor(w / stap) === eerste + i).length}));
};
const Spreiding: V<'spreiding'> = ({v}) => {
  const {s, na} = useKlok();
  const g = groepen(v.waarden, v.stap);
  const top = Math.max(...g.map((q) => q.aantal));
  const r = Math.min(6.6, 46 / top, 140 / g.length);
  const X = (i: number) => (g.length === 1 ? 210 : 30 + (i * 360) / (g.length - 1));
  let nr = 0;
  return (
    <Kaart>
      <Titel a={v.titel} b={`${v.waarden.length} measured`} />
      <Grafiek hoog={140}>
        <line x1={14} x2={406} y1={108} y2={108} stroke={s.kleur.derde} strokeWidth={2} />
        {g.map((q, i) => <g key={i}>{Array.from({length: q.aantal}, (_, j) => <circle key={j} cx={X(i)} cy={99 - r - j * r * 2.25} r={r} fill={q.aantal === top ? s.kleur.accent : s.kleur.tweede} opacity={na(3 + nr++ * (22 / v.waarden.length), 5)} />)}<Txt x={X(i)} y={131} t={q.van.toLocaleString('en-US')} maat={15.5} breed={370 / g.length} /></g>)}
      </Grafiek>
      <Klein>Dot = {v.een}, per {v.stap} {v.eenheid} · {v.bron}</Klein>
    </Kaart>
  );
};

const Deadline: V<'deadline'> = ({v}) => {
  const {s, stap} = useKlok();
  const {dagen, uren, minuten} = resterend(v);
  const alle: [number, string, string][] = [[dagen, 'day', 'days'], [uren, 'hour', 'hours'], [minuten, 'minute', 'minutes']];
  const delen = alle.slice(dagen ? 0 : uren ? 1 : 2);
  const vak = 420 / delen.length;
  return (
    <Kaart>
      <Titel a={v.titel} b={`As of ${v.peiltijd.slice(11, 16)} ${v.tijdzone}`} />
      <Grafiek hoog={108}>
        {delen.map(([n, een, meer], i) => {
          const p = stap(i);
          return <g key={i} opacity={p} transform={`translate(0 ${(1 - p) * 10})`}><Txt x={vak * (i + 0.5)} y={68} t={String(n).padStart(2, '0')} maat={62} kleur={i === 0 ? s.kleur.accent : undefined} breed={vak - 20} /><Txt x={vak * (i + 0.5)} y={97} t={n === 1 ? een : meer} maat={16.5} />{i > 0 && <Txt x={vak * i} y={60} t="·" maat={36} kleur={s.kleur.derde} />}</g>;
        })}
      </Grafiek>
      <Bron>Deadline: {v.absoluut} · {v.bron}</Bron>
    </Kaart>
  );
};
const Mijlpaal: V<'mijlpaal'> = ({v}) => {
  const {s, na} = useKlok();
  const p = na(3, 22);
  const deel = v.nu / v.doel;
  const x = 420 * Math.min(1, deel) * p;
  return (
    <Kaart>
      <Titel a={v.titel} b={v.eenheid} />
      <Groot tekst={toon(v.nu, v.maat)} eind={toon(v.nu, v.maat)} breed={400} />
      <Grafiek hoog={60}>
        <rect y={12} width={420} height={15} rx={4} fill={s.kleur.baan} /><rect y={12} width={x} height={15} rx={4} fill={s.kleur.accent} /><line x1={x} x2={x} y1={5} y2={33} stroke={s.kleur.tekst} strokeWidth={2} />
        {deel > 0.17 && <Txt x={0} y={54} t={toon(0, v.maat)} maat={15} anker="start" breed={60} />}<Txt x={Math.max(24, Math.min(396, x))} y={54} t={v.nu > 0 && deel < 0.01 ? '<1%' : `${Math.round(deel * 100)}%`} maat={17} kleur={s.kleur.accent} op={Math.max(0, p * 3 - 2)} />{deel < 0.78 && <Txt x={420} y={54} t={toon(v.doel, v.maat)} maat={15} anker="end" breed={90} />}
      </Grafiek>
      <Bron>Goal {toon(v.doel, v.maat)} · {datumEn(v.peildatum)} · {v.bron}</Bron>
    </Kaart>
  );
};
const klok = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** 33. De golf komt uit het echte geluid van de clip. Zonder geluid staat er een proefvenster. */
const Audio: V<'audio'> = ({v}) => {
  const {h, s, f} = useKlok();
  const b = h.beelden[v.beeld];
  const golf = b.golf;
  const nu = Math.min(b.duur ?? 0, Math.max(0, (f - h.van) / 30));
  return (
    <Kaart>
      <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
        <svg viewBox="0 0 55 55" width={52} style={{flex: 'none'}}><circle cx={27} cy={27} r={26} fill={s.kleur.accent} /><rect x={20} y={10} width={14} height={24} rx={7} fill={s.kleur.opAccent} /><path d="M14 25A13 13 0 0 0 40 25M27 38V45M19 45H35" stroke={s.kleur.opAccent} strokeWidth={2.7} fill="none" /></svg>
        <div style={{minWidth: 0}}><Kop maat={v.spreker.length > 24 ? 18 : 21}>{v.spreker}</Kop><Klein>{v.toelichting}</Klein></div>
      </div>
      {golf ? <Grafiek hoog={70} stijl={{marginTop: 6}}>{golf.map((g, i) => <rect key={i} x={(i * 420) / golf.length} y={35 - (2 + g * 30)} width={420 / golf.length - 2} height={4 + g * 60} rx={2} fill={i / golf.length < nu / (b.duur || 1) ? s.kleur.accent : s.kleur.rest} />)}</Grafiek>
        : <div style={{margin: '14px 0'}}><Strook toon="label">PROEFVENSTER. {b.proef?.status ?? 'Clip zonder geluid'}</Strook></div>}
      <Kop maat={v.transcript.length > 90 ? 17 : 19} stijl={{margin: '6px 0 8px'}}>“{v.transcript}”</Kop>
      <Rij><b style={{fontWeight: s.letter.kop, fontVariantNumeric: 'tabular-nums'}}>{klok(nu)}<span style={{color: s.kleur.tekst2, fontWeight: s.letter.gewoon}}> / {klok(b.duur ?? 0)}</span></b><Klein>{b.concept ? 'CONCEPT. ' : ''}{v.bron}</Klein></Rij>
    </Kaart>
  );
};
const Score: V<'score'> = ({v}) => {
  const {s, na} = useKlok();
  const p = na(3, 14);
  return (
    <Kaart>
      <Rij><Strook toon="accent">{v.status}</Strook><Klein>{v.wedstrijd}</Klein></Rij>
      <Grafiek hoog={118}>
        {([[v.thuis, 46, s.kleur.accent, s.kleur.opAccent], [v.uit, 374, s.kleur.tweede, s.kleur.opTweede]] as const).map(([t, x, k, o], i) => <g key={i}><circle cx={x} cy={48} r={28 * na(0, 9)} fill={k} /><Txt x={x} y={55} t={t.kort} maat={21} kleur={o} breed={44} /><Txt x={i ? 416 : 4} y={108} t={t.naam} maat={17} anker={i ? 'end' : 'start'} breed={150} /></g>)}
        <Txt x={210} y={v.extra ? 63 : 71} t={`${v.thuis.punten} – ${v.uit.punten}`} maat={62} op={p} breed={210} />
        {v.extra && <Txt x={210} y={90} t={v.extra} maat={14.5} kleur={s.kleur.tekst2} breed={200} />}
      </Grafiek>
      <Bron>{v.bron}</Bron>
    </Kaart>
  );
};
const Feitencheck: V<'feitencheck'> = ({v}) => {
  const {s, na} = useKlok();
  const p = na(16, 9);
  return (
    <Kaart>
      <Titel a="Is it true?" b={v.wie} />
      <div style={{fontSize: v.bewering.length > 50 ? 20 : 23, lineHeight: 1.25, margin: '9px 0 0', letterSpacing: '-0.015em'}}>“<Stift tekst={v.bewering} deel={v.markeer} vanaf={6} />”</div>
      <Lijn />
      <Rij stijl={{opacity: p}}><Strook toon={v.oordeel === 'False' ? 'accent' : v.oordeel === 'True' ? 'tweede' : 'label'} stijl={{fontSize: 18, fontWeight: s.letter.kop, transform: `scale(${1.12 - 0.12 * p})`}}>{v.oordeel}</Strook>{v.cijfer && <b style={{fontWeight: s.letter.kop, fontSize: 18}}>{v.cijfer}</b>}</Rij>
      <div style={{fontSize: 17.5, lineHeight: 1.27, margin: '10px 0 8px', opacity: na(20, 9)}}>{v.bewijs}</div>
      <Klein>{v.bron}</Klein>
    </Kaart>
  );
};
const Scenario: V<'scenario'> = ({v}) => {
  const {s, stap} = useKlok();
  return (
    <Kaart>
      <Titel a={v.titel} b="Not decided yet" />
      <Grafiek hoog={166}>
        {v.takken.map((t, i) => {
          const x = i ? 318 : 102;
          const p = stap(2 + i * VOLGORDE.scenario, t.bij);
          return <g key={i}><path d={`M210 50V78H${210 + (x - 210) * Math.min(1, p * 1.6)}`} stroke={s.kleur.derde} strokeWidth={2.5} fill="none" /><g opacity={Math.max(0, p * 2 - 1)}><line x1={x} x2={x} y1={77} y2={96} stroke={s.kleur.derde} strokeWidth={2.5} /><Blokje x={x} y={110} t={t.voorwaarde} breed={184} actief={i === 0} /><Txt x={x} y={152} t={t.gevolg} maat={17} breed={196} /></g></g>;
        })}
        <Blokje x={210} y={33} t={v.moment} breed={172} /><circle cx={210} cy={78} r={5} fill={s.kleur.tweede} />
      </Grafiek>
      <Klein>{v.onzeker} · {v.bron}</Klein>
    </Kaart>
  );
};

const TEKEN: {[K in Soort]: V<K>} = {
  video: Media, foto: Media, portret: Portret, duo: Duo, quote: Quote, uitspraak: Uitspraak, object: Voorwerp, post: Post, artikel: Artikel, document: Document, bronnen: Bronnen, kop: Openingskop, tijdlijn: Tijdlijn,
  kerncijfer: Kerncijfer, groei: Groei, trend: Trend, versus: Versus, ranglijst: Ranglijst, aandeel: Aandeel, reisroute: Reisroute, omleiding: Omleiding, bereik: Bereik, netwerk: Netwerk, geldstromen: Geldstromen, schaal: Schaal,
  ring: Ring, raming: Raming, intensiteit: Intensiteit, waterval: Waterval, positie: Positie, spreiding: Spreiding, deadline: Deadline, mijlpaal: Mijlpaal, audio: Audio, score: Score, feitencheck: Feitencheck, scenario: Scenario,
};
/**
 * Meet in het echte beeld of een compositie klopt. Tekst blijft in beeld, boven de ondertitel en weg van de knoppen van de apps,
 * en een tweede visual ligt nooit over een gezicht, naam of tekst van de hoofdvisual. Een fout stopt de render.
 */
const Bewaker: React.FC<{stijl: Stijl}> = ({stijl: {vak}}) => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const vlak = ref.current!.parentElement!;
    const nul = vlak.getBoundingClientRect();
    const k = nul.width / 1080;
    const doos = (e: Element) => {
      const b = e.getBoundingClientRect();
      return [(b.left - nul.left) / k, (b.top - nul.top) / k, (b.right - nul.left) / k, (b.bottom - nul.top) / k];
    };
    // Tijdens het opkomen, weggaan en verplaatsen staat nog niets op zijn plek.
    const stil = [...vlak.querySelectorAll<HTMLElement>('[data-visual][data-rust="1"]')];
    // Het merk CONCEPT verdwijnt met de toestemming en telt daarom niet mee.
    const tekst = (e: Element) => [...e.querySelectorAll<HTMLElement>('[data-past], [data-vrij]')].filter((t) => !t.textContent?.startsWith('CONCEPT') && t.offsetWidth > 0);
    const naam = (e: HTMLElement) => e.dataset.vrij ?? `"${e.textContent?.slice(0, 50)}"`;
    const fout = (e: HTMLElement, t: string) => cancelRender(new Error(`Compositie op ${(f / 30).toFixed(1)} s, visual "${e.dataset.visual}": ${t}`));
    for (const e of stil) for (const t of tekst(e)) if (!t.dataset.vrij) {
      const [x0, y0, x1, y1] = doos(t);
      if (x0 < 24 || y0 < 140 || x1 > vak.links + vak.breed + 72) fout(e, `${naam(t)} valt buiten de veilige rand (${Math.round(x0)} tot ${Math.round(x1)} breed, ${Math.round(y0)} hoog). Kort in of kies een andere compositie.`);
      if (y1 > vak.onder + 26) fout(e, `${naam(t)} komt ${Math.round(y1 - vak.onder)} pixels te laag, bij de ondertitel. Kort in of kies een andere compositie.`);
    }
    const hoofd = stil.find((e) => e.dataset.rol === 'hoofd');
    const tweede = stil.find((e) => e.dataset.rol === 'tweede');
    if (!hoofd || !tweede) return;
    const vlakken = [...tweede.querySelectorAll('[data-kaart]')].map(doos);
    for (const v of vlakken.length ? vlakken : [doos(tweede)]) for (const t of tekst(hoofd)) {
      const d = doos(t);
      const over = [Math.min(d[2], v[2]) - Math.max(d[0], v[0]), Math.min(d[3], v[3]) - Math.max(d[1], v[1])];
      if (over[0] > 4 && over[1] > 4) fout(tweede, `ligt over ${naam(t)} van "${hoofd.dataset.visual}". Kort in, spiegel of kies een andere compositie.`);
    }
  });
  return <span ref={ref} hidden />;
};

/** Alle visuals van een film. Het thema geeft de stijl, de rest is voor elk thema gelijk. */
export const Visuals: React.FC<{rij: Getoond[]; stijl: Stijl}> = ({rij, stijl}) => (
  <StijlContext.Provider value={stijl}>
    {rij.map((h, i) => {
      const Teken = TEKEN[h.v.soort] as React.FC<{v: typeof h.v}>;
      return <Vak key={i} h={h}><Teken v={h.v} /></Vak>;
    })}
    {rij.some((h) => h.baan) && <Bewaker stijl={stijl} />}
  </StijlContext.Provider>
);
