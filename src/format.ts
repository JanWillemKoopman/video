import tabel from '../config/format.json' with {type: 'json'};
import type {Aflevering, Tijdlijn} from './aflevering.ts';
import {BRANDING} from './branding.ts';
import {isUitleg, NIEUWSTE_UITLEG, RIJEN, uitlegformaat, type Omvang} from './formaten.ts';
import {filmdelen} from './wissel.ts';

/**
 * Het vaste format van The World This Week, uit config/format.json. scripts/formaat.py leest hetzelfde bestand voor de stem.
 * Een aflevering noemt in `formaat` met welke versie ze is gemaakt. Zo verandert een nieuwe naam of duur nooit een oude film.
 */
type Rij = (typeof tabel.wereld)[number];
/** `direct` is de stilte vóór de stem bij de directe opening. Staat het er, dan is dat de standaardopening van die versie. */
export type Formaat = Omit<Rij, 'direct' | 'audiobranding'> & {/** Wat iemand zegt staat op een uitspraakkaart, zie src/uitspraken.ts. */ uitspraakkaart?: boolean; /** De ondertitel houdt getallen en namen bij elkaar, zie src/woordgroepen.ts. */ woordgroepen?: boolean; direct?: {min: number; max: number; gewoon: number}; /** Dan hoort de audio-identiteit uit config/audio-branding.json erbij. */ audiobranding?: boolean};
/** Zoveel frames na het woord Follow wordt de knop ingedrukt en staat er Following. scripts/branding.py rekent met hetzelfde getal. */
export const DRUK = tabel.volgknop.drukFrames;
export const HUIDIG: Formaat = tabel.wereld.at(-1)!;
/** Het format voor een nieuwe explainer, uit config/explainer.json. HUIDIG blijft altijd het nieuwsformat. */
export const UITLEG: Formaat = NIEUWSTE_UITLEG;
export const formaatVan = (versie: number | undefined): Formaat | undefined => (versie === undefined ? undefined : RIJEN.find((f) => f.versie === versie));

/** Wat de duur van de film vraagt. Vanaf versie 5 heeft het format `ruim` en stopt de lengte nooit de render, want het verhaal gaat voor. */
export const keurDuur = (a: {formaat?: number; uitleg?: {omvang?: Omvang}; selectie?: {bereik?: string; duur?: number; duurReden?: string}}, duur: number): string[] => {
  const d = formaatVan(a.formaat)?.duur as {min: number; max: number; ruim?: number; uiterst?: number} | undefined;
  const reden = a.selectie?.duurReden;
  if (isUitleg(a)) return keurUitlegduur(a, duur);
  if (!d?.ruim || a.selectie?.duur || duur <= d.max) return [];
  const lang = `De film duurt ${duur.toFixed(1)} s`;
  const nu = reden ? `De reden in "duurReden" is nu: ${reden}` : 'Zet in "selectie" bij "duurReden" waarom de extra tijd nodig is.';
  if (d.uiterst && duur > d.uiterst) return [`WAARSCHUWING ${lang}, langer dan ${d.uiterst} s. Beoordeel de tekst opnieuw en redigeer hem eerst, ook als er al een reden staat. ${nu}`];
  if (duur > d.ruim) return [`WAARSCHUWING ${lang}, langer dan ${d.ruim} s. Beoordeel de tekst opnieuw. Schrap herhaling en bijzaken en houd landen, partijen en voorbehoud. ${nu}`];
  return [reden ? `De film is bewust langer dan ${d.max} s. ${reden}` : `LET OP ${lang}. Boven ${d.max} s hoort een inhoudelijke reden in "selectie" bij "duurReden".`];
};

/** Een explainer volgt het onderwerp: eerst de lengte die de gebruiker noemde, anders de band van `omvang` in config/explainer.json. Ook hier stopt niets de render. */
const keurUitlegduur = (a: {formaat?: number; uitleg?: {omvang?: Omvang}; selectie?: {duur?: number; duurReden?: string}}, duur: number): string[] => {
  const f = uitlegformaat(a.formaat)!;
  const grens = (formaatVan(a.formaat)!.duur as {max: number}).max;
  const reden = a.selectie?.duurReden;
  const nu = reden ? `De reden in "duurReden" is nu: ${reden}` : 'Zet in "selectie" bij "duurReden" waarom dat nodig is.';
  const lang = `De explainer duurt ${duur.toFixed(1)} s`;
  const wens = a.selectie?.duur;
  if (wens) return Math.abs(duur - wens) <= wens * f.wens ? [] : [`LET OP ${lang}. De gebruiker vroeg om ongeveer ${wens} s. ${duur > wens ? 'Schrap een deelvraag voordat je zinnen inkort.' : 'Korter mag alleen als het antwoord compleet is.'}`];
  if (duur > grens) return [`WAARSCHUWING ${lang}, langer dan ${grens} s. Redigeer de inhoud opnieuw: welke deelvraag kan weg? ${nu}`];
  const band = f.omvang[a.uitleg?.omvang ?? 'gemiddeld'];
  if (duur > band[1] + 1) return [reden ? `De explainer is bewust langer dan ${band[1]} s. ${reden}` : `LET OP ${lang}. Voor een onderwerp van deze omvang is ${band.join(' tot ')} s gewoon. Is het onderwerp echt zo ingewikkeld, pas dan "omvang" aan. Anders schrap je.`];
  return duur < band[0] - 1 ? [`LET OP ${lang}, korter dan de gewone ${band.join(' tot ')} s. Dat is goed als het antwoord compleet is.`] : [];
};

type Vaste = {formaat?: number; audiobranding?: string; aanloop?: number; stem?: Record<string, unknown>; intro?: {naam: string; zegt?: string; opening?: string; direct?: number}; outro?: {regel?: string}; volg?: {bij: string}; scenes: {zinnen: {tekst: string}[]}[]};
/** Wat in elke aflevering van dit format hetzelfde moet zijn. Het schema stopt hierop. */
export const keurFormaat = (a: Vaste): string[] => {
  if (a.formaat === undefined) return [];
  const f = formaatVan(a.formaat);
  if (!f) return [`Formaat ${a.formaat} staat niet in config/format.json of config/explainer.json.`];
  const uit: string[] = [];
  if (a.intro?.naam !== f.serie.join('\n') || a.intro.zegt !== f.zegt) uit.push(`De serienaam in "intro" is niet die van config/format.json: "${f.serie.join(' ')}".`);
  const slot = (a.scenes.at(-1)?.zinnen ?? []).slice(-2).map((z) => z.tekst);
  if (slot[0] !== f.slotzin || slot[1] !== f.volgzin) uit.push(`De laatste twee zinnen zijn altijd "${f.slotzin}" en "${f.volgzin}".`);
  if (a.outro?.regel && a.outro.regel !== f.bronregel) uit.push(`De regel in "outro" is "${f.bronregel}", of ontbreekt als er geen bronnen in de beschrijving komen.`);
  if ((a.aanloop ?? 0) < f.titel.min || a.aanloop! > f.titel.max) uit.push(`De serietitel duurt ${f.titel.min} tot ${f.titel.max} seconden. Zet "aanloop" daarop.`);
  const keus = (f as {openingen?: object}).openingen;
  if (keus && (!a.intro?.opening || a.intro.direct)) uit.push(`Vanaf versie 3 van het format opent de film met de wereldbol. Zet in "intro" een "opening": ${Object.keys(keus).join(', ')}, zonder "direct".`);
  if (keus && a.intro?.opening && !(a.intro.opening in keus)) uit.push(`Formaat ${a.formaat} kent geen opening "${a.intro.opening}". Kies ${Object.keys(keus).join(', ')}.`);
  if (!keus && a.intro?.opening) uit.push('"opening" in "intro" bestaat vanaf versie 3 van het format.');
  // Zonder `stem` zou de oude stem van vóór versie 2 spreken.
  if (f.direct && !a.stem) uit.push('Een nieuwe aflevering noemt haar stem in "stem". Draai node scripts/stem.ts <naam>, dan komt de standaard uit config/stemmen.json erin.');
  if (f.audiobranding && !a.audiobranding) uit.push(`Vanaf versie 6 van het format klinkt in intro en outro de audio-identiteit. Zet "audiobranding" op "${BRANDING.actief}", de actieve versie in config/audio-branding.json.`);
  if (a.audiobranding && !f.audiobranding) uit.push(`Formaat ${a.formaat} is van vóór de audio-identiteit. Die aflevering houdt haar eigen geluid, dus haal "audiobranding" weg.`);
  if (a.audiobranding && !(a.audiobranding in BRANDING.versies)) uit.push(`Audio-identiteit "${a.audiobranding}" staat niet in config/audio-branding.json. Kies ${Object.keys(BRANDING.versies).join(', ')}.`);
  return uit;
};

export type Meting = {deel: string; waarde: number; min: number; max: number; goed: boolean};
/** De gemeten tijden naast de richtlijn. Dit zijn richtlijnen. Alleen vóór versie 5 stopt de grootste duur de render, zie formatVan in src/aflevering.ts. Daarna oordeelt keurDuur. */
export const meetFormaat = (a: Aflevering, t: Tijdlijn): Meting[] => {
  const f = formaatVan(a.formaat);
  if (!f || !a.intro || !a.outro) return [];
  const m = (deel: string, waarde: number, {min, max}: {min: number; max: number}): Meting => ({deel, waarde, min, max, goed: waarde >= min - 0.05 && waarde <= max + 0.05});
  const uit = [m('Hele film', t.duur, f.duur)];
  filmdelen(a, t).forEach((d, i) => {
    const s = d.tot - d.van;
    if (d.soort === 'intro') { if (a.intro!.direct || a.intro!.opening) { if (f.direct) uit.push(m('Stilte voor de eerste zin', t.scenes[0].zinnen[0].begin, f.direct)); } else uit.push(m('Serietitel', s, f.titel), m('Begin van het nieuws', t.scenes[0].zinnen[0].begin, f.nieuws)); }
    // De eerste vlucht hoort bij het begin en wordt daar al gemeten.
    else if (d.soort === 'overgang') { if (i > 1) uit.push(m(`Overgang ${d.naam}`, s, f.overgang)); }
    // Vanaf versie 7 meet src/tijdsbudget.ts de berichten, met de vlucht erbij.
    else if (d.soort === 'bericht' && 'ideaal' in f.bericht) return;
    else uit.push(m(d.soort === 'outro' ? 'Outro' : `Bericht ${d.naam}`, s, d.soort === 'outro' ? f.outro : f.bericht));
  });
  return uit;
};
