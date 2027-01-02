import {z} from 'zod';
import {VORMEN} from '../kaart/verhaalsoorten.ts';
import {afstand} from './rekenen.ts';
import {aardSchema, herkomstSchema, keurGegevens, SOORTGETAL, waardenIn, type Gegevens} from './gegevens.ts';

/**
 * De geografische effectenbibliotheek: wat er op en met de kaart gebeurt. Veertien soorten dekken samen G01 tot en met G29.
 * Hier staan de velden, de regels en het register. Rekenen staat in rekenen.ts, tekenen in teken.ts. Niets hier kent een onderwerp.
 * Wanneer welk effect past, staat in docs/map-effects.md.
 */
const moment = z.string().min(1).describe('gesproken woord of woordgroep, "begin" of "eind"');
const plaats = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).describe('[lengtegraad, breedtegraad]');
const kort = (n: number) => z.string().min(1).max(n);
const kleur = z.enum(['hoofd', 'tweede', 'derde']).describe('hoofd is de accentkleur van het thema');
const geobestand = z.string().describe('bestand uit public/geo/<editie>/, gemaakt met scripts/geodata.py of scripts/zeeroute.ts');
/** Een gebied: een land, een vlak uit een geobestand of een echte cirkel. */
const vlak = z.union([
  z.object({land: z.string().describe('land in het Engels of als drieletterige code')}).strict(),
  z.object({data: geobestand, naam: z.string().optional().describe('één vlak uit het bestand. Zonder waarde alles')}).strict(),
  z.object({plaats, km: z.number().positive()}).strict(),
]);
export type VlakBron = z.infer<typeof vlak>;
const lijnbron = {punten: z.array(plaats).min(2).optional(), data: geobestand.optional().describe('een vastgelegde route in plaats van punten')};

const basis = {
  bij: moment, tot: moment.optional().describe('zonder waarde tot het bericht eindigt'), eerder: z.number().min(0).max(1.5).default(0.1),
  waarom: z.string().min(20).describe('wat de kijker hierdoor ziet dat de stem alleen niet kan vertellen'),
  legenda: z.boolean().default(true).describe('titel, tijd, bron en zekerheid in de strook boven in beeld. Alleen uit als een ander effect diezelfde strook al vult'),
};
const S = <N extends string, V extends z.core.$ZodShape>(soort: N, velden: V) => z.object({soort: z.literal(soort), ...basis, ...velden}).strict();
const metBron = {titel: kort(34), herkomst: herkomstSchema};

export const geoSchema = z.discriminatedUnion('soort', [
  S('waarden', {gegevens: z.string().describe('id uit `gegevens` van dit bericht'), vorm: z.enum(['vlak', 'symbool', 'getal']).describe('vlak: het land krijgt een kleur naar zijn waarde. symbool: een cirkel waarvan de oppervlakte klopt. getal: alleen het getal op zijn plek'),
    grenzen: z.array(z.number()).min(1).max(5).optional().describe('klassengrenzen bij vlak, van laag naar hoog. Kies ronde getallen en meld ze niet anders dan de bron'),
    schaal: z.enum(['hoofd', 'tweede', 'uiteenlopend']).default('hoofd').describe('uiteenlopend heeft een betekenisvol midden, bijvoorbeeld nul bij groei en krimp'), maxStraal: z.number().min(30).max(170).default(110).describe('straal van de grootste cirkel in pixels'),
    toon: z.array(z.string()).optional().describe('alleen deze namen krijgen een getal erbij. Zonder waarde allemaal, tot acht'),
    focus: z.array(z.object({deel: z.string(), bij: moment, tot: moment.optional()}).strict()).default([]).describe('welk land de stem nu noemt. Een visual met dezelfde gegevens en een focus-effect stuurt de kaart vanzelf mee'),
    absoluutMag: z.string().min(20).optional().describe('reden waarom een absoluut aantal hier toch in een kleurvlak staat')}),
  S('stromen', {gegevens: z.string(), midden: plaats.describe('de plek waar alles vandaan komt of heen gaat'), richting: z.enum(['uit', 'naar']).default('uit').describe('uit: één naar meer. naar: meer naar één'), maxDikte: z.number().min(12).max(80).default(46).describe('dikte van de grootste stroom in pixels'),
    duur: z.number().positive().default(0.9), focus: z.array(z.object({deel: z.string(), bij: moment, tot: moment.optional()}).strict()).default([])}),
  S('dichtheid', {...metBron, data: geobestand.describe('losse, echte plekken'), km: z.number().positive().describe('breedte van één vak in kilometer'), grenzen: z.array(z.number().int().min(1)).min(1).max(5).describe('klassengrenzen in aantal per vak'), eenheid: kort(24).describe('wat één plek is, bijvoorbeeld "earthquakes"')}),
  S('reis', {...metBron, wijze: z.enum(['vlucht', 'zee', 'land', 'verbinding']), weg: z.enum(['werkelijk', 'schematisch', 'abstract']).describe('werkelijk: geregistreerd of een bekende weg. schematisch: vertrek en aankomst kloppen, de weg ertussen is een aanname. abstract: alleen dat er een band is'),
    trajecten: z.array(z.object({...lijnbron, naam: z.string().max(26).optional(), bij: moment.optional(), kleur: kleur.optional()}).strict()).min(1).max(12),
    voertuig: z.enum(VORMEN).optional(), voertuigkleur: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(), aantal: z.number().int().min(1).max(8).default(1).describe('voertuigen per traject, alleen als illustratie van verkeer'), maat: z.number().min(0.04).max(0.3).default(0.1),
    duur: z.number().positive().default(1.4).describe('seconden waarin de lijn wordt getrokken'), rit: z.number().positive().default(4).describe('seconden van één rit bij doorlopend verkeer'),
    aankomstBij: moment.optional().describe('één reis: het voertuig vertrekt bij `bij` en komt op dit woord aan'),
    dicht: z.object({plaats, bij: moment, tekst: kort(22).default('Closed'), voorwerp: z.literal('versperring').optional().describe('een wegversperring in plaats van het rode teken. De voertuigen rijden door tot ze achter elkaar stilstaan')}).strict().optional().describe('hier houdt de route op'),
    omleiding: z.object({...lijnbron, bij: moment, naam: z.string().max(26).optional()}).strict().optional().describe('de nieuwe weg. De oude blijft als dunne lijn staan')}),
  S('ontwikkeling', {...metBron, vorm: z.enum(['gebied', 'grens', 'bouw']).describe('gebied: een vlak dat groeit of krimpt. grens: een lijn die verschuift. bouw: een weg, spoorlijn of dam die ontstaat'), textuur: z.enum(['vlak', 'brand', 'water']).default('vlak'),
    stappen: z.array(z.object({data: geobestand, naam: z.string().optional(), tijd: kort(14), bij: moment, waarde: kort(20).optional().describe('getal bij deze stap, uit de bron of door ons uit de vorm berekend'), aard: aardSchema.optional()}).strict()).min(1).max(8),
    overgang: z.enum(['wissel', 'schematisch']).default('wissel').describe('wissel: alleen echte meetmomenten, de vorige rand blijft staan. schematisch: vloeiend, met een label omdat de tussenstanden niet gemeten zijn'), kleur: kleur.default('hoofd')}),
  S('satelliet', {...metBron, beelden: z.array(z.object({data: geobestand, tijd: kort(14), bij: moment}).strict()).min(1).max(8).describe('beelden van dezelfde plek met hetzelfde vak, van oud naar nieuw. Eén beeld mag, dan staat de opnamedatum erbij. Zet in de titel of het van voor of na de gebeurtenis is'), overgang: z.enum(['wissel', 'schuif']).default('wissel'), duur: z.number().min(0.2).max(2).default(0.45)}),
  S('reconstructie', {...metBron, stappen: z.array(z.object({tijd: kort(14), tekst: kort(34), plaats: plaats.optional(), bij: moment, onzeker: z.boolean().default(false)}).strict()).min(2).max(7), lijn: z.boolean().default(false).describe('verbindt de plekken in volgorde met een dunne stippellijn. Dat is een volgorde en geen route')}),
  S('status', {...metBron, aard: z.enum(['betwist', 'controle', 'beperkt']), stand: z.enum(['vastgesteld', 'aanspraak', 'feitelijk', 'onzeker', 'historisch', 'verwacht']).describe('wat de lijn op de kaart is: een erkende grens, een claim, feitelijke controle, onzeker, vroeger of verwacht'),
    vlak, partijen: z.array(kort(26)).max(4).default([]).describe('wie het claimt of controleert'), kleur: kleur.default('hoofd')}),
  S('straal', {...metBron, plaats, ringen: z.array(z.object({km: z.number().positive(), tekst: kort(26)}).strict()).min(1).max(3), naar: plaats.optional().describe('meetlijn van `plaats` hierheen in plaats van een kring, met één ring voor het getal. De gewone keuze voor een afstand, want een kring leest al snel als een getroffen gebied'), betekenis: z.enum(['afstand', 'getroffen']).describe('afstand: alleen hoe ver iets is. getroffen: een bron zegt dat dit gebied echt geraakt is'), kleur: kleur.default('hoofd')}),
  S('vergelijk', {...metBron, van: vlak, naar: plaats, naam: kort(26), kleur: kleur.default('hoofd'), duur: z.number().positive().default(1.1)}),
  S('vulkaan', {...metBron, plaats, maat: z.number().min(0.08).max(0.5).default(0.24), fasen: z.array(z.object({bij: moment, stand: z.enum(['rust', 'rook', 'uitbarsting'])}).strict()).min(1).max(5)}),
  S('beving', {...metBron, plaats, magnitude: z.number().min(0).max(10), diepte: z.number().min(0).optional().describe('kilometer'), naschokken: z.array(z.object({plaats, magnitude: z.number()}).strict()).max(60).default([]), naschokkenBij: moment.optional()}),
  S('stormbaan', {...metBron, punten: z.array(z.object({plaats, tijd: kort(14), verwacht: z.boolean().default(false), onzeker: z.number().min(0).optional().describe('straal van de onzekerheid in kilometer, uit de verwachting zelf'), kracht: kort(16).optional()}).strict()).min(2).max(24), straal: z.number().positive().describe('straal van het windveld in kilometer'), nuBij: moment.optional().describe('op dit woord is de storm bij het laatste gemeten punt'), duur: z.number().positive().default(2.2)}),
  S('weerfront', {...metBron, front: z.enum(['kou', 'warmte']), van: z.array(plaats).min(3).max(20), naar: z.array(plaats).min(3).max(20).optional().describe('waar het front later ligt, met evenveel punten'), duur: z.number().positive().default(3)}),
]);
export type Geo = z.infer<typeof geoSchema>;
export type GeoSoort = Geo['soort'];
export type GeoVan<K extends GeoSoort> = Extract<Geo, {soort: K}>;
export const GEOSOORTEN = geoSchema.options.map((o) => o.shape.soort.value) as GeoSoort[];

type Pakket = 'cijfers' | 'routes' | 'tijd' | 'grenzen' | 'natuur';
/** Alle negenentwintig mogelijkheden met de soort en instelling waarmee ze gemaakt worden. docs/map-effects.md volgt deze lijst, een test bewaakt dat. */
export type Regel = {nr: string; naam: string; pakket: Pakket; soort: GeoSoort; hoe: string; gebruik: string; past: (g: Geo) => boolean};
const r = <K extends GeoSoort>(nr: number, naam: string, pakket: Pakket, soort: K, hoe: string, gebruik: string, past: (g: GeoVan<K>) => boolean = () => true): Regel => ({nr: `G${String(nr).padStart(2, '0')}`, naam, pakket, soort, hoe, gebruik, past: (g) => g.soort === soort && past(g as GeoVan<K>)});
export const GEOEFFECTEN: Regel[] = [
  r(1, 'Country data fill', 'cijfers', 'waarden', 'vorm vlak', 'landen of regio\'s vergelijken op een relatieve waarde', (g) => g.vorm === 'vlak'),
  r(2, 'Proportional symbols', 'cijfers', 'waarden', 'vorm symbool', 'absolute aantallen op hun plek', (g) => g.vorm === 'symbool'),
  r(3, 'Geographic numbers', 'cijfers', 'waarden', 'vorm getal', 'een paar exacte getallen op hun plek', (g) => g.vorm === 'getal'),
  {...r(4, 'Geographic data focus', 'cijfers', 'waarden', 'focus, of een focus-effect in een visual met dezelfde gegevens', 'één land uit een vergelijking lichten en daarna weer alles tonen'), past: (g) => (g.soort === 'waarden' || g.soort === 'stromen') && g.focus.length > 0},
  r(5, 'Data flow', 'cijfers', 'stromen', 'richting uit of naar', 'geld, goederen of mensen, met een dikte die klopt met de hoeveelheid'),
  r(6, 'Heatmap', 'cijfers', 'dichtheid', 'vakken van gelijke grootte', 'waar honderden echte plekken dicht op elkaar liggen'),
  r(7, 'Flight route', 'routes', 'reis', 'wijze vlucht', 'een vlucht tussen twee plekken', (g) => g.wijze === 'vlucht'),
  r(8, 'Maritime route', 'routes', 'reis', 'wijze zee', 'een schip of zeeroute, altijd over water', (g) => g.wijze === 'zee'),
  r(9, 'Ground route', 'routes', 'reis', 'wijze land', 'een weg of spoorlijn', (g) => g.wijze === 'land'),
  r(10, 'Route diversion', 'routes', 'reis', 'omleiding', 'een nieuwe weg omdat de oude niet meer kan', (g) => !!g.omleiding),
  r(11, 'Route interruption', 'routes', 'reis', 'dicht', 'een verbinding die wegvalt', (g) => !!g.dicht),
  r(12, 'Multiple connections', 'routes', 'reis', 'meer trajecten', 'één plek met banden naar meer plekken', (g) => g.trajecten.length > 1),
  r(13, 'Area expansion', 'tijd', 'ontwikkeling', 'vorm gebied, latere stap groter', 'een gebied dat groeit', (g) => g.vorm === 'gebied'),
  r(14, 'Area reduction', 'tijd', 'ontwikkeling', 'vorm gebied, latere stap kleiner', 'een gebied dat krimpt', (g) => g.vorm === 'gebied'),
  r(15, 'Moving boundary', 'tijd', 'ontwikkeling', 'vorm grens', 'een kust, front of gletsjerrand die verschuift', (g) => g.vorm === 'grens'),
  r(16, 'Satellite timeline', 'tijd', 'satelliet', 'een tot acht gedateerde beelden', 'een plek die van boven zichtbaar verandert'),
  r(17, 'Geographic reconstruction', 'tijd', 'reconstructie', 'stappen met tijd en plek', 'wat er waar en in welke volgorde gebeurde'),
  r(18, 'Infrastructure reveal', 'tijd', 'ontwikkeling', 'vorm bouw', 'een weg, spoorlijn, dam of landingsbaan die ontstaat', (g) => g.vorm === 'bouw'),
  r(19, 'Disputed territory', 'grenzen', 'status', 'aard betwist', 'een gebied dat meer partijen claimen', (g) => g.aard === 'betwist'),
  r(20, 'Controlled territory', 'grenzen', 'status', 'aard controle', 'wie een gebied feitelijk in handen heeft', (g) => g.aard === 'controle'),
  r(21, 'Impact radius', 'grenzen', 'straal', 'betekenis afstand of getroffen', 'hoe ver iets is of reikt'),
  r(22, 'Restricted zone', 'grenzen', 'status', 'aard beperkt', 'een gebied waar je niet in mag', (g) => g.aard === 'beperkt'),
  r(23, 'Geographic comparison', 'grenzen', 'vergelijk', 'van en naar', 'de grootte van een onbekend gebied naast een bekend gebied'),
  r(24, 'Volcanic eruption', 'natuur', 'vulkaan', 'fasen', 'een vulkaan die rookt of uitbarst'),
  r(25, 'Wildfire', 'natuur', 'ontwikkeling', 'textuur brand', 'verbrand gebied volgens een meting', (g) => g.textuur === 'brand'),
  r(26, 'Flooding', 'natuur', 'ontwikkeling', 'textuur water', 'ondergelopen gebied volgens een meting', (g) => g.textuur === 'water'),
  r(27, 'Earthquake', 'natuur', 'beving', 'magnitude en naschokken', 'waar een aardbeving was en wat erna kwam'),
  r(28, 'Storm track', 'natuur', 'stormbaan', 'gemeten en verwachte punten', 'waar een storm was en waar hij heen kan'),
  r(29, 'Weather front', 'natuur', 'weerfront', 'kou of warmte', 'weer dat omslaat en over een land trekt'),
];
/** De G-nummers die een effect uit een aflevering gebruikt. Alleen een echte groei of krimp telt als G13 of G14. Eén meting is een gebied en geen ontwikkeling. */
export const nummersVan = (g: Geo, groei?: 'groei' | 'krimp'): string[] => GEOEFFECTEN.filter((x) => x.past(g) && !(x.nr === 'G13' && (groei === 'krimp' || (g.soort === 'ontwikkeling' && g.stappen.length < 2))) && !(x.nr === 'G14' && groei !== 'krimp')).map((x) => x.nr);

/** Alle geobestanden die een effect nodig heeft. */
export const bestandenVan = (g: Geo): string[] => {
  const uit: string[] = [];
  const loop = (o: unknown) => {
    if (Array.isArray(o)) o.forEach(loop);
    else if (o && typeof o === 'object') for (const [k, w] of Object.entries(o)) k === 'data' && typeof w === 'string' ? uit.push(w) : loop(w);
  };
  loop(g);
  return [...new Set(uit)];
};
/** Elk gesproken woord waarop er in dit effect iets gebeurt. */
export const woordenVan = (g: Geo): string[] => {
  const uit: string[] = [];
  const loop = (o: unknown) => {
    if (Array.isArray(o)) o.forEach(loop);
    else if (o && typeof o === 'object') for (const [k, w] of Object.entries(o)) typeof w === 'string' && (k === 'bij' || k === 'tot' || k.endsWith('Bij')) ? uit.push(w) : loop(w);
  };
  loop(g);
  return [...new Set(uit)];
};
export const heeftGegevens = (g: Geo): g is GeoVan<'waarden'> | GeoVan<'stromen'> => g.soort === 'waarden' || g.soort === 'stromen';

type Bericht = {id: string; geo: Geo[]; gegevens: Gegevens[]; visuals: Record<string, unknown>[]; bronnen: {url: string}[]};
/** Klopt de inhoud met zichzelf? Wat een kijker op het verkeerde been zet, wordt geweigerd. Regels die de vormen of de zee nodig hebben, staan in controle.ts. */
export const keurGeo = (s: Bericht, nieuws: boolean): string[] => {
  const uit: string[] = [];
  const sets = new Map(s.gegevens.map((g) => [g.id, g]));
  if (sets.size !== s.gegevens.length) uit.push('twee gegevensblokken hebben dezelfde id');
  for (const g of s.gegevens) {
    for (const m of keurGegevens(g)) uit.push(`gegevens "${g.id}": ${m}`);
    if (nieuws && !g.herkomst.url) uit.push(`gegevens "${g.id}": geef de link van de bron`);
  }
  for (const v of s.visuals) {
    if (!v.gegevens) continue;
    const g = sets.get(v.gegevens as string);
    if (!g) { uit.push(`visual "${v.soort}" verwijst naar gegevens "${v.gegevens}", maar die staan niet in dit bericht`); continue; }
    if (v.gegevensDeel && !g.waarden.some((w) => w.naam === v.gegevensDeel)) uit.push(`"${v.gegevensDeel}" staat niet in gegevens "${g.id}"`);
    for (const w of waardenIn(v)) if (g.waarden.find((x) => x.naam === w.naam)?.waarde !== w.waarde) uit.push(`visual "${v.soort}" toont ${w.naam} als ${w.waarde}, in gegevens "${g.id}" staat ${g.waarden.find((x) => x.naam === w.naam)?.waarde ?? 'niets'}`);
  }
  for (const g of s.geo) {
    const naam = `geo-effect "${g.soort}"`;
    const eis = (klopt: unknown, tekst: string) => { if (!klopt) uit.push(`${naam}: ${tekst}`); };
    if ('herkomst' in g && nieuws) eis(g.herkomst.url || g.herkomst.aard === 'illustratief' || (g.herkomst.aard === 'berekend' && g.herkomst.maker), 'geef de link van de bron, of zeg wie het berekende');
    if (heeftGegevens(g)) {
      const d = sets.get(g.gegevens);
      if (!d) { eis(false, `gegevens "${g.gegevens}" staan niet in dit bericht`); continue; }
      for (const f of g.focus) eis(d.waarden.some((w) => w.naam === f.deel), `"${f.deel}" staat niet in gegevens "${d.id}"`);
      eis(d.waarden.every((w) => w.gebied || w.plaats), 'elke waarde heeft een gebied of plaats nodig');
      if (g.soort === 'waarden') {
        if (g.vorm === 'vlak') {
          eis(g.grenzen, 'geef klassengrenzen, zodat de kleuren te lezen zijn');
          eis((g.grenzen ?? []).every((x, i, a) => !i || x > a[i - 1]), 'zet de klassengrenzen van laag naar hoog');
          eis(SOORTGETAL[d.soort] === 'relatief' || g.absoluutMag, 'een absoluut aantal hoort in een symbool. Een groot land lijkt in een kleurvlak anders vanzelf veel');
        }
        if (g.vorm === 'symbool') eis(d.waarden.every((w) => w.waarde === null || w.waarde >= 0), 'een cirkel kan geen negatieve waarde tonen');
        for (const n of g.toon ?? []) eis(d.waarden.some((w) => w.naam === n), `"${n}" staat niet in gegevens "${d.id}"`);
      } else eis(SOORTGETAL[d.soort] === 'absoluut' && d.waarden.every((w) => w.waarde === null || w.waarde >= 0), 'een stroom toont een hoeveelheid, dus een positief aantal of bedrag');
    }
    if (g.soort === 'dichtheid') eis(g.grenzen.every((x, i, a) => !i || x > a[i - 1]), 'zet de klassengrenzen van laag naar hoog');
    if (g.soort === 'reis') {
      for (const t of [...g.trajecten, ...(g.omleiding ? [g.omleiding] : [])]) eis(!t.punten !== !t.data, 'geef per traject punten of een geobestand, niet allebei');
      eis(g.weg !== 'abstract' || !g.voertuig, 'een abstracte verbinding is geen reis, dus er rijdt of vaart niets overheen');
      eis(g.weg !== 'werkelijk' || g.herkomst.aard === 'gemeten', 'een werkelijke route is gemeten of vastgelegd. Anders is hij schematisch');
      eis(!g.omleiding || g.trajecten.length === 1, 'een omleiding hoort bij één route');
      eis(!g.aankomstBij || g.voertuig, 'een aankomst heeft een voertuig nodig');
    }
    if (g.soort === 'satelliet') eis(g.herkomst.aard === 'gemeten', 'een satellietbeeld is een opname, dus gemeten');
    if (g.soort === 'status') {
      eis(g.aard !== 'betwist' || g.partijen.length >= 2, 'een betwist gebied heeft minstens twee partijen');
      eis(g.aard !== 'betwist' || g.stand !== 'vastgesteld', 'wat betwist is, staat niet vast');
      eis(g.aard !== 'controle' || (g.partijen.length === 1 && g.stand !== 'aanspraak'), 'noem wie het gebied controleert. Een claim is geen controle');
    }
    if (g.soort === 'straal') {
      if (g.naar) {
        const km = afstand(g.plaats, g.naar);
        eis(g.ringen.length === 1 && g.betekenis === 'afstand', 'een meetlijn heeft één getal en betekent alleen een afstand');
        eis(Math.abs(km - g.ringen[0].km) <= Math.max(1, km * 0.08), `de meetlijn is hemelsbreed ${km.toFixed(1)} km, en er staat ${g.ringen[0].km} km`);
      }
      eis(g.ringen.every((x, i) => !i || x.km > g.ringen[i - 1].km), 'zet de ringen van klein naar groot');
      eis(g.betekenis === 'afstand' || ['gemeten', 'schatting', 'prognose'].includes(g.herkomst.aard), 'een getroffen gebied komt uit een bron en niet uit onze eigen cirkel');
    }
    if (g.soort === 'stormbaan') {
      const eerste = g.punten.findIndex((p) => p.verwacht);
      eis(eerste !== 0 && (eerste < 0 || g.punten.slice(eerste).every((p) => p.verwacht)), 'eerst de gemeten punten, daarna de verwachting');
    }
    if (g.soort === 'weerfront') eis(!g.naar || g.naar.length === g.van.length, 'van en naar hebben evenveel punten nodig');
    if (g.soort === 'beving') eis(!g.naschokkenBij || g.naschokken.length, 'er staan geen naschokken in');
  }
  if (s.geo.filter((g) => g.soort === 'waarden' && g.vorm === 'vlak').length > 1) uit.push('hooguit één kleurschaal per bericht, anders betekent dezelfde kleur twee dingen');
  return uit;
};
/** Wat er in de strook boven de kaart komt te staan als iets niet gemeten is. */
export const zekerheid = (g: Geo, d?: Gegevens): string => {
  if (g.soort === 'reis' && g.weg === 'schematisch') return 'Schematic route';
  if (g.soort === 'reis' && g.weg === 'abstract') return 'Link, not a route';
  if (g.soort === 'ontwikkeling' && g.overgang === 'schematisch') return 'Schematic';
  // Staan de partijen er al bij, dan zegt "Claimed by" of "Held by" genoeg.
  if (g.soort === 'status' && g.partijen.length && (g.stand === 'aanspraak' || g.stand === 'feitelijk')) return '';
  if (g.soort === 'status') return {vastgesteld: '', aanspraak: 'Claim', feitelijk: 'On the ground', onzeker: 'Uncertain', historisch: 'Historical', verwacht: 'Expected'}[g.stand];
  if (g.soort === 'straal' && g.betekenis === 'afstand') return 'Distance only';
  if (g.soort === 'stormbaan' && g.punten.some((p) => p.verwacht)) return 'Dashed = forecast';
  if (g.soort === 'vergelijk') return 'Same scale';
  if (g.soort === 'reconstructie') return 'Reconstruction';
  const aard = 'herkomst' in g ? g.herkomst.aard : d?.herkomst.aard;
  return aard ? {gemeten: '', berekend: 'Calculated', schatting: 'Estimate', prognose: 'Forecast', illustratief: 'Illustration'}[aard] : '';
};
