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
