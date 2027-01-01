import {z} from 'zod';
import {AARD, OMVANG, uitlegformaat} from './formaten.ts';
import {DOOR} from './opening.ts';

/**
 * Wat alleen een explainer van The World Explained vastlegt: de centrale vraag, het antwoord waar de film naartoe werkt en waar elke
 * belangrijke bewering op rust. Al het andere, van kaart tot geluid, staat in dezelfde velden als bij het nieuws. Zie docs/explainer.md.
 */
/** Redactionele opbouw, geen techniek. Ze mogen gecombineerd worden. De uitleg staat in docs/explainer-editorial.md. */
export const STRUCTUREN = ['waarom', 'werking', 'geschiedenis', 'plek', 'gevolg'] as const;
/** Hoe hard een bewering is. Wat niet bevestigd is, krijgt in de stem en in beeld de naam van wie het zegt. */
export const HARDHEID = ['bevestigd', 'officieel', 'partij', 'deskundigen', 'schatting', 'omstreden'] as const;

const moment = z.string().min(1);
export const uitlegSchema = z.object({
  vraag: z.string().min(10).max(70).regex(/\?$/, 'De centrale vraag eindigt op een vraagteken').describe('de centrale vraag. De stem begint ermee en ze staat in beeld'),
  regels: z.array(z.string().min(1).max(20)).min(1).max(3).optional().describe('de vraag verdeeld over hooguit drie regels in beeld. Zonder waarde breekt ze vanzelf op ongeveer gelijke lengte'),
  antwoord: z.string().min(40).describe('het beoogde antwoord, opgeschreven vóór het script'),
  antwoordBij: moment.describe('het woord in het laatste hoofdstuk waarop de stem de vraag beantwoordt'),
  structuur: z.array(z.enum(STRUCTUREN)).min(1).max(3).describe('de gekozen opbouw, de belangrijkste eerst'),
  aard: z.enum(AARD).describe('gebeurtenis: iets dat gebeurde en gefilmd is. ontwikkeling: een conflict, plek of geschiedenis. proces: hoe iets werkt'),
  omvang: z.enum(OMVANG).describe('hoe ingewikkeld het onderwerp is. Bepaalt de gewone lengte, zie config/explainer.json'),
  voorkennis: z.string().min(20).describe('wat de kijker waarschijnlijk niet weet en dus eerst moet horen'),
  deelvragen: z.array(z.object({vraag: z.string().min(8), hoofdstuk: z.string().describe('id van het hoofdstuk dat haar beantwoordt')}).strict()).min(3).max(5),
  onzeker: z.array(z.string().min(15)).min(1).describe('wat de bronnen niet kunnen bevestigen, en hoe de film daarmee omgaat'),
  navertellen: z.string().min(20).describe('wat de kijker na één keer kijken zelf kan navertellen'),
  invalshoek: z.string().optional().describe('alleen wat de gebruiker zelf vroeg: extra context, vragen, doelgroep of invalshoek'),
  beweringen: z.array(z.object({
    bewering: z.string().min(15), hardheid: z.enum(HARDHEID), hoofdstuk: z.string(), bronnen: z.array(z.url()).min(1).describe('links die ook bij de bronnen van een hoofdstuk staan'),
    opmerking: z.string().optional().describe('bijvoorbeeld wie iets tegenspreekt, of waarom twee berichten samen maar één bron zijn'),
  }).strict()).min(4).describe('elke bewering waar het antwoord op steunt, met haar onderbouwing'),
  slotkaart: z.object({bij: moment, tot: moment.optional(), regels: z.array(z.object({tekst: z.string().min(2).max(26), bij: moment}).strict()).min(1).max(3)}).strict().optional()
    .describe('het antwoord in beeld: de vraag keert terug en het antwoord bouwt zich er regel voor regel onder op'),
}).strict();
export type Uitleg = z.infer<typeof uitlegSchema>;

const kaal = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** De vraag over hooguit drie regels, zo gelijk mogelijk verdeeld. */
export const vraagregels = (u: Pick<Uitleg, 'vraag' | 'regels'>): string[] => {
  if (u.regels) return u.regels;
  const w = u.vraag.split(/\s+/);
  const aantal = u.vraag.length <= 20 ? 1 : u.vraag.length <= 36 ? 2 : 3;
  let beste: {rij: string[]; maat: number} = {rij: [u.vraag], maat: Infinity};
  const probeer = (rij: string[], rest: string[]) => {
    if (rij.length === aantal - 1) { const klaar = [...rij, rest.join(' ')]; const maat = Math.max(...klaar.map((r) => r.length)); if (maat < beste.maat) beste = {rij: klaar, maat}; return; }
    for (let i = 1; i <= rest.length - (aantal - rij.length - 1); i++) probeer([...rij, rest.slice(0, i).join(' ')], rest.slice(i));
  };
  if (w.length >= aantal) probeer([], w);
  return beste.rij;
};

type Film = {formaat?: number; uitleg?: Uitleg; scenes: {id: string; zinnen: {tekst: string}[]; bronnen: {url: string; uitgever: string; soort: string}[]; wissel?: {soort?: string}}[]};
/** Wat het schema van één explainer vraagt boven op de gewone regels voor beeld, kaart en bronnen. */
export const keurUitleg = (a: Film): string[] => {
  const [u, f] = [a.uitleg, uitlegformaat(a.formaat)];
  if (!f) return [`Formaat ${a.formaat} staat niet in config/explainer.json.`];
  if (!u) return ['Een explainer heeft "uitleg" nodig, met de centrale vraag, het beoogde antwoord en de beweringen. Begin met node scripts/explainer.ts.'];
  const uit: string[] = [];
  const {min, max} = f.hoofdstukken;
  if (a.scenes.length < min || a.scenes.length > max) uit.push(`Een explainer heeft ${min} tot ${max} hoofdstukken, geen ${a.scenes.length}.`);
  if (kaal(a.scenes[0]?.zinnen[0]?.tekst ?? '') !== kaal(u.vraag)) uit.push(`De stem begint met de centrale vraag. De eerste zin is nu "${a.scenes[0]?.zinnen[0]?.tekst ?? ''}".`);
  if (u.regels && kaal(u.regels.join(' ')) !== kaal(u.vraag)) uit.push('"regels" bevat niet precies de woorden van de centrale vraag.');
  const slot = ` ${kaal((a.scenes.at(-1)?.zinnen ?? []).map((z) => z.tekst).join(' '))} `;
  if (!slot.includes(` ${kaal(u.antwoordBij)} `)) uit.push(`Het antwoord valt in het laatste hoofdstuk. "${u.antwoordBij}" komt daar niet voor.`);
  const ids = new Set(a.scenes.map((s) => s.id));
  for (const d of u.deelvragen) if (!ids.has(d.hoofdstuk)) uit.push(`Deelvraag "${d.vraag}" verwijst naar hoofdstuk "${d.hoofdstuk}", dat niet bestaat.`);
  const bronnen = new Map(a.scenes.flatMap((s) => s.bronnen.map((b) => [b.url, b] as const)));
  for (const b of u.beweringen) {
    if (!ids.has(b.hoofdstuk)) uit.push(`Bewering "${b.bewering}" verwijst naar hoofdstuk "${b.hoofdstuk}", dat niet bestaat.`);
    const rij = b.bronnen.map((url) => bronnen.get(url));
    if (rij.some((x) => !x)) uit.push(`Bewering "${b.bewering}" noemt een link die bij geen enkel hoofdstuk als bron staat.`);
    // Twee uitgevers of één oorspronkelijke bron. Wie iets zelf verklaart, is daarmee nog niet bevestigd.
    else if (b.hardheid === 'bevestigd' && new Set(rij.map((x) => x!.uitgever)).size < 2 && !rij.some((x) => x!.soort === 'primair')) uit.push(`Bewering "${b.bewering}" staat als bevestigd, maar heeft één bron die niet de oorspronkelijke is. Zoek een tweede of kies een andere hardheid.`);
  }
  const vluchten = a.scenes.slice(1).filter((s) => s.wissel?.soort && s.wissel.soort !== DOOR).length;
  if (vluchten > 1) uit.push(`Er zitten ${vluchten} nieuwsvluchten tussen de hoofdstukken. Een explainer is één verhaal: kies "${DOOR}" en laat de camera gewoon verder bewegen. Hooguit één keer mag een echte sprong.`);
  return uit;
};

/** De beweringen met hun onderbouwing als tabel, voor de bronnenlijst en de redactie. */
export const beweringentabel = (a: Film): string[] => {
  if (!a.uitleg) return [];
  const bronnen = new Map(a.scenes.flatMap((s) => s.bronnen.map((b) => [b.url, b] as const)));
  return ['| Bewering | Hardheid | Onderbouwing |', '| --- | --- | --- |', ...a.uitleg.beweringen.map((b) => `| ${b.bewering} | ${b.hardheid} | ${b.bronnen.map((u) => `[${bronnen.get(u)?.uitgever ?? 'bron'}](${u})`).join(', ')}${b.opmerking ? `. ${b.opmerking}` : ''} |`)];
};
