import type {Tijdlijn} from '../aflevering.ts';
import {FPS} from '../maten.ts';
import {duurVanEffect, extraTijd} from './effecten.ts';
import {leestijd, type Visual} from './soorten.ts';

/**
 * De werkelijke leestijd van een visual. Een beeld dat nog opkomt of al weggaat, is niet te lezen. Daarom telt hier alleen
 * de tijd tussen het moment waarop de kern leesbaar is en het begin van het vervagen. De norm zelf staat in soorten.ts.
 */
export const IN = 10;
export const UIT = 6;
/** Frames kaart tussen twee visuals. Zo loopt er bij een wissel nooit iets door elkaar. */
export const RUST = 4;
/** Op dit frame van het opkomen is de tekst dekkend genoeg om te lezen. */
const INLEES = 4;
/** Zoveel frames voor het einde is hij te vaag. */
const UITLEES = 4;
/** Na het laatste onderdeel blijft er minstens zoveel seconden over. */
export const NA_LAATSTE = 0.6;
/** Frames na een wissel van bericht voordat de eerste visual van het nieuwe bericht mag opkomen. De oude kaartinformatie is dan weg en het nieuwe land is al gekleurd. */
export const NA_WISSEL = 10;
/** Frames voor het nieuwe bericht waarop alle kaartinformatie van het vorige weg is. De camera vertrekt tien frames eerder. */
export const VOOR_WISSEL = 2;

/** Eerste frame waarop een visual van dit bericht mag staan. Bij de vaste wissel met een kop is dat pas als de stem begint, zie src/wissel.ts. */
export const eersteStart = (t: Pick<Tijdlijn, 'scenes' | 'intro'>, i: number) => (t.intro && !t.intro.eind && !i ? Math.round((t.intro.venster ?? 0) * FPS) : t.intro ? Math.round(t.scenes[i].zinnen[0].begin * FPS) - 6 : i ? Math.round(t.scenes[i].begin * FPS) + NA_WISSEL : 0);

/** Volgorde waarin onderdelen vanzelf opkomen, in stappen van vijf frames. De visuals gebruiken dezelfde getallen. */
export const VOLGORDE = {bronnen: 1.4, tijdlijn: 1.6, versus: 2, ranglijst: 1, netwerk: 1.4, geldstromen: 1.5, waterval: 1.6, scenario: 2, object: 1} as const;

export type Leesvenster = {
  /** Alles in seconden. */ zichtbaar: number; /** Tot de kern leesbaar is. */ intro: number; /** Tot het laatste onderdeel leesbaar is. */ alles: number;
  /** Van leesbare kern tot vervagen. */ netto: number; /** Van het laatste onderdeel tot vervagen. */ naLaatste: number; nodig: number; /** Leeg als er genoeg tijd is. */ tekort: string[];
};
/** `op` geeft het moment van een woord in seconden, op dezelfde klok als `van` en `tot`. */
/** `onrust` zijn de seconden dat de tekst verplaatst wordt. Dan leest niemand, dus die tellen niet mee. */
export const leesvenster = (v: Visual, van: number, tot: number, op: (woord: string) => number, onrust = 0): Leesvenster => {
  const f = (frames: number) => frames / FPS;
  const zelf = (nr: number, duur = 12) => f(5 + nr * 5 + 0.35 * duur);
  const stap = (nr: number, bij?: string, duur = 12) => (bij ? Math.max(f(INLEES), op(bij) - van + f(0.35 * duur - 3)) : zelf(nr, duur));
  const rij = (n: {bij?: string}[], keer: number, duur?: number) => n.map((x, i) => stap(i * keer, x.bij, duur));
  let delen: number[] = [f(INLEES)];
  switch (v.soort) {
    case 'video': case 'foto': delen.push(f(9)); break;
    case 'portret': case 'duo': delen.push(f(9)); break;
    case 'object': delen = v.labels.map((l, i) => stap(i + 1, l.bij)); break;
    case 'bronnen': delen = rij(v.koppen, VOLGORDE.bronnen); break;
    case 'tijdlijn': delen = rij(v.punten, VOLGORDE.tijdlijn); break;
    case 'versus': delen = rij([v.links, v.rechts], VOLGORDE.versus); break;
    case 'ranglijst': delen = rij(v.rijen, VOLGORDE.ranglijst); break;
    case 'netwerk': delen.push(...v.partijen.map((x, i) => stap(i * VOLGORDE.netwerk + 1, x.bij))); break;
    case 'geldstromen': delen.push(...v.delen.map((x, i) => stap(i * VOLGORDE.geldstromen + 0.5, x.bij, 18))); break;
    case 'waterval': delen.push(...v.mutaties.map((x, i) => stap((i + 1) * VOLGORDE.waterval, x.bij)), stap((v.mutaties.length + 1) * VOLGORDE.waterval)); break;
    case 'scenario': delen.push(...v.takken.map((x, i) => stap(2 + i * VOLGORDE.scenario, x.bij))); break;
    case 'ring': delen.push(...(v.delen.some((x) => x.bij) ? v.delen.map((x) => stap(2, x.bij)) : [f(18)])); break;
    case 'trend': delen.push(...(v.punten.some((x) => x.bij) ? v.punten.filter((x) => x.bij).map((x) => stap(2, x.bij)) : [f(30)])); break;
    case 'feitencheck': delen.push(f(24)); break;
    case 'positie': delen.push(f(24)); break;
    case 'intensiteit': case 'spreiding': delen.push(f(26)); break;
    case 'raming': case 'omleiding': delen.push(f(18)); break;
    default: break;
  }
  const van0 = (e: Visual['effecten'][number]) => Math.max(f(2), op(e.bij) - e.eerder - van);
  for (const e of v.effecten) {
    if (e.soort === 'zinsdelen') delen.push(...e.delen.map((d) => Math.max(f(INLEES), op(d.bij) - van)));
    if (['pijl', 'detail', 'citaat', 'verandering', 'deelgeheel', 'voorna'].includes(e.soort)) delen.push(van0(e) + f(0.5 * duurVanEffect(e)));
  }
  const zichtbaar = tot - van;
  const eind = zichtbaar - f(UITLEES);
  const [intro, alles] = [Math.min(...delen), Math.max(...delen)];
  const nodig = leestijd(v) + v.effecten.reduce((t, e) => t + extraTijd(e), 0);
  const [netto, naLaatste] = [eind - intro - onrust, eind - alles];
  const tekort: string[] = [];
  if (netto < nodig - 0.02) tekort.push(`is ${netto.toFixed(1)} s leesbaar en vraagt ongeveer ${nodig.toFixed(1)} s`);
  if (delen.length > 1 && naLaatste < NA_LAATSTE) tekort.push(`toont het laatste onderdeel maar ${Math.max(0, naLaatste).toFixed(1)} s`);
  return {zichtbaar, intro, alles, netto, naLaatste, nodig, tekort};
};
