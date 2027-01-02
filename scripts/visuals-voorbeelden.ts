import type {VisualInvoer} from '../src/visuals/soorten.ts';

/** Verzonnen vulling om de visuals te bekijken en te testen. Komt nooit in een aflevering, elke bronregel zegt dat ook. */
type Deel<T> = T extends unknown ? Omit<T, 'bij' | 'tot' | 'eerder' | 'waarom'> : never;
export type Voorbeeld = Deel<VisualInvoer>;
const bron = 'Source: example data';
const url = 'https://example.com/';
const geen = {voor: '', na: '', decimalen: 0};
const midden = {focus: [0.5, 0.5] as [number, number], zoom: 1};
const gezicht = {focus: [0.5, 0.35] as [number, number], zoom: 1};

/** Eén voorbeeld per ontwerp, in de volgorde van het ontwerp. */
export const VOORBEELDEN: Voorbeeld[] = [
  {soort: 'video', beeld: 'clip', titel: 'Port area', label: 'Illustrative image', groot: false, ...midden},
  {soort: 'foto', beeld: 'staand', titel: 'A ship sails into port', label: 'Illustrative image', bijschrift: 'A ship sails into port', groot: false, ...midden},
  {soort: 'portret', beeld: 'persoon', naam: 'First Lastname', rol: 'Role or organisation', ...gezicht},
  {soort: 'duo', links: {beeld: 'persoon', naam: 'Person A', rol: 'Role A', ...gezicht}, rechts: {beeld: 'persoon', naam: 'Person B', rol: 'Role B', ...gezicht}},
  {soort: 'quote', citaat: 'These are the literal words of the speaker.', markeer: 'literal words', spreker: 'Speaker name', rol: 'Role', beeld: 'persoon', ingekort: false, bron, url, ...gezicht},
  {soort: 'object', vorm: 'tanker', labels: [{tekst: 'Bridge', punt: [0.24, 0.42]}, {tekst: 'Cargo tanks', punt: [0.6, 0.52]}]},
  {soort: 'post', platform: 'X', auteur: 'Sender name', account: '@account', bericht: 'This is the text of the post. The key passage gets a subtle highlight.', markeer: 'key passage', datum: '2026-12-30', tijd: '14:32', ingekort: false, url},
  {soort: 'artikel', uitgever: 'News source', kop: 'The main development in one short headline', markeer: 'main development', datum: '2026-12-30', beeld: 'breed', beeldlabel: 'Illustration', url},
  {soort: 'document', organisatie: 'Name of organisation', datum: '2026-12-30', passage: 'Here is the literal passage from the document that the viewer has to read.', markeer: 'literal passage', pagina: 'p. 12', ingekort: false, url},
  {soort: 'bronnen', hoofd: 1, koppen: [{uitgever: 'Source A', kop: 'First headline about the event', datum: '2026-12-30', url: `${url}a`}, {uitgever: 'Source B', kop: 'How those involved react', datum: '2026-12-30', url: `${url}b`}, {uitgever: 'Source C', kop: 'What could happen next', datum: '2026-12-30', url: `${url}c`}]},
  {soort: 'kop', onderwerp: 'Topic', regels: ['The biggest', 'development']},
  {soort: 'tijdlijn', nu: 1, punten: [{tijd: '09:00', tekst: 'First announcement'}, {tijd: '12:15', tekst: 'Decision taken'}, {tijd: '15:30', tekst: 'Work begins'}]},
  {soort: 'kerncijfer', boven: 'Total investment', waarde: '€2.4 billion', eenheid: 'spread over three years', bron},
  {soort: 'groei', boven: 'Passengers', begin: 80, eind: 120, periode: '2020 to 2025', maat: geen, bron},
  {soort: 'trend', boven: 'Ships per week', eenheid: 'ships', maat: geen, punten: [18, 24, 22, 31, 29, 37, 42].map((waarde, i) => ({naam: `Week ${i + 1}`, waarde})), bron},
  {soort: 'versus', links: {naam: 'Route A', waarde: 68}, rechts: {naam: 'Route B', waarde: 41}, eenheid: 'minutes', maat: geen, bron},
  {soort: 'ranglijst', boven: 'Passengers per station', eenheid: 'per day', maat: geen, volgorde: 'grootte', rijen: [{naam: 'Station A', waarde: 850, hoofd: false}, {naam: 'Station B', waarde: 620, hoofd: false}, {naam: 'Station C', waarde: 340, hoofd: false}], bron},
  {soort: 'aandeel', boven: 'How many people take part?', deel: 7, totaal: 10, bron},
  {soort: 'reisroute', titel: 'From start to arrival', haltes: [{plaats: 'Utrecht', tijd: '08:12'}, {plaats: 'Arnhem', tijd: '08:48'}, {plaats: 'Duisburg', tijd: '09:42'}], nu: 1, tijdzone: 'Local times', bron},
  {soort: 'omleiding', titel: 'Temporary detour', van: 'West', naar: 'East', gewoon: 24, om: 42, dicht: 'Closed', bron},
  {soort: 'bereik', titel: 'Reach from the location', middelpunt: [4.4, 51.92], ringen: [{km: 40, tekst: 'Inner zone'}, {km: 80, tekst: 'Outer zone'}], bron},
  {soort: 'netwerk', titel: 'Who works together?', midden: 'Project', partijen: [{naam: 'City council'}, {naam: 'Builder'}, {naam: 'Researchers'}, {naam: 'Residents'}], bron},
  {soort: 'geldstromen', titel: 'Where does the money go?', eenheid: '€ million', maat: geen, totaal: 100, periode: '2026', delen: [{naam: 'Upkeep', waarde: 50}, {naam: 'Building', waarde: 30}, {naam: 'Other', waarde: 20}], bron},
  {soort: 'schaal', titel: 'How big is the area?', eenheid: 'km²', decimalen: 0, a: {naam: 'Area A', waarde: 4}, b: {naam: 'Area B', waarde: 1}, bron},
  {soort: 'ring', titel: 'How do people travel?', eenheid: '%', totaal: 100, delen: [{naam: 'Train', waarde: 45}, {naam: 'Car', waarde: 35}, {naam: 'Bike', waarde: 20}], bron},
  {soort: 'raming', titel: 'How many are expected?', min: 1200, raming: 1450, max: 1700, maat: geen, definitie: '95% interval', bron},
  {soort: 'intensiteit', titel: 'When is it busiest?', eenheid: 'per hour', kolommen: ['08', '12', '16', '20'], rijen: [{naam: 'Mon', waarden: [24, 38, 61, 30]}, {naam: 'Wed', waarden: [28, 44, 72, null]}, {naam: 'Fri', waarden: [35, 52, 94, 58]}], bron},
  {soort: 'waterval', titel: 'How did the budget grow?', eenheid: '€ million', maat: geen, begin: {naam: 'Start', waarde: 60}, mutaties: [{naam: 'Extra', waarde: 35}, {naam: 'Cuts', waarde: -15}], eind: {naam: 'Now', waarde: 80}, bron},
  {soort: 'positie', titel: 'Who moved up?', toenLabel: '2025', nuLabel: '2026', toen: ['Team A', 'Team B', 'Team C'], nu: ['Team C', 'Team A', 'Team B'], hoofd: 'Team C', bron},
  {soort: 'spreiding', titel: 'How long does it take?', eenheid: 'minutes', een: 'one trip', stap: 5, waarden: [11, 16, 17, 21, 22, 23, 24, 26, 27, 28, 31, 32, 36], bron},
  {soort: 'deadline', titel: 'Time left', peiltijd: '2026-12-30T09:18:00+01:00', deadline: '2026-12-31T17:00:00+01:00', tijdzone: 'CET', absoluut: '31 Dec, 17:00 CET', bron},
  {soort: 'mijlpaal', titel: 'On the way to the goal', eenheid: 'signatures', nu: 72000, doel: 100000, maat: geen, peildatum: '2026-12-30', bron},
  {soort: 'audio', beeld: 'geluid', spreker: 'Speaker name', toelichting: 'Phone interview, 30 Dec', transcript: 'Last week, a Russian missile flew into Finland', bronGeluid: {volume: 0.8, onderStem: 0.15}, bron: 'Own computer voice'},
  {soort: 'score', wedstrijd: 'Cup final', status: 'Final score', thuis: {naam: 'Home team', kort: 'HOM', punten: 2}, uit: {naam: 'Away team', kort: 'AWY', punten: 1}, bron},
  {soort: 'feitencheck', bewering: 'Prices have doubled in one year', markeer: 'doubled', wie: 'Name of speaker', oordeel: 'False', cijfer: '+18%', bewijs: 'Prices rose from 100 to 118 in that year.', bron, url},
  {soort: 'uitspraak', vorm: 'instantie', tekst: 'Example statement in one short line', naam: 'Example ministry', rol: 'Statement', vlag: 'nl', bron, url},
  {soort: 'scenario', titel: 'What happens after the vote?', moment: 'Vote', takken: [{voorwaarde: 'Yes', gevolg: 'Work can start'}, {voorwaarde: 'No', gevolg: 'A new plan'}], onzeker: 'The date is not known', bron},
];

const NAAM = 'Maximiliana van der Westerlingen';
/** De moeilijke gevallen: lange teksten, ontbrekende velden, nullen, gelijke scores, gaten in de data en andere beeldmaten. */
export const RANDGEVALLEN: Voorbeeld[] = [
  {soort: 'foto', beeld: 'vierkant', titel: 'A square picture with a rather long title here', uitleg: '29 Dec 2026', groot: true, ...midden},
  {soort: 'foto', beeld: 'staand', titel: 'A portrait picture', groot: false, ...midden},
  {soort: 'foto', beeld: 'ontbreekt', titel: 'Not released yet', groot: false, ...midden},
  {soort: 'portret', beeld: 'persoon', naam: NAAM.slice(0, 30), rol: 'Minister of Infrastructure and Water', ...gezicht},
  {soort: 'duo', links: {beeld: 'vierkant', naam: NAAM.slice(0, 26), rol: 'Prime minister of a country', ...gezicht}, rechts: {beeld: 'persoon', naam: 'Li', rol: 'CEO', ...gezicht}},
  {soort: 'quote', citaat: 'We never expected that this would take three whole years, and … the people who live here are still waiting for an honest answer.', markeer: 'still waiting', spreker: NAAM.slice(0, 30), rol: 'Chair of the residents association', beeld: 'persoon', ingekort: true, bron, url, ...gezicht},
  {soort: 'quote', citaat: 'No.', spreker: 'Speaker name', ingekort: false, bron, url, ...gezicht},
  {soort: 'object', vorm: 'fabriek', titel: 'Inside the factory', labels: [{tekst: 'Chimney', punt: [0.33, 0.25]}, {tekst: 'Production hall', punt: [0.6, 0.5]}, {tekst: 'Loading dock', punt: [0.4, 0.75]}, {tekst: 'Yard', punt: [0.75, 0.7]}]},
  {soort: 'post', platform: 'Instagram', auteur: NAAM.slice(0, 30), bericht: 'This is a much longer post that uses nearly all of the room there is. It has several sentences, so the letters get smaller but stay readable on a phone. The key passage is still easy to find.', markeer: 'key passage', datum: '2026-12-29', beeld: 'vierkant', ingekort: false, url},
  {soort: 'artikel', uitgever: 'A newspaper with a long name', kop: 'Massive prisoner swap begins as Russia batters Ukraine ahead of a two-day holiday truce that nobody expected to hold this year', markeer: 'prisoner swap begins', datum: '2026-12-30', url},
  {soort: 'artikel', uitgever: 'News', kop: 'It is over', datum: '2026-12-30', beeld: 'staand', url},
  {soort: 'document', organisatie: 'European Commission', titel: 'Proposal for a regulation on something with a long title', datum: '2026-12-30', passage: 'Member States shall ensure that the measures referred to in this article … are in place before the end of the year, and shall inform the Commission about them at once.', markeer: 'before the end of the year', pagina: 'Article 14(2)', ingekort: true, url},
  {soort: 'bronnen', hoofd: 0, koppen: [{uitgever: 'Source A', kop: 'A first headline about the event that is quite a bit longer than the others are', datum: '2026-12-30', url: `${url}a`}, {uitgever: 'Source B', kop: 'Short', datum: '2026-12-30', url: `${url}b`}]},
  {soort: 'kop', onderwerp: 'Explained', regels: ['Truce']},
  {soort: 'tijdlijn', titel: 'How it unfolded', nu: 3, punten: [{tijd: '23 Dec', tekst: 'A missile crosses the border into Finland'}, {tijd: '25 Dec', tekst: 'Investigators arrive'}, {tijd: '28 Dec', tekst: 'The two presidents speak on the phone'}, {tijd: '29 Dec', tekst: 'An apology'}]},
  {soort: 'kerncijfer', waarde: '1,234,567,890', eenheid: 'people worldwide who could be affected by this', bron},
  {soort: 'groei', boven: 'Car exports', procent: -53, periode: 'forecast for 2030', maat: geen, bron},
  {soort: 'groei', boven: 'Visitors after closing', begin: 40, eind: 0, periode: '2025 to 2026', maat: geen, bron},
  {soort: 'trend', boven: 'Average price', eenheid: 'euros', maat: {voor: '€', na: '', decimalen: 2}, punten: [2.31, 2.28, 2.1, 2.14, 1.98, 1.85].map((waarde, i) => ({naam: `${2021 + i}`, waarde})), bron},
  {soort: 'versus', links: {naam: 'Under the new rules', waarde: 0}, rechts: {naam: 'Before', waarde: 12500}, eenheid: 'applications', maat: geen, bron},
  {soort: 'ranglijst', boven: 'Medals', eenheid: 'gold', maat: geen, volgorde: 'grootte', rijen: [['Netherlands', 15], ['Norway', 12], ['Germany', 12], ['France', 7], ['Italy', 3], ['Belgium', 0]].map(([naam, waarde], i) => ({naam: naam as string, waarde: waarde as number, hoofd: i === 0})), bron},
  {soort: 'aandeel', boven: 'Nobody has signed yet', deel: 0, totaal: 20, bron},
  {soort: 'reisroute', titel: 'A long journey', haltes: [{plaats: 'Amsterdam', tijd: '23:15'}, {plaats: 'Singapore', tijd: '18:05'}, {plaats: 'Sydney', tijd: '06:20'}, {plaats: 'Christchurch', tijd: '14:55'}], nu: 3, tijdzone: 'Local times at each stop', bron},
  {soort: 'bereik', titel: 'Flight range', middelpunt: [4.4, 51.92], ringen: [{km: 120, tekst: 'on one full battery'}], bron},
  {soort: 'netwerk', titel: 'Who owns what?', midden: 'Company', partijen: [{naam: 'Investment fund', relatie: 'owns 51%'}, {naam: 'Founder', relatie: 'owns 49%'}, {naam: 'City council', relatie: 'gives subsidy'}], bron},
  {soort: 'geldstromen', titel: 'Final payments', eenheid: '€ billion', maat: {voor: '', na: '', decimalen: 1}, totaal: 33.3, periode: 'Dec 2026', delen: [{naam: 'Italy', waarde: 28.4}, {naam: 'Romania', waarde: 3.1}, {naam: 'Slovakia', waarde: 1.2}, {naam: 'Other', waarde: 0.6}], bron},
  {soort: 'schaal', titel: 'Tiny next to it', eenheid: 'km²', decimalen: 0, a: {naam: 'Netherlands', waarde: 41865}, b: {naam: 'Texel', waarde: 463}, bron},
  {soort: 'ring', titel: 'Seats in parliament', eenheid: 'seats', totaal: 150, delen: [{naam: 'Party one', waarde: 61}, {naam: 'Party two', waarde: 45}, {naam: 'Party three', waarde: 44}, {naam: 'Party four', waarde: 0}], bron},
  {soort: 'raming', titel: 'Expected sea level rise', min: 0.26, raming: 0.6, max: 1.24, maat: {voor: '', na: ' m', decimalen: 2}, definitie: 'Likely range in 2100', bron},
  {soort: 'waterval', titel: 'Four changes', eenheid: '€ billion', maat: {voor: '', na: '', decimalen: 1}, begin: {naam: '2025', waarde: 1.2}, mutaties: [{naam: 'Roads', waarde: 0.4}, {naam: 'Care', waarde: 0}, {naam: 'Cuts', waarde: -1.1}], eind: {naam: '2026', waarde: 0.5}, bron},
  {soort: 'positie', titel: 'League table', toenLabel: 'Last season', nuLabel: 'This season', toen: ['Ajax', 'Feyenoord', 'PSV', 'AZ', 'Twente'], nu: ['PSV', 'Ajax', 'Twente', 'AZ', 'Feyenoord'], hoofd: 'Feyenoord', bron},
  {soort: 'deadline', titel: 'Truce starts', peiltijd: '2026-12-30T21:30:00+01:00', deadline: '2026-12-30T22:01:00+01:00', tijdzone: 'CET', absoluut: '30 Dec, 22:01 CET', bron},
  {soort: 'mijlpaal', titel: 'Only just begun', eenheid: 'homes', nu: 40, doel: 100000, maat: geen, peildatum: '2026-12-30', bron},
  {soort: 'mijlpaal', titel: 'Goal passed', eenheid: 'tickets', nu: 112000, doel: 100000, maat: geen, peildatum: '2026-12-30', bron},
  {soort: 'score', wedstrijd: 'Second leg', status: 'After penalties', thuis: {naam: 'Sparta Rotterdam', kort: 'SPA', punten: 10}, uit: {naam: 'NEC', kort: 'NEC', punten: 10}, extra: '4–3 on penalties', bron},
  {soort: 'feitencheck', bewering: 'Everyone in the Netherlands will lose their student grant next year, without exception', wie: 'Post on X', oordeel: 'Not proven', bewijs: 'No plan or draft law says this. The ministry says the rules stay the same, but the budget talks have yet to start.', bron, url},
  {soort: 'uitspraak', vorm: 'citaat', tekst: 'This is the longest example quote that still fits on one small card.', naam: 'A. Very Long Example Name', rol: 'Example role with a long description', bron, url},
  {soort: 'uitspraak', vorm: 'standpunt', tekst: 'Wants the plan to wait until spring', naam: 'Example Person', rol: 'Party leader', bron, url},
  {soort: 'uitspraak', vorm: 'instantie', tekst: 'The example report reached no conclusion', naam: 'ABC', rol: 'Assessment', via: 'Reported by media, citing officials', bron, url},
  {soort: 'scenario', titel: 'If the truce breaks', moment: 'Thursday, 22:01', takken: [{voorwaarde: 'Truce holds', gevolg: 'More prisoners go home'}, {voorwaarde: 'Attack', gevolg: 'Talks stop again'}], onzeker: 'Neither side has said what happens next', bron},
];
