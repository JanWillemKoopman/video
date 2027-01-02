import {z} from 'zod';

/**
 * De redactionele ranglijst van een internationale weekaflevering. Eerst staat hier vast wat het grootste nieuws is, pas daarna
 * begint het zoeken naar beeld. Beeld en kaart tellen daarom niet mee in de score. De werkwijze staat in docs/editorial.md.
 */
export const WEGING = {geopolitiek: 0.25, impact: 0.2, prominentie: 0.2, gevolgen: 0.15, nieuw: 0.1, publiek: 0.1} as const;
export type Onderdeel = keyof typeof WEGING;
export const ONDERDELEN: Record<Onderdeel, string> = {
  geopolitiek: 'internationale en geopolitieke betekenis', impact: 'maatschappelijke en menselijke impact', prominentie: 'internationale journalistieke prominentie',
  gevolgen: 'economische, politieke of historische gevolgen', nieuw: 'actualiteit en omvang van de nieuwe ontwikkeling', publiek: 'relevantie voor een internationaal publiek',
};
/** Een serieuze longlist heeft minstens zoveel kandidaten. Lukt dat niet, dan staat in `tekort` waarom. */
export const MINSTENS = 15;
const cijfer = z.number().min(1).max(10);
const scores = z.object({geopolitiek: cijfer, impact: cijfer, prominentie: cijfer, gevolgen: cijfer, nieuw: cijfer, publiek: cijfer}).strict();
const kandidaat = z.object({
  id: z.string().regex(/^[\w-]+$/), onderwerp: z.string().min(5), datum: z.iso.date().describe('datum van de belangrijkste ontwikkeling in de periode'),
  nieuw: z.string().min(20).describe('wat er deze week veranderde'), relevantie: z.string().min(20).describe('waarom dit buiten het eigen land telt'),
  bronnen: z.array(z.object({uitgever: z.string(), url: z.url(), herkomst: z.string().optional().describe('persbureau of instantie waar dit bericht op rust. Twee keer dezelfde herkomst telt als één bevestiging')}).strict()).min(1),
  terug: z.object({
    vorige: z.string().min(8).describe('naam van de eerdere aflevering'), toen: z.string().min(20).describe('wat de kijker daar al hoorde'),
    nu: z.string().min(20).describe('wat er sindsdien echt veranderde en wat hij nu leert'), alternatief: z.string().min(20).describe('welk ander onderwerp in de buurt kwam en waarom dit toch voorgaat'),
  }).strict().nullable().optional().describe('stond dit onderwerp in de vorige aflevering? null als dat niet zo is. Verplicht bij elk gekozen bericht vanaf versie 3 van het format'),
  scores: scores, reden: z.string().min(20).describe('waarom wel of niet gekozen'),
}).strict();
export const ranglijstSchema = z.object({
  van: z.iso.date(), tot: z.iso.date(), vastgelegd: z.iso.datetime({offset: true}).describe('moment waarop de keuze vaststond, vóór het zoeken naar beeld'),
  prominentie: z.string().describe('waar de score voor prominentie op rust, bijvoorbeeld een telling van koppen'), tekort: z.string().optional(),
  gekozen: z.array(z.string()).min(3).max(6).describe('ids in de volgorde van de aflevering'), afwijking: z.string().min(30).optional().describe('verplicht als een hoger geplaatste kandidaat is overgeslagen'),
  kandidaten: z.array(kandidaat).min(3),
}).strict();
export type Ranglijst = z.infer<typeof ranglijstSchema>;
type Kandidaat = Ranglijst['kandidaten'][number];
export const score = (k: Pick<Kandidaat, 'scores'>): number => Number((Object.keys(WEGING) as Onderdeel[]).reduce((s, o) => s + WEGING[o] * k.scores[o], 0).toFixed(2));
export const gerangschikt = (r: Ranglijst) => r.kandidaten.map((k) => ({...k, score: score(k)})).sort((a, b) => b.score - a.score);
/** Bevestigingen die echt los van elkaar staan. Tien sites met hetzelfde persbericht zijn er één. */
export const onafhankelijk = (k: Pick<Kandidaat, 'bronnen'>) => new Set(k.bronnen.map((b) => b.herkomst ?? b.uitgever)).size;

/** Is de keuze te volgen? `scenes` zijn de ids en datums uit het afleveringsbestand, als dat er al is. */
export const keurRanglijst = (r: Ranglijst, scenes?: string[], formaat = 0): string[] => {
  const uit: string[] = [];
  const rij = gerangschikt(r);
  if (new Set(rij.map((k) => k.id)).size !== rij.length) uit.push('twee kandidaten hebben dezelfde id');
  if (rij.length < MINSTENS && !r.tekort) uit.push(`er staan ${rij.length} kandidaten in de longlist. Zoek door tot ${MINSTENS} of leg in "tekort" uit waarom dat niet kan`);
  for (const k of rij) if (k.datum < r.van || k.datum > r.tot) uit.push(`"${k.id}" heeft als nieuwste ontwikkeling ${k.datum} en valt buiten de periode`);
  for (const id of r.gekozen) {
    const k = rij.find((x) => x.id === id);
    if (!k) uit.push(`"${id}" is gekozen maar staat niet in de longlist`);
    else if (formaat >= 3 && k.terug === undefined) uit.push(`"${id}" mist "terug". Kijk of het onderwerp in de vorige aflevering stond. Vul null in, of wat er nieuw is`);
    else if (onafhankelijk(k) < 2) uit.push(`"${id}" is gekozen met één onafhankelijke bron. Een artikel dat een persbureau overneemt, telt niet als tweede`);
  }
  const laagste = Math.min(...rij.filter((k) => r.gekozen.includes(k.id)).map((k) => k.score));
  const over = rij.filter((k) => !r.gekozen.includes(k.id) && k.score > laagste);
  if (over.length && !r.afwijking) uit.push(`${over.map((k) => `"${k.id}" (${k.score})`).join(' en ')} staat hoger dan een gekozen bericht. Leg in "afwijking" uit waarom die afviel`);
  // Net na scripts/nieuw.ts heten de berichten nog bericht-1, bericht-2 enzovoort. Dan is er nog niets om te vergelijken.
  if (scenes && !scenes.every((s) => /^bericht-\d+$/.test(s)) && scenes.join() !== r.gekozen.join()) uit.push(`de aflevering heeft ${scenes.join(', ')} en de ranglijst koos ${r.gekozen.join(', ')}. Verander de keuze in de ranglijst, met een reden, of volg haar`);
  return uit;
};
/** De ranglijst als tabel voor het redactieverslag. */
export const alsTabel = (r: Ranglijst): string => [
  `Periode ${r.van} tot en met ${r.tot}. Vastgelegd op ${r.vastgelegd}. De cijfers van 1 tot en met 10 zijn redactionele inschattingen.`, '',
  `Prominentie: ${r.prominentie}`, '', ...(r.afwijking ? [`Afwijking van de volgorde: ${r.afwijking}`, ''] : []),
  `| Plek | Onderwerp | Datum | ${(Object.keys(WEGING) as Onderdeel[]).map((o) => `${o} ${WEGING[o] * 100}%`).join(' | ')} | Score | Gekozen |`, `| --- | --- | --- | ${Object.keys(WEGING).map(() => '---').join(' | ')} | --- | --- |`,
  ...gerangschikt(r).map((k, i) => `| ${i + 1} | ${k.onderwerp} | ${k.datum} | ${(Object.keys(WEGING) as Onderdeel[]).map((o) => k.scores[o]).join(' | ')} | ${k.score.toFixed(2)} | ${r.gekozen.includes(k.id) ? `Ja, bericht ${r.gekozen.indexOf(k.id) + 1}` : 'Nee'} |`), '',
  ...gerangschikt(r).flatMap((k, i) => [`**${i + 1}. ${k.onderwerp}.** ${k.nieuw} Internationaal: ${k.relevantie} Keuze: ${k.reden}${k.terug ? ` Terugkerend onderwerp, eerder in ${k.terug.vorige}. Toen: ${k.terug.toen} Nu: ${k.terug.nu} Alternatief: ${k.terug.alternatief}` : ''} Bronnen: ${k.bronnen.map((b) => `[${b.uitgever}](${b.url})${b.herkomst ? ` (${b.herkomst})` : ''}`).join(', ')}.`, '']),
].join('\n');
