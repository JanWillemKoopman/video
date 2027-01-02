import {volgMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';
import {formaatVan, keurDuur} from './format.ts';
import {isUitleg, uitlegformaat, type Omvang} from './formaten.ts';

/**
 * Hoeveel tijd elk bericht krijgt en gebruikt, vanaf versie 7 van het format. De grenzen staan in config/format.json, de uitleg onder Duur
 * in docs/format.md. Het zijn richtlijnen: niets hier stopt een render. Alleen scripts/stem.ts wacht met opnemen tot een budget of een verplichte reden er staat.
 */
type Grenzen = {min: number; eenvoudig: number; ideaal: number; max: number; ruim: number; hooguitLang: number};
type Film = {formaat?: number; uitleg?: {omvang?: Omvang}; selectie?: {bereik?: string; duur?: number; duurReden?: string}; scenes?: {id?: string; budget?: {seconden?: number; waarom?: string; langer?: string}}[]};
export type Tijden = {berichten: number[]; outro: number; film: number};
/** `stopt` betekent dat er iets moet worden opgeschreven voordat de stem wordt opgenomen. */
export type Melding = {tekst: string; stopt?: boolean};

export const grenzenVan = (formaat: number | undefined): Grenzen | undefined => {
  const b = formaatVan(formaat)?.bericht;
  return b && 'ideaal' in b ? (b as Grenzen) : undefined;
};

/** Een bericht loopt van het vertrek van de camera tot het volgende vertrek, dus met de vlucht erheen en de rust erna. De outro telt apart. Samen is dat precies de film. */
export const meetTijden = (a: Pick<Aflevering, 'volg'>, t: Pick<Tijdlijn, 'scenes' | 'duur'>): Tijden => {
  const slot = a.volg ? volgMoment(a, t) : t.scenes.at(-1)!.eind;
  return {berichten: t.scenes.map((s, i) => (i === t.scenes.length - 1 ? slot : s.eind) - s.begin), outro: t.duur - slot, film: t.duur};
};

/** In welke band van de richtlijn een duur valt. */
export const soortDuur = (g: Grenzen, s: number): string =>
  s < g.min ? 'kort' : s <= g.eenvoudig ? 'eenvoudig' : s <= g.ideaal ? 'ideaal' : s <= g.max ? 'complex' : s <= g.ruim ? 'alleen met reden' : 'heroverwegen';

const rond = (x: number) => Math.round(x * 10) / 10;
/** Zonder tijden telt het budget zelf, vóór het schrijven. Met tijden telt de geschatte of gemeten duur. */
export const keurTijden = (a: Film, tijden?: Tijden): Melding[] => {
  const g = grenzenVan(a.formaat);
  if (!g) return [];
  const f = formaatVan(a.formaat)!;
  const scenes = a.scenes ?? [];
  const uit: Melding[] = [];
  const duren = scenes.map((s, i) => rond(tijden?.berichten[i] ?? s.budget?.seconden ?? 0));
  scenes.forEach((s, i) => {
    const wie = `${isUitleg(a) ? 'Hoofdstuk' : 'Bericht'} ${i + 1}${s.id ? ` (${s.id})` : ''}`;
    const {seconden, waarom, langer} = s.budget ?? {};
    const d = duren[i];
    if (!seconden || !waarom?.trim()) uit.push({tekst: `${wie} heeft nog geen tijdsbudget. Zet in "budget" de seconden en waarom, vóór het schrijven.`, stopt: true});
    if (!d) return;
    if (d > g.ruim) uit.push({tekst: `WAARSCHUWING ${wie} duurt ${d} s, langer dan ${g.ruim} s. Heroverweeg de tekst en schrap eerst. ${langer ? `De reden is nu: ${langer}` : 'Blijft het nodig, zet dan de reden in "budget" bij "langer".'}`, stopt: !langer});
    else if (d > g.max) uit.push({tekst: langer ? `${wie} duurt bewust ${d} s. ${langer}` : `LET OP ${wie} duurt ${d} s. Boven ${g.max} s hoort een inhoudelijke reden in "budget" bij "langer".`, stopt: !langer});
    else if (d < g.min) uit.push({tekst: `LET OP ${wie} duurt ${d} s. Is het in één keer te volgen voor iemand zonder voorkennis?`});
    if (tijden && seconden && d > seconden + 2) uit.push({tekst: `LET OP ${wie} is ${rond(d - seconden)} s langer dan het budget van ${seconden} s.`});
  });
  const lang = duren.filter((d) => d > g.ideaal).length;
  if (lang > g.hooguitLang) uit.push({tekst: `LET OP ${lang} van de ${scenes.length} ${isUitleg(a) ? 'hoofdstukken' : 'berichten'} zijn langer dan ${g.ideaal} s. Welk bericht kan eenvoudiger?`});
  if (isUitleg(a) && duren.every(Boolean)) {
    const film = rond(tijden?.film ?? duren.reduce((n, d) => n + d, 0) + (f.outro as {gewoon: number}).gewoon);
    const doel = a.selectie?.duur ? `gevraagd is ongeveer ${a.selectie.duur} s` : `gewoon is ${uitlegformaat(a.formaat)!.omvang[a.uitleg?.omvang ?? 'gemiddeld'].join(' tot ')} s`;
    uit.push({tekst: `De explainer komt op ${film} s, ${doel}.`});
    // Alleen boven de grootste duur wacht de stem tot er een reden staat.
    for (const tekst of keurDuur(a, film)) uit.push({tekst, stopt: tekst.startsWith('WAARSCHUWING') && !a.selectie?.duurReden});
    return uit;
  }
  if (a.selectie?.duur || duren.some((d) => !d)) return uit;
  const [van, tot] = f.duur.doel as number[];
  const film = rond(tijden?.film ?? duren.reduce((n, d) => n + d, 0) + (f.outro as {gewoon: number}).gewoon);
  uit.push({tekst: `De film komt op ${film} s. ${film > tot ? `Dat is ${rond(film - tot)} s boven` : film < van ? `Dat is ${rond(van - film)} s onder` : 'Dat past in'} de streefduur van ${van} tot ${tot} s.${film < van ? ' Korter mag als het verhaal compleet is.' : ''}`});
  for (const tekst of keurDuur(a, film)) uit.push({tekst, stopt: !a.selectie?.duurReden});
  return uit;
};
