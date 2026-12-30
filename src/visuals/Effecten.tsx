import {useLayoutEffect, useRef, useState} from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {bol, projecteer, type Lens} from '../kaart/projectie.ts';
import type {Plan} from '../plan.ts';
import {duurVanEffect, type Effect} from './effecten.ts';
import {Kaart, Klein, Kop, pas, useKlok, vast, zacht, type Lopend} from './onderdelen.tsx';
import {datumEn} from './plan.ts';
import {KAART, StijlContext, useStijl, type Stijl} from './stijl.ts';

/** De effecten die iets aanwijzen: kring, pijl en spot. Dezelfde tekening werkt op een foto, clip, tekst, grafiek en op de kaart. */
export type Rect = {x: number; y: number; b: number; h: number};
const kleurVan = (s: Stijl, k: 'accent' | 'tweede' | 'label') => ({accent: s.kleur.accent, tweede: s.kleur.tweede, label: s.kleur.label})[k];

/** E01. Een getekende lijn om het doel. Om tekst wordt het een langgerekte vorm die precies om de woorden past. */
const Kring: React.FC<{r: Rect; kleur: string; p: number; weg: number; krap: boolean}> = ({r, kleur, p, weg, krap}) => {
  const {kader} = useStijl().kleur;
  const [x, y] = [r.x + r.b / 2, r.y + r.h / 2];
  const rx = krap ? r.b / 2 + 9 : Math.max(16, r.b / 2);
  const ry = krap ? r.h / 2 + 6 : Math.max(16, r.h / 2);
  // Een ellips om een lange regel zou de letters raken, dus daar is het een vak met ronde uiteinden.
  const d = krap ? `M${x} ${y - ry}H${x + rx - ry}A${ry} ${ry} 0 0 1 ${x + rx - ry} ${y + ry}H${x - rx + ry}A${ry} ${ry} 0 0 1 ${x - rx + ry} ${y - ry}Z` : `M${x} ${y - ry}A${rx} ${ry} 0 0 1 ${x} ${y + ry}A${rx} ${ry} 0 0 1 ${x} ${y - ry}Z`;
  return <g opacity={1 - weg} fill="none" strokeLinecap="butt">{[[kader, 6.5], [kleur, 3.4]].map(([k, w]) => <path key={k} d={d} stroke={k as string} strokeWidth={w} pathLength={1} strokeDasharray={p >= 1 ? undefined : `${p} 1.1`} opacity={p > 0 ? 1 : 0} />)}</g>;
};

/** E02. Een rechte pijl met een korte uitleg aan het begin. De punt stopt net naast het doel. */
const Pijl: React.FC<{r: Rect; e: Pick<Extract<Effect, {soort: 'pijl'}>, 'kleur' | 'tekst' | 'vanuit'>; p: number; weg: number; ruimte: Rect}> = ({r, e, p, weg, ruimte}) => {
  const s = useStijl();
  const kleur = kleurVan(s, e.kleur);
  const [x, y] = [r.x + r.b / 2, r.y + r.h / 2];
  const over = {links: x - ruimte.x, rechts: ruimte.x + ruimte.b - x, boven: y - ruimte.y, onder: ruimte.y + ruimte.h - y};
  const breed = e.tekst ? Math.min(210, 18 + e.tekst.length * 8.7) : 0;
  // Past de pijl niet aan de gevraagde kant, dan komt hij van de kant met de meeste ruimte.
  const nodig = 72 + 34;
  const past = (k: keyof typeof over) => over[k] - (k === 'boven' || k === 'onder' ? r.h : r.b) / 2 > (k === 'boven' || k === 'onder' ? nodig : 66 + breed * 0.6);
  const zij = over.links >= over.rechts ? 'links' : 'rechts';
  const kant = e.vanuit && past(e.vanuit) ? e.vanuit : past(zij) ? zij : over.boven >= over.onder ? 'boven' : 'onder';
  // Van opzij loopt de pijl schuin omlaag weg, of omhoog als daar geen plek voor het label is.
  const schuin = over.onder > 0.35 * (r.b / 2 + 79) + 34 ? 0.35 : -0.35;
  const [dx, dy] = {links: [-1, schuin], rechts: [1, schuin], boven: [0, -1], onder: [0, 1]}[kant];
  const n = Math.hypot(dx, dy);
  const [ux, uy] = [dx / n, dy / n];
  const vrij = Math.min(Math.abs(ux) > 0.01 ? (r.b / 2) / Math.abs(ux) : Infinity, Math.abs(uy) > 0.01 ? (r.h / 2) / Math.abs(uy) : Infinity) + 7;
  const lang = 72;
  const kop: [number, number] = [x + ux * vrij, y + uy * vrij];
  const staart: [number, number] = [kop[0] + ux * lang, kop[1] + uy * lang];
  const nu: [number, number] = [staart[0] + (kop[0] - staart[0]) * p, staart[1] + (kop[1] - staart[1]) * p];
  const vlerk = (h: number): [number, number] => [nu[0] + 17 * (ux * Math.cos(h) - uy * Math.sin(h)), nu[1] + 17 * (ux * Math.sin(h) + uy * Math.cos(h))];
  const [a, b] = [vlerk(0.5), vlerk(-0.5)];
  const midden = kant === 'links' ? staart[0] - breed / 2 + 6 : kant === 'rechts' ? staart[0] + breed / 2 - 6 : staart[0];
  const tx = Math.min(ruimte.x + ruimte.b - breed / 2, Math.max(ruimte.x + breed / 2, midden));
  const ty = staart[1] + (dy < 0 ? -17 : 17);
  return (
    <g opacity={Math.min(1, p * 3) * (1 - weg)}>
      {[[s.kleur.kader, 9], [kleur, 4.6]].map(([k, w]) => <g key={k} stroke={k as string} strokeWidth={w} fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={`M${staart.join(' ')}L${nu.join(' ')}`} /><path d={`M${a.join(' ')}L${nu.join(' ')}L${b.join(' ')}`} /></g>)}
      {e.tekst && <g style={{filter: s.objectschaduw}}><rect x={tx - breed / 2} y={ty - 16} width={breed} height={32} rx={3} fill={s.kleur.vlak} /><text x={tx} y={ty + 5.5} textAnchor="middle" fontSize={pas(s, e.tekst, breed - 14, 16)} fontWeight={s.letter.kop} fill={s.kleur.tekst}>{e.tekst}</text></g>}
    </g>
  );
};

/** E03. Alles buiten het doel wordt rustiger. Het doel zelf verandert niet. */
export const Spot: React.FC<{r: Rect; vlak: Rect; sterkte: number; krap: boolean; hoek: number}> = ({r, vlak, sterkte, krap, hoek}) => {
  const b = krap ? {x: r.x - 7, y: r.y - 5, b: r.b + 14, h: r.h + 10} : r;
  const gat = krap ? `M${b.x} ${b.y}h${b.b}v${b.h}h${-b.b}Z` : `M${b.x} ${b.y + b.h / 2}a${b.b / 2} ${b.h / 2} 0 1 0 ${b.b} 0a${b.b / 2} ${b.h / 2} 0 1 0 ${-b.b} 0Z`;
  const [x, y, w, h] = [vlak.x, vlak.y, vlak.b, vlak.h];
  return <path fillRule="evenodd" fill="#0C151C" opacity={sterkte} d={`M${x + hoek} ${y}H${x + w - hoek}Q${x + w} ${y} ${x + w} ${y + hoek}V${y + h - hoek}Q${x + w} ${y + h} ${x + w - hoek} ${y + h}H${x + hoek}Q${x} ${y + h} ${x} ${y + h - hoek}V${y + hoek}Q${x} ${y} ${x + hoek} ${y}Z${gat}`} />;
};

const verenig = (rij: DOMRect[]): DOMRect | null => (rij.length ? rij.reduce((a, b) => new DOMRect(Math.min(a.left, b.left), Math.min(a.top, b.top), Math.max(a.right, b.right) - Math.min(a.left, b.left), Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top))) : null);

/**
 * Zoekt na elke opmaak waar het doel echt staat en tekent de aanwijzers daar. Zo blijft een kring om een detail zitten als
 * de foto schuift, om woorden als de regel anders afbreekt en om een staaf als de grafiek een andere maat krijgt.
 */
export const Aanwijzers: React.FC<{dek: number}> = ({dek}) => {
  const {h, s, effecten, effect, ruimte} = useKlok();
  const breed = ruimte?.w ?? KAART;
  const svg = useRef<SVGSVGElement>(null);
  const [plek, zet] = useState<Record<number, {r: Rect; vlak: Rect}>>({});
  // Een spot in een foto tekent het Fotokader zelf, onder de titel en de credit. Die blijven zo altijd leesbaar.
  const wijzers = effecten.filter((e): e is Lopend<Extract<Effect, {soort: 'kring' | 'pijl' | 'spot'}>> => ['kring', 'pijl', 'spot'].includes(e.soort) && !(e.soort === 'spot' && ('punt' in e.doel || 'vak' in e.doel)));
  const actief = wijzers.length > 0 || !!effect('citaat');
  useLayoutEffect(() => {
    const vak = svg.current?.parentElement;
    if (!vak || !wijzers.length) return;
    const nul = vak.getBoundingClientRect();
    const k = nul.width / vak.offsetWidth;
    const om = (d: DOMRect): Rect => ({x: (d.left - nul.left) / k, y: (d.top - nul.top) / k, b: d.width / k, h: d.height / k});
    const uit: typeof plek = {};
    const beeld = vak.querySelector<HTMLElement>('[data-hoofdbeeld]');
    for (const e of wijzers) {
      const d = e.doel;
      if ('punt' in d || 'vak' in d) {
        if (!beeld) continue;
        const b = om(beeld.getBoundingClientRect());
        const straal = 'punt' in d ? d.straal * b.b : 0;
        const r = 'punt' in d ? {x: b.x + d.punt[0] * b.b - straal, y: b.y + d.punt[1] * b.h - straal, b: 2 * straal, h: 2 * straal} : {x: b.x + d.vak[0] * b.b, y: b.y + d.vak[1] * b.h, b: (d.vak[2] - d.vak[0]) * b.b, h: (d.vak[3] - d.vak[1]) * b.h};
        const kader = om(beeld.parentElement!.getBoundingClientRect());
        // De onderste strook is van de titel en de credit, daar komt geen uitleg overheen.
        uit[e.nr] = {r, vlak: {...kader, y: kader.y + (ruimte && ruimte.label > 0.5 ? 62 : 0), h: kader.h - 62}};
      } else if ('tekst' in d) {
        const spans = [...vak.querySelectorAll<HTMLElement>('[data-effect]')].filter((x) => x.dataset.effect!.split(' ').includes(String(e.nr)));
        // Een kring om woorden op twee regels wordt één vlak om beide regels.
        const r = verenig(spans.flatMap((x) => [...x.getClientRects()]));
        const kaart = spans[0]?.closest<HTMLElement>('[data-kaart]');
        if (r) uit[e.nr] = {r: om(r), vlak: om((kaart ?? vak).getBoundingClientRect())};
      } else if ('deel' in d) {
        const el = [...vak.querySelectorAll<HTMLElement>('[data-deel]')].filter((x) => x.dataset.deel === d.deel);
        const r = verenig(el.map((x) => x.getBoundingClientRect()));
        const kaart = el[0]?.closest<HTMLElement>('[data-kaart]');
        if (r) uit[e.nr] = {r: om(r), vlak: om((kaart ?? vak).getBoundingClientRect())};
      }
    }
    const rond = JSON.stringify(uit, (_, w) => (typeof w === 'number' ? Math.round(w * 20) / 20 : w));
    zet((oud) => (JSON.stringify(oud) === rond ? oud : JSON.parse(rond)));
  });
  if (!actief) return null;
  const teken = (soort: 'spot' | 'kring' | 'pijl') => wijzers.filter((e) => e.soort === soort && plek[e.nr] && e.aan > 0).map((e) => {
    const {r, vlak} = plek[e.nr];
    const krap = !('punt' in e.doel);
    if (e.soort === 'spot') return <Spot key={e.nr} r={r} vlak={vlak} sterkte={e.sterkte * e.aan} krap={krap} hoek={s.radius} />;
    if (e.soort === 'kring') return <Kring key={e.nr} r={r} kleur={kleurVan(s, e.kleur)} p={e.p} weg={e.weg} krap={krap} />;
    return <Pijl key={e.nr} r={r} e={e} p={e.p} weg={e.weg} ruimte={{x: 6, y: vlak.y, b: breed - 12, h: vlak.h}} />;
  });
  return <svg ref={svg} data-aanwijzers={h.v.soort} width={breed} height={400} viewBox={`0 0 ${breed} 400`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: dek}}>{teken('spot')}{teken('kring')}{teken('pijl')}</svg>;
};

/** E16. De uitspraak komt los uit de bron. De bron zelf blijft eronder te zien, zodat duidelijk is waar de woorden vandaan komen. */
export const Citaatblok: React.FC<{e: Lopend<Extract<Effect, {soort: 'citaat'}>>; dek: number}> = ({e, dek}) => {
  const {h, s, ruimte} = useKlok();
  const v = h.v;
  if (e.aan <= 0) return null;
  const bron = v.soort === 'artikel' ? `${v.uitgever}, ${datumEn(v.datum)}` : v.soort === 'document' ? `${v.organisatie}, ${v.pagina}, ${datumEn(v.datum)}` : v.soort === 'post' ? `Post on ${v.platform}, ${datumEn(v.datum)}` : '';
  const n = e.doel.tekst.length;
  return (
    <div style={{position: 'absolute', left: 0, bottom: 0, width: ruimte?.w ?? KAART, opacity: Math.min(1, e.p * 1.8) * (1 - e.weg) * dek, transform: `translateY(${-52 + 26 * (1 - e.p)}px) scale(${0.94 + 0.06 * e.p})`, transformOrigin: '50% 70%'}}>
      <Kaart stijl={{padding: '14px 20px 15px', borderLeft: `6px solid ${s.kleur.accent}`, boxShadow: s.schaduw}}>
        <div style={{fontSize: 62, height: 30, lineHeight: 1, color: s.kleur.accent, fontWeight: s.letter.kop}}>“</div>
        <Kop maat={n > 90 ? 23 : n > 50 ? 27 : 31}>{e.doel.tekst}”</Kop>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginTop: 11}}><div style={{flex: 'none', maxWidth: 235}}><b style={{fontWeight: s.letter.kop}}>{e.spreker}</b>{e.rol && <Klein>{e.rol}</Klein>}</div><Klein stijl={{textAlign: 'right'}}>{bron}</Klein></div>
      </Kaart>
    </div>
  );
};

/** Kring, pijl en spot op een echte plek. De plek wordt elk frame opnieuw geprojecteerd, dus het effect volgt de camera. */
export const KaartEffecten: React.FC<{scenes: Plan['scenes']; lens: Lens; stijl: Stijl}> = ({scenes, lens, stijl}) => {
  const f = useCurrentFrame();
  const rij = scenes.flatMap((s) => s.effecten).filter((e) => f >= e.van && f < e.tot);
  if (!rij.length) return null;
  const k = stijl.vak.breed / KAART;
  return (
    <StijlContext.Provider value={stijl}>
      <svg width={1080} height={1920} viewBox={`0 0 ${1080 / k} ${1920 / k}`} style={{position: 'absolute', left: 0, top: 0, fontFamily: stijl.letter.familie}}>
        {rij.map((e, i) => {
          const q = projecteer(lens, bol(...e.doel.plaats));
          if (!q) return null;
          const straal = (e.doel.km ? (e.doel.km / lens.stand.breedte) * 1080 : 62) / k;
          const r = {x: q[0] / k - straal, y: q[1] / k - straal, b: 2 * straal, h: 2 * straal};
          const p = interpolate(f, [e.van, e.van + duurVanEffect(e)], [0, 1], {...vast, easing: zacht});
          const weg = interpolate(f, [e.tot - 6, e.tot], [0, 1], vast);
          if (e.soort === 'spot') return <Spot key={i} r={r} vlak={{x: 0, y: 0, b: 1080 / k, h: 1920 / k}} sterkte={e.sterkte * p * (1 - weg)} krap={false} hoek={0} />;
          if (e.soort === 'kring') return <Kring key={i} r={r} kleur={kleurVan(stijl, e.kleur)} p={p} weg={weg} krap={false} />;
          return <Pijl key={i} r={r} e={e} p={p} weg={weg} ruimte={{x: 40 / k, y: 150 / k, b: 1000 / k, h: 900 / k}} />;
        })}
      </svg>
    </StijlContext.Provider>
  );
};
