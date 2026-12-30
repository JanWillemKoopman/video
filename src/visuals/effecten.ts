import {z} from 'zod';
import type {Soort, Visual} from './soorten.ts';

/**
 * De effectenbibliotheek van fase 2A. Een effect stuurt de aandacht binnen een visual of op de kaart en staat los van het
 * onderwerp. Hier staan de velden, de regels en de timing. Het tekenen gebeurt in Effecten.tsx en in de visuals zelf.
 * Wanneer welk effect past, staat in docs/effects.md.
 */
const moment = z.string().min(1).describe('gesproken woord of woordgroep, "begin" of "eind"');
const kort = (n: number) => z.string().min(1).max(n);
const deel01 = z.number().min(0).max(1);
/** Een plek in het beeldbestand. De plek schaalt, schuift en snijdt mee met de foto of clip. */
const inPunt = z.object({punt: z.tuple([deel01, deel01]).describe('[van links, van boven] in het hele beeldbestand'), straal: z.number().min(0.01).max(0.5).default(0.08).describe('deel van de breedte van het beeldbestand')}).strict();
const inVak = z.object({vak: z.tuple([deel01, deel01, deel01, deel01]).describe('[links, boven, rechts, onder] in het hele beeldbestand')}).strict();
/** Letterlijke woorden. Het effect volgt die woorden, ook als de regel anders afbreekt. */
const inTekst = z.object({tekst: z.string().min(1)}).strict();
/** De naam van een staaf, stroom, punt of partij in een grafiek. */
const inDeel = z.object({deel: z.string().min(1)}).strict();
/** Een plek op de kaart. Het effect volgt die plek terwijl de camera beweegt. */
const opPlaats = z.object({plaats: z.tuple([z.number(), z.number()]).describe('[lengtegraad, breedtegraad]'), km: z.number().positive().optional().describe('straal in kilometers. Zonder waarde een vaste maat op het scherm')}).strict();
export type Doel = z.infer<typeof inPunt> | z.infer<typeof inVak> | z.infer<typeof inTekst> | z.infer<typeof inDeel> | z.infer<typeof opPlaats>;

const basis = {
  bij: moment, tot: moment.optional().describe('zonder waarde tot de visual of het bericht eindigt'),
  eerder: z.number().min(0).max(1).default(0.1).describe('seconden voor het woord'),
  tempo: z.enum(['snel', 'gewoon', 'rustig']).default('gewoon'),
  waarom: z.string().min(15).describe('wat de kijker hierdoor sneller ziet of begrijpt'),
};
const kleur = z.enum(['accent', 'tweede', 'label']).default('accent');
const aanwijzen = z.union([inPunt, inVak, inTekst, inDeel, opPlaats]);
const S = <N extends string, V extends z.core.$ZodShape>(soort: N, velden: V) => z.object({soort: z.literal(soort), ...basis, ...velden}).strict();

export const effectSchema = z.discriminatedUnion('soort', [
  S('kring', {doel: aanwijzen, kleur}),
  S('pijl', {doel: aanwijzen, kleur, tekst: kort(28).optional(), vanuit: z.enum(['links', 'rechts', 'boven', 'onder']).optional()}),
  S('spot', {doel: aanwijzen, sterkte: z.number().min(0.2).max(0.7).default(0.45)}),
  S('detail', {doel: z.union([inPunt, inVak]), factor: z.number().min(1.4).max(4).default(2.2), tekst: kort(28).optional()}),
  S('uitknip', {wijze: z.enum(['losmaken', 'opkomen']).default('losmaken')}),
  S('duw', {doel: inPunt, zoom: z.number().min(1).max(8).default(1.25).describe('eindstand, net als zoom van de foto'), duur: z.number().min(0.4).max(6).default(1.6)}),
  S('stil', {tekst: kort(16).default('Paused')}),
  S('voorna', {beeld: z.string().describe('het tweede beeld, met dezelfde plek en uitsnede'), voor: kort(14), na: kort(14), eind: z.number().min(0).max(0.7).default(0.5).describe('waar de scheiding blijft staan. 0 laat alleen het tweede beeld over'), uitsnedeVoor: z.string().optional()}),
  S('stift', {doel: inTekst}),
  S('zinsdelen', {delen: z.array(z.object({tekst: z.string().min(1), bij: moment})).min(1).max(4).describe('stukken die pas op hun woord verschijnen. De rest staat er meteen')}),
  S('citaat', {doel: inTekst, spreker: kort(30), rol: kort(44).optional()}),
  S('woord', {doel: inTekst, kleur}),
  S('getal', {wijze: z.enum(['onthul', 'groei', 'tel']).default('onthul').describe('onthul: meteen het echte getal. groei: het echte getal wordt iets groter. tel: loopt op, alleen bij een ruwe omvang en nooit bij een exact aantal mensen')}),
  S('verandering', {oud: kort(16).describe('de oude waarde uit de bron'), label: kort(24).describe('waar de oude waarde bij hoort, bijvoorbeeld "in 2024"')}),
  S('focus', {doel: inDeel}),
  S('deelgeheel', {deel: z.number().min(0), geheel: z.number().positive(), tekst: kort(34).describe('bijvoorbeeld "of €33.6 billion"')}),
]);
export type Effect = z.infer<typeof effectSchema>;
export type EffectSoort = Effect['soort'];
/** Op de kaart zelf kan alleen wat een plek aanwijst. De rest hoort bij een visual. */
export const kaartEffectSchema = z.discriminatedUnion('soort', [
  S('kring', {doel: opPlaats, kleur}),
  S('pijl', {doel: opPlaats, kleur, tekst: kort(28).optional(), vanuit: z.enum(['links', 'rechts', 'boven', 'onder']).optional()}),
  S('spot', {doel: opPlaats, sterkte: z.number().min(0.2).max(0.7).default(0.4)}),
]);
export type KaartEffect = z.infer<typeof kaartEffectSchema>;

type Groep = 'aandacht' | 'beeld' | 'tekst' | 'data';
type Regel = {nr: string; naam: string; groep: Groep; gebruik: string; /** Vraagt zelf de blik van de kijker. Daar loopt er maar één tegelijk van. */ aandacht: boolean};
const r = (nr: string, naam: string, groep: Groep, aandacht: boolean, gebruik: string): Regel => ({nr, naam, groep, aandacht, gebruik});
/** E21, de opbouw van een grafiek, is geen los effect. Elk onderdeel van een grafiek heeft daarvoor zelf het veld `bij`. */
export const EFFECTEN: Record<EffectSoort, Regel> = {
  kring: r('E01', 'Kring', 'aandacht', true, 'een klein detail dat de kijker anders mist'),
  pijl: r('E02', 'Pijl', 'aandacht', true, 'een detail dat een naam of uitleg nodig heeft'),
  spot: r('E03', 'Spot', 'aandacht', true, 'één deel van een druk beeld, de rest wordt rustiger'),
  detail: r('E04', 'Uitvergroting', 'aandacht', true, 'een detail dat te klein is, met de hele foto ernaast'),
  uitknip: r('E07', 'Uitknip', 'beeld', false, 'iemand die uit de foto naar voren komt'),
  duw: r('E08', 'Camera erin', 'beeld', false, 'rustig naar het deel van de foto waar de zin over gaat'),
  stil: r('E09', 'Stilzetten', 'beeld', false, 'een clip even stil om iets aan te wijzen'),
  voorna: r('E11', 'Voor en na', 'beeld', true, 'twee beelden van dezelfde plek'),
  stift: r('E13', 'Markeerstift', 'tekst', false, 'de woorden waar het in de bron om gaat'),
  zinsdelen: r('E15', 'Zin in delen', 'tekst', false, 'een langere zin die met de stem meekomt'),
  citaat: r('E16', 'Citaat eruit', 'tekst', true, 'een letterlijke uitspraak uit een artikel of document'),
  woord: r('E18', 'Woordaccent', 'tekst', false, 'één begrip dat even telt'),
  getal: r('E19', 'Getal', 'data', false, 'hoe het grote getal verschijnt'),
  verandering: r('E20', 'Oude en nieuwe waarde', 'data', false, 'van een echte oude naar een echte nieuwe waarde'),
  focus: r('E22', 'Focus in grafiek', 'data', true, 'het deel van de grafiek waar de stem het over heeft'),
  deelgeheel: r('E23', 'Deel van geheel', 'data', false, 'hoe groot een getal is binnen het totaal'),
};

/** De teksten van een visual waar een effect woorden in kan aanwijzen. */
export const tekstenVan = (v: Visual): string[] => {
  switch (v.soort) {
    case 'quote': return [v.citaat];
    case 'post': return [v.bericht];
    case 'artikel': return [v.kop];
    case 'document': return [v.passage];
    case 'bronnen': return v.koppen.map((k) => k.kop);
    case 'feitencheck': return [v.bewering, v.bewijs];
    case 'audio': return [v.transcript];
    default: return [];
  }
};
/** De namen van de delen van een grafiek waar een effect naar kan wijzen. */
export const delenVan = (v: Visual): string[] => {
  switch (v.soort) {
    case 'versus': return [v.links.naam, v.rechts.naam];
    case 'ranglijst': return v.rijen.map((x) => x.naam);
    case 'geldstromen': case 'ring': return v.delen.map((x) => x.naam);
    case 'waterval': return [v.begin.naam, ...v.mutaties.map((x) => x.naam), v.eind.naam];
    case 'positie': return v.toen;
    case 'tijdlijn': return v.punten.map((x) => x.tijd);
    case 'netwerk': return v.partijen.map((x) => x.naam);
    case 'trend': return v.punten.map((x) => x.naam);
    case 'object': return v.labels.map((x) => x.tekst);
    default: return [];
  }
};
const FOTO: Soort[] = ['foto', 'video'];
const heeftBeeld = (v: Visual) => FOTO.includes(v.soort);

/** Kan dit effect op deze visual, en klopt wat het aanwijst? */
export const keurEffecten = (v: Visual): string[] => {
  const uit: string[] = [];
  for (const e of v.effecten) {
    const eis = (klopt: unknown, tekst: string) => { if (!klopt) uit.push(`effect ${e.soort}: ${tekst}`); };
    if ('doel' in e) {
      const d = e.doel;
      if ('punt' in d || 'vak' in d) eis(heeftBeeld(v), 'een plek in een beeld kan alleen bij foto en video');
      if ('vak' in d) eis(d.vak[2] > d.vak[0] && d.vak[3] > d.vak[1], 'het vak is [links, boven, rechts, onder]');
      if ('tekst' in d) eis(tekstenVan(v).some((t) => t.includes(d.tekst)), `"${d.tekst}" staat niet letterlijk in de tekst`);
      if ('deel' in d) eis(delenVan(v).includes(d.deel), `"${d.deel}" is geen deel van deze visual. Kies uit ${delenVan(v).join(', ') || 'een grafiek'}`);
      if ('plaats' in d) eis(false, 'een plek op de kaart hoort in "effecten" van het bericht');
    }
    if (e.soort === 'uitknip') eis(v.soort === 'portret' || (v.soort === 'quote' && v.beeld), 'heeft een portret of een quote met portret nodig');
    if (e.soort === 'stil') {
      eis(v.soort === 'video', 'alleen een clip kan stilstaan');
      eis(!(v.soort === 'video' && v.bronGeluid), 'een clip met eigen geluid kan niet stilstaan, want dan lopen beeld en geluid uit elkaar');
    }
    if (e.soort === 'voorna') eis(v.soort === 'foto' && e.beeld !== v.beeld && !v.bijschrift, 'heeft een gewone foto en een tweede beeld nodig');
    if (e.soort === 'zinsdelen') for (const d of e.delen) eis(tekstenVan(v).some((t) => t.includes(d.tekst)), `"${d.tekst}" staat niet letterlijk in de tekst`);
    if (e.soort === 'citaat') eis(['artikel', 'document', 'post'].includes(v.soort), 'haalt een uitspraak uit een artikel, document of post');
    if (['getal', 'verandering', 'deelgeheel'].includes(e.soort)) eis(v.soort === 'kerncijfer', 'hoort bij een kerncijfer');
    if (e.soort === 'getal' && v.soort === 'kerncijfer') {
      eis(e.wijze !== 'tel' || /\d/.test(v.waarde), 'er is geen getal om te tellen');
      eis(e.wijze !== 'tel' || !/\b(people|person|persons|dead|killed|deaths?|injured|wounded|missing|victims?|prisoners?|children|soldiers|hostages|arrested)\b/i.test(v.eenheid), 'een aantal mensen telt nooit op, want elke tussenstand leest als nieuws');
    }
    if (e.soort === 'deelgeheel') {
      eis(e.deel <= e.geheel, 'het deel is groter dan het geheel');
      if (v.soort === 'kerncijfer') eis(Number(v.waarde.replaceAll(',', '').match(/\d+(\.\d+)?/)?.[0]) === e.deel, 'het deel is een ander getal dan het grote getal');
    }
  }
  const telt = (s: EffectSoort) => v.effecten.filter((e) => e.soort === s).length;
  for (const s of ['uitknip', 'stil', 'voorna', 'citaat', 'getal', 'verandering', 'deelgeheel', 'duw', 'detail', 'zinsdelen'] as const) if (telt(s) > 1) uit.push(`effect ${s} kan maar één keer per visual`);
  return uit;
};

const TEMPO = {snel: 8, gewoon: 13, rustig: 20};
/** Frames die een effect nodig heeft om er helemaal te staan. */
export const duurVanEffect = (e: Pick<Effect, 'tempo'>) => TEMPO[e.tempo];
/** Extra leestijd in seconden die een effect vraagt bovenop de visual zelf. */
export const extraTijd = (e: Effect): number => {
  const woorden = (t: string) => t.split(/\s+/).length;
  switch (e.soort) {
    case 'pijl': return 0.4 + (e.tekst ? 0.25 * woorden(e.tekst) : 0);
    case 'kring': case 'spot': return 0.4;
    case 'detail': return 0.8 + (e.tekst ? 0.25 * woorden(e.tekst) : 0);
    case 'voorna': return 1.2;
    case 'citaat': return 0.4 + 0.25 * woorden(e.doel.tekst);
    case 'verandering': return 0.8;
    case 'deelgeheel': return 0.8;
    default: return 0;
  }
};

/** Alles met een begin, een eind en een plek. Wordt gebruikt om te zien of twee dingen tegelijk de aandacht vragen. */
export type Aandacht = {naam: string; doel: string; van: number; tot: number};
/** Twee aandachttrekkers tegelijk mogen alleen als ze hetzelfde aanwijzen. */
export const botsingen = (rij: Aandacht[]): [Aandacht, Aandacht][] => rij.flatMap((a, i) => rij.slice(i + 1).filter((b) => a.doel !== b.doel && a.van < b.tot - 0.15 && b.van < a.tot - 0.15).map((b): [Aandacht, Aandacht] => [a, b]));
