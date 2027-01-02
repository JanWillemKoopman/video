import type {Categorie, Item} from './soorten.ts';

/** Onderdelen die nu alleen op de branch van The World Explained staan, bekeken op commit c9a4b4c. Haal ze hier weg zodra die branch in main zit en zet ze dan in `objecten.ts`. */
const BRANCH = 'claude/explainer-1-0';
type Rij = [id: string, naam: string, nl: string, c: Categorie, nlw: string, enw: string, onderwerpen: string, bestand: string, maker: string, let_op: string, opvolger?: string];
const RIJEN: Rij[] = [
  ['b3-pumpjack', 'Pumpjack', 'Jaknikker', 'energy', 'jaknikker, olie, oliewinning, olieveld, pomp, olieprijzen', 'pumpjack, oil, oil field, extraction, oil price', 'olieprijzen, OPEC', 'src/atelier/jaknikker.ts', 'maakJaknikker', 'Beweegt via `stand(hoek)`. Alleen op land'],
  ['b3-derrick', 'Land derrick', 'Boortoren op land', 'energy', 'boortoren, olie, gas, boring', 'derrick, oil, gas, drilling', 'oliewinning', 'src/atelier/b3/voorwerpen.ts', 'maakBoortoren', 'Ongeveer 5 eenheden hoog, niet op ware grootte'],
  ['b3-barrel', 'Oil barrel', 'Olievat', 'economy', 'olievat, vat, vaten, olie, olieprijs, olieprijzen', 'barrel, oil barrel, oil price', 'olieprijzen, OPEC', 'src/atelier/b3/voorwerpen.ts', 'vatMetDoppen', 'Eén vorm voor veel exemplaren tegelijk'],
  ['b3-tanker', 'Small tanker', 'Kleine tanker', 'maritime', 'tanker, olietanker, schip, vloot', 'tanker, oil tanker, fleet', 'Hormuz, sancties', 'src/atelier/b3/voorwerpen.ts', 'maakTanker', '10 eenheden lang en eenvoudig. Gemaakt om een vloot te tellen', 'oil-tanker'],
  ['b3-aircraft', 'Transport aircraft', 'Transportvliegtuig', 'aviation', 'transportvliegtuig, vliegtuig, uitzetting', 'transport aircraft, airplane', 'uitlevering', 'src/atelier/b3/vliegtuig.ts', 'maakVliegtuig', 'Lengte 1, klein in beeld', 'passenger-aircraft'],
  ['b3-worker', 'Worker', 'Vakman', 'people', 'mens, mensen, werknemer, vakman, arbeider', 'person, people, worker', 'banen, personeelstekort', 'src/atelier/b3/voorwerpen.ts', 'maakVakman', 'Een telteken zonder gezicht, geen echt persoon'],
  ['b3-gate', 'Boom gate', 'Slagboom', 'infrastructure', 'slagboom, grens, sancties, blokkade', 'boom gate, barrier, border, sanctions', 'sancties, grens', 'src/atelier/b3/voorwerpen.ts', 'maakSlagboom', 'Dicht met `zet(1)`'],
  ['b3-glass', 'Glass and spout', 'Glas met uitloop', 'energy', 'glas, olie, vloeistof, kwaliteit', 'glass, oil, liquid', 'zware olie', 'src/atelier/b3/voorwerpen.ts', 'maakUitloop', 'Voor het tonen van dikke en dunne olie'],
  ['b3-handcuffs', 'Handcuffs', 'Handboeien', 'people', 'handboeien, arrestatie', 'handcuffs, arrest', 'arrestatie', 'src/atelier/b3/onderdelen.ts', 'maakHandboeien', 'Teken voor een arrestatie, niet voor schuld'],
  ['b3-document', 'Paper document', 'Document', 'media', 'document, papier, citaat, rapport', 'document, paper, quote, report', 'rechtszaak', 'src/atelier/b3/onderdelen.ts', 'papier', 'Alleen met een letterlijke zin uit een echt document'],
  ['b3-count-field', 'Count field', 'Telveld', 'data', 'aantal, tellen, aandeel, hoeveelheid', 'count, share, quantity, pictogram chart', 'aandeel', 'src/atelier/b3/onderdelen.ts', 'telveld', 'Werkt met elke vorm zonder eigen kleuren'],
  ['b3-fleet', 'Fleet', 'Vloot', 'maritime', 'vloot, schepen, aandeel, scheepvaart', 'fleet, ships, share, shipping', 'schaduwvloot, internationale scheepvaart', 'src/atelier/b3/onderdelen.ts', 'vloot', 'Verhouding tussen schepen, geen route'],
  ['b3-earth', 'Relief earth', 'Wereldbol', 'geography', 'wereldbol, aarde, land uitlichten', 'globe, earth, highlight country', '', 'src/atelier/b3/aarde.ts', 'aarde', 'Een heel toneel, geen los voorwerp'],
  ['b3-terrain', 'City and terrain', 'Stad met terrein', 'geography', 'stad, terrein, reliëf, gebouwen', 'city, terrain, relief, buildings', '', 'src/atelier/b3/stad.ts', 'stad', 'Vraagt eigen kaartdata per plek'],
  ['b3-oil-section', 'Oil field cross-section', 'Doorsnede olieveld', 'energy', 'doorsnede, ondergrond, olieveld, reservoir, oliewinning, olieprijzen', 'cross-section, underground, reservoir, oil field', 'oliewinning', 'src/atelier/b3/olie.ts', 'olie', 'Een heel toneel, alleen op land'],
];
const w = (s: string) => s.split(', ').filter(Boolean);
export const ELDERS: Item[] = RIJEN.map(([id, naam, nl, categorie, a, b, c, bestand, maker, let_op, opvolger]) => ({
  id, naam, nl, categorie, type: ['b3-earth', 'b3-terrain', 'b3-oil-section'].includes(id) ? 'scene' : 'object', uitleg: `${nl} in stijl B3, gemaakt voor The World Explained.`, nlWoorden: w(a), enWoorden: w(b), onderwerpen: w(c), formats: ['explainer'], niveaus: ['detailed'], animaties: [], eigenschappen: [], geo: false,
  bestand, voorbeeld: `import {${maker}} from '${bestand}'`, techniek: 'Three.js in B3.', beperkingen: [`Staat niet op deze branch, alleen op ${BRANCH}`, let_op], telefoon: 'Niet door de bibliotheek beoordeeld', status: 'experimental', approved: false, waar: BRANCH, ...(opvolger && {opvolger}),
}));
