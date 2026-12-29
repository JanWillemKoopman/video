import type {Aflevering} from '../src/aflevering.ts';

const datum = (d: string) => new Intl.DateTimeFormat('nl-NL', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(`${d}T00:00:00Z`));

export const maakBronnenlijst = (a: Aflevering) => {
  const r = [`# Bronnen bij ${a.titel}`, ''];
  if (a.soort === 'demo') r.push('**Dit is een demo en geen nieuws.**', '');
  if (a.periode) r.push(`Nieuwsperiode: ${datum(a.periode.van)} tot en met ${datum(a.periode.tot)}`, '');
  if (a.bronnenGeraadpleegd) r.push(`Bronnen geraadpleegd: ${a.bronnenGeraadpleegd}`, '');
  for (const s of a.scenes.filter((x) => x.bronnen.length)) {
    r.push(`## ${s.kop ?? s.id}`, '', `Kernclaim: ${s.kernclaim}`, '', `Datum gebeurtenis: ${datum(s.gebeurtenisdatum!)}${s.toelichtingDatum ? `. ${s.toelichtingDatum}` : ''}`, '');
    for (const b of s.bronnen) r.push(`- ${b.soort === 'primair' ? 'Primaire bron' : 'Nieuwsmedium'}, ${b.uitgever}: [${b.titel}](${b.url}), gepubliceerd ${datum(b.gepubliceerd)}${b.opmerking ? `. ${b.opmerking}` : ''}`);
    r.push('');
  }
  r.push('## Kaart en beeld', '', 'Neem de kaartvermelding over in de beschrijving van de video.', '', '- NASA Blue Marble via NASA EOSDIS GIBS', '- Sentinel-2 cloudless 2016 door EOX IT Services GmbH, bevat bewerkte Copernicus Sentinel-gegevens uit 2016, CC BY 4.0, https://cloudless.eox.at', '- Provinciegrenzen: CBS en Kadaster via PDOK, CC BY 4.0', '- Landsgrenzen: Natural Earth', '- Stem: Piper, computerstem', '');
  return r.join('\n');
};
