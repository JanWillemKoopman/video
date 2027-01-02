import type {Tijdlijn} from '../aflevering.ts';
import {ENKEL, maakOndertitels} from '../ondertitels.ts';

/** De montage van een scène: wanneer de stem, de clips en het geluid beginnen. Dit bestand sturen zowel het beeld als het geluid aan. */
export type Clip = {id: string; bestand: string; van: number; op: number; tot: number; /** Waar het midden van de uitsnede ligt, van 0 (links) tot 1. */ x?: number; y?: number; schaal?: number; db?: number; kleur?: string; bron: string; /** Een donker vlak achter de bronregel, voor beeld met een lichte hoek. */ bronvlak?: boolean; /** Hoe ver er in beeld is ingezoomd aan het begin en het eind, standaard 1 tot 1,035. */ zoom?: [number, number];
  /** Waar het beeld vandaan komt en of het gebruikt mag worden. Verplicht in een film, zie `scripts/ateliertijden.ts`. */ herkomst?: Herkomst};
export type Herkomst = {url: string; maker: string; tijdcode: string; opname: string; plaats: string; toont: string; functie: string; zekerheid: string; geluid: string; toestemming: 'nog te vragen' | 'gevraagd' | 'vrijgegeven'};
/** Een uitspraak van een betrokkene met zijn eigen geluid. `woorden` zijn de begintijden binnen het fragment. Bij `vertaald` staat de vertaling in beeld. */
export type Citaat = {tekst: string; op: number; duur: number; woorden: number[]; clip?: string; van?: number; vertaald?: boolean; /** Wie dit zegt en wanneer, voor het geluidsverslag. */ wie?: string};
export type Montage = {
  naam: string; duur: number; stem: {bestand: string; zinnen: {nr: number; op: number}[]};
  citaat?: Citaat; citaten?: Citaat[]; /** Tijden van woorden die rood worden, als ze aan een woord hangen. */ accenten?: number[]; productie?: {format: string; waarom: string}; vraag?: string; antwoord?: string; aard?: 'gebeurtenis' | 'ontwikkeling' | 'proces'; lengte?: number; proef?: boolean; momenten?: Record<string, number>; onthullingen?: {op: number; wat: string; groot?: boolean; soort: string}[]; rust?: {op: number; tot: number; waarom: string}[]; hoofdstukken?: {id: string; naam: string; op: number; budget: number; begrijpt: string}[];
  nadruk: string[]; beelden: Clip[]; orbit?: number; orbitUit?: number; effecten: {soort: string; op: number; tot?: number; db: number}[];
};
/** Zet de vaste opname op de tijden van de montage en maakt er ondertitels van. */
export const ondertiteling = (m: Montage, opname: Tijdlijn) => {
  const zinnen = m.stem.zinnen.map(({nr, op}) => { const z = opname.scenes[0].zinnen[nr]; const d = op - z.begin; return {...z, begin: op, eind: z.eind + d, woorden: z.woorden.map((w) => ({...w, begin: w.begin + d, eind: w.eind + d}))}; });
  for (const c of [m.citaat, ...(m.citaten ?? [])]) if (c) { const w = c.tekst.split(' '); zinnen.push({tekst: c.tekst, begin: c.op, eind: c.op + c.duur, woorden: w.map((woord, i) => ({woord, begin: c.op + c.woorden[i], eind: c.op + (c.woorden[i + 1] ?? c.duur)})), origineel: {beeld: c.clip ?? ''}} as unknown as (typeof zinnen)[number]); }
  zinnen.sort((a, b) => a.begin - b.begin);
  const blokken = maakOndertitels({...opname, scenes: [{...opname.scenes[0], zinnen}]}, ENKEL);
  const accent = new Set(zinnen.flatMap((z) => z.woorden.filter((w) => m.nadruk.includes(w.woord)).map((w) => Math.round(w.begin * 30))).concat((m.accenten ?? []).map((t) => Math.round(t * 30))));
  return {blokken, accent};
};
