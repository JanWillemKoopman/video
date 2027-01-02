/**
 * Voorbeelden voor scripts/camerademo.ts. Geen enkel voorbeeld noemt een cameracoördinaat of een zoom: er staat alleen in wat er te
 * zien moet zijn. De situaties zijn bedacht om de camera te testen en vormen samen geen nieuws.
 */
type Plek = [number, number];
type Punt = {naam: string; plaats: Plek; klein?: boolean; bij?: string; tot?: string};
export type Cameravoorbeeld = {
  id: string; naam: string; /** Wat dit voorbeeld bewijst. */ test: string; zin: string; na?: number;
  /** Leeg als de camera alles zelf uit de inhoud haalt. */ camera?: {op: string; toon: {kern: unknown[]; erbij?: unknown[]; steun?: unknown[]; nabij?: 'bol'; vergelijk?: boolean; waarom: string}}[];
  punten?: Punt[]; uitlichten?: {gebied: string; bij: string}[]; geo?: object[]; objecten?: object[]; visuals?: {v: object; in?: object}[];
};
const ROUTE = {bron: 'Shortest path, own calculation', maker: 'scripts/camerademo.ts', aard: 'berekend', peildatum: '2026', onzeker: 'De weg is schematisch', voorwaarden: 'Eigen berekening'} as const;
const LUCHTFOTO = {bron: 'Beeldmateriaal Nederland', maker: 'Beeldmateriaal Nederland', aard: 'gemeten', peildatum: '2016 to 2025', voorwaarden: 'CC BY 4.0'} as const;

export const CAMERAVOORBEELDEN: Cameravoorbeeld[] = [
  {id: 'eiland', naam: 'Small island', test: 'Een klein eiland. Het land zelf is te klein om te zien, dus telt de omgeving', zin: 'Malta is a tiny country in the middle of the Mediterranean.', punten: [{naam: 'Malta', plaats: [14.43, 35.89]}]},
  {id: 'groot', naam: 'Huge country', test: 'Een zeer groot land dat over de datumgrens loopt', zin: 'Russia is so large that it covers eleven time zones.', punten: [{naam: 'Russia', plaats: [96, 62]}]},
  {id: 'smal', naam: 'Long, narrow country', test: 'Een lang en smal land', zin: 'Chile is more than four thousand kilometers long but very narrow.', punten: [{naam: 'Chile', plaats: [-71, -35.5]}]},
  {id: 'landen', naam: 'Small neighbours', test: 'Drie kleine landen die alle drie leesbaar moeten zijn', zin: 'Belgium, the Netherlands and Luxembourg work closely together.', punten: [{naam: 'Belgium', plaats: [4.6, 50.6]}, {naam: 'Netherlands', plaats: [5.6, 52.3]}, {naam: 'Luxembourg', plaats: [6.1, 49.75]}]},
  {id: 'portret', naam: 'City beside a portrait', test: 'Een stad naast een groot portret', zin: 'This is Moscow with a large portrait standing next to it.', punten: [{naam: 'Moscow', plaats: [37.62, 55.75]}],
    visuals: [{v: {soort: 'portret', beeld: 'poetin', naam: 'Vladimir Putin', rol: 'President of Russia', bij: 'large'}, in: {vorm: 'rechts'}}]},
  {id: 'route', naam: 'Route between continents', test: 'Een route tussen twee werelddelen, met de bolling van de aarde', zin: 'A flight leaves Johannesburg and crosses the ocean to São Paulo.', na: 1.2,
    punten: [{naam: 'Johannesburg', plaats: [28.05, -26.2], klein: true}, {naam: 'São Paulo', plaats: [-46.63, -23.55], klein: true}],
    geo: [{soort: 'reis', titel: 'Johannesburg to São Paulo', wijze: 'vlucht', weg: 'schematisch', trajecten: [{punten: [[28.05, -26.2], [-46.63, -23.55]]}], voertuig: 'vliegtuig', maat: 0.13, aankomstBij: 'Paulo', herkomst: ROUTE, bij: 'leaves'}]},
  {id: 'beweegt', naam: 'Area behind a moving visual', test: 'Een land terwijl een visual kleiner wordt en verplaatst', zin: 'Greece starts behind a very large photo and then the photo moves out of the way of the map.', na: 1.2, punten: [{naam: 'Greece', plaats: [22, 39.3]}],
    visuals: [{v: {soort: 'foto', beeld: 'toscane', titel: 'Test image', label: 'File', focus: [0.5, 0.5], bij: 'starts'}, in: {vorm: 'groot', dan: [{bij: 'then', vorm: 'laag'}]}}]},
  {id: 'vergelijk', naam: 'Satellite comparison', test: 'Twee satellietbeelden met exact dezelfde uitsnede', zin: 'This is the river Maas in 2016 and this is the same stretch in 2025.', na: 1.2,
    geo: [{soort: 'satelliet', titel: 'River Maas, Limburg', beelden: [{data: 'maas-2016', tijd: '2016', bij: 'begin'}, {data: 'maas-2025', tijd: '2025', bij: 'same'}], herkomst: LUCHTFOTO, bij: 'begin'}]},
  {id: 'datumgrens', naam: 'Across the date line', test: 'Twee plekken aan weerszijden van de datumgrens', zin: 'Suva and Apia are neighbours but their calendars once differed by a day.', punten: [{naam: 'Suva', plaats: [178.44, -18.14]}, {naam: 'Apia', plaats: [-171.77, -13.83]}]},
  {id: 'bol', naam: 'Detail to globe', test: 'Van een plek naar de hele aarde, zonder te verdwalen', zin: 'This small harbor in Rotterdam is connected by ship to every part of the whole world.', na: 1.2, punten: [{naam: 'Rotterdam', plaats: [4.14, 51.95], klein: true}],
    camera: [{op: 'begin', toon: {kern: [{plaats: [4.14, 51.95], km: 20, naam: 'Harbor'}], waarom: 'De haven zelf is het begin van het verhaal'}}, {op: 'connected', toon: {kern: ['Rotterdam'], nabij: 'bol', waarom: 'De verbinding met de hele wereld vraagt om de bol'}}]},
  {id: 'stap', naam: 'Continent, country, city', test: 'In drie stappen dichterbij: werelddeel, land en stad', zin: 'In Africa we go first to a country called Kenya and then to its capital city Nairobi.', na: 1.4,
    punten: [{naam: 'Kenya', plaats: [37.9, 0.6], bij: 'Kenya', tot: 'capital'}, {naam: 'Nairobi', plaats: [36.82, -1.29], bij: 'capital'}],
    camera: [{op: 'begin', toon: {kern: [{werelddeel: 'Africa'}], waarom: 'De kijker weet eerst op welk werelddeel hij is'}}, {op: 'called', toon: {kern: [{land: 'Kenya'}], waarom: 'Daarna komt het land in beeld'}}, {op: 'capital', toon: {kern: [{stad: 'Nairobi', land: 'Kenya'}], waarom: 'De stad is het eindpunt'}}]},
  {id: 'pool', naam: 'Close to the pole', test: 'Een plek vlak bij de Noordpool, zonder scheve kaart', zin: 'Longyearbyen is one of the most northern towns on the planet.', punten: [{naam: 'Longyearbyen', plaats: [15.65, 78.22]}]},
];

const TELLING = {bron: 'Test numbers', maker: 'scripts/camerademo.ts', aard: 'berekend', peildatum: '2026', onzeker: 'Bedachte getallen voor een test', voorwaarden: 'Eigen werk'} as const;
const stad = (naam: string, plaats: Plek, bij?: string): Punt => ({naam, plaats, klein: true, ...(bij ? {bij} : {})});
/** Moeilijke plekken voor namen en getallen, en de overgang van satellietbeeld naar kaart. Draai ze met --set labels. */
export const LABELVOORBEELDEN: Cameravoorbeeld[] = [
  {id: 'balkan', naam: 'Seven small neighbours', test: 'Veel kleine landen dicht bij elkaar', zin: 'Seven small countries on the Balkans want to work together much more closely.',
    punten: [{naam: 'Slovenia', plaats: [14.8, 46.1]}, {naam: 'Croatia', plaats: [16.4, 45.6]}, {naam: 'Bosnia and Herzegovina', plaats: [17.8, 44.2]}, {naam: 'Montenegro', plaats: [19.3, 42.8]}, {naam: 'Kosovo', plaats: [20.9, 42.6]}, {naam: 'Albania', plaats: [20.1, 41.1]}, {naam: 'North Macedonia', plaats: [21.7, 41.6]}]},
  {id: 'randstad', naam: 'Cities close together', test: 'Vijf steden in hetzelfde gebied', zin: 'Amsterdam, Haarlem, Leiden, The Hague and Rotterdam are all within one hour of each other.',
    punten: [stad('Amsterdam', [4.9, 52.37]), stad('Haarlem', [4.64, 52.38]), stad('Leiden', [4.49, 52.16]), stad('The Hague', [4.31, 52.08]), stad('Rotterdam', [4.48, 51.92])]},
  {id: 'lang', naam: 'Very long names', test: 'Lange plaatsnamen naast elkaar en vlak bij de rand', zin: 'Two cities on this coast have some of the longest names in the world.',
    punten: [stad('Sri Jayawardenepura Kotte', [79.89, 6.89]), stad('Thiruvananthapuram', [76.95, 8.52]), stad('Tiruchirappalli', [78.69, 10.79])]},
  {id: 'cijfers', naam: 'Three numbers, one place', test: 'Drie cijfers bij dezelfde plek', zin: 'Food, medicine and fuel all arrive in the same city, day after day.', na: 1,
    punten: [stad('Port Sudan', [37.22, 19.62])],
    geo: [{soort: 'reis', titel: 'Aid to Port Sudan', wijze: 'verbinding', weg: 'schematisch', herkomst: TELLING, bij: 'begin', trajecten: [
      {punten: [[39.19, 21.49], [37.22, 19.62]], naam: '1,200 tons of food', bij: 'Food'}, {punten: [[31.24, 30.04], [37.22, 19.62]], naam: '85 tons of medicine', bij: 'medicine'}, {punten: [[39.19, 21.49], [37.22, 19.62]], naam: '40,000 liters of fuel', bij: 'fuel'}]}]},
  {id: 'eiland-steden', naam: 'Small island, three names', test: 'Een klein eiland met het land en twee plaatsen erop', zin: 'On the small island of Malta the capital Valletta is very close to Mdina.',
    punten: [{naam: 'Malta', plaats: [14.43, 35.89]}, stad('Valletta', [14.514, 35.899], 'capital'), stad('Mdina', [14.403, 35.886], 'Mdina')]},
  {id: 'foto', naam: 'Photo over the map', test: 'Een foto die een deel van de kaart bedekt, met plaatsen eromheen', zin: 'In Italy a large photo covers the map while Rome, Naples and Florence have to stay visible.', na: 1,
    punten: [{naam: 'Italy', plaats: [12.5, 43]}, stad('Rome', [12.48, 41.89], 'Rome'), stad('Naples', [14.27, 40.85], 'Naples'), stad('Florence', [11.25, 43.77], 'Florence')],
    visuals: [{v: {soort: 'foto', beeld: 'toscane', titel: 'Test image', label: 'File', focus: [0.5, 0.5], bij: 'photo'}, in: {vorm: 'laag'}}]},
  {id: 'routes', naam: 'Routes with labels', test: 'Meer routes met een getal, en namen aan beide kanten', zin: 'Planes from Paris, Madrid and Rome bring thousands of people back to Algiers.', na: 1.2,
    punten: [stad('Paris', [2.35, 48.86]), stad('Madrid', [-3.7, 40.42]), stad('Rome', [12.48, 41.89]), stad('Algiers', [3.06, 36.75])],
    geo: [{soort: 'reis', titel: 'Flights to Algiers', wijze: 'verbinding', weg: 'schematisch', herkomst: TELLING, bij: 'begin', trajecten: [
      {punten: [[2.35, 48.86], [3.06, 36.75]], naam: '4,100 people', bij: 'Paris'}, {punten: [[-3.7, 40.42], [3.06, 36.75]], naam: '950 people', bij: 'Madrid'}, {punten: [[12.48, 41.89], [3.06, 36.75]], naam: '1,300 people', bij: 'Rome'}]}]},
  {id: 'satelliet', naam: 'Satellite to map and back', test: 'Van satellietbeeld naar de gewone kaart en weer terug, zonder zichtbare rand', zin: 'This is the river Maas from above, this is where it is in Europe, and now we go back down to the river again.', na: 1.4,
    punten: [stad('Maastricht', [5.69, 50.85], 'Europe')],
    camera: [{op: 'begin', toon: {kern: [{plaats: [5.79, 51.05], km: 4, naam: 'River Maas'}], waarom: 'De rivier van dichtbij is het begin'}}, {op: 'where', toon: {kern: [{land: 'Netherlands'}], waarom: 'De kijker ziet waar de rivier ligt'}}, {op: 'back', toon: {kern: [{plaats: [5.79, 51.05], km: 4, naam: 'River Maas'}], waarom: 'Terug naar dezelfde plek'}}],
    geo: [['begin', 'where'], ['back', 'eind']].map(([bij, tot]) => ({soort: 'satelliet', titel: 'River Maas, Limburg', beelden: [{data: 'maas-2025', tijd: '2025', bij}], herkomst: LUCHTFOTO, bij, tot}))},
  {id: 'langs', naam: 'Names during a move', test: 'Een camerabeweging waarin steeds andere namen in beeld komen', zin: 'The journey starts in Lisbon, goes on to Barcelona and Marseille and then ends in Vienna.', na: 1.2,
    punten: [stad('Lisbon', [-9.14, 38.72]), stad('Barcelona', [2.17, 41.39], 'Barcelona'), stad('Marseille', [5.37, 43.3], 'Marseille'), stad('Vienna', [16.37, 48.21], 'Vienna')],
    camera: [{op: 'begin', toon: {kern: [{stad: 'Lisbon', land: 'Portugal'}], waarom: 'Daar begint de reis van dit voorbeeld'}}, {op: 'Barcelona', toon: {kern: ['Barcelona', 'Marseille'], waarom: 'De twee steden halverwege'}}, {op: 'ends', toon: {kern: ['Vienna'], waarom: 'Daar eindigt de reis van dit voorbeeld'}}]},
  {id: 'vol', naam: 'Not enough room', test: 'Meer namen dan er passen. Dan wijkt het minst belangrijke en raakt niets elkaar', zin: 'All of these cities in the Ruhr area grew together into one enormous city.',
    punten: ([['Duisburg', 6.76, 51.43], ['Oberhausen', 6.86, 51.47], ['Mülheim', 6.88, 51.43], ['Essen', 7.01, 51.46], ['Bottrop', 6.93, 51.52], ['Gladbeck', 6.99, 51.57], ['Gelsenkirchen', 7.1, 51.51], ['Herne', 7.22, 51.54], ['Bochum', 7.22, 51.48], ['Witten', 7.34, 51.44], ['Castrop-Rauxel', 7.31, 51.55], ['Dortmund', 7.47, 51.51]] as [string, number, number][]).map(([n, x, y]) => stad(n, [x, y])),
    camera: [{op: 'begin', toon: {kern: [{plaats: [7.11, 51.49], km: 45, naam: 'Ruhr area'}], waarom: 'Het hele gebied, ook al past niet elke naam erin'}}]},
];

const OVERLEG = {bron: 'Test links', maker: 'scripts/camerademo.ts', aard: 'illustratief', peildatum: '2026', onzeker: 'Bedachte verbindingen voor een test', voorwaarden: 'Eigen werk'} as const;
const naar = (doel: Plek, rij: [string, Plek, string][]) => rij.map(([naam, plek, bij]) => ({punten: [plek, doel], naam, bij}));
/** Waar hoort een naam te staan als landen klein zijn, dicht op elkaar liggen of deels bedekt zijn? Vanaf versie 10 van het format. Draai ze met --set namen. */
export const NAAMVOORBEELDEN: Cameravoorbeeld[] = [
  {id: 'golf', naam: 'Small Gulf states', test: 'Qatar en Bahrein zijn kleiner dan hun naam', zin: 'Qatar, Bahrain and the United Arab Emirates are close neighbours on the same coast.',
    punten: [{naam: 'Qatar', plaats: [51.14, 25.24]}, {naam: 'Bahrain', plaats: [50.55, 26.06]}, {naam: 'United Arab Emirates', plaats: [54.55, 23.47]}]},
  {id: 'benelux', naam: 'Benelux', test: 'Drie buren, waarvan Luxemburg heel klein is', zin: 'The Netherlands, Belgium and Luxembourg signed the same agreement this week.',
    punten: [{naam: 'Netherlands', plaats: [5.6, 52.3]}, {naam: 'Belgium', plaats: [4.6, 50.6]}, {naam: 'Luxembourg', plaats: [6.08, 49.73]}]},
  {id: 'hormuz', naam: 'Around a strait', test: 'Drie landen rond een zeestraat die zelf ook een naam heeft', zin: 'Iran, Oman and the Emirates all lie around the narrow Strait of Hormuz.',
    punten: [{naam: 'Iran', plaats: [54.93, 32.17]}, {naam: 'Oman', plaats: [56.1, 20.6]}, {naam: 'United Arab Emirates', plaats: [54.55, 23.47]}, stad('Strait of Hormuz', [56.45, 26.55])]},
  {id: 'overleg', naam: 'Talks in one capital', test: 'Vijf landen met een lijn naar dezelfde stad. Elke naam hoort bij zijn eigen land', zin: 'Turkey, Saudi Arabia, Qatar, Egypt and Pakistan are all sending people to Tehran.', na: 1,
    punten: [{naam: 'Tehran', plaats: [51.39, 35.69]}],
    geo: [{soort: 'reis', titel: 'Talks in Tehran', wijze: 'verbinding', weg: 'schematisch', herkomst: OVERLEG, bij: 'begin',
      trajecten: naar([51.39, 35.69], [['Turkey', [32.86, 39.93], 'Turkey'], ['Saudi Arabia', [46.68, 24.71], 'Saudi'], ['Qatar', [51.53, 25.29], 'Qatar'], ['Egypt', [31.24, 30.04], 'Egypt'], ['Pakistan', [73.05, 33.68], 'Pakistan']])}]},
  {id: 'ruhr', naam: 'Ruhr area', test: 'Veel steden op een klein stuk kaart', zin: 'Duisburg, Essen, Bochum and Dortmund grew into one enormous city.',
    punten: [stad('Duisburg', [6.76, 51.43]), stad('Essen', [7.01, 51.46]), stad('Bochum', [7.22, 51.48]), stad('Dortmund', [7.47, 51.51])],
    camera: [{op: 'begin', toon: {kern: [{plaats: [7.11, 51.49], km: 45, naam: 'Ruhr area'}], waarom: 'Het hele gebied in beeld'}}]},
  {id: 'eilanden', naam: 'Small islands', test: 'Eilandstaten die op deze schaal een stip zijn', zin: 'Malta and Cyprus are two small island countries in the same sea.',
    punten: [{naam: 'Malta', plaats: [14.43, 35.89]}, {naam: 'Cyprus', plaats: [33.1, 35.0]}]},
  {id: 'venster', naam: 'Beside a window', test: 'Een klein land vlak boven een groot beeld', zin: 'In Lebanon a photo covers the lower half of the map while the name has to stay readable.', na: 1,
    punten: [{naam: 'Lebanon', plaats: [35.87, 33.92]}, {naam: 'Israel', plaats: [34.9, 31.4]}],
    visuals: [{v: {soort: 'foto', beeld: 'toscane', titel: 'Test image', label: 'File', focus: [0.5, 0.5], bij: 'photo'}, in: {vorm: 'laag'}}]},
  {id: 'voorwerp', naam: 'Object in the way', test: 'Op de plek van de naam staat al een gebouw', zin: 'In Havana there is a large shipyard right where the name would normally be.', na: 1,
    punten: [{naam: 'Havana', plaats: [-82.3348, 23.1443]}], objecten: [{soort: 'bouwsel', vorm: 'werf', richting: 180, plaats: [-82.3348, 23.1443], maat: 0.15, bij: 'begin', tot: 'eind'}]},
];
