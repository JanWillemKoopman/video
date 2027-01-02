/**
 * De catalogus van de grafische bibliotheek raadplegen. Draai dit vóór je een voorwerp, effect of grafiek bouwt.
 *
 *   node scripts/bibliotheek.ts zoek "explainer over de Straat van Hormuz"     (beste onderdelen eerst)
 *   node scripts/bibliotheek.ts zoek "ship" --format news --type object
 *   node scripts/bibliotheek.ts toon oil-tanker                                (alles over één onderdeel, met voorbeeld)
 *   node scripts/bibliotheek.ts lijst --type object                            (alles, per categorie)
 *   node scripts/bibliotheek.ts json                                           (de hele catalogus als JSON)
 */
import {parseArgs} from 'node:util';
import {CATALOGUS, vind, zoek, type Item} from '../src/library/catalog/index.ts';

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
else { console.log('Gebruik: node scripts/bibliotheek.ts zoek "<onderwerp>" | toon <id> | lijst [--type object] | json'); process.exit(opdracht ? 1 : 0); }
