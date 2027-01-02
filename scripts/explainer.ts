import {existsSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import config from '../config/explainer.json' with {type: 'json'};
import {BRANDING} from '../src/branding.ts';
import {CAMERAVERSIE} from '../src/camera/soorten.ts';
import {UITLEG, type Formaat} from '../src/format.ts';
import {AARD, OMVANG, uitlegformaat, type Aard, type Omvang} from '../src/formaten.ts';
import {legFormatVast, type Productie} from '../src/formatkeuze.ts';
import {DOOR, UITLEGOPENINGEN} from '../src/opening.ts';
import {kiesStem, STEMMEN, type Stemkeuze} from '../src/stemmen.ts';

/**
 * Begint een film van The World Explained in de vaste stijl B3. Namen, zinnen en tijden komen uit config/explainer.json. Claude leest de
 * vraag van de gebruiker en vult dit in, de gebruiker hoeft er niets van te weten. De werkwijze staat in .claude/skills/nieuwe-explainer.
 *
 *   node scripts/explainer.ts taiwan --vraag "Why does China want Taiwan?" --opdracht "Maak een explainer over ..."
 *   --duur 75         alleen als de gebruiker zelf een lengte noemt
 *   --stem vrouw      alleen als de gebruiker om een vrouwenstem vraagt
 *   --wens "..."      extra context, deelvragen, doelgroep of invalshoek van de gebruiker
 *   --bron <url>      aangeleverd artikel, mag vaker
 *   --keuze "..."     alleen als de gebruiker het format zelf noemde na een vraag, met wat hij zei
 *   --aard            gebeurtenis, ontwikkeling of proces, zie docs/explainer-regie.md
 *   --bouw aflevering de eerste bouwwijze, versie 101, op de platte kaart van het nieuws. Alleen om een oude explainer na te maken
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

/** Waar alles van een film staat. */
export const filmpaden = (naam: string) => ({film: `src/atelier/inhoud/film-${naam}.json`, stem: `src/atelier/inhoud/stem-${naam}.json`, plan: `src/atelier/films/${naam}-plan.ts`, scene: `src/atelier/films/${naam}.tsx`, redactie: `redactie/explainer-${naam}.md`});
export const REGISTER = 'src/atelier/films/register.ts';
/** Zet een film in het register. Dat doet scripts/film.ts zodra de tijden er zijn, want een half begin in het register breekt de render van elke andere film. */
export const inRegister = (r: string, naam: string): string => {
  if (r.includes(`'explainer-${naam}'`)) return r; const Naam = naam.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join('');
  return `import {DUUR as duur${Naam}} from './${naam}-plan.ts';\nimport {${Naam}} from './${naam}.tsx';\n${r.replace(/\n\];/, `\n  {id: 'explainer-${naam}', component: ${Naam}, duur: duur${Naam}},\n];`)}`;
};
const F = config.film;
/** Het begin van een film: alleen de vraag en de outro, maar wel met alles erop en eraan. Met een antwoord en één keer scripts/film.ts rendert dit, en daarna groeit het per hoofdstuk. */
export const raamwerkFilm = (naam: string, w: Wens, productie: Productie): Record<string, string> => {
  const p = filmpaden(naam); const Naam = naam.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join(''); const u = UITLEG as unknown as {slotzin: string};
  const woorden = w.vraag.split(' '); const per = Math.ceil(woorden.length / 3); const regels = [0, 1, 2].map((i) => woorden.slice(i * per, (i + 1) * per).join(' ')).filter(Boolean);
  const rij = (x: unknown[]) => `[\n${x.map((y) => `  ${JSON.stringify(y)}`).join(',\n')}\n ]`;
  const film = {naam, productie: {...productie, opdracht: w.opdracht}, ...(w.wens ? {invalshoek: w.wens} : {}), ...(w.bronnen?.length ? {aangeleverd: w.bronnen} : {}), aard: w.aard ?? 'ontwikkeling', lengte: w.duur ?? F.duur.kort, vraag: w.vraag, antwoord: '', stem: {bestand: `stem-${naam}`},
    verloop: [{zin: 0, id: 'vraag', na: 0.12}, {zin: 1, id: 'slot', na: 1}], citaten: {}, momenten: {bol: 'slot-0.75', merk: 'slot-0.35', volgknop: 'slot+1.1', gevolgd: 'slot+2'}, nadruk: [], beelden: [], orbit: 0, orbitUit: '@gevolgd-2.87', effecten: [],
    hoofdstukken: [{id: 'haak', naam: 'The question', op: 0, budget: 8, begrijpt: ''}, {id: 'merk', naam: 'Outro', op: '@bol', budget: F.outro, begrijpt: 'Van wie deze film is'}],
    onthullingen: [{op: 0, wat: 'De vraag', groot: true, soort: 'kaart'}, {op: '@bol', wat: 'De wereldbol en de serietitel', groot: true, soort: 'kaart'}], rust: [], einde: '@gevolgd+1.7'};
  return {
    [p.film]: `{\n${Object.entries(film).map(([k, v]) => ` ${JSON.stringify(k)}: ${Array.isArray(v) && v.length ? rij(v) : JSON.stringify(v)}`).join(',\n')}\n}\n`,
    [p.stem]: `{"soort": "proef", "taal": "en", "stem": ${JSON.stringify(F.stem[w.stem ?? kiesStem()])}, "uitspraak": {}, "aanloop": 0.2, "uitloop": 0.3,\n "scenes": [{"id": "film", "zinnen": ${rij([{tekst: w.vraag, pauze: 0.3}, {tekst: u.slotzin, pauze: 0.3}])}}]}\n`,
    [p.plan]: `import type {AardeRegie} from '../b3/aarde.ts';
import tijden from '../inhoud/${naam}-tijden.json' with {type: 'json'};
import {boven} from '../wereldbol.ts';

/** De 3D-regie. Alle tijden komen uit de stem, zie \`momenten\` in inhoud/film-${naam}.json. */
export const T = tijden.momenten; export const DUUR = tijden.duur;
export const BEGIN: AardeRegie = {land: '', plaat: [], vakken: [], schuif: [[0, 300]], camera: [boven(0, [0, 15], 46, 32), boven(T.bol, [20, 15], 44, 32)]};
export const MERK: AardeRegie = {land: '', plaat: [], vakken: [], schuif: [[0, 300]], camera: [boven(T.bol, [20, 15], 30, 32), boven(T.bol + 1.1, [26, 15], 45, 32), boven(DUUR, [30, 15], 46, 32, 0, 0, true)]};
`,
    [p.scene]: `import {AbsoluteFill} from 'remotion';
import type {Tijdlijn} from '../../aflevering.ts';
import {Ondertitels} from '../../themas/nos/Lagen.tsx';
import {aarde} from '../b3/aarde.ts';
import {Afsluiting, Scene} from '../b3/film.tsx';
import {B3} from '../b3/licht.ts';
import {Vraagkop} from '../b3/tekst.tsx';
import montage from '../inhoud/${naam}-tijden.json' with {type: 'json'};
import opname from '../inhoud/stem-${naam}-tijdlijn.json' with {type: 'json'};
import {ondertiteling, type Montage} from '../plan.ts';
import {Beeldvullend} from '../tekst.tsx';
import {BEGIN, MERK, T} from './${naam}-plan.ts';

/** ${w.vraag} Inhoud en ankers: inhoud/film-${naam}.json. Kies per gedachte een vorm uit docs/explainer-technieken.md. */
const M = montage as unknown as Montage; const O = ondertiteling(M, opname as unknown as Tijdlijn);
const B = {begin: aarde(BEGIN), merk: aarde(MERK)};

export const ${Naam}: React.FC = () => (
  <AbsoluteFill style={{background: B3.studio}}>
    <Scene bouw={B.begin} van={0} tot={T.bol} /><Scene bouw={B.merk} van={T.bol} tot={99999} />
    {M.beelden.map((k) => <Beeldvullend key={k.id} clip={k} />)}
    <Vraagkop regels={${JSON.stringify(regels)}} op={-1} tot={T.bol} maat={${Math.max(...regels.map((x) => x.length)) > 11 ? 118 : 158}} />
    <Afsluiting merk={T.merk} volgknop={T.volgknop} />
    <Ondertitels blokken={O.blokken} accent={O.accent} van={0} tot={Math.round(T.volgknop * 30)} />
  </AbsoluteFill>
);
`,
    [p.redactie]: `# ${w.vraag}

Format: explainer, want ${productie.waarom}. Opdracht: "${w.opdracht}"${w.wens ? `\nExtra wens van de gebruiker: ${w.wens}` : ''}${w.bronnen?.length ? `\nAangeleverd: ${w.bronnen.join(', ')}` : ''}

Peildatum van de feiten: nog in te vullen.

## Antwoord in twee zinnen

## De tien vragen vooraf

Zie docs/explainer-editorial.md.

## Beweringen

| Bewering | Hardheid | Bron | Datum |
| --- | --- | --- | --- |

## Storyboard

| Tijd | Stem | Wat de kijker ziet | Wat hij daardoor begrijpt |
| --- | --- | --- | --- |

## Beeld en geluid

## Vier toetsen

## Oordeel
`,
  };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {values: v, positionals} = parseArgs({allowPositionals: true, options: {vraag: {type: 'string'}, opdracht: {type: 'string'}, duur: {type: 'string'}, stem: {type: 'string'}, wens: {type: 'string'}, bron: {type: 'string', multiple: true}, aard: {type: 'string'}, omvang: {type: 'string'}, opening: {type: 'string'}, datum: {type: 'string'}, keuze: {type: 'string'}, bouw: {type: 'string', default: 'film'}}});
  const [kort] = positionals;
  if (!kort || !/^[a-z0-9-]+$/.test(kort)) throw new Error('Geef een korte naam voor het onderwerp in kleine letters, bijvoorbeeld taiwan.');
  if (!v.vraag?.endsWith('?')) throw new Error('Geef met --vraag de centrale vraag in het Engels, met een vraagteken.');
  if (!v.opdracht) throw new Error('Geef met --opdracht de letterlijke vraag van de gebruiker.');
  // Hier valt de keuze voor het format, vóór er iets wordt geschreven.
  const productie = legFormatVast('explainer', v.opdracht, v.keuze);
  const duur = v.duur ? Number(v.duur) : undefined;
  if (duur !== undefined && !(duur >= 30 && duur <= 300)) throw new Error('Een lengte is een getal van 30 tot 300 seconden.');
  const keus = <T extends string>(naam: string, w: string | undefined, rij: readonly T[]): T | undefined => { if (w && !rij.includes(w as T)) throw new Error(`Kies voor --${naam} uit ${rij.join(', ')}.`); return w as T | undefined; };
  if (v.bouw === 'film') {
    const bestaat = Object.values(filmpaden(kort)).filter((x) => existsSync(x)); if (bestaat.length) throw new Error(`${bestaat.join(', ')} bestaat al. Kies een andere naam, een film wordt nooit overschreven.`);
    const stem = v.stem ? kiesStem(v.stem) : kiesStem();
    for (const [pad, tekst] of Object.entries(raamwerkFilm(kort, {vraag: v.vraag, opdracht: v.opdracht, duur, stem, wens: v.wens, bronnen: v.bron, aard: keus('aard', v.aard, AARD)}, productie))) { writeFileSync(pad, tekst); console.log(`  ${pad}`); }
    console.log(`Format: explainer, ${productie.waarom}.\n${UITLEG.serie.join(' ')}, "${v.vraag}", stijl ${F.stijl}, stem ${STEMMEN[stem].naam}, ${duur ? `ongeveer ${duur} seconden op verzoek` : `${F.duur.min} tot ${F.duur.max} seconden`}.`);
    console.log(`Begin met het onderzoek in ${filmpaden(kort).redactie}. De volgorde staat in .claude/skills/nieuwe-explainer.`);
    console.log(`Vul daarna "antwoord" in en draai node scripts/film.ts ${kort}. Vanaf dan bestaat de film en kun je renderen.`);
    process.exit(0);
  }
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
