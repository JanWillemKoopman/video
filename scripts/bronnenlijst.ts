import {beeldgebruik, isStandaard, zoekMoment, type Aflevering, type Beeld, type Tijdlijn} from '../src/aflevering.ts';
import {kiesThema, type Themanaam} from '../src/themas/namen.ts';
import {beeldenVan, REGISTER, type Visual} from '../src/visuals/soorten.ts';
import {meetBeeld} from '../src/beeldverdeling.ts';
import {FPS} from '../src/maten.ts';
import {filmdelen} from '../src/wissel.ts';
import {beweringentabel} from '../src/uitleg.ts';
import {inBeeld, isVrij, statusTekst, type Beeldregel} from './voorbereiden.ts';

const datum = (d: string) => new Intl.DateTimeFormat('nl-NL', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(`${d}T00:00:00Z`));

const wie = (k: {door?: string; aangeleverd?: string[]; wens?: string; buitenPeriode?: string}) =>
  k.door === 'gebruiker' ? [`jou, via ${(k.aangeleverd ?? []).join(' en ')}`, ...(k.wens ? [`Wens: ${k.wens}`] : []), ...(k.buitenPeriode ? [`Valt buiten de periode: ${k.buitenPeriode}`] : [])].join('. ') : 'Claude, als aanvulling';

/** Welke kaart er in beeld is, hangt af van het thema. */
const KAART: Record<Themanaam, {regel: string; lijst: string[]}> = {
  default: {
    regel: 'Kaart: NASA Blue Marble. Sentinel-2 cloudless 2016 door EOX, bevat bewerkte Copernicus-gegevens, CC BY 4.0. https://cloudless.eox.at Grenzen: CBS, Kadaster, Natural Earth.',
    lijst: ['- NASA Blue Marble via NASA EOSDIS GIBS', '- Sentinel-2 cloudless 2016 door EOX IT Services GmbH, bevat bewerkte Copernicus Sentinel-gegevens uit 2016, CC BY 4.0, https://cloudless.eox.at', '- Provinciegrenzen: CBS en Kadaster via PDOK, CC BY 4.0', '- Landsgrenzen: Natural Earth'],
  },
  NOS: {
    regel: 'Kaart: Natural Earth. Nederlandse provinciegrenzen: CBS, Kadaster, CC BY 4.0.',
    lijst: ['- Land, water, grenzen, rivieren, wegen en plaatsen: Natural Earth, publiek domein, bewerkt met scripts/atlas.py', '- Provinciegrenzen: CBS en Kadaster via PDOK, CC BY 4.0'],
  },
};

const AARD: Record<string, string> = {gemeten: 'gemeten', berekend: 'berekend', illustratief: 'schematisch', prognose: 'gepland of verwacht', schatting: 'schatting'};
type Herkomst = {bron: string; url?: string; peildatum?: string; aard?: string; onzeker?: string};
/** Waar elk geografisch effect op steunt, uit de montage zelf. */
const gegevensregels = (a: Aflevering) => a.scenes.flatMap((s) => (s.geo as {herkomst?: Herkomst}[]).flatMap(({herkomst: h}) => (h ? [`- ${schermkop(s)}: ${h.url ? `[${h.bron}](${h.url})` : h.bron}${h.aard ? `, ${AARD[h.aard] ?? h.aard}` : ''}${h.peildatum ? `, peildatum ${h.peildatum}` : ''}${h.onzeker ? `. ${h.onzeker}` : ''}`] : [])));

export const maakBronnenlijst = (a: Aflevering, lijst: Record<string, Beeldregel> = {}, klaar: Record<string, Beeld> = {}, geobronnen: string[] = [], thema: Themanaam = kiesThema(undefined, a), stem = '') => {
  const kaart = KAART[thema];
  const gegevens = gegevensregels(a);
  // De licentie van OpenStreetMap vraagt altijd om deze naamsvermelding.
  if (gegevens.some((g) => g.includes('OpenStreetMap')) && !geobronnen.some((g) => g.includes('OpenStreetMap'))) geobronnen = [...geobronnen, 'Wegen: OpenStreetMap-bijdragers, ODbL, https://www.openstreetmap.org/copyright'];
  const r = [`# Bronnen bij ${a.titel}`, ''];
  if (a.soort === 'demo') r.push('**Dit is een demo en geen nieuws.**', '');
  if (a.periode) r.push(`Nieuwsperiode: ${datum(a.periode.van)} tot en met ${datum(a.periode.tot)}`, '');
  if (a.selectie) r.push(`Selectie: ${a.selectie.soort === 'periode' ? 'opgegeven periode' : a.selectie.soort}. Peildatum: ${datum(a.selectie.peildatum)}`, '');
  if (a.uitleg) r.push(`Centrale vraag: ${a.uitleg.vraag}`, '', `Antwoord: ${a.uitleg.antwoord}`, '', '## Beweringen en hun onderbouwing', '', ...beweringentabel(a), '', '## Wat onzeker blijft', '', ...a.uitleg.onzeker.map((x) => `- ${x}`), '');
  const eigen = a.scenes.filter((s) => s.keuze?.door === 'gebruiker').length;
  if (a.scenes.some((s) => s.keuze)) r.push(`Onderwerpen: ${eigen} zelf gekozen, ${a.scenes.filter((s) => s.keuze?.door === 'claude').length} aangevuld door Claude`, '');
  if (a.bronnenGeraadpleegd) r.push(`Bronnen geraadpleegd: ${a.bronnenGeraadpleegd}`, '');
  for (const s of a.scenes.filter((x) => x.bronnen.length)) {
    r.push(`## ${schermkop(s)}`, '', `Kernclaim: ${s.kernclaim}`, '', ...(s.keuze ? [`Gekozen door: ${wie(s.keuze)}`, ''] : []), ...(s.gebeurtenisdatum ? [`Datum gebeurtenis: ${datum(s.gebeurtenisdatum)}${s.toelichtingDatum ? `. ${s.toelichtingDatum}` : ''}`, ''] : []));
    for (const b of s.bronnen) r.push(`- ${b.soort === 'primair' ? 'Primaire bron' : 'Nieuwsmedium'}, ${b.uitgever}: [${b.titel}](${b.url}), gepubliceerd ${datum(b.gepubliceerd)}${b.opmerking ? `. ${b.opmerking}` : ''}`);
    r.push('');
  }
  const gebruikt = a.scenes.flatMap((s) => beeldgebruik(s).map((v) => ({scene: schermkop(s), label: v.label, id: v.beeld}))).filter((v, i, rij) => klaar[v.id] && !inConcept(klaar[v.id]) && lijst[v.id] && rij.findIndex((x) => x.id === v.id) === i);
  if (gebruikt.length) {
    r.push('## Foto en video', '');
    for (const {scene, label, id} of gebruikt) {
      const b = lijst[id];
      r.push(`### ${scene}`, '', `- Beeld: [${b.titel.replace(/^File:/, '')}](${b.bronpagina})${label ? `, getoond als ${label.toLowerCase()}` : ''}`, `- Maker: ${b.maker}`, `- Licentie: ${b.licentieUrl ? `[${b.licentie}](${b.licentieUrl})` : b.licentie}`,
        `- Bewerking: ${bewerkingVan(b)}`, `- Passage: ${b.passage}`, `- Keuze: ${b.reden}`, `- Bestand: ${b.bestandsUrl}`, '');
    }
  }
  const wacht = Object.entries(klaar).filter(([, b]) => inConcept(b)).map(([id]) => id);
  if (wacht.length) r.push('## Nog niet vrijgegeven beeld', '', `Deze versie is alleen om te beoordelen. Nog niet vrijgegeven zijn ${wacht.map((id) => lijst[id]?.titel ?? id).join(' en ')}. Zie het beeldverslag.`, '');
  r.push('## Vermelding voor de beschrijving', '', 'Neem deze regels over in de beschrijving van de video.', '', '```text',
    ...gebruikt.map(({id}) => `Beeld: ${lijst[id].titel.replace(/^File:|\.\w+$/g, '')}, ${lijst[id].credit}, bewerkt. ${lijst[id].licentieUrl} ${lijst[id].bronpagina}`),
    kaart.regel, ...(geobronnen.length ? [`Detailkaart: ${geobronnen.join('. ')}.`] : []), 'Voice-over met computerstem.', '```', '');
  if (gegevens.length) r.push('## Gegevens op de kaart', '', ...gegevens, '');
  r.push('## Kaart en stem', '', ...kaart.lijst, ...geobronnen.map((g) => `- ${g}`), `- Stem: ${stem.startsWith('Kokoro') ? `${stem}, computerstem, Apache 2.0` : 'Piper, computerstem'}`, '');
  return r.join('\n');
};

type Concept = {scenes?: {id?: string; kop?: string; keuze?: {door?: string}; zinnen?: {tekst: string}[]; handeling?: {eerst?: string; verandert?: string; eind?: string}; vensters?: {beeld: string}[]; visuals?: Partial<Visual>[]}[]};
/** De aflevering als één geheel, één regel per bericht. Werkt ook als het bestand nog niet af is. */
export const maakOverzicht = (a: Concept, lijst: Record<string, Beeldregel>, duren: number[], antwoorden: (number | undefined)[] = []) => {
  const cel = (t?: string) => (t ?? '').replace(/[|\n]/g, ' ').trim() || 'nog open';
  return ['| Nr | Gekozen door | Kop | Eerste zin | Eerste beeld | Verandering | Bronbeeld | Slotbeeld | Antwoord na | Duur |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...(a.scenes ?? []).map((s, i) => {
      const b = [...new Set([...(s.vensters ?? []).map((v) => v.beeld), ...(s.visuals ?? []).flatMap((v) => beeldenVan(v as Visual).map((x) => x.beeld))])].map((id) => (lijst[id] ? `${lijst[id].toont ?? lijst[id].titel}. ${statusTekst(lijst[id])}` : `${id}, nog niet vastgelegd`));
      return `| ${[i + 1, s.keuze?.door === 'gebruiker' ? 'jou' : cel(s.keuze?.door), cel(s.kop), cel(s.zinnen?.[0]?.tekst), cel(s.handeling?.eerst), cel(s.handeling?.verandert), cel(b.join(' en ')), cel(s.handeling?.eind), antwoorden[i] === undefined ? 'nog open' : `${antwoorden[i]!.toFixed(1)} s`, `${duren[i].toFixed(1)} s`].join(' | ')} |`;
    })].join('\n');
};

/** De kop die de kijker leest. `kop` is de werktitel van de redactie en kan anders zijn. */
export const schermkop = (s: Aflevering['scenes'][number]) => s.wissel?.kop.replace(/\n/g, ' ') ?? s.kop ?? s.id;
/** Hoelang elk bericht duurt zoals overal geteld: met de vlucht ernaartoe en zonder de outro. */
export const berichtduur = (a: Aflevering, t: Tijdlijn) => {
  const slot = filmdelen(a, t).find((d) => d.soort === 'outro')?.van ?? t.duur;
  return t.scenes.map((s) => Math.min(s.eind, slot) - s.begin);
};
/** Wat er met een beeld is gedaan, met alles wat de montage zelf weet. */
export const bewerkingVan = (b: Beeldregel & {vrijstaand?: unknown}) => [b.bewerking.replace(/\.$/, ''), ...(b.vrijstaand && !b.bewerking.includes('chtergrond') ? ['De achtergrond is verwijderd, het portret staat los op de kaart'] : [])].join('. ');
/**
 * Kloppen de documenten bij de film? Elke kop die de kijker leest hoort in het storyboard, elk beeld dat te zien is in het
 * beeldverslag met zijn eigen tijd, en van een uitgeknipt portret staat er dat de achtergrond weg is.
 */
export const keurDocumenten = (a: Aflevering, t: Tijdlijn, lijst: Record<string, Beeldregel>, storyboard: string, beeldverslag: string): string[] => {
  const uit: string[] = [];
  const duren = berichtduur(a, t);
  a.scenes.forEach((s, i) => {
    if (!storyboard.includes(schermkop(s))) uit.push(`Het storyboard mist de kop "${schermkop(s)}" die in beeld staat.`);
    if (!storyboard.includes(`${duren[i].toFixed(1)} s`)) uit.push(`Het storyboard noemt niet de duur van ${s.id}, ${duren[i].toFixed(1)} s.`);
    for (const {beeld} of s.visuals.flatMap((v) => beeldenVan(v))) {
      const b = lijst[beeld] as (Beeldregel & {vrijstaand?: unknown}) | undefined;
      if (!b) uit.push(`${beeld} zit in de film maar is niet vastgelegd met scripts/beeld.py.`);
      else if (!beeldverslag.includes(`- Te zien: ${b.toont ?? b.titel}`)) uit.push(`Het beeldverslag mist ${beeld}.`);
      else if (b.vrijstaand && s.visuals.some((v) => 'portret' in v && v.portret === 'vrijstaand' && 'beeld' in v && v.beeld === beeld) && !/chtergrond/.test(beeldverslag)) uit.push(`Het beeldverslag zegt niet dat de achtergrond van ${beeld} is verwijderd.`);
    }
  });
  return uit;
};
/** Het draaiboek als leesbaar storyboard, met de werkelijke tijden uit de voice-over. */
export const maakStoryboard = (a: Aflevering, tijdlijn: Tijdlijn, lijst: Record<string, Beeldregel> = {}) => {
  const tijd = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const r = [`# Storyboard bij ${a.titel}`, '', 'Dit is de film zoals hij is gerenderd: de koppen in beeld en de gemeten tijden van de stem. Het plan van vóór de montage staat in `redactie/`. De duur van een bericht telt de vlucht ernaartoe mee en de outro niet.', '', ...(isStandaard(a) ? [maakOverzicht({...a, scenes: a.scenes.map((s) => ({...s, kop: schermkop(s)}))}, lijst, berichtduur(a, tijdlijn), a.scenes.map((s, i) => s.verhaal?.antwoordBij && zoekMoment(tijdlijn.scenes[i], s.verhaal.antwoordBij) - tijdlijn.scenes[i].begin).map((x) => x || undefined)), ''] : [])];
  a.scenes.forEach((s, i) => {
    const t = tijdlijn.scenes[i];
    if (s.visuals.length && inBeeld(a).includes(s)) r.push(`## Visuals bij ${schermkop(s)}`, '', '| Tijd | Visual | Waarom |', '| --- | --- | --- |', ...s.visuals.map((v) => `| ${tijd(zoekMoment(t, v.bij))} | ${REGISTER[v.soort].nr}. ${REGISTER[v.soort].naam} | ${v.waarom} |`), ...s.alleenKaart.map((k) => `| ${tijd(zoekMoment(t, k.bij))} | Alleen kaart | ${k.waarom} |`), '');
    if (!s.draaiboek.length || !inBeeld(a).includes(s)) return;
    r.push(`## ${schermkop(s)} (${tijd(t.begin)} tot ${tijd(t.eind)})`, '', ...(s.idee ? [s.idee, ''] : []),
      ...(s.verhaal ? [`- Mogelijke kijkersvraag: ${s.verhaal.vraag}`, `- Verrassend feit: ${s.verhaal.feit}`, `- Direct gevolg: ${s.verhaal.gevolg}`, `- De stem opent met: ${s.verhaal.opening}`,
        ...(s.verhaal.moment ? [`- Het moment: ${s.verhaal.moment}`] : []), ...(s.verhaal.antwoordBij ? [`- Antwoord bij "${s.verhaal.antwoordBij}" (${tijd(zoekMoment(t, s.verhaal.antwoordBij))})`] : []), ...(s.verhaal.speelrichting ? [`- Speelrichting: ${s.verhaal.speelrichting}. Gevoel: ${s.verhaal.gevoel}`] : [])] : []),
      ...(s.overgang ? [`- Overgang: ${s.overgang.soort}. ${s.overgang.waarom}`] : []),
      ...(s.handeling ? [`- Eerst: ${s.handeling.eerst}`, `- Verandering: ${s.handeling.verandert}`, `- Eindbeeld: ${s.handeling.eind}`, ''] : []), '| Tijd | Gesproken | Wat de kijker ziet | Vorm |', '| --- | --- | --- | --- |',
      ...s.draaiboek.map((d) => `| ${tijd(zoekMoment(t, d.op))} | ${d.passage} | ${d.kijker} | ${d.vorm} |`), '');
  });
  return r.join('\n');
};

/** Eén compact blok per gekozen beeld: wat het toont, waar het staat, wie het maakte en welk stuk is gebruikt. */
export const maakBeeldverslag = (a: Aflevering, tijdlijn: Tijdlijn, lijst: Record<string, Beeldregel>, klaar: Record<string, Beeld>, publicatie: boolean, weg: string[] = []) => {
  // De tijden komen uit dezelfde berekening als het beeld zelf, op het frame nauwkeurig. Zo klopt het verslag met wat de kijker ziet.
  const klok = new Map(a.werkwijze === 3 ? meetBeeld(a, tijdlijn, klaar).beeldtijden.map((x) => [`${x.scene}|${x.beeld}`, x] as const) : []);
  const rijen = inBeeld(a).flatMap((s) => [...s.vensters, ...s.visuals.flatMap((x) => beeldenVan(x).map((b) => ({bij: x.bij, tot: x.tot, eerder: x.eerder, ...b, gebruik: 'beeld' as const, gebruikReden: undefined})))].map((v) => ({s, v, b: lijst[v.beeld] as Beeldregel | undefined, tijd: tijdlijn.scenes[a.scenes.indexOf(s)]})));
  const maker = (b: Beeldregel) => [b.maker, b.persbureau].filter(Boolean).join(', ') || 'maker onbekend';
  const open = rijen.filter(({v, b}, i) => v.gebruik === 'beeld' && !(b && isVrij(b) && !inConcept(klaar[v.beeld])) && rijen.findIndex((x) => x.v.beeld === v.beeld) === i);
  const r = [`# Beeldverslag bij ${a.titel}`, '', publicatie ? 'Publicatieversie. Elk beeld is vrijgegeven of heeft een passende licentie.' : 'Conceptversie, niet bedoeld om te publiceren.', '', '## Toestemming die jij nog regelt', ''];
  // Per rechthebbende bij elkaar, want de gebruiker vraagt toestemming per partij en niet per fragment.
  const partijen = new Map<string, string[]>();
  for (const {s, v, b} of open) {
    const wie = b ? b.rechthebbende || maker(b) : 'nog niet vastgelegd';
    partijen.set(wie, [...(partijen.get(wie) ?? []), b ? `${b.toont ?? b.titel} (${schermkop(s)}). ${statusTekst(b)}` : `${v.beeld} (${schermkop(s)})`]);
  }
  if (open.length) for (const [wie, beelden] of partijen) r.push(`- **${wie}**`, ...beelden.map((x) => `  - ${x}`));
  else r.push('Niets, alle beelden zijn vrij te gebruiken.');
  r.push('');
  if (weg.length) r.push('## Voorkeursbeelden die niet in beeld komen', '', ...weg.map((w) => `- ${w}`), '');
  rijen.forEach(({s, v, b, tijd}, i) => {
    if (!b || rijen.findIndex((x) => x.v.beeld === v.beeld && x.s === s) !== i) return;
    const echt = klok.get(`${s.id}|${v.beeld}`);
    const van = echt ? echt.van / FPS : zoekMoment(tijd, v.bij) - v.eerder;
    const tot = echt ? echt.tot / FPS : v.tot ? zoekMoment(tijd, v.tot) : tijd.eind;
    const zegt = s.zinnen.filter((z) => z.origineel?.beeld === v.beeld);
    const klank = 'bronGeluid' in v && v.bronGeluid ? v.bronGeluid : undefined;
    r.push(`## ${schermkop(s)}`, '', `- Te zien: ${b.toont ?? b.titel}`,
      `- Link: [${b.artikel ? `${b.artikel.titel}` : b.titel.replace(/^File:/, '')}](${b.bronpagina})${b.bestandsUrl && b.bestandsUrl !== b.bronpagina ? `, [direct naar het bestand](${b.bestandsUrl})` : ''}`,
      ...(b.artikel ? [`- Getoond door: ${b.artikel.uitgever}, ${datum(b.artikel.gepubliceerd)}`] : []),
      ...(b.rechthebbende ? [`- Rechthebbende: ${b.rechthebbende}`] : []),
      ...(b.voorwaarden ? [`- Bekende voorwaarden: ${b.voorwaarden}`] : []),
      `- Maker: ${maker(b)}${b.vroegsteBron ? `. Vroegst gevonden bron: ${b.vroegsteBron}` : ''}`,
      ...(b.soort === 'video' ? [`- Fragment: ${b.fragment ? fragmentTekst(b.fragment) : b.bewerking}`] : []),
      `- Bewerking: ${bewerkingVan(b)}`,
      ...(b.locatie ? [`- Plek: ${b.locatie}`] : []),
      ...(b.verificatie ? [`- Verificatie: ${b.verificatie}`] : []),
      ...(b.archief || b.datumOpname || v.label === 'Archiefbeeld' || v.label === 'File' ? [`- Opname: ${b.datumOpname || 'datum onbekend'}${b.archief ? `. ${b.archief}` : ''}`] : []),
      `- In de film: ${van.toFixed(1)} tot ${tot.toFixed(1)} s, ${v.gebruik === 'alternatief' ? `als alternatief. ${v.gebruikReden}` : klaar[v.beeld]?.soort === 'proef' ? 'als proefvenster' : klaar[v.beeld]?.concept ? 'als gemerkt concept' : 'het beeld zelf'}`,
      ...(b.soort === 'video' ? [`- Geluid: ${zegt.length ? `je hoort de betrokkene zelf. ${zegt.map((z) => `"${z.origineel!.letterlijk}"${z.origineel!.taal ? `, in beeld vertaald als "${z.tekst}"` : ''}. ${z.origineel!.context}`).join(' ')}` : klank ? `origineel geluid. ${b.hoorbaar ?? ''}` : `uit. ${b.hoorbaar ?? ''}`}`] : []),
      `- Waarom: ${b.reden}`, '');
  });
  return r.join('\n');
};
const fragmentTekst = (f: string) => (f === 'onbekend' ? 'begin en eind nog te bepalen, de clip was hier niet te bekijken' : f.replace('-', ' tot '));
/** In een conceptversie staat dit beeld er nog niet definitief in. */
const inConcept = (b?: Beeld) => !!b && (b.soort === 'proef' || !!b.concept);
