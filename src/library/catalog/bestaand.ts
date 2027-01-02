import {GEOEFFECTEN} from '../../geo/soorten.ts';
import {GEBOUWEN, VORMEN} from '../../kaart/verhaalsoorten.ts';
import {COMPOSITIES, VORMNAMEN} from '../../visuals/composities.ts';
import {EFFECTEN} from '../../visuals/effecten.ts';
import {REGISTER} from '../../visuals/soorten.ts';
import type {Categorie, Item} from './soorten.ts';

/**
 * Alles wat al vóór de bibliotheek bestond. De lijsten komen rechtstreeks uit de bestaande registers, dus een nieuw effect of een nieuwe
 * visual staat hier vanzelf bij. Alleen de zoekwoorden zijn met de hand toegevoegd.
 */
const rest = {approved: true, status: 'approved' as const, waar: 'hier', telefoon: 'Gebruikt in goedgekeurde afleveringen', beperkingen: [] as string[], onderwerpen: [] as string[], niveaus: [] as ('map' | 'detailed')[]} satisfies Partial<Item>;
const VLIEGT = ['jet', 'vliegtuig', 'drone', 'vleugeldrone', 'helikopter', 'raket'];
const w = (s: string) => s.split(', ').filter(Boolean);
/** id: [Engels, Nederlands, categorie, zoekwoorden NL, zoekwoorden EN, onderwerpen, opvolger] */
type Rij = [string, string, Categorie, string, string, string, string?];
/** Een voorwerp zonder rij hier staat ook in de catalogus, op zijn eigen naam. Voeg dan zoekwoorden toe. */
const VOORWERP: Partial<Record<(typeof VORMEN)[number] | (typeof GEBOUWEN)[number], Rij>> = {
  jet: ['Fighter jet', 'Straaljager', 'military', 'straaljager, gevechtsvliegtuig, luchtmacht, luchtaanval', 'fighter jet, warplane, air force, airstrike', 'luchtaanval, no-fly zone'],
  vliegtuig: ['Airplane', 'Vliegtuig', 'aviation', 'vliegtuig, vlucht, luchtvaart, reizen', 'airplane, flight, aviation, travel', 'evacuatie, diplomatie', 'passenger-aircraft'],
  drone: ['Delta-wing drone', 'Drone', 'military', 'drone, drones, droneaanval', 'drone, drones, drone attack', 'droneaanval, luchtruim'],
  helikopter: ['Helicopter', 'Helikopter', 'aviation', 'helikopter, redding, leger', 'helicopter, rescue', 'reddingsactie'],
  raket: ['Missile', 'Raket', 'military', 'raket, raketaanval, ballistisch', 'missile, rocket, missile strike', 'raketaanval'],
  schip: ['Cargo ship', 'Vrachtschip', 'maritime', 'schip, schepen, vrachtschip, scheepvaart, handel', 'ship, cargo ship, shipping, trade', 'zeehandel, internationale scheepvaart', 'container-ship'],
  tanker: ['Tanker', 'Tanker', 'maritime', 'tanker, olietanker, olie, schip, scheepvaart', 'tanker, oil tanker, oil, shipping', 'Hormuz, sancties, olieprijzen', 'oil-tanker'],
  tank: ['Tank', 'Tank', 'military', 'tank, leger, grondoorlog', 'tank, army, ground war', 'invasie, front'],
  vrachtwagen: ['Truck', 'Vrachtwagen', 'vehicles', 'vrachtwagen, truck, vervoer, goederen, hulpkonvooi', 'truck, lorry, freight, aid convoy', 'grensblokkade, noodhulp'],
  bus: ['City bus', 'Stadsbus', 'vehicles', 'bus, stadsvervoer, openbaar vervoer', 'bus, public transport', 'staking'],
  auto: ['Car', 'Auto', 'vehicles', 'auto, verkeer, file', 'car, traffic, traffic jam', 'verkeer, grens'],
  politieauto: ['Police car', 'Politieauto', 'vehicles', 'politieauto, politie', 'police car, police', 'arrestatie'],
  trein: ['Train', 'Trein', 'vehicles', 'trein, spoor, spoorlijn', 'train, railway, rail', 'spoorstaking, goederenvervoer'],
  doos: ['Box', 'Doos', 'economy', 'doos, pakket, hulpgoederen', 'box, parcel, aid', 'noodhulp, webwinkel'],
  munt: ['Coin', 'Munt', 'economy', 'munt, geld, euro, dollar', 'coin, money', 'begroting, steun'],
  chip: ['Computer chip', 'Computerchip', 'technology', 'chip, chips, halfgeleider, technologie', 'chip, semiconductor, technology', 'chipexport, kunstmatige intelligentie'],
  bal: ['Football', 'Voetbal', 'people', 'bal, voetbal, sport', 'ball, football, soccer, sport', 'WK, EK'],
  vleugeldrone: ['Fixed-wing drone', 'Vleugeldrone', 'military', 'vleugeldrone, drone', 'fixed-wing drone, drone', 'Cuba'],
  versperring: ['Road block', 'Wegversperring', 'infrastructure', 'wegversperring, blokkade, grens, dicht', 'road block, barrier, blockade, border', 'grenssluiting'],
  touringcar: ['Coach', 'Touringcar', 'vehicles', 'touringcar, bus, gevangenenruil, evacuatie', 'coach, bus, prisoner swap, evacuation', 'gevangenenruil, evacuatie'],
  fabriek: ['Factory', 'Fabriek', 'industry', 'fabriek, industrie, productie', 'factory, plant, industry', 'sluiting, staal, auto-industrie'],
  stad: ['City block', 'Stadsblok', 'buildings', 'stad, gebouwen, woningen', 'city, buildings, housing', 'woningnood'],
  stadion: ['Stadium', 'Stadion', 'buildings', 'stadion, sport, wedstrijd', 'stadium, sport, match', 'WK, concert'],
  parlement: ['Parliament', 'Parlement', 'buildings', 'parlement, regering, politiek, verkiezingen, wet', 'parliament, government, politics, election, law', 'verkiezingen, stemming'],
  datacentrum: ['Data centre', 'Datacentrum', 'technology', 'datacentrum, servers, internet', 'data centre, data center, servers, internet', 'kunstmatige intelligentie, stroomverbruik'],
  ambassade: ['Embassy', 'Ambassade', 'buildings', 'ambassade, diplomatie', 'embassy, diplomacy', 'diplomatieke rel'],
  haven: ['Port with crane', 'Haven met kraan', 'infrastructure', 'haven, kraan, containers, handel, overslag', 'port, harbour, crane, containers, trade', 'wereldhandel, importheffingen', 'harbour-crane'],
  werf: ['Shipyard', 'Scheepswerf', 'industry', 'werf, scheepswerf, scheepsbouw', 'shipyard, shipbuilding', 'marine, scheepsbouw'],
  azadi: ['Azadi Tower', 'Azaditoren', 'buildings', 'azaditoren, teheran, iran', 'azadi tower, tehran, iran', 'Iran'],
};
const objecten = [...VORMEN, ...GEBOUWEN].map((id): Item => {
  const [naam, nl, categorie, a, b, c, opvolger] = VOORWERP[id] ?? ([id, id, 'geography', id, id, ''] as Rij), gebouw = (GEBOUWEN as readonly string[]).includes(id);
  return {...rest, id, naam, nl, categorie, type: 'object', uitleg: gebouw ? 'Gebouw op de kaart, in vlakken met een lichte en een donkere kant.' : 'Klein voorwerp op de kaart, in vlakken met een lichte en een donkere kant.', nlWoorden: w(a), enWoorden: w(b), onderwerpen: w(c),
    formats: ['news'], niveaus: ['map'], animaties: gebouw ? ['omhoogkomen'] : VLIEGT.includes(id) ? ['route volgen', 'groep', 'aanval met baan'] : ['route volgen', 'groep'], eigenschappen: gebouw ? ['plaats', 'maat', 'draai', 'kleur'] : ['plaats', 'aantal', 'maat', 'spreiding', 'richting', 'kleur'], geo: true,
    bestand: 'src/kaart/vormen.ts', voorbeeld: gebouw ? `{"soort": "bouwsel", "vorm": "${id}", ...} in markeringen` : `{"soort": "eenheden", "vorm": "${id}", ...} in markeringen`, techniek: 'Canvas 2D, met de hand getekende vlakken. Geen 3D-uitvoering.', beperkingen: ['Alleen voor de kaart, niet voor een close-up', ...(opvolger ? [`De bibliotheek heeft een verfijndere opvolger: ${opvolger}`] : [])], ...(opvolger && {opvolger})};
});

const GEOWOORD: Record<string, [string, string, string]> = {
  G01: ['kaart, landen vergelijken, percentage', 'choropleth, compare countries', ''], G02: ['aantallen, cirkels', 'proportional symbols, numbers', ''], G03: ['cijfers op de kaart', 'numbers on map', ''], G04: ['focus, land uitlichten', 'focus, highlight country', ''],
  G05: ['stromen, handel, import, export, geld, migratie, wereldhandel', 'flows, trade, import, export, migration, global trade', 'wereldhandel, vluchtelingen, import en export'], G06: ['dichtheid, hittekaart', 'heatmap, density', ''],
  G07: ['vlucht, vliegroute, luchtvaart, vliegtuig', 'flight, flight route, aviation', 'internationale luchtvaart'], G08: ['zeeroute, vaarroute, scheepvaart, schip, zeestraat, kanaal', 'sea route, shipping, strait, canal', 'internationale scheepvaart, Hormuz, Suezkanaal, olieprijzen'],
  G09: ['weg, spoorlijn, landroute', 'road, railway, land route', ''], G10: ['omleiding, omvaren, vertraging, kanaal', 'diversion, detour, delay, canal', 'Suezkanaal, Kaap de Goede Hoop, scheepvaart'], G11: ['blokkade, afgesloten, dicht', 'blockade, closed, interruption', 'Hormuz, Suezkanaal'], G12: ['netwerk, verbindingen, bestemmingen', 'network, connections, destinations', 'luchtvaart, scheepvaart, wereldhandel'],
  G13: ['uitbreiding, gebied groeit', 'expansion, area grows', ''], G14: ['krimp, gebied krimpt', 'reduction, area shrinks', ''], G15: ['front, kustlijn, grens verschuift', 'front line, coastline, moving border', ''], G16: ['satellietbeeld, voor en na', 'satellite, before and after', ''], G17: ['reconstructie, tijdlijn op de kaart', 'reconstruction, timeline', ''], G18: ['bouw, infrastructuur, dam, snelweg', 'construction, infrastructure, dam, road', ''],
  G19: ['betwist gebied', 'disputed territory', ''], G20: ['controle, bezet gebied', 'control, occupied territory', ''], G21: ['straal, afstand, bereik', 'radius, distance, range', ''], G22: ['verboden gebied, sperzone', 'restricted zone, no-go area', ''], G23: ['oppervlakte vergelijken, grootte', 'compare size, area', ''],
  G24: ['vulkaan, uitbarsting', 'volcano, eruption', ''], G25: ['bosbrand, natuurbrand', 'wildfire, forest fire', ''], G26: ['overstroming, watersnood', 'flood, flooding', ''], G27: ['aardbeving, beving', 'earthquake', ''], G28: ['storm, orkaan, cycloon', 'storm, hurricane, cyclone', ''], G29: ['weerfront, kou, hitte', 'weather front, cold, heat', ''],
};
const geo = GEOEFFECTEN.map((g): Item => { const [a, b, c] = GEOWOORD[g.nr] ?? ['', '', '']; return {...rest, id: g.nr, naam: g.naam, nl: g.naam, categorie: ({cijfers: 'data', natuur: 'nature'} as Record<string, Categorie>)[g.pakket] ?? 'geography', type: 'geo', uitleg: `Voor ${g.gebruik}.`, nlWoorden: w(a), enWoorden: w(b), onderwerpen: w(c), formats: ['news'], animaties: ['opbouw op een gesproken woord'], eigenschappen: [g.hoe], geo: true, bestand: 'src/geo/soorten.ts', voorbeeld: `{"soort": "${g.soort}", ...} in geo`, techniek: 'Canvas 2D, met vaste controle op bron en peildatum.', demo: `node scripts/geoeffecten.ts --soort ${g.nr}`}; });

const VISUALWOORD: Partial<Record<keyof typeof REGISTER, string>> = {
  trend: 'grafiek, lijngrafiek, prijs, olieprijzen, prijzen, koers, chart, line chart, price, oil price', groei: 'stijging, daling, prijzen, increase, decrease', geldstromen: 'geld, begroting, money, budget', versus: 'vergelijking, comparison', ranglijst: 'ranking, staafdiagram, bar chart', aandeel: 'percentage, share', omleiding: 'omvaren, vertraging, scheepvaart, delay, detour',
  kerncijfer: 'getal, cijfer, number, figure', tijdlijn: 'timeline, geschiedenis, history', schaal: 'grootte, oppervlakte, size', reisroute: 'reis, vlucht, journey', video: 'clip, nieuwsbeeld, footage', foto: 'photo', quote: 'citaat', object: 'onderdelen, uitleg, parts, explain', netwerk: 'relaties, network, handel',
};
const visuals = (Object.keys(REGISTER) as (keyof typeof REGISTER)[]).map((id): Item => { const r = REGISTER[id]; return {...rest, id: `visual-${id}`, naam: r.naam, nl: r.naam, categorie: ['cijfer', 'verdeling'].includes(r.groep) ? 'data' : 'media', type: 'visual', uitleg: `Voor ${r.gebruik}.`, nlWoorden: [r.naam.toLowerCase(), ...w(VISUALWOORD[id] ?? '')], enWoorden: [], formats: ['news'], animaties: ['opbouw op een gesproken woord'], eigenschappen: [r.nodig], geo: false, bestand: 'src/visuals/soorten.ts', voorbeeld: `{"soort": "${id}", ...} in visuals`, techniek: 'React en SVG boven de kaart.', demo: `node scripts/visuals.ts --soort ${id}`}; });
const effecten = (Object.keys(EFFECTEN) as (keyof typeof EFFECTEN)[]).map((id): Item => { const r = EFFECTEN[id]; return {...rest, id: r.nr, naam: r.naam, nl: r.naam, categorie: 'effect', type: 'effect', uitleg: `Voor ${r.gebruik}.`, nlWoorden: [r.naam.toLowerCase()], enWoorden: [], formats: ['news'], animaties: ['op een gesproken woord'], eigenschappen: [], geo: false, bestand: 'src/visuals/effecten.ts', voorbeeld: `{"soort": "${id}", ...} in effecten van een visual`, techniek: 'React en SVG.', demo: `node scripts/effecten.ts --soort ${r.nr}`}; });
const composities: Item[] = [{...rest, id: 'C01', naam: 'Map only', nl: 'Alleen de kaart', categorie: 'layout', type: 'composition', uitleg: 'Voor een zin die de kaart helemaal zelf vertelt.', nlWoorden: ['kaart'], enWoorden: ['map only'], formats: ['news'], animaties: [], eigenschappen: [], geo: false, bestand: 'src/visuals/composities.ts', voorbeeld: 'Zet bij die zin geen visual', techniek: 'De kaart vult altijd het scherm.', demo: 'node scripts/composities.ts --soort C01'}, ...VORMNAMEN.map((id): Item => { const r = COMPOSITIES[id]; return {...rest, id: r.nr, naam: r.naam, nl: r.naam, categorie: 'layout', type: 'composition', uitleg: `Voor ${r.gebruik}. Niet als ${r.mijd}.`, nlWoorden: [], enWoorden: [r.naam.toLowerCase()], formats: ['news'], animaties: ['verplaatsen'], eigenschappen: [], geo: false, bestand: 'src/visuals/composities.ts', voorbeeld: `"compositie": [{"vorm": "${id}", ...}]`, techniek: 'Vaste plekken en maten.', demo: `node scripts/composities.ts --soort ${r.nr}`}; })];
export const BESTAAND: Item[] = [...objecten, ...geo, ...visuals, ...effecten, ...composities];
