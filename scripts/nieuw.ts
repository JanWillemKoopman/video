import {existsSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {CAMERAVERSIE} from '../src/camera/soorten.ts';
import {BRANDING} from '../src/branding.ts';
import {HUIDIG, type Formaat} from '../src/format.ts';
import {legFormatVast, type Productie} from '../src/formatkeuze.ts';
import {grenzenVan} from '../src/tijdsbudget.ts';
import {kiesStem, STEMMEN, type Stemkeuze} from '../src/stemmen.ts';

/**
 * Begint een nieuwe internationale weekaflevering in het vaste format. Naam, zinnen, duur en aantal komen uit config/format.json.
 *
 *   node scripts/nieuw.ts               (de week tot en met vandaag, in de tijd van Amsterdam)
 *   node scripts/nieuw.ts 2027-01-06    (de week tot en met die dag)
 *   node scripts/nieuw.ts --stem vrouw  (alleen als de gebruiker om een vrouwenstem vraagt, anders de standaard uit config/stemmen.json)
 *   --opdracht "..."                    (de letterlijke vraag van de gebruiker. Hoort die bij een explainer, dan stopt het script)
 */
const MAAND = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** De periode op de rode strook. Over twee maanden heen met korte maandnamen, anders past ze niet naast de rand. */
export const perioderegel = (van: string, tot: string): string => {
  const [[j1, m1, d1], [j2, m2, d2]] = [van, tot].map((d) => d.split('-').map(Number));
  const kort = (m: number) => MAAND[m - 1].slice(0, 3);
  if (j1 === j2 && m1 === m2) return `${d1}–${d2} ${MAAND[m2 - 1]} ${j2}`;
  return `${d1} ${kort(m1)}${j1 === j2 ? '' : ` ${j1}`} – ${d2} ${kort(m2)} ${j2}`;
};

export const raamwerk = (datum: string, f: Formaat = HUIDIG, stem: Stemkeuze = kiesStem(), opdracht = '', productie: Productie = legFormatVast('news', opdracht)) => {
  const begin = new Date(`${datum}T12:00:00Z`);
  begin.setUTCDate(begin.getUTCDate() - 6);
  const van = begin.toISOString().slice(0, 10);
  return {
    soort: 'nieuws', productie, werkwijze: 3, formaat: f.versie, theme: 'NOS', regie: true, taal: 'en', titel: f.serie.join(' '), datum,
    periode: {van, tot: datum},
    stem: {...STEMMEN[stem].instelling},
    selectie: {soort: 'week', peildatum: datum, opdracht, bereik: 'wereld'},
    // De camera volgt uit de inhoud. scripts/camera.ts rekent hem uit en vult hem in.
    cameravoering: {versie: CAMERAVERSIE},
    aanloop: f.titel.gewoon, uitloop: f.outro.uitloop,
    // De intro en outro van de serie klinken vanzelf. Welke versie, staat in config/audio-branding.json.
    ...(f.audiobranding ? {audiobranding: BRANDING.actief} : {}),
    intro: {naam: f.serie.join('\n'), regel: perioderegel(van, datum), zegt: f.zegt, ...('opening' in f ? {opening: f.opening} : f.direct ? {direct: f.direct.gewoon} : {}), van: f.stand.van, camera: f.stand.intro},
    outro: {regel: f.bronregel, knopBij: 'Follow', camera: f.stand.outro},
    volg: {bij: f.slotzin.split(' ').slice(0, 3).join(' '), eerder: f.outro.eerder},
    scenes: Array.from({length: f.berichten}, (_, i) => ({
      id: `bericht-${i + 1}`, kop: '', kernclaim: '', keuze: {door: 'claude'}, ...(grenzenVan(f.versie) ? {budget: {seconden: 0, waarom: ''}} : {}), wissel: {plek: '', kop: ''}, bronnen: [],
      // De laatste gedachte krijgt een rust voordat de camera naar de outro vertrekt. Zet diezelfde pauze op de laatste nieuwszin.
      zinnen: i === f.berichten - 1 ? [{tekst: f.slotzin, pauze: 0.3}, {tekst: f.volgzin}] : [],
      camera: [], visuals: [],
    })),
  };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {values, positionals} = parseArgs({allowPositionals: true, options: {stem: {type: 'string'}, opdracht: {type: 'string'}, keuze: {type: 'string'}}});
  // Hier valt de keuze voor het format, vóór er iets wordt geschreven.
  const productie = legFormatVast('news', values.opdracht, values.keuze);
  const datum = positionals[0] ?? new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Amsterdam'}).format(new Date());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) throw new Error('Geef de laatste dag van de week als jjjj-mm-dd.');
  const stem = kiesStem(values.stem);
  // Een bestaande aflevering blijft staan. Dezelfde week opnieuw krijgt het volgende nummer.
  const vrij = (n: number): string => { const x = `${datum}-wereldweek${n > 1 ? `-v${n}` : ''}`; return existsSync(`afleveringen/${x}.json`) ? vrij(n + 1) : x; };
  const naam = vrij(1);
  const pad = `afleveringen/${naam}.json`;
  writeFileSync(pad, `${JSON.stringify(raamwerk(datum, HUIDIG, stem, values.opdracht, productie), null, 2)}\n`);
  const f = HUIDIG;
  console.log(`Format: news, ${productie.waarom}.`);
  console.log(`${pad} staat klaar: ${f.serie.join(' ')}, ${f.berichten} berichten, samen het liefst ${[f.duur.doel].flat().join(' tot ')} seconden, stijl NOS.`);
  const g = grenzenVan(f.versie)!;
  console.log(`Geef elk bericht een tijdsbudget in "budget" vóór je schrijft. ${g.eenvoudig} tot ${g.ideaal} seconden is ideaal, korter mag bij eenvoudig nieuws en boven ${g.max} hoort een reden. Draai dan node scripts/tijdsbudget.ts ${naam}. Zie Duur in docs/format.md.`);
  console.log(`Stem ${STEMMEN[stem].naam}${values.stem ? ', op verzoek en alleen voor deze aflevering' : ', de standaard'}. De film opent met de draaiende wereldbol, zonder venster in de eerste twee seconden. De regie staat in docs/visual-direction.md.`);
  console.log(`Vul nu redactie/${naam}-longlist.json en draai node scripts/ranglijst.ts ${naam}. Leg daarna de samenstelling en per bericht één boodschap vast, zie docs/editorial.md. De hele volgorde staat in .claude/skills/nieuwe-aflevering/SKILL.md.`);
}
