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

export type Keuze = {format: Productieformat | 'vraag'; waarom: string; vraag?: string};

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
const NIEUWS = /\b((nieuwe?|gewone?|volgende|dag-?) ?aflevering|aflevering|nieuws-?video|nieuws|wereldnieuws|news|(new|next|regular) episode|episode)\b/i;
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
  if (ALLEBEI.test(t)) return {format: 'vraag', waarom: 'de opdracht noemt beide producten', vraag: 'Wil je twee aparte films, een nieuwsoverzicht en een explainer, of één van de twee?'};
  if (EXPLAINER.test(t)) return {format: 'explainer', waarom: `de opdracht vraagt om "${gevonden(EXPLAINER, t)}"`};
  if (OVERZICHT.test(t)) return {format: 'news', waarom: `de opdracht vraagt om "${gevonden(OVERZICHT, t)}"`};
  if (HEEL_NIEUWS.test(t) && NIEUWS.test(t.replace(HEEL_NIEUWS, ' '))) return {format: 'news', waarom: `de opdracht gaat over al het nieuws van een periode: "${gevonden(HEEL_NIEUWS, t)}"`};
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
