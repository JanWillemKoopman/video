import {z} from 'zod';
import {toon} from '../visuals/getal.ts';

/**
 * Eén plek voor de cijfers van een bericht. De kaart, de grafiek, het kerncijfer en de labels lezen allemaal hieruit, dus ze
 * kunnen elkaar niet tegenspreken. Een visual noemt alleen `gegevens` en krijgt zijn waarden vanzelf.
 */
const moment = z.string().min(1).describe('gesproken woord of woordgroep, "begin" of "eind"');
const plaats = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).describe('[lengtegraad, breedtegraad]');
/** Hoe zeker iets is. Alles behalve gemeten krijgt in beeld een label. */
export const AARD = {gemeten: '', berekend: 'Calculated', schatting: 'Estimate', prognose: 'Forecast', illustratief: 'Illustration'} as const;
export type Aard = keyof typeof AARD;
export const aardSchema = z.enum(Object.keys(AARD) as [Aard, ...Aard[]]);
export const herkomstSchema = z.object({
  bron: z.string().min(3).max(60).describe('in beeld, bijvoorbeeld "European Commission"'),
  url: z.url().optional().describe('pagina of dataset. Verplicht in een nieuwsaflevering, behalve bij een illustratie'),
  maker: z.string().optional().describe('wie de meting of kaart maakte, als dat een ander is dan de bron'),
  gepubliceerd: z.iso.date().optional(), peildatum: z.string().min(4).max(24).describe('waar de gegevens over gaan, bijvoorbeeld "2025" of "24 Dec 2026"'),
  aard: aardSchema.describe('gemeten, door ons berekend, schatting, prognose of alleen illustratief'),
  nauwkeurig: z.string().optional().describe('bijvoorbeeld "10 meter per pixel" of "afgerond op honderden"'),
  onzeker: z.string().optional().describe('wat niet vaststaat'),
  voorwaarden: z.string().optional().describe('licentie of gebruiksvoorwaarde van de dataset'),
}).strict();
export type Herkomst = z.infer<typeof herkomstSchema>;

/** Wat een getal is. Alleen een relatieve waarde past in een ingekleurd land, want een groot land lijkt anders vanzelf veel. */
export const SOORTGETAL = {aantal: 'absoluut', bedrag: 'absoluut', totaal: 'absoluut', percentage: 'relatief', percentagepunt: 'relatief', verhouding: 'relatief', gemiddelde: 'relatief', index: 'relatief'} as const;
export const gegevensSchema = z.object({
  id: z.string().regex(/^[\w-]+$/), titel: z.string().min(1).max(34).describe('wat er gemeten is'), soort: z.enum(Object.keys(SOORTGETAL) as [keyof typeof SOORTGETAL, ...(keyof typeof SOORTGETAL)[]]),
  eenheid: z.string().min(1).max(24), periode: z.string().min(1).max(24),
  maat: z.object({voor: z.string().max(4).default(''), na: z.string().max(12).default(''), decimalen: z.number().int().min(0).max(3).default(0)}).prefault({}),
  totaal: z.number().optional().describe('het geheel volgens de bron. De waarden moeten daar samen op uitkomen, tenzij `rest` waar is'),
  rest: z.boolean().default(false).describe('de lijst is niet compleet, er zijn meer landen of groepen dan hier staan'),
  grenzen: z.string().optional().describe('geobestand met de vlakken als het geen landen zijn, bijvoorbeeld provincies'),
  herkomst: herkomstSchema,
  waarden: z.array(z.object({
    naam: z.string().min(1).max(26).describe('zo staat het in beeld, op de kaart en in de grafiek'),
    gebied: z.string().optional().describe('land in het Engels of als drieletterige code, of de naam van een vlak uit `grenzen`'),
    plaats: plaats.optional().describe('waar het getal of symbool staat. Zonder waarde het midden van het gebied'),
    waarde: z.number().nullable().describe('null betekent dat er geen gegevens zijn. Nul is een echte nul'),
    aard: aardSchema.optional().describe('alleen als dit ene getal anders is dan de rest, bijvoorbeeld een prognose'),
    bij: moment.optional().describe('op dit woord komt de waarde erbij, op de kaart en in de grafiek'),
  }).strict()).min(1).max(250),
}).strict();
export type Gegevens = z.infer<typeof gegevensSchema>;
export type Waarde = Gegevens['waarden'][number];

export const keurGegevens = (g: Gegevens): string[] => {
  const uit: string[] = [];
  const som = g.waarden.reduce((s, w) => s + (w.waarde ?? 0), 0);
  if (new Set(g.waarden.map((w) => w.naam)).size !== g.waarden.length) uit.push('twee waarden hebben dezelfde naam');
  if (g.totaal !== undefined && SOORTGETAL[g.soort] === 'absoluut') {
    if (!g.rest && Math.abs(som - g.totaal) > 1e-6 * Math.max(1, Math.abs(g.totaal))) uit.push(`de waarden zijn samen ${Number(som.toFixed(6))} en niet ${g.totaal}. Klopt dat omdat er groepen ontbreken, zet dan "rest" op true`);
    if (som > g.totaal * (1 + 1e-9)) uit.push(`de waarden zijn samen meer dan het totaal van ${g.totaal}`);
  }
  if (g.soort === 'percentage' && g.waarden.some((w) => w.waarde !== null && w.waarde < 0)) uit.push('een percentage van een geheel is niet negatief. Gaat het om een verschil, kies dan percentagepunt of verhouding');
  if (g.soort === 'aantal' && g.waarden.some((w) => w.waarde !== null && w.waarde < 0)) uit.push('een aantal is niet negatief');
  return uit;
};

type Los = Record<string, unknown>;
const label = (g: Los) => `Source: ${(g.herkomst as Los)?.bron}`;
/** Vult de cijfers van een visual uit de gegevens van het bericht. Wat de redactie zelf al invulde, blijft staan en wordt later vergeleken. */
export const vulVisual = (v: Los, g: Los): Los => {
  const rij = (g.waarden as Los[]).filter((w) => w.waarde !== null).map((w) => ({naam: w.naam, waarde: w.waarde, ...(w.bij ? {bij: w.bij} : {})}));
  const maat = g.maat as Los | undefined;
  const kop = {eenheid: g.eenheid, bron: label(g), ...(maat ? {maat} : {})};
  const groot = [...rij].sort((a, b) => Number(b.waarde) - Number(a.waarde));
  const deel = rij.find((w) => w.naam === v.gegevensDeel);
  switch (v.soort) {
    case 'ranglijst': return {boven: g.titel, ...kop, rijen: (v.volgorde === 'vast' ? rij : groot).map((r) => ({...r, verwacht: ((g.waarden as Los[]).find((w) => w.naam === r.naam)?.aard ?? (g.herkomst as Los)?.aard) === 'prognose'})), ...v};
    case 'geldstromen': return {titel: g.titel, ...kop, periode: g.periode, totaal: g.totaal, delen: groot, ...v};
    case 'ring': return {titel: g.titel, bron: kop.bron, totaal: g.totaal ?? 100, delen: groot, ...v};
    case 'trend': return {boven: g.titel, ...kop, punten: rij, ...v};
    case 'versus': return {...kop, links: rij[0], rechts: rij[1], ...v};
    // Staat de eenheid al aan het getal vast, zoals bij €33.6bn of 25%, dan komt hij er niet nog eens onder.
    case 'kerncijfer': return {boven: g.titel, eenheid: (g.soort === 'bedrag' && maat?.na ? '' : maat?.na === '%' ? String(g.eenheid).replace(/^%\s*/, '') : g.eenheid) || g.periode, bron: kop.bron, waarde: toon(Number(deel ? deel.waarde : g.totaal), maat), ...v};
    default: return v;
  }
};
export const KAN_GEGEVENS = ['ranglijst', 'geldstromen', 'ring', 'trend', 'versus', 'kerncijfer'] as const;

/** Werkt op het ruwe afleveringsbestand, vóór de controle van het schema. */
export const vulGegevens = (ruw: unknown): unknown => {
  const a = ruw as {scenes?: Los[]};
  if (!a || typeof a !== 'object' || !Array.isArray(a.scenes) || !a.scenes.some((s) => Array.isArray(s?.gegevens) && s.gegevens.length)) return ruw;
  return {...a, scenes: a.scenes.map((s) => {
    const sets = (s.gegevens ?? []) as Los[];
    if (!sets.length || !Array.isArray(s.visuals)) return s;
    return {...s, visuals: s.visuals.map((v: Los) => { const g = sets.find((x) => x.id === v.gegevens); return g ? vulVisual(v, g) : v; })};
  })};
};
/** De cijfers die een visual laat zien, om te vergelijken met de gegevens waar hij naar verwijst. */
export const waardenIn = (v: Los): {naam: string; waarde: number}[] => {
  const rij = v.soort === 'ranglijst' ? v.rijen : v.soort === 'geldstromen' || v.soort === 'ring' ? v.delen : v.soort === 'trend' ? v.punten : v.soort === 'versus' ? [v.links, v.rechts] : [];
  return rij as {naam: string; waarde: number}[];
};
