import {existsSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {BRANDING} from '../src/branding.ts';
import {CAMERAVERSIE} from '../src/camera/soorten.ts';
import {UITLEG, type Formaat} from '../src/format.ts';
import {AARD, OMVANG, uitlegformaat, type Aard, type Omvang} from '../src/formaten.ts';
import {legFormatVast, type Productie} from '../src/formatkeuze.ts';
import {DOOR, UITLEGOPENINGEN} from '../src/opening.ts';
import {kiesStem, STEMMEN, type Stemkeuze} from '../src/stemmen.ts';

/**
 * Begint een explainer van The World Explained. Namen, zinnen en tijden komen uit config/explainer.json. Claude leest de vraag van de
 * gebruiker en vult dit in, de gebruiker hoeft er niets van te weten. De werkwijze staat in .claude/skills/nieuwe-explainer.
 *
 *   node scripts/explainer.ts taiwan --vraag "Why does China want Taiwan?" --opdracht "Maak een explainer over ..."
 *   --duur 75         alleen als de gebruiker zelf een lengte noemt
 *   --stem vrouw      alleen als de gebruiker om een vrouwenstem vraagt
 *   --wens "..."      extra context, deelvragen, doelgroep of invalshoek van de gebruiker
 *   --bron <url>      aangeleverd artikel, mag vaker
 *   --keuze "..."     alleen als de gebruiker het format zelf noemde na een vraag, met wat hij zei
 *   --aard, --omvang  hoe het onderwerp in elkaar zit, zie docs/explainer.md
 */
export type Wens = {vraag: string; opdracht: string; duur?: number; stem?: Stemkeuze; wens?: string; bronnen?: string[]; aard?: Aard; omvang?: Omvang; opening?: string};

/** Zonder keuze volgt de omvang uit de lengte die de gebruiker noemde. */
const omvangVan = (w: Wens): Omvang => w.omvang ?? (w.duur ? (OMVANG.find((o) => w.duur! <= uitlegformaat(UITLEG.versie)!.omvang[o][1]) ?? 'complex') : 'gemiddeld');
const HOOFDSTUKKEN: Record<Omvang, number> = {eenvoudig: 4, gemiddeld: 5, complex: 6};

export const raamwerkUitleg = (datum: string, w: Wens, f: Formaat = UITLEG, productie: Productie = legFormatVast('explainer', w.opdracht)) => {
  const stem = w.stem ?? kiesStem();
  const omvang = omvangVan(w);
  const aantal = HOOFDSTUKKEN[omvang];
  const u = f as unknown as {opening: string; onderregel: string};
  return {
    soort: 'nieuws', productie, werkwijze: 3, formaat: f.versie, theme: 'NOS', regie: true, taal: 'en', titel: w.vraag, datum,
    stem: {...STEMMEN[stem].instelling},
    selectie: {soort: 'onderwerp', peildatum: datum, opdracht: w.opdracht, bereik: 'uitleg', ...(w.duur ? {duur: w.duur} : {})},
    uitleg: {
      vraag: w.vraag, antwoord: '', antwoordBij: '', structuur: [], aard: w.aard ?? 'ontwikkeling', omvang, voorkennis: '',
      deelvragen: [], onzeker: [], navertellen: '', ...(w.wens ? {invalshoek: w.wens} : {}), beweringen: [],
      slotkaart: {bij: '', regels: []},
    },
    cameravoering: {versie: CAMERAVERSIE},
    aanloop: f.titel.gewoon, uitloop: f.outro.uitloop, audiobranding: BRANDING.actief,
    intro: {naam: f.serie.join('\n'), regel: u.onderregel, zegt: f.zegt, opening: w.opening ?? u.opening, van: f.stand.van, camera: f.stand.intro},
    outro: {regel: f.bronregel, knopBij: 'Follow', camera: f.stand.outro},
    volg: {bij: f.slotzin.split(' ').slice(0, 3).join(' ').replace(/[^\p{L}\p{N}]+$/u, ''), eerder: f.outro.eerder},
    scenes: Array.from({length: aantal}, (_, i) => ({
      id: `hoofdstuk-${i + 1}`, kop: '', kernclaim: '',
      // Koos Claude het onderwerp zelf, bijvoorbeeld uit het nieuws van de week, zet dit dan op "claude".
      keuze: {door: 'gebruiker', aangeleverd: w.bronnen?.length ? w.bronnen : [w.opdracht], ...(w.wens ? {wens: w.wens} : {})},
      budget: {seconden: 0, waarom: ''}, wissel: {plek: '', kop: '', ...(i ? {soort: DOOR} : {})}, bronnen: [],
      zinnen: [...(i ? [] : [{tekst: w.vraag, pauze: 0.35}]), ...(i === aantal - 1 ? [{tekst: f.slotzin, pauze: 0.3}, {tekst: f.volgzin}] : [])],
      regieplan: [], camera: [], visuals: [],
    })),
  };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {values: v, positionals} = parseArgs({allowPositionals: true, options: {vraag: {type: 'string'}, opdracht: {type: 'string'}, duur: {type: 'string'}, stem: {type: 'string'}, wens: {type: 'string'}, bron: {type: 'string', multiple: true}, aard: {type: 'string'}, omvang: {type: 'string'}, opening: {type: 'string'}, datum: {type: 'string'}, keuze: {type: 'string'}}});
  const [kort] = positionals;
  if (!kort || !/^[a-z0-9-]+$/.test(kort)) throw new Error('Geef een korte naam voor het onderwerp in kleine letters, bijvoorbeeld taiwan.');
  if (!v.vraag?.endsWith('?')) throw new Error('Geef met --vraag de centrale vraag in het Engels, met een vraagteken.');
  if (!v.opdracht) throw new Error('Geef met --opdracht de letterlijke vraag van de gebruiker.');
  // Hier valt de keuze voor het format, vóór er iets wordt geschreven.
  const productie = legFormatVast('explainer', v.opdracht, v.keuze);
  const duur = v.duur ? Number(v.duur) : undefined;
  if (duur !== undefined && !(duur >= 30 && duur <= 300)) throw new Error('Een lengte is een getal van 30 tot 300 seconden.');
  const keus = <T extends string>(naam: string, w: string | undefined, rij: readonly T[]): T | undefined => { if (w && !rij.includes(w as T)) throw new Error(`Kies voor --${naam} uit ${rij.join(', ')}.`); return w as T | undefined; };
  const datum = v.datum ?? new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Amsterdam'}).format(new Date());
  const vrij = (n: number): string => { const x = `${datum}-explainer-${kort}${n > 1 ? `-v${n}` : ''}`; return existsSync(`afleveringen/${x}.json`) ? vrij(n + 1) : x; };
  const naam = vrij(1);
  const a = raamwerkUitleg(datum, {vraag: v.vraag, opdracht: v.opdracht, duur, stem: v.stem ? kiesStem(v.stem) : undefined, wens: v.wens, bronnen: v.bron, aard: keus('aard', v.aard, AARD), omvang: keus('omvang', v.omvang, OMVANG), opening: keus('opening', v.opening, UITLEGOPENINGEN)}, UITLEG, productie);
  writeFileSync(`afleveringen/${naam}.json`, `${JSON.stringify(a, null, 2)}\n`);
  const f = uitlegformaat(UITLEG.versie)!;
  console.log(`Format: explainer, ${productie.waarom}.`);
  console.log(`afleveringen/${naam}.json staat klaar: ${UITLEG.serie.join(' ')}, "${v.vraag}", ${a.scenes.length} hoofdstukken als begin. ${f.hoofdstukken.min} tot ${f.hoofdstukken.max} mag.`);
  console.log(duur ? `De gebruiker vroeg om ongeveer ${duur} seconden.` : `Omvang ${a.uitleg.omvang}: ${f.omvang[a.uitleg.omvang].join(' tot ')} seconden is gewoon. Pas "omvang" aan als het onderzoek iets anders laat zien.`);
  console.log(`Stem ${STEMMEN[v.stem ? kiesStem(v.stem) : kiesStem()].naam}. Opening ${a.intro.opening}.`);
  console.log('Begin met het onderzoek. Vul daarna "uitleg" in, met het beoogde antwoord, vóór de eerste zin. De werkwijze staat in docs/explainer.md.');
}
