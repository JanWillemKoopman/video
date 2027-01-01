import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {beeldgebruik, type Aflevering, type Beeld} from '../src/aflevering.ts';
import {keurRanglijst, ranglijstSchema} from '../src/ranglijst.ts';
import {leesWav, opStem, schrijfWav} from './geluid.ts';

/** Waar een nog niet vrijgegeven beeld staat in de toestemming. Alleen de gebruiker vraagt en krijgt die. */
export type Toestemming = {status: 'nog te vragen' | 'gevraagd' | 'verleend' | 'geweigerd'; datum?: string; door?: string; bewijs?: string; opmerking?: string};
export type Beeldregel = {
  bestand?: string; soort: 'foto' | 'video'; breedte: number; hoogte: number; titel: string; bronpagina: string; bestandsUrl: string;
  maker: string; licentie: string; licentieUrl: string; credit: string; bewerking: string; passage: string; reden: string; sha256?: string;
  datumOpname?: string;
  /** Begin en eind van het gekozen stuk van een clip, of "onbekend". */ fragment?: string;
  /** Vroegst gevonden bron, als de maker onbekend is. */ vroegsteBron?: string;
  /** Uitgeknipt portret of voorwerp, gemaakt met scripts/beeld.py vrijstaand. Hoort bij het bestand met die sha256. */ vrijstaand?: {bestand: string; sha256: string; van: string; /** Plek van het uitknipsel in de hele foto, als delen van breedte en hoogte. */ vak?: [number, number, number, number]};
  /** Lokale kopie voor de conceptmontage. Staat in prive en dus nooit in git. */ concept?: {bestand: string; sha256: string};
  /** Alleen bij een gekozen beeld van een openbare bron, vastgelegd met scripts/beeld.py kandidaat. */
  artikel?: {url: string; titel: string; uitgever: string; gepubliceerd: string};
  /** Het voorkeursbeeld dat bewust plaatsmaakte voor dit beeld. */ vervangt?: {titel?: string; bronpagina?: string; credit?: string; toestemming?: Toestemming};
  /** Wie waarschijnlijk over het beeld gaat, wat de publicatie over gebruik zegt en wat er te horen is. */ rechthebbende?: string; voorwaarden?: string; hoorbaar?: string;
  /** Waar het is opgenomen, en hoe zeker plek, datum en maker zijn. */ locatie?: string; verificatie?: string;
  toont?: string; onderschrift?: string; persbureau?: string; archief?: string; toestemming?: Toestemming;
  /** Map waarin het bestand staat, gevuld bij het lezen. */
  map: string;
};
/** Dezelfde grens als in scripts/beeld.py. NC, ND en onduidelijke licenties vallen af. */
const VRIJ = /^(cc0|cc[ -]by([ -]sa)?([ -]\d(\.\d)?)?([ -][a-z]{2})?$|public domain|pd\b|no restrictions)/i;

/** Een selectie is geen vrijgave. Vrij is alleen een passende licentie of een vastgelegde toestemming. */
export const isVrij = (b: Beeldregel) => (b.toestemming ? b.toestemming.status === 'verleend' : VRIJ.test(b.licentie ?? ''));
const dag = (d?: string) => (d ? new Intl.DateTimeFormat('nl-NL', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(`${d}T00:00:00Z`)) : 'onbekende datum');
export const statusTekst = (b: Beeldregel) => {
  if (!b.toestemming) return isVrij(b) ? `Vrij door licentie ${b.licentie}` : `Niet vrij, licentie ${b.licentie || 'onbekend'}`;
  const t = b.toestemming;
  if (t.status === 'verleend') return `Toestemming verleend door ${t.door} op ${dag(t.datum)}`;
  return {'nog te vragen': 'Toestemming nog te vragen', gevraagd: `Toestemming gevraagd op ${dag(t.datum)}`, geweigerd: `Toestemming geweigerd op ${dag(t.datum)}`}[t.status];
};

/** Een internationale weekaflevering staat of valt met de nieuwskeuze. Zonder ranglijst die klopt met de berichten is er geen film. */
export const keuzefouten = (naam: string, a: {formaat?: number; selectie?: {bereik?: string}; scenes?: {id?: string}[]}): string[] => {
  if (a.selectie?.bereik !== 'wereld') return [];
  const pad = `redactie/${naam}-longlist.json`;
  if (!existsSync(pad)) return [`een internationale weekaflevering vraagt eerst een ranglijst in ${pad}, zie docs/editorial.md`];
  const r = ranglijstSchema.safeParse(JSON.parse(readFileSync(pad, 'utf8')));
  return r.success ? keurRanglijst(r.data, (a.scenes ?? []).map((s) => s.id ?? ''), a.formaat) : r.error.issues.map((i) => `${pad}: ${i.path.join('.')}: ${i.message}`);
};

/** Voorkeursbeelden uit een publicatie die niet meer in beeld komen. Dat mag alleen bewust, dus elke versie meldt het. */
export const verdrongen = (a: Aflevering, lijst: Record<string, Beeldregel>, naam: string): string[] => {
  const vensters = inBeeld(a).flatMap(beeldgebruik);
  return Object.entries(lijst).flatMap(([id, b]) => {
    const eigen = vensters.filter((v) => v.beeld === id);
    if (b.vervangt && eigen.length) return [`${b.vervangt.titel ?? id} is vervangen door ${b.titel}. ${b.reden}`];
    if (!b.toestemming) return [];
    const bewust = eigen.find((v) => v.gebruik === 'alternatief');
    if (bewust) return [`${b.titel} maakt plaats voor het alternatief. ${bewust.gebruikReden}`];
    return !eigen.length && !a.proefscene && b.map.endsWith(`/${naam}`) ? [`${b.titel} is vastgelegd als "${id}", maar geen venster gebruikt het`] : [];
  });
};

export const leesBeelden = (naam: string, basis?: string): Record<string, Beeldregel> => {
  const lees = (n: string): Record<string, Beeldregel> => {
    const pad = `public/beeld/${n}/beeld.json`;
    if (!existsSync(pad)) return {};
    return Object.fromEntries(Object.entries(JSON.parse(readFileSync(pad, 'utf8')) as Record<string, Beeldregel>).map(([id, b]) => [id, {...b, map: `public/beeld/${n}`}]));
  };
  return {...(basis ? lees(basis) : {}), ...lees(naam)};
};

/** De echte geluidsgolf van een clip, in zoveel staven. De hoogste staaf is 1. */
export const golfVan = (wav: string, staven = 34) => {
  const x = leesWav(wav);
  const stuk = Math.max(1, Math.floor(x.length / staven));
  const ruw = Array.from({length: staven}, (_, i) => {
    let som = 0;
    for (let j = i * stuk; j < (i + 1) * stuk && j < x.length; j++) som += x[j] ** 2;
    return Math.sqrt(som / stuk);
  });
  const top = Math.max(...ruw) || 1;
  return {golf: ruw.map((g) => Number((g / top).toFixed(3))), duur: Number((x.length / 48000).toFixed(2))};
};

/** De scènes die echt in de render komen. */
export const inBeeld = (a: Aflevering) => a.scenes.filter((s) => !a.proefscene || s.id === a.proefscene.scene);

/**
 * Controleert elk gekozen beeld en zet het klaar voor de render.
 *
 * Werkwijze 1, voor de eerdere afleveringen: een onbruikbaar beeld valt weg en de video toont het alternatief.
 * Werkwijze 2: het gekozen beeld blijft de voorkeur, wat de licentie ook is. Is er een conceptkopie, dan staat die er met een
 * merk in. Is er geen bestand, dan komt er een proefvenster op dezelfde plek. Het alternatief verschijnt alleen als de aflevering daar zelf voor kiest.
 * Een publicatierender stopt bij elk beeld dat niet vrij, niet aanwezig of na een vervanging niet nagekeken is.
 */
export const bereidBeeldenVoor = (naam: string, aflevering: Aflevering, publicatie = false): Record<string, Beeld> => {
  const lijst = leesBeelden(naam, aflevering.basis);
  const klaar: Record<string, Beeld> = {};
  const bezwaren: string[] = [];
  const doel = `public/werk/${naam}/beeld`;
  const streng = aflevering.werkwijze >= 2;
  rmSync(doel, {recursive: true, force: true});
  const perScene = new Map(aflevering.scenes.map((s) => [s, beeldgebruik(s)]));
  const vensters = [...perScene.values()].flat();
  const zichtbaar = new Set(inBeeld(aflevering).flatMap((s) => perScene.get(s)!));
  for (const id of new Set(vensters.map((v) => v.beeld))) {
    const eigen = vensters.filter((v) => v.beeld === id);
    const telt = eigen.some((v) => zichtbaar.has(v));
    if (eigen.every((v) => v.gebruik === 'alternatief')) {
      console.log(`Beeld "${id}": bewust vervangen door het alternatief. ${eigen[0].gebruikReden ?? ''}`);
      continue;
    }
    const b = lijst[id];
    try {
      if (!b) throw new Error('staat niet in beeld.json');
      // Een concept mag het gekozen beeld zelf tonen, met een merk erin. Een publicatie of een geweigerd beeld nooit.
      const open = !isVrij(b);
      const concept = open && streng && !publicatie && b.toestemming?.status !== 'geweigerd' && b.concept && existsSync(`${b.map}/${b.concept.bestand}`) ? b.concept : undefined;
      if (open && !concept) throw new Error(statusTekst(b));
      const {bestand, sha256} = concept ?? b;
      if (!bestand || !sha256) throw new Error('Vrijgegeven, bestand ontbreekt nog');
      const bron = `${b.map}/${bestand}`;
      if (!existsSync(bron)) throw new Error(bestand.startsWith('prive/') ? 'Vrijgegeven, bestand opnieuw aanleveren' : 'Bestand ontbreekt');
      if (createHash('sha256').update(readFileSync(bron)).digest('hex') !== sha256) throw new Error('de inhoud van het bestand is veranderd');
      mkdirSync(`${doel}/${id}`, {recursive: true});
      const deel = {soort: b.soort, breedte: b.breedte, hoogte: b.hoogte, credit: b.credit, ...(streng ? {versie: sha256.slice(0, 8)} : {}), ...(concept ? {concept: statusTekst(b)} : {})};
      if (concept) console.log(`CONCEPT met beeld "${id}": ${statusTekst(b)}. Niet geschikt voor publicatie.`);
      if (b.soort === 'video') {
        execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-y', '-i', bron, '-vf', 'fps=30', '-q:v', '3', `${doel}/${id}/%04d.jpg`], {stdio: ['ignore', 'ignore', 'pipe']});
        klaar[id] = {...deel, pad: `werk/${naam}/beeld/${id}`, frames: readdirSync(`${doel}/${id}`).length};
        if (eigen.some((v) => v.bronGeluid)) {
          const sporen = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', bron]).toString().trim();
          if (sporen) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', bron, '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', '-map_metadata', '-1', `${doel}/${id}.wav`]);
          else console.log(`LET OP, clip "${id}" is zonder geluid opgeslagen, dus bronGeluid is niet te horen. Leg de clip opnieuw vast met --bestand.`);
          for (const o of aflevering.scenes.flatMap((sc) => sc.zinnen.flatMap((z) => (z.origineel?.beeld === id ? [z.origineel] : [])))) if (sporen) schrijfWav(`${doel}/${id}.wav`, opStem(leesWav(`${doel}/${id}.wav`), o.van, o.duur));
          if (sporen) Object.assign(klaar[id], {geluid: `werk/${naam}/beeld/${id}.wav`, ...golfVan(`${doel}/${id}.wav`)});
        }
      } else {
        execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', bron, '-f', 'null', '-'], {stdio: ['ignore', 'ignore', 'pipe']});
        copyFileSync(bron, `${doel}/${id}/foto.jpg`);
        klaar[id] = {...deel, pad: `werk/${naam}/beeld/${id}/foto.jpg`};
        const vrij = b.vrijstaand;
        if (vrij && vrij.van !== sha256) console.log(`LET OP, het uitknipsel van "${id}" hoort bij een ander bestand en blijft weg. Draai scripts/beeld.py vrijstaand opnieuw.`);
        else if (vrij && !existsSync(`${b.map}/${vrij.bestand}`)) console.log(`LET OP, het uitknipsel van "${id}" ontbreekt. Het beeld staat in een kader. Draai scripts/beeld.py vrijstaand opnieuw.`);
        else if (vrij) {
          if (createHash('sha256').update(readFileSync(`${b.map}/${vrij.bestand}`)).digest('hex') !== vrij.sha256) throw new Error('het uitknipsel is veranderd');
          copyFileSync(`${b.map}/${vrij.bestand}`, `${doel}/${id}/vrij.png`);
          klaar[id].vrij = {pad: `werk/${naam}/beeld/${id}/vrij.png`, ...(b.vrijstaand?.vak ? {vak: b.vrijstaand.vak} : {})};
        }
      }
      // Uitsnede, timing, label en ring zijn voor één bestand gekozen. Na een vervanging moet iemand opnieuw kijken.
      if (streng && telt && eigen.some((v) => v.uitsnedeVoor !== deel.versie)) {
        console.log(`LET OP, beeld "${id}" is nieuw of vervangen. Kijk uitsnede, timing, label en ring na en zet dan "uitsnedeVoor": "${deel.versie}" bij het venster. Tot die tijd blijft de ring weg.`);
        bezwaren.push(`${id}: uitsnede, timing, label en ring zijn niet nagekeken voor dit bestand`);
      }
    } catch (e) {
      const reden = e instanceof Error ? e.message.split('\n')[0] : String(e);
      delete klaar[id];
      if (telt) bezwaren.push(`${id}: ${reden}`);
      if (!streng) {
        console.log(`Let op, beeld "${id}" is niet bruikbaar (${reden}). De video toont het alternatief.`);
        continue;
      }
      console.log(`PROEFVENSTER voor beeld "${id}": ${reden}. Het blijft de voorkeurskeuze.`);
      klaar[id] = {
        soort: 'proef', breedte: b?.breedte ?? 1600, hoogte: b?.hoogte ?? 1067, credit: b?.credit ?? 'nog onbekend', pad: '',
        proef: {status: reden, toont: b?.toont ?? b?.titel ?? id, herkomst: b?.artikel ? `Bij ${b.artikel.uitgever}, ${dag(b.artikel.gepubliceerd)}` : (b?.bronpagina ?? 'Herkomst nog niet vastgelegd')},
      };
    }
  }
  if (publicatie && bezwaren.length) throw new Error(`Geen publicatierender mogelijk.\n- ${bezwaren.join('\n- ')}`);
  writeFileSync(`public/werk/${naam}/beeld.json`, JSON.stringify(klaar, null, 1));
  return klaar;
};
