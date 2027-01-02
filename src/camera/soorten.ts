import {z} from 'zod';

/**
 * De taal van de automatische camera (fase 2C.1). Een aflevering schrijft op WAT de kijker moet zien, met namen en een
 * belang. scripts/camera.ts rekent uit HOE en legt de uitkomst als gewone camerastand in het afleveringsbestand vast. De
 * render leest alleen die stand en kiest dus nooit iets. Uitleg staat in docs/camera.md.
 */
/** Versie van het systeem. Een film zonder `cameravoering` heeft een handcamera en verandert nooit. */
export const CAMERAVERSIE = 2;

const plaats = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).describe('[lengtegraad, breedtegraad]');
export const onderwerpSchema = z.union([
  z.string().min(2).describe('een naam: eerst een markering uit dit bericht, dan een land, een werelddeel, een geobestand van dit bericht en als laatste een stad uit de atlas'),
  z.object({land: z.string()}).strict(),
  z.object({werelddeel: z.string()}).strict(),
  z.object({stad: z.string(), land: z.string().optional().describe('alleen nodig als er meer steden met die naam zijn')}).strict(),
  z.object({data: z.string().describe('geobestand uit public/geo/<editie>/'), naam: z.string().optional()}).strict(),
  z.object({plaats, km: z.number().positive().optional().describe('straal van wat er te zien moet zijn'), naam: z.string()}).strict(),
]);
export type Onderwerpnaam = z.infer<typeof onderwerpSchema>;

/** Hoe dichtbij. Zonder waarde volgt dit uit de onderwerpen zelf. */
export const NABIJ = ['bol', 'werelddeel', 'land', 'regio', 'stad', 'plek'] as const;
export type Nabij = (typeof NABIJ)[number];
export const toonSchema = z.object({
  kern: z.array(onderwerpSchema).min(1).max(6).describe('P1. Hier gaat de zin over. Dit is de hele shot vrij en groot genoeg te zien'),
  erbij: z.array(onderwerpSchema).max(8).default([]).describe('P2. Nodig om het te begrijpen, bijvoorbeeld het buurland of het andere eind van een lijn'),
  steun: z.array(onderwerpSchema).max(8).default([]).describe('P3. Mooi als het past. Valt als eerste af'),
  nabij: z.enum(NABIJ).optional().describe('alleen als de gewone afstand voor dit moment niet klopt'),
  kantel: z.number().min(0).max(45).optional().describe('graden dat de camera schuin kijkt. Nodig zodra de kijker een voertuig of gebouw moet herkennen: van recht boven is een bus een streep. 30 tot 40 is gewoon. Boven een satellietbeeld werkt het alleen ruim binnen de randen'),
  vergelijk: z.boolean().default(false).describe('de camera staat deze hele shot muurvast. Bij twee satellietbeelden van dezelfde plek gaat dat vanzelf'),
  waarom: z.string().min(20).describe('wat de kijker hierdoor begrijpt'),
}).strict();
export type Toon = z.infer<typeof toonSchema>;

const doos = z.tuple([z.number(), z.number(), z.number(), z.number()]);
export const berekendSchema = z.object({
  versie: z.number().int(),
  zelf: z.boolean().describe('true: ook het moment is door het systeem gekozen. Bij een nieuwe berekening komt er een nieuwe voor in de plaats'),
  cam: z.array(z.string()).describe('welke mogelijkheden uit het register deze shot gebruikt'),
  kern: z.array(z.string()).describe('P1 in deze shot'),
  erbij: z.array(z.string()).default([]),
  kader: doos.describe('de vrije ruimte op het scherm waar de kern in staat'),
  oordeel: z.number().describe('0 tot 1, hoe goed de shot laat zien wat hij moet laten zien'),
  reden: z.string(),
  meldingen: z.array(z.string()).default([]),
}).strict();
export type Berekend = z.infer<typeof berekendSchema>;

export type Doos = [number, number, number, number];
export type Prioriteit = 1 | 2 | 3 | 4;

/**
 * Grenswaarden, in pixels van een beeld van 1080 breed. Op een telefoon van 360 breed is dat een derde. Waar een getal vandaan
 * komt, staat in docs/camera.md. Verander er hier geen een om een film door de controle te krijgen.
 */
export const GRENS = {
  /** Hierbinnen telt iets op de kaart als goed te zien: weg van de randen, de knoppen van de apps en de ondertitel. */
  veld: [44, 160, 1000, 1410] as Doos,
  /** Lucht tussen een plek op de kaart en de rand van een visual. */ lucht: 16,
  /** Kleinste maat van de kern op een telefoon: 30 pixels van 360. */ klein: 90,
  /** Vanaf deze maat is een gebied zonder moeite te herkennen. */ goed: 300,
  /** Een plek zonder eigen vorm staat in een beeld van zoveel kilometer breed, in Europa en daarbuiten. */
  punt: {europa: [260, 1100], wereld: [420, 1700]},
  /** Binnen een satellietbeeld: een stad met haar omgeving, en een gebouw of haven. */ foto: {stad: [11, 24], plek: [4.5, 9]},
  /** Een land met een kleinere straal in kilometers is een plek: pas met de omgeving erbij weet de kijker waar het ligt. */ eiland: 120,
  /** Een land met een grotere straal is geen omgeving meer voor een stad. */ thuis: 1300,
  /** Na een land komt een stad minstens zoveel keer dichterbij, anders lijkt er niets te gebeuren. */ stap: 2.2,
  /** Zoveel seconden is een uitsnede fris. Daarna mag een nieuwe wat minder opleveren. */ vers: 6,
  /** Dichterbij dan dit heeft de vectorkaart niets meer te tonen. Alleen een eigen satellietbeeld mag dichterbij. */ dichtst: 120,
  /** De hele bol met lucht eromheen. */ bol: 14200,
  /** Een satellietbeeld van tien meter per pixel wordt hooguit zoveel keer vergroot. */ vergroot: 2.6, meterPerPixel: 10,
  /** De rand van een satellietbeeld vervaagt over dit deel van zijn breedte. */ vakrand: 0.08,
  /** Kortste tijd dat een shot stilstaat, en kortste shot die het systeem zelf kiest. */ stil: 1.2, shot: 2.1,
  /** Snelste beweging. `pad` is de lengte van de weg volgens Van Wijk en Nuij per seconde. */ pad: 3.4,
  /** Graden per seconde dat de hele bol doordraait, en hoeveel in één shot hooguit. */ draai: [1.4, 7],
  /** Seconden rond een wissel van satellietbeeld waarin de uitsnede niet mag bewegen. */ vergelijk: 1,
  /** Zichtbaar deel dat nodig is, per belang. Voor P1 geldt het elk moment. */ zicht: {1: 0.75, 2: 0.4},
  /** Langste tijd achter elkaar dat de kern onder die eis mag zakken, bijvoorbeeld terwijl een visual verschuift. */ dip: 0.4,
} as const;

/** Drie technieken dekken alle zestien mogelijkheden. */
export type Techniek = 'uitsnede' | 'shotplan' | 'beweging';
type Mogelijkheid = {nr: string; naam: string; techniek: Techniek; wanneer: string; hoe: string};
export const CAMERAS: Mogelijkheid[] = [
  {nr: 'CAM01', naam: 'World overview', techniek: 'uitsnede', wanneer: 'het verhaal speelt op meer dan één werelddeel', hoe: 'de bol draait tot de onderwerpen aan de voorkant liggen, met de hele aarde in beeld'},
  {nr: 'CAM02', naam: 'Continent focus', techniek: 'uitsnede', wanneer: 'een werelddeel is zelf het onderwerp', hoe: 'de omtrek van alle landen van het werelddeel past in de vrije ruimte'},
  {nr: 'CAM03', naam: 'Country focus', techniek: 'uitsnede', wanneer: 'één land', hoe: 'het land zo groot als de vrije ruimte toelaat, zonder verre eilanden'},
  {nr: 'CAM04', naam: 'Multiple country focus', techniek: 'uitsnede', wanneer: 'twee of meer landen', hoe: 'dezelfde passing over alle landen samen'},
  {nr: 'CAM05', naam: 'Regional focus', techniek: 'uitsnede', wanneer: 'een provincie, grensstreek of ander eigen gebied', hoe: 'een vlak uit een geobestand of een echte cirkel'},
  {nr: 'CAM06', naam: 'City focus', techniek: 'uitsnede', wanneer: 'een stad', hoe: 'de stad op het rustigste punt van de vrije ruimte, met zoveel omgeving dat je ziet in welk land hij ligt'},
  {nr: 'CAM07', naam: 'Precise location', techniek: 'uitsnede', wanneer: 'een gebouw, haven of andere plek met een satellietbeeld eronder', hoe: 'zo dichtbij als het satellietbeeld scherp genoeg is'},
  {nr: 'CAM08', naam: 'Area focus', techniek: 'uitsnede', wanneer: 'een overstroming, brand, krater of ander vlak', hoe: 'de vorm zelf past in de vrije ruimte, met alle meetmomenten samen'},
  {nr: 'CAM09', naam: 'Connection focus', techniek: 'uitsnede', wanneer: 'twee of meer plekken en wat ze verbindt', hoe: 'de lijn met haar boog en beide uiteinden zijn de kern'},
  {nr: 'CAM10', naam: 'Route overview', techniek: 'uitsnede', wanneer: 'een route met begin en eind', hoe: 'de hele lijn telt mee, ook de andere weg'},
  {nr: 'CAM11', naam: 'Object-aware framing', techniek: 'uitsnede', wanneer: 'er beweegt iets op de kaart', hoe: 'voorwerpen, stempels en hun baan nemen ruimte in en tellen mee'},
  {nr: 'CAM12', naam: 'Visual-aware framing', techniek: 'uitsnede', wanneer: 'er staat een foto, clip of grafiek', hoe: 'de echte maat van elke visual over de hele tijd gaat van de vrije ruimte af'},
  {nr: 'CAM13', naam: 'Comparison framing', techniek: 'beweging', wanneer: 'dezelfde plek op twee momenten', hoe: 'één uitsnede voor alle momenten en geen enkele beweging tijdens de vergelijking'},
  {nr: 'CAM14', naam: 'Progressive geographic focus', techniek: 'shotplan', wanneer: 'de stem gaat van groot naar klein', hoe: 'opeenvolgende shots met steeds een kleinere kern'},
  {nr: 'CAM15', naam: 'Context reveal', techniek: 'shotplan', wanneer: 'de stem gaat van een plek naar het grotere geheel', hoe: 'de volgende shot is minstens twee keer zo ruim'},
  {nr: 'CAM16', naam: 'Continuous reframing', techniek: 'shotplan', wanneer: 'een visual groeit, krimpt of verdwijnt', hoe: 'een nieuwe uitsnede vanaf hetzelfde woord, alleen als dat echt iets oplevert'},
];
