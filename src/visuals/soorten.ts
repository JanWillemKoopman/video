import {z} from 'zod';
import {GEBOUWEN, VORMEN} from '../kaart/verhaalsoorten.ts';
import {compositieSchema, keurCompositie} from './composities.ts';
import {effectSchema, keurEffecten} from './effecten.ts';
import {toon} from './getal.ts';

/**
 * De visualbibliotheek: 36 losse beelden die boven de doorlopende kaart verschijnen. Hier staan per soort de verplichte
 * gegevens, de inhoudelijke controles, de leestijd en de terugval. Het uiterlijk staat in Visuals.tsx en in de stijl van
 * het thema. Wanneer welke soort past, staat in docs/visuals.md.
 */
const moment = z.string().min(1).describe('gesproken woord of woordgroep, "begin" of "eind"');
const bijOp = {bij: moment.optional().describe('op dit woord komt dit onderdeel erbij. Zonder waarde volgt het vanzelf')};
const kort = (n: number) => z.string().min(1).max(n);
const punt = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);
const plaats = z.tuple([z.number(), z.number()]).describe('[lengtegraad, breedtegraad]');
const maat = z.object({voor: z.string().max(4).default(''), na: z.string().max(12).default(''), decimalen: z.number().int().min(0).max(3).default(0)}).prefault({}).describe('hoe een getal eruitziet, bijvoorbeeld {"voor": "€", "na": " billion"}');
export type Maat = z.infer<typeof maat>;
export {toon};

const bron = {bron: kort(70).describe('in beeld, bijvoorbeeld "Source: European Commission"')};
const link = {url: z.url().describe('dezelfde link als in bronnen van dit bericht')};
const uitsnede = {
  focus: punt.default([0.5, 0.5]), zoom: z.number().min(1).max(8).default(1),
  naar: z.object({bij: moment, focus: punt, zoom: z.number().min(1).max(8), duur: z.number().positive().default(0.9), kring: z.number().positive().optional()}).optional(),
  uitsnedeVoor: z.string().optional().describe('de eerste acht tekens van de sha256 waarvoor de uitsnede is nagekeken'),
};
const media = {
  beeld: z.string(), titel: kort(48), label: z.enum(['File', 'Illustrative image']).optional(), uitleg: kort(24).optional(), ...uitsnede,
};
const bronGeluid = z.object({volume: z.number().min(0).max(1).default(0.8), onderStem: z.number().min(0).max(1).default(0.15)});
/** Een harde montagesnede: hetzelfde venster toont vanaf dit woord een ander fragment, met zijn eigen titel, credit en geluid. */
const knip = z.object({
  bij: moment, beeld: z.string(), titel: kort(48), label: z.enum(['File', 'Illustrative image']).optional(), uitleg: kort(24).optional(),
  focus: punt.default([0.5, 0.5]), zoom: z.number().min(1).max(8).default(1), uitsnedeVoor: z.string().optional(), bronGeluid: bronGeluid.optional(),
  tafereel: kort(50).optional().describe('wie of wat de kijker ziet, in een paar woorden. Fragmenten die voor de kijker hetzelfde beeld zijn krijgen hetzelfde tafereel, ook uit een andere bron'),
}).strict();
/** Seconden dat de snede voor het woord valt. Beeld dat net eerder wisselt dan de stem, voelt gelijk. */
export const KNIP_EERDER = 0.1;
const persoon = z.object({beeld: z.string(), naam: kort(30), rol: kort(44), focus: punt.default([0.5, 0.35]), zoom: z.number().min(1).max(8).default(1), uitsnedeVoor: z.string().optional()});
const reeks = z.object({naam: kort(26), waarde: z.number(), ...bijOp});
const tijdstip = z.iso.datetime({offset: true});

const basis = {
  bij: moment, tot: moment.optional(), eerder: z.number().min(0).max(1.5).default(0.15).describe('seconden dat de visual voor het woord begint'),
  kant: z.enum(['links', 'midden', 'rechts']).optional().describe('voor een visual die smaller is dan het vak. Zonder waarde kiest de opmaak'),
  waarom: z.string().min(20).describe('wat de kijker hierdoor begrijpt en waarom deze vorm beter past dan de andere kandidaten bij deze zin'),
  steun: kort(34).optional().describe('één kort label boven de visual, bijvoorbeeld een plaats of datum'),
  aard: z.enum(['Forecast', 'Estimate', 'Claim', 'Preliminary', 'Our summary']).optional().describe('staat als label boven de visual als de inhoud geen vastgesteld feit is: een prognose, schatting, bewering van één partij, voorlopig cijfer of eigen samenvatting'),
  effecten: z.array(effectSchema).max(4).default([]).describe('hoe de aandacht binnen deze visual loopt, zie docs/effects.md. Leeg is een gewone keuze'),
  anker: plaats.optional().describe('plek op de kaart waar een lijn vanaf de visual naartoe loopt'),
  compositie: compositieSchema.optional().describe('waar en hoe groot de visual staat, zie docs/compositions.md. Zonder waarde de vaste plek onderin'),
  gegevens: z.string().optional().describe('id uit `gegevens` van dit bericht. Waarden, eenheid en bron komen dan vanzelf daaruit, dezelfde als op de kaart'),
  gegevensDeel: z.string().optional().describe('bij kerncijfer: welke waarde. Zonder waarde het totaal'),
  samen: z.boolean().default(false).describe('staat naast of over de hoofdvisual die er dan is, in het tweede vak van diens compositie'),
};
const S = <N extends string, V extends z.core.$ZodShape>(soort: N, velden: V) => z.object({soort: z.literal(soort), ...basis, ...velden}).strict();

export const visualSchema = z.discriminatedUnion('soort', [
  S('video', {...media, groot: z.boolean().default(false), bronGeluid: bronGeluid.optional(), tafereel: kort(50).optional().describe('wie of wat de kijker ziet, in een paar woorden. Fragmenten die voor de kijker hetzelfde beeld zijn krijgen hetzelfde tafereel, ook uit een andere bron'), mens: z.string().min(20).optional().describe('dit is een menselijk moment dat tijd krijgt, met de reden. Dan zwijgt de stem even en blijft de kaart stil'), knippen: z.array(knip).min(1).max(4).optional().describe('volgende fragmenten in hetzelfde venster, elk vanaf een gesproken woord')}),
  S('foto', {...media, bijschrift: kort(90).optional().describe('kaart die over de rand van een staande foto valt'), groot: z.boolean().default(false).describe('hooguit één keer per film')}),
  S('portret', persoon.shape),
  S('duo', {links: persoon, rechts: persoon}),
  S('quote', {citaat: kort(130).describe('letterlijk, in het Engels zoals de bron het geeft'), vorm: z.enum(['letterlijk', 'vertaald', 'parafrase']).default('letterlijk').describe('vertaald: wij hebben het vertaald, dat staat erbij. parafrase: onze samenvatting van wat iemand zei, zonder aanhalingstekens'), uitTaal: kort(12).optional().describe('bij vertaald, bijvoorbeeld "Turkish"'), spreker: kort(30), rol: kort(44).optional(), beeld: z.string().optional(), focus: punt.default([0.5, 0.35]), zoom: z.number().min(1).max(8).default(1), uitsnedeVoor: z.string().optional(), markeer: z.string().optional(), ingekort: z.boolean().default(false).describe('er zijn woorden weggelaten, het citaat toont dan zelf …'), ...bron, ...link}),
  S('uitspraak', {vorm: z.enum(['citaat', 'standpunt', 'instantie', 'persoon']).describe('citaat: letterlijk of door ons vertaald, met aanhalingsteken. standpunt: onze samenvatting van wat iemand vindt, nooit met aanhalingstekens. instantie: wat een organisatie, leger of regering meldt. persoon: alleen wie iemand is en waarom hij ertoe doet, dus geen uitspraak'),
    tekst: kort(72).describe('één gedachte in hooguit drie korte regels, niet in hoofdletters'), naam: kort(30).describe('volledige naam, of de naam van de instantie'), rol: kort(40).optional().describe('functie, of bij een instantie wat voor bericht dit is'),
    beeld: z.string().optional().describe('echt portret met een vastgelegde herkomst, bijvoorbeeld een stilstaand beeld uit een gebruikte clip'), portret: z.enum(['rond', 'vrijstaand']).default('rond'), focus: punt.default([0.5, 0.35]), zoom: z.number().min(1).max(8).default(1), uitsnedeVoor: z.string().optional(),
    vlag: z.string().regex(/^[a-z]{2}$/).optional().describe('bij een instantie: landcode van de vlag als herkenningsteken. Zonder vlag staan de eerste letters er'), via: kort(44).optional().describe('bij een instantie: langs welke weg dit naar buiten kwam, als ze het niet zelf bekendmaakte'), uitTaal: kort(12).optional().describe('bij een vertaald citaat'), ...bron, ...link}),
  S('object', {titel: kort(40).optional(), vorm: z.enum([...VORMEN, ...GEBOUWEN]).optional(), kleur: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(), beeld: z.string().optional().describe('uitgeknipt beeld in plaats van een vorm'), labels: z.array(z.object({tekst: kort(26), punt: punt.describe('[van links, van boven] in het vak van het object'), ...bijOp})).min(1).max(4)}),
  S('post', {platform: kort(14), auteur: kort(30), account: kort(24).optional(), bericht: kort(220).describe('letterlijk'), datum: z.iso.date(), tijd: kort(12).optional(), markeer: z.string().optional(), beeld: z.string().optional(), ingekort: z.boolean().default(false), ...link}),
  S('artikel', {uitgever: kort(34), kop: kort(130).describe('letterlijk de kop. Een ingekorte kop toont met … waar iets is weggelaten'), datum: z.iso.date(), markeer: z.string().optional(), ingekort: z.boolean().default(false).describe('alleen als de volledige kop te lang is om te lezen en de betekenis gelijk blijft'), beeld: z.string().optional().describe('alleen de foto die bij dit artikel hoort'), beeldlabel: kort(30).optional(), ...link}),
  S('document', {organisatie: kort(34), titel: kort(60).optional(), datum: z.iso.date(), passage: kort(170).describe('letterlijk'), pagina: kort(14).describe('bijvoorbeeld "p. 12"'), markeer: z.string().optional(), ingekort: z.boolean().default(false), ...link}),
  S('bronnen', {koppen: z.array(z.object({uitgever: kort(30), kop: kort(90), datum: z.iso.date(), url: z.url(), ...bijOp})).min(2).max(3), hoofd: z.number().int().min(0).default(0)}),
  S('kop', {onderwerp: kort(28), regels: z.array(kort(20)).min(1).max(2)}),
  S('tijdlijn', {titel: kort(40).optional(), punten: z.array(z.object({tijd: kort(9), tekst: kort(44), ...bijOp})).min(2).max(4), nu: z.number().int().min(0).describe('welk punt het actuele moment is')}),
  S('kerncijfer', {boven: kort(44).optional(), waarde: kort(16), eenheid: kort(52), ...bron}),
  S('groei', {boven: kort(34), begin: z.number().optional(), eind: z.number().optional(), procent: z.number().min(-100).optional().describe('alleen als de bron het percentage geeft en niet de twee waarden'), periode: kort(34), maat, ...bron}),
  S('trend', {boven: kort(48), eenheid: kort(24), maat, punten: z.array(reeks.omit({naam: true}).extend({naam: kort(12)})).min(3).max(60), ...bron}),
  S('versus', {links: reeks, rechts: reeks, eenheid: kort(24), maat, ...bron}),
  S('ranglijst', {boven: kort(48), eenheid: kort(24), maat, rijen: z.array(reeks.extend({hoofd: z.boolean().default(false), verwacht: z.boolean().default(false).describe('een prognose, die krijgt een eigen label en een stippellijn erboven')})).min(2).max(6), volgorde: z.enum(['grootte', 'vast']).default('grootte').describe('vast: bijvoorbeeld jaren of een schaal, die niet op grootte staan'), ...bron}),
  S('aandeel', {boven: kort(44), deel: z.number().int().min(0), totaal: z.number().int().min(2).max(20), teken: z.enum(['mens', 'vat']).optional().describe('wat één teken voorstelt, zonder keuze een poppetje. Een poppetje hoort alleen bij mensen, een vat bij olie'), ...bron}),
  S('reisroute', {titel: kort(34), haltes: z.array(z.object({plaats: kort(16), tijd: kort(8), ...bijOp})).min(2).max(4), nu: z.number().int().min(0).default(0).describe('halte waar de reis nu is'), tijdzone: kort(40), ...bron}),
  S('omleiding', {titel: kort(34), van: kort(16), naar: kort(16), gewoon: z.number().positive().describe('minuten langs de normale route'), om: z.number().positive().describe('minuten langs de omleiding'), dicht: kort(16).default('Closed'), ...bron}),
  S('bereik', {titel: kort(34), middelpunt: plaats, ringen: z.array(z.object({km: z.number().positive(), tekst: kort(26)})).min(1).max(2), ...bron}),
  S('netwerk', {titel: kort(34), midden: kort(14), partijen: z.array(z.object({naam: kort(16), relatie: kort(16).optional(), ...bijOp})).min(2).max(4), ...bron}),
  S('geldstromen', {titel: kort(34), eenheid: kort(20), maat, totaal: z.number().positive(), delen: z.array(reeks.extend({waarde: z.number().positive()})).min(2).max(4), periode: kort(24), ...bron}),
  S('schaal', {titel: kort(34), eenheid: kort(8).default('km²'), a: z.object({naam: kort(18), waarde: z.number().positive()}), b: z.object({naam: kort(18), waarde: z.number().positive()}), decimalen: z.number().int().min(0).max(2).default(0), ...bron}),
  S('ring', {titel: kort(34), eenheid: kort(8).default('%'), totaal: z.number().positive().default(100), delen: z.array(reeks.extend({waarde: z.number().min(0), naam: kort(16)})).min(2).max(4), ...bron}),
  S('raming', {titel: kort(34), min: z.number(), raming: z.number(), max: z.number(), maat, definitie: kort(60).describe('wat de bandbreedte betekent, bijvoorbeeld "95% interval"'), ...bron}),
  S('intensiteit', {titel: kort(34), eenheid: kort(24), kolommen: z.array(kort(5)).min(2).max(8), rijen: z.array(z.object({naam: kort(6), waarden: z.array(z.number().min(0).nullable().describe('null: niet gemeten'))})).min(1).max(4), ...bron}),
  S('waterval', {titel: kort(34), eenheid: kort(20), maat, begin: reeks.omit({bij: true}), mutaties: z.array(reeks).min(1).max(3), eind: reeks.omit({bij: true}), ...bron}),
  S('positie', {titel: kort(34), toenLabel: kort(14), nuLabel: kort(14), toen: z.array(kort(16)).min(2).max(5), nu: z.array(kort(16)).min(2).max(5), hoofd: kort(16), ...bron}),
  S('spreiding', {titel: kort(34), eenheid: kort(24), een: kort(16).describe('wat één stip is, bijvoorbeeld "one trip"'), stap: z.number().positive(), waarden: z.array(z.number()).min(5).max(60), ...bron}),
  S('deadline', {titel: kort(34), peiltijd: tijdstip, deadline: tijdstip, tijdzone: kort(6).describe('bijvoorbeeld CET'), absoluut: kort(44).describe('de deadline voluit, bijvoorbeeld "30 Dec, 22:01 CET"'), ...bron}),
  S('mijlpaal', {titel: kort(34), eenheid: kort(24), nu: z.number().min(0), doel: z.number().positive(), maat, peildatum: z.iso.date(), ...bron}),
  S('audio', {beeld: z.string().describe('clip met geluid uit beeld.json'), spreker: kort(30), toelichting: kort(44).describe('bijvoorbeeld "Phone interview, 30 Dec"'), transcript: kort(150).describe('letterlijk wat er te horen is'), bronGeluid: bronGeluid.prefault({}), uitsnedeVoor: z.string().optional(), ...bron}),
  S('score', {wedstrijd: kort(30), status: kort(16).describe('bijvoorbeeld "Final score" of "Half-time"'), thuis: z.object({naam: kort(16), kort: kort(3), punten: z.number().int().min(0)}), uit: z.object({naam: kort(16), kort: kort(3), punten: z.number().int().min(0)}), extra: kort(24).optional(), ...bron}),
  S('feitencheck', {bewering: kort(90).describe('letterlijk'), wie: kort(30), markeer: z.string().optional(), oordeel: z.enum(['True', 'False', 'Misleading', 'Not proven']), cijfer: kort(18).optional(), bewijs: kort(130), ...bron, ...link}),
  S('scenario', {titel: kort(34), moment: kort(18), takken: z.tuple([z.object({voorwaarde: kort(16), gevolg: kort(22), ...bijOp}), z.object({voorwaarde: kort(16), gevolg: kort(22), ...bijOp})]), onzeker: kort(60).describe('wat nog niet vaststaat'), ...bron}),
]);
export type Visual = z.infer<typeof visualSchema>;
/** Zoals een visual in het afleveringsbestand staat, dus zonder de vanzelf ingevulde waarden. */
export type VisualInvoer = z.input<typeof visualSchema>;
export type Soort = Visual['soort'];
export type Van<K extends Soort> = Extract<Visual, {soort: K}>;

type Groep = 'beeld' | 'bron' | 'cijfer' | 'verband' | 'verdeling' | 'actueel';
type Regel = {/** Nummer van het ontwerp. */ nr: number; naam: string; groep: Groep; gebruik: string; nodig: string; terugval: Soort | 'kaart'};
const r = (nr: number, naam: string, groep: Groep, gebruik: string, nodig: string, terugval: Soort | 'kaart'): Regel => ({nr, naam, groep, gebruik, nodig, terugval});
/** Het register. Nummer, gebruik en terugval komen uit het ontwerp, de naam is de `soort` in het afleveringsbestand. */
export const REGISTER: Record<Soort, Regel> = {
  video: r(1, 'Video', 'beeld', 'actie in beschikbaar beeld', 'clip en credit', 'foto'),
  foto: r(2, 'Foto', 'beeld', 'één duidelijk fotomoment', 'foto en credit', 'kaart'),
  portret: r(3, 'Portret', 'beeld', 'iemand introduceren', 'portret, naam en rol', 'kop'),
  duo: r(4, 'Twee personen', 'beeld', 'twee hoofdpersonen tegenover elkaar', 'twee portretten met naam en rol', 'versus'),
  quote: r(5, 'Quote', 'beeld', 'een letterlijke uitspraak', 'citaat, spreker en bron', 'artikel'),
  object: r(6, 'Object', 'beeld', 'onderdelen van een voorwerp uitleggen', 'object, ankerpunten en labels', 'foto'),
  post: r(7, 'Post', 'bron', 'een bericht op sociale media zelf', 'auteur, bericht, datum en link', 'artikel'),
  artikel: r(8, 'Nieuwsartikel', 'bron', 'één publicatie', 'kop, uitgever, datum en link', 'kop'),
  document: r(9, 'Document', 'bron', 'een passage uit een officieel stuk', 'document, passage en pagina', 'artikel'),
  bronnen: r(10, 'Meerdere bronnen', 'bron', 'verschillende publicaties naast elkaar', 'twee of drie koppen met bron', 'artikel'),
  kop: r(11, 'Openingskop', 'bron', 'een onderwerp of begrip aankondigen', 'een korte kop', 'kaart'),
  tijdlijn: r(12, 'Tijdlijn', 'bron', 'de volgorde van gebeurtenissen', 'momenten met omschrijving', 'kop'),
  kerncijfer: r(13, 'Kerncijfer', 'cijfer', 'één getal waar het om draait', 'waarde, eenheid en bron', 'kop'),
  groei: r(14, 'Verandering', 'cijfer', 'verschil tussen twee meetmomenten', 'begin, eind en periode', 'versus'),
  trend: r(15, 'Lijngrafiek', 'cijfer', 'een ontwikkeling in de tijd', 'tijdreeks, eenheid en bron', 'groei'),
  versus: r(16, 'Vergelijking', 'cijfer', 'twee waarden in dezelfde eenheid', 'twee onderwerpen met waarde', 'kerncijfer'),
  ranglijst: r(17, 'Ranglijst', 'cijfer', 'volgorde op grootte', 'categorieën met waarden', 'versus'),
  aandeel: r(18, 'Aandeel', 'cijfer', 'een deel van een groep', 'deel en totaal', 'kerncijfer'),
  reisroute: r(19, 'Reisroute', 'verband', 'een reis met tussenstops', 'haltes, tijden en tijdzone', 'tijdlijn'),
  omleiding: r(20, 'Omleiding', 'verband', 'het gevolg van een omleiding', 'tijd langs beide routes', 'kerncijfer'),
  bereik: r(21, 'Bereik', 'verband', 'afstand rond een plek', 'middelpunt en stralen', 'kaart'),
  netwerk: r(22, 'Netwerk', 'verband', 'samenwerking of eigendom', 'partijen en bevestigde relaties', 'kop'),
  geldstromen: r(23, 'Geldstromen', 'verband', 'de verdeling van één bedrag', 'totaal, delen en periode', 'ranglijst'),
  schaal: r(24, 'Schaal', 'verband', 'oppervlaktes vergelijken', 'twee oppervlaktes in dezelfde eenheid', 'versus'),
  ring: r(25, 'Ringdiagram', 'verdeling', 'de samenstelling van één geheel', 'delen die samen het totaal zijn', 'aandeel'),
  raming: r(26, 'Raming', 'verdeling', 'onzekerheid rond een schatting', 'minimum, raming, maximum en definitie', 'kop'),
  intensiteit: r(27, 'Intensiteit', 'verdeling', 'pieken per tijdvak', 'waarden per rij en kolom', 'ranglijst'),
  waterval: r(28, 'Opbouw', 'verdeling', 'van beginbedrag naar eindbedrag', 'begin, mutaties en eind', 'versus'),
  positie: r(29, 'Positiewissel', 'verdeling', 'wie stijgt of daalt', 'twee ranglijsten met dezelfde deelnemers', 'ranglijst'),
  spreiding: r(30, 'Spreiding', 'verdeling', 'hoe ver metingen uiteen liggen', 'de losse meetwaarden', 'raming'),
  deadline: r(31, 'Deadline', 'actueel', 'tijd tot een vast moment', 'peiltijd, deadline en tijdzone', 'kop'),
  mijlpaal: r(32, 'Mijlpaal', 'actueel', 'voortgang naar een doel', 'huidige waarde, doel en peildatum', 'kerncijfer'),
  audio: r(33, 'Audio', 'actueel', 'een geluidsfragment dat ertoe doet', 'clip met geluid, spreker, bron en transcript', 'quote'),
  score: r(34, 'Score', 'actueel', 'een wedstrijduitslag', 'teams, stand en status', 'versus'),
  feitencheck: r(35, 'Feitencheck', 'actueel', 'een controleerbare bewering toetsen', 'bewering, bewijs, oordeel en bron', 'artikel'),
  uitspraak: r(37, 'Uitspraakkaart', 'beeld', 'wat één persoon of instantie zegt, compact naast de kaart', 'tekst, naam en bron, bij een persoon ook een portret', 'kaart'),
  scenario: r(36, "Scenario's", 'actueel', 'wat er kan gebeuren na een beslissing', 'beslismoment, voorwaarden en gevolgen', 'kop'),
};
export const SOORTEN = Object.keys(REGISTER) as Soort[];

/** Loopt de terugval af tot er iets kan. Komt een soort terug of ontbreekt alles, dan blijft alleen de kaart over. */
export const terugval = (begin: Soort, kan: (s: Soort) => boolean): Soort | 'kaart' => {
  const gehad = new Set<string>();
  let s: Soort | 'kaart' = begin;
  while (s !== 'kaart' && !gehad.has(s)) {
    if (kan(s)) return s;
    gehad.add(s);
    s = REGISTER[s].terugval;
  }
  return 'kaart';
};

const gelijk = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const som = (rij: {waarde: number}[]) => rij.reduce((t, x) => t + x.waarde, 0);
/** Verandering in procenten, afgerond op hele getallen. Bij een begin van nul bestaat die niet. */
export const procentVan = (v: Van<'groei'>): number | null => v.procent ?? (v.begin ? Math.round(((v.eind! - v.begin) / Math.abs(v.begin)) * 100) : null);
/** Resterende tijd van peiltijd tot deadline. Komt uit de aflevering en nooit uit de klok van de computer. */
export const resterend = (v: Pick<Van<'deadline'>, 'peiltijd' | 'deadline'>) => {
  const min = Math.floor((Date.parse(v.deadline) - Date.parse(v.peiltijd)) / 60000);
  return {dagen: Math.floor(min / 1440), uren: Math.floor((min % 1440) / 60), minuten: min % 60, totaal: min};
};

/** Klopt de inhoud met zichzelf? Een grafiek die niet uit de gegevens volgt, wordt geweigerd. */
export const keur = (v: Visual): string[] => {
  const uit: string[] = [];
  const eis = (klopt: unknown, tekst: string) => { if (!klopt) uit.push(tekst); };
  const letterlijk = (tekst: string, deel?: string) => eis(!deel || tekst.includes(deel), `"${deel}" staat niet letterlijk in de tekst`);
  if (v.soort === 'quote') letterlijk(v.citaat, v.markeer);
  if (v.soort === 'post') letterlijk(v.bericht, v.markeer);
  if (v.soort === 'artikel') letterlijk(v.kop, v.markeer);
  if (v.soort === 'document') letterlijk(v.passage, v.markeer);
  if (v.soort === 'feitencheck') letterlijk(v.bewering, v.markeer);
  if ('ingekort' in v && v.ingekort) eis((v.soort === 'quote' ? v.citaat : v.soort === 'post' ? v.bericht : v.soort === 'document' ? v.passage : v.soort === 'artikel' ? v.kop : '').includes('…'), 'een ingekorte tekst toont met … waar iets is weggelaten');
  if (v.soort === 'quote') {
    eis((v.vorm === 'vertaald') === !!v.uitTaal, 'een vertaald citaat noemt de oorspronkelijke taal, en alleen een vertaald citaat doet dat');
    eis(v.vorm !== 'parafrase' || !/[“”"]/.test(v.citaat), 'een parafrase heeft geen aanhalingstekens');
  }
  if (v.soort === 'uitspraak') {
    eis(v.vorm === 'citaat' || !v.uitTaal, 'alleen een citaat heeft een oorspronkelijke taal');
    eis(!/[“”"]/.test(v.tekst), 'zet geen aanhalingstekens in de tekst. Een citaat krijgt ze vanzelf en een standpunt of instantie hoort ze niet te hebben');
    eis(v.tekst !== v.tekst.toUpperCase() || !/[A-Z]{4}/.test(v.tekst), 'een uitspraak staat niet in hoofdletters');
    eis(v.vorm === 'instantie' ? !v.beeld : !v.vlag && !v.via, 'een instantie heeft een vlag of letters en geen portret, een persoon heeft geen vlag en geen via');
    eis(v.vorm === 'instantie' || v.rol, 'noem bij een persoon de functie in rol');
    eis(v.vorm !== 'persoon' || v.beeld, 'een kaart over een persoon heeft een echt portret. Is dat er niet, laat de stem hem dan noemen');
    eis((!v.compositie || v.compositie.vorm === 'kaartje') && !v.samen, 'een uitspraakkaart staat alleen, in compositie kaartje');
  }
  uit.push(...keurEffecten(v), ...keurCompositie(v));
  if (v.soort === 'video' && v.knippen?.length) eis(!v.effecten.length && !v.naar, 'een clip met montagesneden heeft geen effect en geen beweging naar een detail, want die horen bij één fragment');
  if (v.soort === 'object') eis(!v.vorm !== !v.beeld, 'geef een vorm of een beeld, niet allebei');
  if (v.soort === 'bronnen') eis(v.hoofd < v.koppen.length && new Set(v.koppen.map((k) => k.url)).size === v.koppen.length, 'elke kop heeft een eigen link en hoofd wijst er één aan');
  if (v.soort === 'tijdlijn') eis(v.nu < v.punten.length, 'het actuele punt bestaat niet');
  if (v.soort === 'reisroute') eis(v.nu < v.haltes.length, 'de actieve halte bestaat niet');
  if (v.soort === 'groei') eis(v.procent !== undefined ? v.begin === undefined && v.eind === undefined : v.begin !== undefined && v.eind !== undefined && v.begin > 0 && v.eind >= 0, 'geef begin en eind, met een begin boven nul, of alleen het percentage uit de bron');
  if (v.soort === 'versus') eis(v.links.waarde >= 0 && v.rechts.waarde >= 0, 'een vergelijking gebruikt waarden vanaf nul');
  if (v.soort === 'ranglijst') {
    eis(v.rijen.every((x) => x.waarde >= 0), 'balken beginnen bij nul, dus negatieve waarden passen hier niet');
    eis(v.volgorde === 'vast' || v.rijen.every((x, i) => !i || x.waarde <= v.rijen[i - 1].waarde), 'zet de rijen van groot naar klein');
  }
  if (v.soort === 'aandeel') eis(v.deel <= v.totaal, 'het deel is groter dan het totaal');
  if (v.soort === 'omleiding') eis(v.om > v.gewoon, 'de omleiding duurt niet langer dan de normale route');
  if (v.soort === 'bereik') eis(v.ringen.every((x, i) => !i || x.km > v.ringen[i - 1].km), 'zet de ringen van klein naar groot');
  if (v.soort === 'geldstromen') eis(gelijk(som(v.delen), v.totaal), `de delen zijn samen ${som(v.delen)} en niet ${v.totaal}`);
  if (v.soort === 'schaal') eis(v.a.waarde >= v.b.waarde, 'zet het grootste gebied bij a');
  if (v.soort === 'ring') eis(gelijk(som(v.delen), v.totaal), `de delen zijn samen ${som(v.delen)} en niet ${v.totaal}. Voeg een restgroep toe als de bron die noemt`);
  if (v.soort === 'raming') eis(v.min <= v.raming && v.raming <= v.max && v.min < v.max, 'de raming ligt niet tussen minimum en maximum');
  if (v.soort === 'intensiteit') eis(v.rijen.every((x) => x.waarden.length === v.kolommen.length) && v.rijen.some((x) => x.waarden.some((n) => n !== null)), 'elke rij heeft precies één waarde per kolom');
  if (v.soort === 'waterval') {
    const eind = v.begin.waarde + som(v.mutaties);
    eis(gelijk(eind, v.eind.waarde), `begin en mutaties zijn samen ${eind} en niet ${v.eind.waarde}`);
    eis(v.begin.waarde >= 0 && v.mutaties.every((_, i) => v.begin.waarde + som(v.mutaties.slice(0, i + 1)) >= 0), 'het bedrag zakt onderweg onder nul, daar is deze vorm niet voor');
  }
  if (v.soort === 'positie') {
    eis([...v.toen].sort().join() === [...v.nu].sort().join() && new Set(v.nu).size === v.nu.length, 'beide ranglijsten hebben dezelfde deelnemers nodig');
    eis(v.nu.includes(v.hoofd), 'de hoofdrol staat niet op de lijst');
  }
  if (v.soort === 'spreiding') eis(new Set(v.waarden.map((x) => Math.floor(x / v.stap))).size <= 9, 'te veel groepen, kies een grotere stap');
  if (v.soort === 'deadline') eis(resterend(v).totaal > 0, 'de deadline ligt voor de peiltijd');
  if (v.soort === 'mijlpaal') eis(v.nu <= v.doel * 1.5, 'de waarde ligt ver voorbij het doel, kies kerncijfer');
  return uit;
};

/** Seconden die een kijker nodig heeft. Een vuistregel voor deze film, geen meting. */
export const leestijd = (v: Visual): number => {
  const w = (...t: (string | undefined)[]) => t.filter(Boolean).join(' ').split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
  const lezen = (basis: number, woorden: number, minstens: number) => Math.max(minstens, basis + 0.25 * woorden);
  switch (v.soort) {
    case 'video': case 'foto': return 'bijschrift' in v && v.bijschrift ? lezen(0.8, w(v.bijschrift), 1.6) : 1.2;
    case 'portret': return 1.6;
    case 'duo': return 2.2;
    case 'quote': return lezen(0.6, w(v.citaat), 2.2);
    case 'uitspraak': return lezen(0.6, w(v.tekst), 2);
    case 'object': return 1.4 + 0.5 * v.labels.length;
    case 'post': return lezen(0.8, w(v.bericht), 2.4);
    case 'artikel': return lezen(0.6, w(v.kop), 2.2);
    case 'document': return lezen(0.8, w(v.passage), 2.6);
    case 'bronnen': return lezen(0.6, w(...v.koppen.map((k) => k.kop)) * 0.8, 3);
    case 'kop': return lezen(0.5, w(...v.regels), 1.2);
    case 'tijdlijn': return lezen(0.6, w(...v.punten.map((p) => p.tekst)) + v.punten.length, 2.4);
    case 'kerncijfer': return 1.8;
    case 'groei': case 'aandeel': case 'mijlpaal': case 'score': return 2;
    case 'versus': case 'deadline': case 'schaal': case 'omleiding': case 'bereik': return 2.2;
    case 'feitencheck': return lezen(0.6, w(v.bewering, v.bewijs), 3);
    case 'audio': return lezen(0.5, w(v.transcript), 2.4);
    case 'ranglijst': case 'ring': case 'geldstromen': case 'positie': case 'netwerk': case 'waterval': case 'reisroute': return 2.8;
    case 'trend': case 'raming': case 'spreiding': case 'scenario': return 3;
    case 'intensiteit': return 3.4;
  }
};

/** De beelden die een visual nodig heeft, met de uitsnede waarvoor ze zijn nagekeken. */
export type Beeldgebruik = {/** Alleen bij een fragment na een montagesnede of het fragment ervoor: het eigen stuk van de visual. */ bij?: string; tot?: string; eerder?: number; beeld: string; uitsnedeVoor?: string; bronGeluid?: z.infer<typeof bronGeluid>; titel: string; label?: string; uitleg?: string};
export const beeldenVan = (v: Visual): Beeldgebruik[] => {
  if (v.soort === 'duo') return [v.links, v.rechts].map((p) => ({beeld: p.beeld, uitsnedeVoor: p.uitsnedeVoor, titel: p.naam}));
  if (!('beeld' in v) || !v.beeld) return [];
  const tweede = (v.effecten ?? []).flatMap((e) => (e.soort === 'voorna' ? [{beeld: e.beeld, uitsnedeVoor: e.uitsnedeVoor, titel: e.na}] : []));
  return [{
    beeld: v.beeld, uitsnedeVoor: 'uitsnedeVoor' in v ? v.uitsnedeVoor : undefined, bronGeluid: 'bronGeluid' in v ? v.bronGeluid : undefined,
    titel: 'titel' in v && v.titel ? v.titel : 'naam' in v ? v.naam : 'spreker' in v ? v.spreker : 'auteur' in v ? v.auteur : 'uitgever' in v ? v.uitgever : v.soort,
    ...('label' in v && v.label ? {label: v.label} : {}), ...('uitleg' in v && v.uitleg ? {uitleg: v.uitleg} : {}),
    ...(v.soort === 'video' && v.knippen?.length ? {tot: v.knippen[0].bij} : {}),
  }, ...tweede, ...(v.soort === 'video' ? v.knippen ?? [] : []).map(({focus: _f, zoom: _z, ...k}, i, rij) => ({...k, tot: rij[i + 1]?.bij ?? v.tot, eerder: KNIP_EERDER}))];
};
/** Alle links die in beeld als bron staan. Ze horen ook in de bronnen van het bericht. */
export const linksVan = (v: Visual): string[] => (v.soort === 'bronnen' ? v.koppen.map((k) => k.url) : 'url' in v ? [v.url] : []);
/** Elk gesproken woord waarop er binnen de visual iets gebeurt, ook op een los onderdeel. */
export const momentenVan = (v: Visual): string[] => {
  const uit: string[] = [];
  const loop = (o: unknown) => {
    if (Array.isArray(o)) o.forEach(loop);
    else if (o && typeof o === 'object') for (const [k, w] of Object.entries(o)) (k === 'bij' || k === 'tot') && typeof w === 'string' ? uit.push(w) : loop(w);
  };
  loop(v);
  return [...new Set(uit)];
};
/** De inhoud waar het getal in de stem mee te vergelijken is. */
export const IS_GETAL = (s: Soort) => REGISTER[s].groep === 'cijfer' || REGISTER[s].groep === 'verdeling' || ['geldstromen', 'schaal', 'mijlpaal', 'omleiding', 'deadline'].includes(s);
