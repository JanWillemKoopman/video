import type {VisualInvoer} from '../src/visuals/soorten.ts';

/**
 * De demonstratie van de composities. Het materiaal komt uit eerdere afleveringen, dus er is niets verzonnen, maar het zijn
 * losse voorbeelden en samen geen aflevering. Elke zin noemt wat er gebeurt en elk woord duurt een derde seconde.
 */
type Weg<T> = T extends unknown ? Omit<T, 'waarom' | 'compositie'> : never;
type Plaatsing = {vorm: string; spiegel?: boolean; magBedekken?: string[]; dan?: {bij: string; vorm: string; spiegel?: boolean}[]};
export type Voorbeeld = {
  nr: string; naam: string; zin: string; na?: number; /** Deel van de zin voor het beeld op het blad. */ blad?: number;
  /** Twee camerastanden, zodat elk voorbeeld ook laat zien wat er gebeurt als de kaart beweegt. */
  camera: {op: string; plaats: [number, number]; breedte: number; hoogte?: number}[];
  punten?: {naam: string; plaats: [number, number]; bij?: string; tot?: string; klein?: boolean}[];
  objecten?: Record<string, unknown>[];
  visuals: {v: Weg<VisualInvoer>; in?: Plaatsing}[];
};
const EC = 'https://europeansting.com/2026/12/30/commission-marks-20-years-of-eu-membership-for-bulgaria-and-romania/';
const AP = 'https://www.cp24.com/news/world/2026/12/30/russia-knocks-out-power-and-water-supply-in-parts-of-ukraine-ahead-of-pow-swap-and-brief-truce/';
const WANG = 'https://fortune.com/2026/12/30/alexandr-wang-meta-apology-humans-so-stupid-leaked-audio/';
const nul = {voor: '', na: '', decimalen: 0};
const wang = {soort: 'portret', beeld: 'wang', naam: 'Alexandr Wang', rol: 'Chief AI Officer, Meta', bij: 'begin'} as const;
const citaat = {soort: 'quote', citaat: 'Humans are so stupid.', spreker: 'Alexandr Wang', rol: 'Speaking last summer', bron: 'Recording published by The New York Times', url: WANG, samen: true} as const;
const seoul = {naam: 'Seoul', plaats: [126.98, 37.57] as [number, number], klein: true};
const kyiv = {naam: 'Kyiv', plaats: [30.52, 50.45] as [number, number], klein: true};

export const VOORBEELDEN: Voorbeeld[] = [
  {nr: 'C01', naam: 'Map only', zin: 'The map alone shows how the planes leave Seoul', camera: [{op: 'begin', plaats: [128, 36.6], breedte: 1500}, {op: 'shows', plaats: [165, 46], breedte: 10500, hoogte: 0.42}], punten: [seoul],
    objecten: [{soort: 'eenheden', vorm: 'vliegtuig', aantal: 4, beweging: 'stroom', vanaf: [126.98, 37.57], plaats: [-104, 40.5], bij: 'shows', duur: 3, maat: 0.09}], visuals: []},
  {nr: 'C02', naam: 'Compact lower', zin: 'The article and the map share the screen', na: 1, camera: [{op: 'begin', plaats: [31, 49], breedte: 1700}, {op: 'map', plaats: [32, 48.6], breedte: 1300}], punten: [kyiv],
    visuals: [{v: {soort: 'artikel', uitgever: 'CP24', kop: 'Russia knocks out power and water supply in parts of Ukraine ahead of POW swap and brief truce', datum: '2026-12-30', url: AP, bij: 'begin'}, in: {vorm: 'laag'}}]},
  {nr: 'C03', naam: 'Large lower', zin: 'A video with a lot of action gets the space', na: 1, camera: [{op: 'begin', plaats: [5.9, 51.4], breedte: 700, hoogte: 0.24}, {op: 'action', plaats: [5.9, 51.2], breedte: 420, hoogte: 0.24}], punten: [{naam: 'Limburg', plaats: [5.95, 51.2], klein: true}],
    visuals: [{v: {soort: 'video', beeld: 'maas', titel: 'Flood in Limburg', label: 'File', focus: [0.5, 0.62], bij: 'begin'}, in: {vorm: 'groot'}}]},
  {nr: 'C04', naam: 'Center focus', zin: 'One chart in the middle gets all the attention', na: 1.2, camera: [{op: 'begin', plaats: [25.3, 44.6], breedte: 1500, hoogte: 0.22}, {op: 'middle', plaats: [25.3, 43.8], breedte: 1100, hoogte: 0.22}], punten: [{naam: 'Sofia', plaats: [23.32, 42.7], klein: true}],
    visuals: [{v: {soort: 'trend', boven: 'GDP per person, Bulgaria', eenheid: 'EU average = 100', maat: nul, bron: 'Source: Eurostat', punten: [48, 49, 51, 52, 53, 55, 57, 59, 62, 66, 68, 70].map((waarde, i) => ({naam: String(2014 + i), waarde})), bij: 'begin'} as Weg<VisualInvoer>, in: {vorm: 'midden'}}]},
  {nr: 'C05', naam: 'Floating left', zin: 'Kyiv lies to the right so the post stays left', na: 1.6, camera: [{op: 'begin', plaats: [26, 47], breedte: 1500, hoogte: 0.5}, {op: 'post', plaats: [27.5, 48], breedte: 1150, hoogte: 0.5}], punten: [kyiv],
    visuals: [{v: {soort: 'post', platform: 'Telegram', auteur: 'Volodymyr Zelenskyy', account: 'V_Zelenskiy_official', bericht: '… Tonight and tomorrow – up until the New Year’s ceasefire – can be very difficult. …', ingekort: true, datum: '2026-12-29', url: 'https://t.me/V_Zelenskiy_official', bij: 'begin'}, in: {vorm: 'links'}}]},
  {nr: 'C06', naam: 'Floating right', zin: 'Havana lies to the left so the photo stays right', na: 1, camera: [{op: 'begin', plaats: [-79.6, 21.4], breedte: 1000, hoogte: 0.5}, {op: 'photo', plaats: [-80, 21.8], breedte: 800, hoogte: 0.5}], punten: [{naam: 'Havana', plaats: [-82.37, 23.12], klein: true}],
    visuals: [{v: {soort: 'foto', beeld: 'havana', titel: 'Port of Havana', label: 'File', focus: [0.63, 0.54], bij: 'begin'}, in: {vorm: 'rechts'}}]},
  {nr: 'C07', naam: 'Hero portrait', zin: 'Only the main person of a story becomes this large', na: 0.6, camera: [{op: 'begin', plaats: [5.3, 52], breedte: 700, hoogte: 0.16}, {op: 'person', plaats: [4.8, 51.7], breedte: 420, hoogte: 0.16}], punten: [{naam: 'Vlijmen', plaats: [5.21, 51.7], klein: true}],
    visuals: [{v: {soort: 'portret', beeld: 'mvg', naam: 'Michael van Gerwen', rol: 'Darts player, 2019', bij: 'begin'}, in: {vorm: 'held'}}]},
  {nr: 'C08', naam: 'Portrait and quote', zin: 'He starts large and then he moves aside to make room for his own words', na: 1.4, camera: [{op: 'begin', plaats: [-122.3, 37.6], breedte: 620, hoogte: 0.17}, {op: 'moves', plaats: [-122.3, 37.7], breedte: 480, hoogte: 0.17}], punten: [{naam: 'San Francisco', plaats: [-122.42, 37.77], klein: true}],
    visuals: [{v: wang, in: {vorm: 'held', dan: [{bij: 'moves', vorm: 'portretcitaat'}]}}, {v: {...citaat, bij: 'moves'}}]},
  {nr: 'C09', naam: 'Dual subject', zin: 'Two presidents and one missile. Each gets the same space', na: 0.8, camera: [{op: 'begin', plaats: [30, 60], breedte: 1900, hoogte: 0.25}, {op: 'Each', plaats: [30, 59.5], breedte: 1500, hoogte: 0.25}], punten: [{naam: 'Helsinki', plaats: [24.94, 60.17], klein: true}, {naam: 'Moscow', plaats: [37.62, 55.75], klein: true}],
    visuals: [{v: {soort: 'duo', links: {beeld: 'stubb', naam: 'Alexander Stubb', rol: 'Finland'}, rechts: {beeld: 'poetin', naam: 'Vladimir Putin', rol: 'Russia'}, bij: 'begin'} as Weg<VisualInvoer>, in: {vorm: 'tweetal'}}]},
  {nr: 'C10', naam: 'Media and detail', zin: 'The photo comes first and one short fact is added later', na: 1.2, camera: [{op: 'begin', plaats: [-157, 21], breedte: 1300, hoogte: 0.2}, {op: 'fact', plaats: [-155.4, 19.6], breedte: 330, hoogte: 0.2}], punten: [{naam: 'Kīlauea', plaats: [-155.284, 19.406], klein: true}],
    visuals: [{v: {soort: 'video', beeld: 'vulkaan', titel: 'Kīlauea, Hawaii', uitleg: '28 Dec', focus: [0.56, 0.37], zoom: 1.38, bij: 'begin'}, in: {vorm: 'groot', dan: [{bij: 'fact', vorm: 'detail'}]}}, {v: {soort: 'kerncijfer', waarde: '270 m', eenheid: 'height of the fountain', bron: 'Source: USGS', bij: 'fact', samen: true}}]},
  {nr: 'C11', naam: 'Stacked information', zin: 'The beans are the story and the number slides over the photo that is already there', na: 1.4, camera: [{op: 'begin', plaats: [-3, 10], breedte: 5200, hoogte: 0.24}, {op: 'number', plaats: [-3, 8], breedte: 3600, hoogte: 0.22}], punten: [{naam: 'West Africa', plaats: [-5.6, 7.6]}],
    visuals: [{v: {soort: 'foto', beeld: 'cacao', titel: 'Cocoa beans, Ivory Coast', label: 'File', focus: [0.45, 0.45], bij: 'begin'}, in: {vorm: 'groot', dan: [{bij: 'number', vorm: 'stapel'}]}}, {v: {soort: 'kerncijfer', boven: 'Grown in West Africa', waarde: '70%', eenheid: 'of the world\'s cocoa', bron: 'Source: Reuters', aard: 'Estimate', bij: 'number', samen: true}}]},
  {nr: 'C12', naam: 'Hero object', zin: 'A tanker stands free above the map with labels on its parts', na: 1, camera: [{op: 'begin', plaats: [56.3, 26.4], breedte: 1500, hoogte: 0.24}, {op: 'labels', plaats: [56.3, 26.4], breedte: 900, hoogte: 0.24}], punten: [{naam: 'Strait of Hormuz', plaats: [56.4, 26.55], klein: true}],
    visuals: [{v: {soort: 'object', vorm: 'tanker', labels: [{tekst: 'Bridge', punt: [0.24, 0.42], bij: 'labels'}, {tekst: 'Cargo tanks', punt: [0.6, 0.52], bij: 'parts'}], bij: 'begin'}, in: {vorm: 'voorwerp'}}]},
  {nr: 'D1', naam: 'Large to small, the map takes over', zin: 'The photo opens the story, then it makes room while the camera drops to one piece of land', na: 0.6, blad: 0.7, camera: [{op: 'begin', plaats: [8, 40], breedte: 5200, hoogte: 0.22}, {op: 'camera', plaats: [-6.6, 6.2], breedte: 700, hoogte: 0.34}], punten: [{naam: 'Soubré, Ivory Coast', plaats: [-6.6, 5.785], bij: 'camera', klein: true}],
    visuals: [{v: {soort: 'foto', beeld: 'cacao', titel: 'Cocoa beans, Ivory Coast', label: 'File', focus: [0.45, 0.45], bij: 'begin'}, in: {vorm: 'groot', dan: [{bij: 'makes', vorm: 'rechts'}]}}]},
  {nr: 'D2', naam: 'A video keeps playing while it moves', zin: 'The clip plays on the right, then moves to the left and never starts again', na: 0.2, blad: 0.8, camera: [{op: 'begin', plaats: [5.2, 51.8], breedte: 800, hoogte: 0.24}, {op: 'moves', plaats: [5.6, 51.4], breedte: 600, hoogte: 0.24}], punten: [{naam: 'Limburg', plaats: [5.95, 51.2], klein: true}],
    visuals: [{v: {soort: 'video', beeld: 'maas', titel: 'Flood in Limburg', label: 'File', focus: [0.5, 0.62], bij: 'begin'}, in: {vorm: 'rechts', dan: [{bij: 'moves', vorm: 'links'}]}}]},
  {nr: 'D3', naam: 'A document makes room for its own line', zin: 'First the statement itself and then the one line that matters slides out below it', na: 2, camera: [{op: 'begin', plaats: [25, 44.5], breedte: 1700, hoogte: 0.17}, {op: 'line', plaats: [25, 44], breedte: 1300, hoogte: 0.17}], punten: [{naam: 'Bucharest', plaats: [26.1, 44.43], klein: true}],
    visuals: [{v: {soort: 'artikel', uitgever: 'European Sting', kop: 'Commission marks 20 years of EU membership for Bulgaria and Romania', datum: '2026-12-30', url: EC, bij: 'begin'}, in: {vorm: 'laag', dan: [{bij: 'one line', vorm: 'stapel'}]}}, {v: {soort: 'quote', citaat: 'They have grown stronger in Europe, and Europe has grown stronger with them inside.', spreker: 'Ursula von der Leyen', rol: 'President, European Commission', bron: 'Source: European Commission', url: EC, bij: 'one line', samen: true}}]},
];
