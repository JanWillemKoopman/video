import type {Aflevering, Beeld} from '../src/aflevering.ts';
import type {Beeldregel} from './voorbereiden.ts';

const datum = (d: string) => new Intl.DateTimeFormat('nl-NL', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(`${d}T00:00:00Z`));

export const maakBronnenlijst = (a: Aflevering, lijst: Record<string, Beeldregel> = {}, klaar: Record<string, Beeld> = {}) => {
  const r = [`# Bronnen bij ${a.titel}`, ''];
  if (a.soort === 'demo') r.push('**Dit is een demo en geen nieuws.**', '');
  if (a.periode) r.push(`Nieuwsperiode: ${datum(a.periode.van)} tot en met ${datum(a.periode.tot)}`, '');
  if (a.bronnenGeraadpleegd) r.push(`Bronnen geraadpleegd: ${a.bronnenGeraadpleegd}`, '');
  for (const s of a.scenes.filter((x) => x.bronnen.length)) {
    r.push(`## ${s.kop ?? s.id}`, '', `Kernclaim: ${s.kernclaim}`, '', `Datum gebeurtenis: ${datum(s.gebeurtenisdatum!)}${s.toelichtingDatum ? `. ${s.toelichtingDatum}` : ''}`, '');
    for (const b of s.bronnen) r.push(`- ${b.soort === 'primair' ? 'Primaire bron' : 'Nieuwsmedium'}, ${b.uitgever}: [${b.titel}](${b.url}), gepubliceerd ${datum(b.gepubliceerd)}${b.opmerking ? `. ${b.opmerking}` : ''}`);
    r.push('');
  }
  const gebruikt = a.scenes.flatMap((s) => s.vensters.map((v) => ({scene: s.kop ?? s.id, label: v.label, id: v.beeld}))).filter((v, i, rij) => klaar[v.id] && lijst[v.id] && rij.findIndex((x) => x.id === v.id) === i);
  if (gebruikt.length) {
    r.push('## Foto en video', '');
    for (const {scene, label, id} of gebruikt) {
      const b = lijst[id];
      r.push(`### ${scene}`, '', `- Beeld: [${b.titel.replace(/^File:/, '')}](${b.bronpagina})${label ? `, getoond als ${label.toLowerCase()}` : ''}`, `- Maker: ${b.maker}`, `- Licentie: ${b.licentieUrl ? `[${b.licentie}](${b.licentieUrl})` : b.licentie}`,
        `- Bewerking: ${b.bewerking}`, `- Passage: ${b.passage}`, `- Keuze: ${b.reden}`, `- Bestand: ${b.bestandsUrl}`, '');
    }
  }
  r.push('## Vermelding voor de beschrijving', '', 'Neem deze regels over in de beschrijving van de video.', '', '```text',
    ...gebruikt.map(({id}) => `Beeld: ${lijst[id].titel.replace(/^File:|\.\w+$/g, '')}, ${lijst[id].credit}, bewerkt. ${lijst[id].licentieUrl} ${lijst[id].bronpagina}`),
    'Kaart: NASA Blue Marble. Sentinel-2 cloudless 2016 door EOX, bevat bewerkte Copernicus-gegevens, CC BY 4.0. https://cloudless.eox.at Grenzen: CBS, Kadaster, Natural Earth.', 'Voice-over met computerstem.', '```', '');
  r.push('## Kaart en stem', '', '- NASA Blue Marble via NASA EOSDIS GIBS', '- Sentinel-2 cloudless 2016 door EOX IT Services GmbH, bevat bewerkte Copernicus Sentinel-gegevens uit 2016, CC BY 4.0, https://cloudless.eox.at', '- Provinciegrenzen: CBS en Kadaster via PDOK, CC BY 4.0', '- Landsgrenzen: Natural Earth', '- Stem: Piper, computerstem', '');
  return r.join('\n');
};
