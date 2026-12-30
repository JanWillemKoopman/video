import type {VisualInvoer} from '../src/visuals/soorten.ts';
import type {z} from 'zod';
import type {kaartEffectSchema} from '../src/visuals/effecten.ts';

/**
 * De demonstratie van de effectenbibliotheek. Elk voorbeeld gebruikt een echte foto, clip, bron of statistiek met een vaste link.
 * `soort` zegt waar het materiaal vandaan komt: nieuws van 29 of 30 december 2026, een archiefbeeld of een officiële statistiek.
 * Er is dus geen verzonnen inhoud, maar het zijn losse voorbeelden en samen geen aflevering.
 */
export type Demo = {
  nr: string; naam: string; soort: 'nieuws' | 'archief' | 'statistiek'; bron: string;
  /** Wat de stem zou zeggen. Elk woord duurt een derde seconde en is dus een moment voor `bij`. */ zin: string; /** Extra tijd na de zin. */ na?: number; /** Deel van de zin voor het beeld op het blad, standaard bijna aan het eind. */ blad?: number;
  plaats: [number, number]; breedte: number; land: string;
  visual?: VisualInvoer extends infer V ? V extends unknown ? Omit<V, 'waarom'> : never : never;
  kaart?: z.input<typeof kaartEffectSchema>[];
};
const waarom = 'Voorbeeld uit de demonstratie van de effectenbibliotheek';
const EC = 'https://europeansting.com/2026/12/30/commission-marks-20-years-of-eu-membership-for-bulgaria-and-romania/';
const AP = 'https://www.cp24.com/news/world/2026/12/30/russia-knocks-out-power-and-water-supply-in-parts-of-ukraine-ahead-of-pow-swap-and-brief-truce/';
const nul = {voor: '', na: '', decimalen: 0};
const DELEN = [{naam: 'Italy', waarde: 28.4, bij: 'Italy'}, {naam: 'Romania', waarde: 4.2, bij: 'Romania'}, {naam: 'Slovakia', waarde: 1, bij: 'Slovakia'}];

export const DEMOS: Demo[] = [
  {nr: 'E01', naam: 'Circle highlight', soort: 'archief', bron: 'D.C. Gerdessen, Het Utrechts Archief', zin: 'Leeuwarden city hall, with the small tower on its roof', na: 1, plaats: [5.8, 53.2], breedte: 620, land: 'Nederland',
    visual: {soort: 'foto', beeld: 'leeuwarden', titel: 'City hall, Leeuwarden, 1954', label: 'File', focus: [0.5, 0.3], zoom: 1.02, bij: 'begin', effecten: [{soort: 'kring', doel: {punt: [0.353, 0.168], straal: 0.12}, bij: 'tower', waarom}]}},
  {nr: 'E02', naam: 'Arrow annotation', soort: 'archief', bron: 'CCadio, Wikimedia Commons', zin: 'These glasses can film you with a lens in the corner', na: 1.2, plaats: [-122.1, 37.4], breedte: 1500, land: 'Verenigde Staten van Amerika',
    visual: {soort: 'foto', beeld: 'bril', titel: 'Smart glasses', label: 'File', focus: [0.45, 0.62], zoom: 1.05, bij: 'begin', effecten: [{soort: 'pijl', doel: {punt: [0.1245, 0.545], straal: 0.03}, tekst: 'Camera', bij: 'lens', waarom}]}},
  {nr: 'E03', naam: 'Spotlight', soort: 'archief', bron: 'Presidencia de Colombia', zin: 'In a full Security Council it is the turn of Colombia', na: 1, plaats: [-74, 40.7], breedte: 1500, land: 'Verenigde Staten van Amerika',
    visual: {soort: 'foto', beeld: 'vn', titel: 'Security Council, 2024', label: 'File', focus: [0.4, 0.55], zoom: 1.05, bij: 'begin', effecten: [{soort: 'spot', doel: {punt: [0.297, 0.56], straal: 0.085}, sterkte: 0.55, bij: 'turn', waarom}]}},
  {nr: 'E04', naam: 'Detail zoom', soort: 'archief', bron: 'Nederlandse Spoorwegen, Het Utrechts Archief', zin: 'One traveller waits in The Hague at twenty to eleven', na: 1.4, plaats: [4.32, 52.08], breedte: 620, land: 'Nederland',
    visual: {soort: 'foto', beeld: 'trein', titel: 'The Hague Central, 1977', label: 'File', focus: [0.5, 0.5], bij: 'begin', effecten: [{soort: 'detail', doel: {vak: [0.755, 0.33, 0.84, 0.455]}, factor: 4, bij: 'twenty', waarom}]}},
  {nr: 'E07', naam: 'Cutout reveal', soort: 'archief', bron: 'Sven Mandel, Wikimedia Commons', zin: 'From the photo on stage only Michael van Gerwen remains', na: 1, plaats: [4.8, 51.6], breedte: 700, land: 'Nederland',
    visual: {soort: 'portret', beeld: 'mvg', naam: 'Michael van Gerwen', rol: 'Darts player, 2019', bij: 'begin', effecten: [{soort: 'uitknip', bij: 'only', tempo: 'rustig', waarom}]}},
  {nr: 'E08', naam: 'Camera push-in', soort: 'archief', bron: 'Christian Pirkl, Wikimedia Commons', zin: 'Across the water in Havana lies one large green ship', na: 1, plaats: [-82.3, 23.1], breedte: 1500, land: 'Cuba',
    visual: {soort: 'foto', beeld: 'havana', titel: 'Port of Havana, 2016', label: 'File', focus: [0.5, 0.5], bij: 'begin', effecten: [{soort: 'duw', doel: {punt: [0.63, 0.54]}, zoom: 2, duur: 1.8, bij: 'lies', waarom}]}},
  {nr: 'E09', naam: 'Freeze and explain', soort: 'archief', bron: 'Polygoon, Beeld en Geluid', zin: 'Watch this car in the flood, here. The letter P on the plate means Limburg. Then it moves', na: 0, blad: 0.72, plaats: [5.9, 51.2], breedte: 520, land: 'Nederland',
    visual: {soort: 'video', beeld: 'maas', titel: 'Flood in Limburg', label: 'File', focus: [0.5, 0.62], bij: 'Watch', eerder: 0, effecten: [{soort: 'stil', bij: 'here', tot: 'Then', eerder: 0, waarom}, {soort: 'pijl', doel: {vak: [0.448, 0.698, 0.54, 0.745]}, tekst: 'P is for Limburg', vanuit: 'links', bij: 'P', tot: 'Then', waarom}]}},
  {nr: 'E11', naam: 'Before and after', soort: 'archief', bron: 'Beeldmateriaal.nl, PDOK', zin: 'Fields near Vlaardingen in 2016. Nine years later a new motorway cuts through', na: 1.4, plaats: [4.29, 51.91], breedte: 480, land: 'Nederland',
    visual: {soort: 'foto', beeld: 'lucht-2016', titel: 'A24 near Vlaardingen', label: 'File', focus: [0.5, 0.45], bij: 'begin', effecten: [{soort: 'voorna', beeld: 'lucht-2025', voor: '2016', na: '2025', eind: 0.35, bij: 'later', tempo: 'rustig', waarom}]}},
  {nr: 'E13', naam: 'Animated marker', soort: 'nieuws', bron: 'AP via CP24', zin: 'The headline says what went out. Power and water, just before a truce', na: 1, plaats: [31.5, 49], breedte: 1500, land: 'Oekraïne',
    visual: {soort: 'artikel', uitgever: 'CP24', kop: 'Russia knocks out power and water supply in parts of Ukraine ahead of POW swap and brief truce', datum: '2026-12-30', url: AP, bij: 'begin', effecten: [{soort: 'stift', doel: {tekst: 'power and water supply'}, bij: 'Power', waarom}]}},
  {nr: 'E15', naam: 'Phrase reveal', soort: 'nieuws', bron: 'Europese Commissie', zin: 'They grew stronger in Europe, she says, and Europe grew stronger with them', na: 1.2, plaats: [25, 44.5], breedte: 1300, land: 'Roemenië',
    visual: {soort: 'quote', citaat: 'They have grown stronger in Europe, and Europe has grown stronger with them inside.', spreker: 'Ursula von der Leyen', rol: 'President, European Commission', bron: 'Source: European Commission', url: EC, bij: 'begin', effecten: [{soort: 'zinsdelen', delen: [{tekst: 'and Europe has grown stronger with them inside.', bij: 'and'}], bij: 'begin', waarom}]}},
  {nr: 'E16', naam: 'Quote extraction', soort: 'nieuws', bron: 'Europese Commissie', zin: 'In the official statement one line stands out. The two countries came home', na: 2, plaats: [25, 43.5], breedte: 1300, land: 'Bulgarije',
    visual: {soort: 'document', organisatie: 'European Commission', titel: '20 years of EU membership', datum: '2026-12-30', pagina: 'Statement', passage: 'Twenty years ago, Bulgaria and Romania returned to the heart of Europe and our European family. Their wonderful history, culture and people …', ingekort: true, url: EC, bij: 'begin', effecten: [{soort: 'citaat', doel: {tekst: 'Bulgaria and Romania returned to the heart of Europe'}, spreker: 'Ursula von der Leyen', rol: 'President, European Commission', bij: 'stands', waarom}]}},
  {nr: 'E18', naam: 'Keyword emphasis', soort: 'nieuws', bron: 'Telegram, V_Zelenskiy_official', zin: 'Zelenskyy warns that tonight and tomorrow can be very difficult', na: 1.2, plaats: [30.5, 50.4], breedte: 1400, land: 'Oekraïne',
    visual: {soort: 'post', platform: 'Telegram', auteur: 'Volodymyr Zelenskyy', account: 'V_Zelenskiy_official', bericht: '… Tonight and tomorrow – up until the New Year’s ceasefire – can be very difficult. …', ingekort: true, datum: '2026-12-29', url: 'https://t.me/V_Zelenskiy_official/22397', bij: 'begin', effecten: [{soort: 'woord', doel: {tekst: 'very difficult'}, bij: 'very', waarom}]}},
  {nr: 'E19', naam: 'Number reveal', soort: 'nieuws', bron: 'AP', zin: 'An exact number of people appears at once', na: 1, plaats: [30, 52], breedte: 1700, land: 'Oekraïne',
    visual: {soort: 'kerncijfer', boven: 'In two days', waarde: '1,400', eenheid: 'prisoners, 700 from each side', bron: 'Source: AP', bij: 'exact', effecten: [{soort: 'getal', wijze: 'onthul', bij: 'exact', waarom}]}},
  {nr: 'E19', naam: 'Number counter', soort: 'nieuws', bron: 'Europese Commissie', zin: 'A rough total may count up, grey until it is right', na: 1, plaats: [25, 44.5], breedte: 1500, land: 'Roemenië',
    visual: {soort: 'kerncijfer', boven: 'More than', waarde: '€100 billion', eenheid: 'EU cohesion funds for both countries', bron: 'Source: European Commission', bij: 'rough', effecten: [{soort: 'getal', wijze: 'tel', bij: 'rough', waarom}]}},
  {nr: 'E20', naam: 'Value change', soort: 'statistiek', bron: 'Eurostat tec00114', zin: 'Romania stood at 55 in 2014 and it is now at 79', na: 1.4, plaats: [25, 45.8], breedte: 1200, land: 'Roemenië',
    visual: {soort: 'kerncijfer', aard: 'Preliminary', boven: 'GDP per person', waarde: '79', eenheid: 'in 2025. EU average is 100', bron: 'Source: Eurostat, in purchasing power', bij: 'begin', effecten: [{soort: 'verandering', oud: '55', label: 'in 2014', bij: 'now', tempo: 'rustig', waarom}]}},
  {nr: 'E21', naam: 'Chart build', soort: 'statistiek', bron: 'Eurostat tec00114', zin: 'Bulgaria starts at 48. By 2019 it is 55. Then it speeds up to 70', na: 1.2, plaats: [25.3, 42.7], breedte: 1000, land: 'Bulgarije',
    visual: {soort: 'trend', boven: 'GDP per person, Bulgaria', eenheid: 'EU average = 100', maat: nul, bron: 'Source: Eurostat', punten: [48, 49, 51, 52, 53, 55, 57, 59, 62, 66, 68, 70].map((waarde, i) => ({naam: String(2014 + i), waarde, ...(i === 5 ? {bij: '2019'} : i === 11 ? {bij: 'speeds'} : {})})), bij: 'begin', effecten: []}},
  {nr: 'E22', naam: 'Data focus', soort: 'nieuws', bron: 'Europese Commissie', zin: 'Money for Italy, then for Romania, then for Slovakia. Together 33 billion', na: 0.6, plaats: [16, 45.5], breedte: 1900, land: 'Italië',
    visual: {soort: 'geldstromen', titel: 'Final payments', eenheid: '€ billion', maat: {...nul, decimalen: 1}, totaal: 33.6, delen: DELEN, periode: '28 Dec 2026', bron: 'Source: European Commission', bij: 'begin', effecten: [['Italy', 'Romania'], ['Romania', 'Slovakia'], ['Slovakia', 'Together']].map(([deel, tot]) => ({soort: 'focus' as const, doel: {deel}, bij: deel, tot, waarom}))}},
  {nr: 'E23', naam: 'Part to whole', soort: 'nieuws', bron: 'Europese Commissie', zin: 'Italy receives 28 billion and that is most of the whole payment', na: 1.2, plaats: [12.5, 42.5], breedte: 1500, land: 'Italië',
    visual: {soort: 'kerncijfer', boven: 'For Italy', waarde: '€28.4 billion', eenheid: 'final payment', bron: 'Source: European Commission', bij: 'begin', effecten: [{soort: 'deelgeheel', deel: 28.4, geheel: 33.6, tekst: 'of €33.6 billion in total', bij: 'most', tempo: 'rustig', waarom}]}},
  {nr: 'E01–E03', naam: 'The same effects on the map', soort: 'nieuws', bron: 'Natural Earth', zin: 'Kaliningrad is Russian, but Poland and Lithuania lie on both sides of it', na: 1, plaats: [21, 54.6], breedte: 900, land: 'Rusland',
    kaart: [{soort: 'spot', doel: {plaats: [21.2, 54.7], km: 105}, sterkte: 0.35, bij: 'begin', tot: 'but', waarom}, {soort: 'pijl', doel: {plaats: [21.2, 54.7], km: 60}, tekst: 'Kaliningrad, Russia', vanuit: 'links', bij: 'Russian', tot: 'Poland', waarom}, {soort: 'kring', doel: {plaats: [21.2, 54.7], km: 105}, bij: 'both', waarom}]},
];
