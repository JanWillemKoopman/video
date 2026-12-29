import {isStandaard, zoekMoment, type Aflevering, type Beeld, type Tijdlijn} from '../src/aflevering.ts';
import {vak} from '../src/maten.ts';
import {inBeeld, isVrij, statusTekst, type Beeldregel} from './voorbereiden.ts';

const datum = (d: string) => new Intl.DateTimeFormat('nl-NL', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(`${d}T00:00:00Z`));

export const maakBronnenlijst = (a: Aflevering, lijst: Record<string, Beeldregel> = {}, klaar: Record<string, Beeld> = {}, geobronnen: string[] = []) => {
  const r = [`# Bronnen bij ${a.titel}`, ''];
  if (a.soort === 'demo') r.push('**Dit is een demo en geen nieuws.**', '');
  if (a.periode) r.push(`Nieuwsperiode: ${datum(a.periode.van)} tot en met ${datum(a.periode.tot)}`, '');
  if (a.selectie) r.push(`Selectie: ${a.selectie.soort === 'periode' ? 'opgegeven periode' : a.selectie.soort}. Peildatum: ${datum(a.selectie.peildatum)}`, '');
  if (a.bronnenGeraadpleegd) r.push(`Bronnen geraadpleegd: ${a.bronnenGeraadpleegd}`, '');
  for (const s of a.scenes.filter((x) => x.bronnen.length)) {
    r.push(`## ${s.kop ?? s.id}`, '', `Kernclaim: ${s.kernclaim}`, '', `Datum gebeurtenis: ${datum(s.gebeurtenisdatum!)}${s.toelichtingDatum ? `. ${s.toelichtingDatum}` : ''}`, '');
    for (const b of s.bronnen) r.push(`- ${b.soort === 'primair' ? 'Primaire bron' : 'Nieuwsmedium'}, ${b.uitgever}: [${b.titel}](${b.url}), gepubliceerd ${datum(b.gepubliceerd)}${b.opmerking ? `. ${b.opmerking}` : ''}`);
    r.push('');
  }
  const gebruikt = a.scenes.flatMap((s) => s.vensters.map((v) => ({scene: s.kop ?? s.id, label: v.label, id: v.beeld}))).filter((v, i, rij) => klaar[v.id] && klaar[v.id].soort !== 'proef' && lijst[v.id] && rij.findIndex((x) => x.id === v.id) === i);
  if (gebruikt.length) {
    r.push('## Foto en video', '');
    for (const {scene, label, id} of gebruikt) {
      const b = lijst[id];
      r.push(`### ${scene}`, '', `- Beeld: [${b.titel.replace(/^File:/, '')}](${b.bronpagina})${label ? `, getoond als ${label.toLowerCase()}` : ''}`, `- Maker: ${b.maker}`, `- Licentie: ${b.licentieUrl ? `[${b.licentie}](${b.licentieUrl})` : b.licentie}`,
        `- Bewerking: ${b.bewerking}`, `- Passage: ${b.passage}`, `- Keuze: ${b.reden}`, `- Bestand: ${b.bestandsUrl}`, '');
    }
  }
  const wacht = Object.entries(klaar).filter(([, b]) => b.soort === 'proef').map(([id]) => id);
  if (wacht.length) r.push('## Nog niet vrijgegeven beeld', '', `Deze versie is alleen om te beoordelen. In een proefvenster staan ${wacht.map((id) => lijst[id]?.titel ?? id).join(' en ')}. Zie het beeldverslag.`, '');
  r.push('## Vermelding voor de beschrijving', '', 'Neem deze regels over in de beschrijving van de video.', '', '```text',
    ...gebruikt.map(({id}) => `Beeld: ${lijst[id].titel.replace(/^File:|\.\w+$/g, '')}, ${lijst[id].credit}, bewerkt. ${lijst[id].licentieUrl} ${lijst[id].bronpagina}`),
    'Kaart: NASA Blue Marble. Sentinel-2 cloudless 2016 door EOX, bevat bewerkte Copernicus-gegevens, CC BY 4.0. https://cloudless.eox.at Grenzen: CBS, Kadaster, Natural Earth.', ...(geobronnen.length ? [`Detailkaart: ${geobronnen.join('. ')}.`] : []), 'Voice-over met computerstem.', '```', '');
  r.push('## Kaart en stem', '', '- NASA Blue Marble via NASA EOSDIS GIBS', '- Sentinel-2 cloudless 2016 door EOX IT Services GmbH, bevat bewerkte Copernicus Sentinel-gegevens uit 2016, CC BY 4.0, https://cloudless.eox.at', '- Provinciegrenzen: CBS en Kadaster via PDOK, CC BY 4.0', '- Landsgrenzen: Natural Earth', ...geobronnen.map((g) => `- ${g}`), '- Stem: Piper, computerstem', '');
  return r.join('\n');
};

type Concept = {scenes?: {id?: string; kop?: string; zinnen?: {tekst: string}[]; handeling?: {eerst?: string; verandert?: string; eind?: string}; vensters?: {beeld: string}[]}[]};
/** De aflevering als één geheel, één regel per bericht. Werkt ook als het bestand nog niet af is. */
export const maakOverzicht = (a: Concept, lijst: Record<string, Beeldregel>, duren: number[]) => {
  const cel = (t?: string) => (t ?? '').replace(/[|\n]/g, ' ').trim() || 'nog open';
  return ['| Nr | Kop | Eerste zin | Eerste beeld | Verandering | Bronbeeld | Slotbeeld | Duur |', '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...(a.scenes ?? []).map((s, i) => {
      const b = [...new Set((s.vensters ?? []).map((v) => v.beeld))].map((id) => (lijst[id] ? `${lijst[id].toont ?? lijst[id].titel}. ${statusTekst(lijst[id])}` : `${id}, nog niet vastgelegd`));
      return `| ${[i + 1, cel(s.kop), cel(s.zinnen?.[0]?.tekst), cel(s.handeling?.eerst), cel(s.handeling?.verandert), cel(b.join(' en ')), cel(s.handeling?.eind), `${duren[i].toFixed(1)} s`].join(' | ')} |`;
    })].join('\n');
};

/** Het draaiboek als leesbaar storyboard, met de werkelijke tijden uit de voice-over. */
export const maakStoryboard = (a: Aflevering, tijdlijn: Tijdlijn, lijst: Record<string, Beeldregel> = {}) => {
  const tijd = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const r = [`# Storyboard bij ${a.titel}`, '', ...(isStandaard(a) ? [maakOverzicht(a, lijst, tijdlijn.scenes.map((t) => t.eind - t.begin)), ''] : [])];
  a.scenes.forEach((s, i) => {
    if (!s.draaiboek.length || !inBeeld(a).includes(s)) return;
    const t = tijdlijn.scenes[i];
    r.push(`## ${s.kop ?? s.id} (${tijd(t.begin)} tot ${tijd(t.eind)})`, '', ...(s.idee ? [s.idee, ''] : []),
      ...(s.verhaal ? [`- Mogelijke kijkersvraag: ${s.verhaal.vraag}`, `- Verrassend feit: ${s.verhaal.feit}`, `- Direct gevolg: ${s.verhaal.gevolg}`, `- De stem opent met: ${s.verhaal.opening}`] : []),
      ...(s.overgang ? [`- Overgang: ${s.overgang.soort}. ${s.overgang.waarom}`] : []),
      ...(s.handeling ? [`- Eerst: ${s.handeling.eerst}`, `- Verandering: ${s.handeling.verandert}`, `- Eindbeeld: ${s.handeling.eind}`, ''] : []), '| Tijd | Gesproken | Wat de kijker ziet | Vorm |', '| --- | --- | --- | --- |',
      ...s.draaiboek.map((d) => `| ${tijd(zoekMoment(t, d.op))} | ${d.passage} | ${d.kijker} | ${d.vorm} |`), '');
  });
  return r.join('\n');
};

/** Per beeld wat er gekozen is, wat het laat zien en of het gepubliceerd mag worden. */
export const maakBeeldverslag = (a: Aflevering, tijdlijn: Tijdlijn, lijst: Record<string, Beeldregel>, klaar: Record<string, Beeld>, publicatie: boolean, weg: string[] = []) => {
  const rijen = inBeeld(a).flatMap((s) => s.vensters.map((v) => ({s, v, b: lijst[v.beeld] as Beeldregel | undefined, tijd: tijdlijn.scenes[a.scenes.indexOf(s)]})));
  const open = rijen.filter(({v, b}) => v.gebruik === 'beeld' && !(b && isVrij(b) && klaar[v.beeld]?.soort !== 'proef'));
  const r = [`# Beeldverslag bij ${a.titel}`, '', publicatie ? 'Publicatieversie. Elk beeld is vrijgegeven of heeft een passende licentie.' : 'Testversie, niet bedoeld om te publiceren.', '', '## Wacht op jouw akkoord of toestemming', ''];
  if (open.length) for (const {v, b} of open) r.push(`- ${b?.titel ?? v.beeld}. ${b ? statusTekst(b) : 'Nog niet vastgelegd'}. ${b?.credit ? `Rechten bij ${b.persbureau || b.maker}.` : ''}`);
  else r.push('Niets, alle beelden zijn vrij te gebruiken.');
  r.push('');
  if (weg.length) r.push('## Voorkeursbeelden die niet in beeld komen', '', ...weg.map((w) => `- ${w}`), '');
  for (const {s, v, b, tijd} of rijen) {
    r.push(`## ${s.kop ?? s.id}, beeld ${v.beeld}`, '');
    if (!b) {
      r.push('Nog niet vastgelegd in beeld.json.', '');
      continue;
    }
    const van = zoekMoment(tijd, v.bij) - v.eerder;
    const tot = v.tot ? zoekMoment(tijd, v.tot) : tijd.eind;
    r.push(`- Status: ${statusTekst(b)}`, `- In deze versie: ${v.gebruik === 'alternatief' ? `alternatief, bewust gekozen. ${v.gebruikReden}` : klaar[v.beeld]?.soort === 'proef' ? 'proefvenster op de geplande plek' : klaar[v.beeld] ? 'het beeld zelf' : 'alternatief, omdat het beeld niet bruikbaar was'}`);
    if (b.artikel) r.push(`- Artikel: [${b.artikel.titel}](${b.artikel.url}), ${b.artikel.uitgever}, gepubliceerd ${datum(b.artikel.gepubliceerd)}`);
    r.push(`- Beeld: ${b.toont ?? b.titel}`, `- Adres van het beeld: ${b.bestandsUrl}`);
    if (b.artikel) r.push(`- Onderschrift bij de publicatie: ${b.onderschrift || 'geen'}`);
    r.push(`- Credit: ${b.credit}${b.persbureau ? `. Maker ${b.maker || 'niet vermeld'}, persbureau ${b.persbureau}` : ''}`,
      `- Opnamedatum: ${b.datumOpname || 'onbekend'}${b.archief ? `. ${b.archief}` : ''}`, `- Label in beeld: ${v.label ? `${v.label}${v.uitleg ? ` ${v.uitleg}` : ''}` : 'geen'}`,
      `- Venster: ${v.plek}, ${vak[v.plek].width} bij ${vak[v.plek].height} pixels, van ${van.toFixed(1)} tot ${tot.toFixed(1)} s in de volledige voice-over`,
      `- Passage: ${b.passage || tijd.zinnen.find((z) => zoekMoment(tijd, v.bij) < z.eind)?.tekst}`, `- Waarom: ${b.reden}`, ...(b.toestemming?.bewijs ? [`- Bewijs van toestemming: ${b.toestemming.bewijs}`] : []), ...(b.toestemming?.opmerking ? [`- Opmerking: ${b.toestemming.opmerking}`] : []), '');
  }
  return r.join('\n');
};
