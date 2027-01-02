import {z} from 'zod';

/**
 * De keuze tussen de twee formats, op één plek en vóór elk onderzoek. news is The World This Week of een gewone aflevering en is de
 * standaard. explainer is The World Explained en komt er alleen als de opdracht daar zelf om vraagt. De regels staan uitgelegd in
 * docs/formatkeuze.md, de voorbeelden die tests/formatkeuze.test.ts naloopt in config/formatkeuze.json.
 */
export const PRODUCTIEFORMATS = ['news', 'explainer'] as const;
export type Productieformat = (typeof PRODUCTIEFORMATS)[number];
export const FORMATNAAM: Record<Productieformat, string> = {news: 'The World This Week, het nieuwsformat', explainer: 'The World Explained, het explainerformat'};
export const SKILL: Record<Productieformat, string> = {news: 'nieuwe-aflevering', explainer: 'nieuwe-explainer'};

/** Staat in elk afleveringsbestand en verandert daarna niet meer. */
export const productieSchema = z.object({
  format: z.enum(PRODUCTIEFORMATS).describe('news of explainer. Elke volgende stap leest dit en kiest nooit opnieuw'),
  waarom: z.string().min(10).describe('waaraan het format in de opdracht is herkend, of wat de gebruiker antwoordde'),
}).strict();
export type Productie = z.infer<typeof productieSchema>;

/** `geen` is een opdracht die helemaal geen nieuwe film vraagt. `doe` zegt dan wat er wel moet gebeuren. */
export type Keuze = {format: Productieformat | 'vraag' | 'geen'; waarom: string; vraag?: string; doe?: string};

const EXPLAINER = /\b(explainers?|world,? explained|uitleg-?(video|film|filmpje|clip)s?|verdieping(s-?video|svideo)?|verdiepende (video|film|aflevering)|achtergrond-?(video|film)s?|explanatory (video|film)s?|explanation video|deep[- ]dive)\b/i;
/** Het uitleggen van één onderwerp, zonder dat het woord explainer valt. */
const UITLEGGEN = /\b(uitlegt?|uitleggen|uitgelegd|leg(t|gen)?\b[^.?!]{0,80}?\buit|explain(s|ing)?)\b|\b(video|film|filmpje)\b[^.?!]{0,20}\b(over|about|on)\s+(waarom|hoe|wat|why|how|what)\b/i;
/** Een overzicht met meer berichten. Dat is zelf al een keuze voor het nieuwsformat, ook als er "leg uit" bij staat. */
const OVERZICHT = /\b(the world this week|world this week|(nieuws|week|wereld|dag)-?overzicht|week-?aflevering|news (overview|round-?up|recap|summary|bulletin)|(weekly|daily) (world )?news|nederland in 60 seconden)\b/i;
/** Het hele nieuws van een periode laten uitleggen is geen explainer over één onderwerp. */
const HEEL_NIEUWS = /\b(het (wereld)?nieuws (van|uit) (deze|vorige|afgelopen|de afgelopen) week|(this|last) week'?s news|the news (of|from) (this|last|the past) week)\b/i;
/** Alleen een periode, zonder onderwerp: "de video van deze week". */
const PERIODEVIDEO = /\b(de|een|nieuwe|this|the|last) (week'?s )?(video|film)( (van|voor|of|for))?( (deze|vorige|afgelopen|this|last) week)?\s*[.!]?$/i;
const PERIODE = /\b(deze|vorige|afgelopen|this|last) week\b/i;
/** Een vraag die zelf uitleg vraagt, met daarbij het verzoek om een video. */
const WAAROMVRAAG = /^(why|how|what|waarom|hoe|wat)\b[^?]{8,}\?.*\b(video|film)\b/i;
const NIEUWS = /\b((nieuwe?|gewone?|volgende|dag-?) ?aflevering|(wereld)?(nieuws)-?(aflevering|video|film)|aflevering|nieuws|wereldnieuws|news|(new|next|regular) episode|episode)\b/i;
/** Een losse video over het nieuws rond één onderwerp kan een bericht of een explainer zijn. "Nieuwsvideo" is wel duidelijk. */
const NIEUWS_ROND = /\b(video|film|filmpje)\b[^.?!]{0,25}\b(nieuws|news)\b\s+(rond|rondom|over|uit|in|about|around|on|from)\s+(?!(de |het |the )?(hele )?(wereld|world|buitenland|abroad|afgelopen|vorige|past|last)\b|(deze|this|vandaag|today)\b)/i;
/** Wat een film is. Staat zo'n woord achter "maak", dan is het altijd een productie, ook als er over onderdelen wordt gesproken. */
const PRODUCT = '(nieuwe? |new |internationaa?le? |visuele |korte |short |an? |een |the |de |\\w+ )?(\\w*(explainer|aflevering|overzicht|video|film|filmpje)|episode|round-?up|recap|the world (this week|,? ?explained))s?';
const MAAKT = new RegExp(`\\b(maak|maken|produceer|create|make|produce)\\b\\s+(me |mij |er |daar |hier |voor mij |voor ons |even |alvast )?(een |an? |de |the )?${PRODUCT}\\b`, 'i');
/** Opdrachten die geen nieuwe film vragen. Alleen als er geen film wordt gemaakt, want "onderzoek X en maak een explainer" is wel een productie. */
const ONDERDEEL = '(component|onderdeel|bouwsteen|object|voorwerp|visual|effect|animatie|animation|icoon|icon|3d-?model|model|vorm|compositie|composition|overgang|transition|bibliotheek|library|test|script|functie|feature|skill)(en|s|eren|ken|men)?';
const ANDERS: [RegExp, string, string][] = [
  [/\b(maak|zet|make|turn)\b\s+(dezelfde|deze|die|de (laatste|vorige|bestaande)|the (same|last|previous|existing)|this|that)\b[^.?!]{0,40}\b(aflevering|explainer|video|film|episode)\b/i, 'de opdracht gaat over een bestaande film', 'Zoek die film op, lees welk format er in haar bestand staat en gebruik die skill. Maak geen nieuwe film.'],
  [/\b(pas|wijzig|verander|vervang|verwijder|corrigeer|herstel|kort|verleng|render|change|replace|edit|update|revise|shorten|re-?render)\b[^.?!]{0,60}\b(aflevering|explainer|video|film|episode|clip|beeld|ondertitels?|subtitles?|voice-?over|stem)\b/i, 'de opdracht verandert een bestaande film', 'Zoek die film op, lees welk format er in haar bestand staat en gebruik die skill. Maak geen nieuwe film.'],
];
const SYSTEEM: [RegExp, string, string][] = [
  [/\b(los|repareer|fix|debug|solve|herstel)\b[^.?!]{0,60}\b(fout|fouten|bug|bugs|probleem|problemen|error|errors|issue|test|tests|render|crash)\b/i, 'de opdracht vraagt een technische fout op te lossen', 'Lees docs/ontwikkeling.md en maak geen film.'],
  [/\b(breid|vul|extend|expand)\b[^.?!]{0,60}\b(bibliotheek|library|collectie)\b/i, 'de opdracht breidt de bibliotheek uit', 'Lees docs/ontwikkeling.md en maak geen film.'],
  [new RegExp(`\\b(maak|bouw|ontwikkel|ontwerp|voeg|verbeter|create|make|build|develop|design|add|improve)\\b\\s+(een |an? |de |het |the |\\d+ |drie |twee |vijf )?(?:(?!over\\b|about\\b|met\\b|with\\b|waarin\\b)[\\w-]+ ){0,3}?[\\w-]*${ONDERDEEL}\\b`, 'i'), 'de opdracht vraagt om een onderdeel en niet om een film', 'Lees docs/ontwikkeling.md en maak geen film.'],
];
const ONDERZOEK = /^\s*(onderzoek|zoek (eens )?uit|controleer of|check of|factcheck|research|investigate|find out|look into|verify)\b/i;
const GEEN_FILM = /\b(maak )?(nog )?geen (video|film)\b|\b(no|not a|don't make a) (video|film)\b/i;

/** "Geen explainer maar ..." is een keuze tegen dat woord. */
const ZONDER = /\b(geen|niet (een|de|het)|no|not (an?|the))\s+([\w-]+\s+){0,1}?(explainers?|uitlegvideo|verdieping|nieuws-?overzicht|week-?overzicht|nieuws-?video|news (video|round-?up|overview)|aflevering|episode)\b/gi;
/** Twee producten naast elkaar in één opdracht. */
const N = '(nieuws-?overzicht|week-?overzicht|nieuws-?video|(nieuwe |gewone )?aflevering|the world this week|news (video|round-?up|overview)|(new )?episode of the world this week)';
const E = '(explainer|uitlegvideo|verdieping)';
const TUSSEN = '[^.?!]{0,60}\\b(en|and|plus)\\s+(ook |also )?(een |an? |nog een )?(aparte |losse |separate )?';
const ALLEBEI = new RegExp(`\\b${N}\\b${TUSSEN}${E}\\b|\\b${E}\\b${TUSSEN}${N}\\b`, 'i');

const gevonden = (r: RegExp, t: string) => t.match(r)?.[0].trim() ?? '';

export const kiesFormat = (opdracht: string): Keuze => {
  // Een adres is materiaal en geen opdracht. Woorden daarin tellen dus niet mee.
  const t = opdracht.replace(/https?:\/\/\S+/gi, ' ').replace(ZONDER, ' ').replace(/\s+/g, ' ').trim();
  // Eerst: wordt er wel een nieuwe film gevraagd? Een onderdeel, een fout of een bestaande film start nooit een productie.
  for (const [r, waarom, doe] of ANDERS) if (r.test(t) && !/\b(nieuwe?|new)\b [^.?!]{0,20}\b(aflevering|explainer|video|episode)\b/i.test(t)) return {format: 'geen', waarom, doe};
  if (!MAAKT.test(t)) for (const [r, waarom, doe] of SYSTEEM) if (r.test(t)) return {format: 'geen', waarom, doe};
  if ((ONDERZOEK.test(t) && !MAAKT.test(t)) || GEEN_FILM.test(opdracht)) return {format: 'geen', waarom: 'de opdracht vraagt alleen onderzoek', doe: 'Zoek het uit met bronnen en antwoord in de chat. Maak geen film.'};
  if (ALLEBEI.test(t)) return {format: 'vraag', waarom: 'de opdracht noemt beide producten', vraag: 'Wil je twee aparte films, een nieuwsoverzicht en een explainer, of één van de twee?'};
  if (EXPLAINER.test(t)) return {format: 'explainer', waarom: `de opdracht vraagt om "${gevonden(EXPLAINER, t)}"`};
  if (OVERZICHT.test(t)) return {format: 'news', waarom: `de opdracht vraagt om "${gevonden(OVERZICHT, t)}"`};
  if (HEEL_NIEUWS.test(t) && NIEUWS.test(t.replace(HEEL_NIEUWS, ' '))) return {format: 'news', waarom: `de opdracht gaat over al het nieuws van een periode: "${gevonden(HEEL_NIEUWS, t)}"`};
  if (NIEUWS_ROND.test(t) && !UITLEGGEN.test(t)) return {format: 'vraag', waarom: `"${gevonden(NIEUWS_ROND, t)}" kan een nieuwsoverzicht of een explainer zijn`, vraag: 'Wil je een explainer over dit ene onderwerp, of een nieuwsoverzicht waar het in voorkomt?'};
  if (UITLEGGEN.test(t)) return {format: 'explainer', waarom: `de opdracht vraagt één onderwerp uit te leggen: "${gevonden(UITLEGGEN, t)}"`};
  if (NIEUWS.test(t)) return {format: 'news', waarom: `het nieuwsformat is de standaard bij "${gevonden(NIEUWS, t)}"`};
  if (WAAROMVRAAG.test(t)) return {format: 'explainer', waarom: 'de opdracht is zelf een vraag die om uitleg vraagt'};
  if (PERIODE.test(t) && PERIODEVIDEO.test(t)) return {format: 'news', waarom: 'de opdracht noemt een week en geen onderwerp'};
  return {format: 'vraag', waarom: 'de opdracht noemt geen nieuws, aflevering of uitleg', vraag: 'Wil je een explainer over dit ene onderwerp, of een nieuwsoverzicht waar het in voorkomt?'};
};

/**
 * Bewaakt het begin van een productie: het script van het ene format weigert een opdracht voor het andere. `keuze` is de reden als de
 * gebruiker het op een vraag zelf heeft gezegd, of als de woorden iets anders lijken te vragen dan er echt staat.
 */
export const legFormatVast = (format: Productieformat, opdracht: string | undefined, keuze?: string): Productie => {
  if (keuze) return {format, waarom: keuze};
  if (!opdracht) return {format, waarom: 'gestart zonder opdracht, met het script van dit format'};
  const k = kiesFormat(opdracht);
  if (k.format === format) return {format, waarom: k.waarom};
  if (k.format === 'geen') throw new Error(`Deze opdracht vraagt geen nieuwe film: ${k.waarom}. ${k.doe} Zei de gebruiker het zelf anders, zet dat dan in --keuze.`);
  throw new Error(k.format === 'vraag' ? `Het format is niet duidelijk: ${k.waarom}. Stel de gebruiker één vraag: ${k.vraag} Zet het antwoord daarna in --keuze.`
    : `Deze opdracht hoort bij ${FORMATNAAM[k.format]}, want ${k.waarom}. Gebruik de skill ${SKILL[k.format]}. Zei de gebruiker het zelf anders, zet dat dan in --keuze.`);
};

/** Het vastgelegde format moet passen bij het versienummer, want daaraan hangen alle maten en regels. */
export const keurProductie = (a: {formaat?: number; productie?: {format: Productieformat}}, uitleg: boolean): string[] => {
  const echt: Productieformat = uitleg ? 'explainer' : 'news';
  if (uitleg && !a.productie) return ['Een explainer legt het format vast met "productie": {"format": "explainer", ...}. scripts/explainer.ts doet dat.'];
  if (a.productie && a.productie.format !== echt) return [`"productie" zegt ${a.productie.format} en "formaat" ${a.formaat ?? 'ontbreekt'} hoort bij ${echt}. Het format staat vast vanaf het begin. Begin een nieuwe productie als het echt anders moet.`];
  return [];
};
