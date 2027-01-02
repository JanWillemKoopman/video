/**
 * De catalogus van de grafische bibliotheek raadplegen. Draai dit vóór je een voorwerp, effect of grafiek bouwt.
 *
 *   node scripts/bibliotheek.ts zoek "explainer over de Straat van Hormuz"     (beste onderdelen eerst)
 *   node scripts/bibliotheek.ts zoek "ship" --format news --type object
 *   node scripts/bibliotheek.ts toon oil-tanker                                (alles over één onderdeel, met voorbeeld)
 *   node scripts/bibliotheek.ts lijst --type object                            (alles, per categorie)
 *   node scripts/bibliotheek.ts json                                           (de hele catalogus als JSON)
 *   node scripts/bibliotheek.ts inventaris > docs/library/inventory-table.md    (de tabel met alles en hoe vaak het is gebruikt)
 */
import {readdirSync, readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {GEOEFFECTEN} from '../src/geo/soorten.ts';
import {CATALOGUS, vind, zoek, type Item} from '../src/library/catalog/index.ts';
import {EFFECTEN} from '../src/visuals/effecten.ts';

const {positionals: [opdracht, ...rest], values: v} = parseArgs({allowPositionals: true, options: {format: {type: 'string'}, type: {type: 'string'}, aantal: {type: 'string', default: '8'}}});
const merk = (i: Item) => (i.waar !== 'hier' ? `alleen op ${i.waar}` : i.approved ? 'goedgekeurd' : `${i.status}, nog niet voor productie`);
const keus = {format: v.format as 'news' | 'explainer' | undefined, type: v.type as Item['type'] | undefined};
if (opdracht === 'zoek' && rest.length) {
  const uit = zoek(rest.join(' '), keus).slice(0, Number(v.aantal));
  if (!uit.length) console.log('Niets gevonden. Bekijk alles met: node scripts/bibliotheek.ts lijst');
  for (const {item: i, op, score} of uit) console.log(`${score.toFixed(1).padStart(5)}  ${i.id.padEnd(20)} ${i.nl} (${i.type}${i.niveaus.length ? `, ${i.niveaus.join(' en ')}` : ''}), ${merk(i)}\n       ${i.uitleg}${i.opvolger ? ` Gebruik liever ${i.opvolger}.` : ''} Gevonden op: ${op.join(', ')}`);
} else if (opdracht === 'toon' && rest[0]) {
  const i = vind(rest[0]);
  if (!i) { console.error(`Geen onderdeel "${rest[0]}". Zoek met: node scripts/bibliotheek.ts zoek "${rest[0]}"`); process.exit(1); }
  console.log(`${i.naam} / ${i.nl}  [${i.id}]  ${merk(i)}\n${i.uitleg}\n`);
  for (const [k, w] of [['Categorie', i.categorie], ['Formats', i.formats.join(', ')], ['Niveaus', i.niveaus.join(', ')], ['Animaties', i.animaties.join(', ')], ['Eigenschappen', i.eigenschappen.join(', ')], ['Op de kaart', i.geo ? 'ja' : 'nee'], ['Telefoon', i.telefoon], ['Techniek', i.techniek], ['Belasting', i.belasting], ['Let op', i.beperkingen.join('. ')], ['Demo', i.demo], ['Bestand', i.bestand], ['Import', i.invoer]]) if (w) console.log(`${String(k).padEnd(14)} ${w}`);
  console.log(`\nVoorbeeld\n${i.voorbeeld}`);
} else if (opdracht === 'lijst') {
  const rij = CATALOGUS.filter((i) => (!keus.format || i.formats.includes(keus.format)) && (!keus.type || i.type === keus.type));
  for (const c of [...new Set(rij.map((i) => i.categorie))]) { console.log(`\n${c}`); for (const i of rij.filter((x) => x.categorie === c)) console.log(`  ${i.id.padEnd(20)} ${i.nl.padEnd(26)} ${i.type.padEnd(12)} ${merk(i)}`); }
  console.log(`\n${rij.length} onderdelen`);
} else if (opdracht === 'json') console.log(JSON.stringify(CATALOGUS, null, 1));
else if (opdracht === 'inventaris') {
  const films = readdirSync('afleveringen').filter((f) => f.endsWith('.json')).map((f) => readFileSync(`afleveringen/${f}`, 'utf8'));
  // Telt in hoeveel afleveringsbestanden een naam voorkomt. Proeven en eerdere versies van dezelfde week tellen ook mee.
  const scenes = films.map((f) => (JSON.parse(f).scenes ?? []) as {geo?: {soort: string}[]; visuals?: {soort: string}[]}[]);
  // `past` zegt welk effect een blok `geo` is. Velden die een aflevering mag weglaten, krijgen hier hun lege waarde.
  const isGeo = (nr: string) => scenes.filter((f) => f.some((s) => (s.geo ?? []).some((g) => { const r = GEOEFFECTEN.find((x) => x.nr === nr)!; return r.soort === g.soort && r.past({focus: [], stappen: [], trajecten: [], ...g} as never); }))).length;
  const isVisual = (soort: string) => scenes.filter((f) => f.some((s) => (s.visuals ?? []).some((v) => v.soort === soort))).length;
  const inFilms = (zoek: string) => films.filter((f) => new RegExp(zoek).test(f)).length;
  const gebruikt = (i: Item) => i.type === 'geo' ? isGeo(i.id) : i.type === 'visual' ? isVisual(i.id.slice(7)) : inFilms(i.type === 'effect' ? `"soort": "${Object.entries(EFFECTEN).find(([, e]) => e.nr === i.id)![0]}"` : `"(vorm|voertuig|voorwerp)": "${i.id}"`);
  console.log(`# Inventaris, de tabel\n\nGemaakt met \`node scripts/bibliotheek.ts inventaris\`. Verander deze tabel niet met de hand. De uitleg staat in \`docs/library/inventory.md\`.\n\nGebruikt telt in hoeveel van de ${films.length} afleveringsbestanden een onderdeel voorkomt. Proeven en eerdere versies van dezelfde week tellen mee.`);
  const K: [string, string][] = [['object', 'Voorwerpen'], ['geo', 'Geografische effecten'], ['visual', 'Visuals'], ['effect', 'Effecten'], ['composition', 'Composities'], ['scene', 'Hele scènes']];
  for (const [type, kop] of K) {
    const rij = CATALOGUS.filter((i) => i.type === type);
    console.log(`\n## ${kop}, ${rij.length}\n\n| Id | Naam | Categorie | Functie | Animatie | Instelbaar | Op de kaart | 3D | News | Explainer | Gebruikt | Beschikbaar | Grens en verbetering | Bestand |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |`);
    const ja = (b: boolean) => (b ? 'ja' : 'nee'), cel = (s: string) => s.replaceAll('|', '/');
    for (const i of rij) console.log(`| \`${i.id}\` | ${i.nl} | ${i.categorie} | ${cel(i.uitleg)} | ${cel(i.animaties.join(', ')) || 'nee'} | ${cel(i.eigenschappen.join(', ')) || 'zie bestand'} | ${ja(i.geo)} | ${ja(i.niveaus.includes('detailed') || i.type === 'scene')} | ${ja(i.formats.includes('news'))} | ${ja(i.formats.includes('explainer'))} | ${i.waar !== 'hier' || !i.approved || type === 'composition' ? 'niet geteld' : gebruikt(i)} | ${merk(i)} | ${cel(i.beperkingen.join('. ')) || 'geen bekend'} | \`${i.bestand}\` |`);
  }
}
else { console.log('Gebruik: node scripts/bibliotheek.ts zoek "<onderwerp>" | toon <id> | lijst [--type object] | json | inventaris'); process.exit(opdracht ? 1 : 0); }
