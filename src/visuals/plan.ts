import type {Beeld} from '../aflevering.ts';
import type {Plan} from '../plan.ts';
import {FPS} from '../maten.ts';
import {maakBanen, zetOpRij, type Baan} from './composities.ts';
import {RUST} from './leesvenster.ts';
import type {Visual} from './soorten.ts';

/** Een visual met zijn frames. `op` geeft het frame van elk woord waarop binnen de visual iets verandert. */
export type Getoond = {v: Visual; scene: string; van: number; tot: number; op: Record<string, number>; beelden: Record<string, Beeld>; anker?: [number, number]; /** De plekken waar hij achtereenvolgens staat. Zonder waarde de vaste plek onderin. */ baan?: Baan; /** Staat naast een portret van dezelfde persoon. */ naast?: boolean; /** Versie van het format, voor visuals die later zijn verfijnd. */ formaat?: number};
export {RUST};
/** Zo kort is een beeld alleen een flits. */
const KORTST = 24;

const MAAND = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const datumEn = (d: string) => {
  const [j, m, dag] = d.slice(0, 10).split('-').map(Number);
  return `${dag} ${MAAND[m - 1]} ${j}`;
};

/** Eerdere afleveringen beschrijven hun beeld als `vensters` en `kaartjes`. Dit zet ze om naar dezelfde visuals. */
const uitVensters = (plan: Plan): Getoond[] => plan.scenes.flatMap((s): Getoond[] => {
  const basis = {bij: 'begin', eerder: 0, effecten: [], samen: false, waarom: 'overgenomen uit vensters en kaartjes'};
  const koppen: [number, number][] = [];
  const kaartjes = s.kaartjes.flatMap((k): Getoond[] => {
    const deel = {scene: s.id, van: k.van, tot: k.tot, op: {}, beelden: {}};
    const c = k.kaart;
    if (c.soort === 'headline') {
      koppen.push([k.van, k.tot]);
      return [{...deel, v: {...basis, soort: 'artikel', ingekort: false, uitgever: c.uitgever, kop: c.kop, datum: c.datum, markeer: c.markeer, url: c.url}}];
    }
    if (c.soort === 'cijfer') {
      const procent = c.waarde.match(/^([+\-−])(\d+(?:\.\d+)?)%$/);
      const deelwaarde = procent ? (procent[1] === '+' ? 1 : -1) * Number(procent[2]) : NaN;
      if (deelwaarde >= -100 && deelwaarde <= 300) return [{...deel, v: {...basis, soort: 'groei', boven: c.boven ?? '', procent: deelwaarde, periode: c.onder, maat: {voor: '', na: '', decimalen: 0}, bron: c.bron}}];
      return [{...deel, v: {...basis, soort: 'kerncijfer', boven: c.boven, waarde: c.waarde, eenheid: `${c.onder}${c.per ? ` ${c.per}` : ''}`, bron: c.bron}}];
    }
    if (c.soort === 'grafiek') return [{...deel, op: Object.fromEntries(k.punten.flatMap((p) => (p.bij && p.van !== undefined ? [[p.bij, p.van]] : []))), v: {...basis, soort: 'ranglijst', boven: c.boven, eenheid: c.eenheid, bron: c.bron, volgorde: 'vast', maat: {voor: '', na: '', decimalen: c.decimalen}, rijen: c.punten.map((p) => ({naam: p.naam, waarde: p.waarde, bij: p.bij, hoofd: p.hoofd, verwacht: false}))}}];
    return [];
  });
  const vensters = s.vensters.flatMap((v): Getoond[] => {
    const plek = s.markeringen.find((m) => m.klein && v.titel.includes(m.naam) && m.van < v.tot - 20 && m.tot > v.van + 20)?.plaats;
    const label = v.label === 'File' || v.label === 'Archiefbeeld' ? 'File' as const : v.label === 'Illustrative image' ? 'Illustrative image' as const : undefined;
    const {van: naarVan, ...naar} = v.naar ?? {van: 0};
    const beeld = {...basis, beeld: v.beeld, titel: v.titel, label, uitleg: v.uitleg, focus: v.focus, zoom: v.zoom, naar: v.naar ? {...(naar as Omit<NonNullable<typeof v.naar>, 'van'>), bij: v.naar.bij} : undefined, groot: false};
    // Een artikel vertelt zijn eigen stuk. Het beeld wijkt daar even voor en komt terug als er tijd over is.
    let stukken: [number, number][] = [[v.van, v.tot]];
    for (const [a, b] of koppen) stukken = stukken.flatMap(([p, q]): [number, number][] => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]]));
    return stukken.filter(([p, q]) => q - p >= KORTST).map(([van, tot]) => ({scene: s.id, van, tot, op: v.naar ? {[v.naar.bij]: naarVan} : {}, beelden: {[v.beeld]: v.bron}, anker: plek, v: v.bron.soort === 'video' ? {...beeld, soort: 'video' as const} : {...beeld, soort: 'foto' as const}}));
  });
  return [...kaartjes, ...vensters];
});

/** Alle visuals van de film op volgorde. Er is één hoofdvisual tegelijk en elke wissel laat even alleen de kaart zien. */
export const maakVisuals = (plan: Plan, metVensters: boolean): Getoond[] => {
  const rij = [...plan.scenes.flatMap((s) => s.visuals.map((v): Getoond => ({...v, scene: s.id, anker: v.v.anker}))), ...(metVensters ? uitVensters(plan) : [])].sort((a, b) => a.van - b.van);
  // Een visual uit een later bericht mag er nooit tegelijk staan met de vorige, dus de vorige wijkt.
  const op = zetOpRij(rij, (h) => h.v.samen, RUST).map((h) => ({...h, tot: Math.min(h.tot, plan.volgVan)}));
  return maakBanen(op, (h, m) => h.op[m], plan.formaat).map((h) => {
    const gast = h.v.samen ? op[h.gast!].v : undefined;
    return {...h, formaat: plan.formaat, naast: gast?.soort === 'portret' && ((h.v.soort === 'quote' && h.v.spreker === gast.naam) || (h.v.soort === 'post' && h.v.auteur === gast.naam))};
  }).filter((h) => h.tot > h.van);
};
/** Duur in seconden, zoals de kijker hem ziet. */
export const duurVan = (h: Pick<Getoond, 'van' | 'tot'>) => (h.tot - Math.max(0, h.van)) / FPS;
