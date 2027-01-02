import {z} from 'zod';
import {formaatVan, HUIDIG, keurFormaat} from './format.ts';
import {berekendSchema, CAMERAVERSIE, toonSchema} from './camera/soorten.ts';
import {gegevensSchema, vulGegevens} from './geo/gegevens.ts';
import {vulMaten} from './kaart/schaal.ts';
import {bestandenVan, geoSchema, keurGeo, woordenVan} from './geo/soorten.ts';
import {GEBOUWEN, VERHAAL, VORMEN} from './kaart/verhaalsoorten.ts';
import {metVlag} from './kaart/vlaggen.ts';
import {afstand} from './geo/rekenen.ts';
import {DOOR, KAARTROLLEN, OPENINGEN, STREEK_MAX, UITLEGOPENINGEN, VLUCHTEN} from './opening.ts';
import {isUitleg} from './formaten.ts';
import {keurProductie, PRODUCTIEFORMATS} from './formatkeuze.ts';
import {keurUitleg, uitlegSchema} from './uitleg.ts';
import {leesThema} from './themas/namen.ts';
import {kaartEffectSchema} from './visuals/effecten.ts';
import {keurSamen} from './visuals/composities.ts';
import {beeldenVan, keur, linksVan, visualSchema, type Beeldgebruik} from './visuals/soorten.ts';

const plaats = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).describe('[lengtegraad, breedtegraad]');
const standpunt = z.object({
  plaats,
  breedte: z.number().positive().describe('zichtbare breedte in kilometer'),
  kanteling: z.number().min(0).max(60).default(20),
  hoogte: z.number().min(0).max(1).optional().describe('waar de plaats staat, van boven (0) naar onder (1). Zonder waarde 0.44, en 0.36 in werkwijze 3 zodat de handeling boven het venster valt'),
  draaiing: z.number().min(-180).max(180).default(0).describe('kijkrichting in graden, 0 is naar het noorden'),
});
/** Vaste regel linksboven zolang het voorwerp er staat, als de beweging geen vastgelegde gebeurtenis is. */
const bijschrift = z.string().min(8).max(44).optional().describe('bijvoorbeeld "Illustration, no real flight". Verplicht vanaf versie 8 van het format bij alles wat beweegt, zie Zekerheid in docs/map-effects.md');
/** Een moment is "begin", "eind" of een woord of woordgroep uit de zinnen van de scène. */
const moment = z.string();
/** Waar een kaart of venster staat ten opzichte van de kaartmarkering. */
const plek = z.enum(['boven', 'midden', 'onder', 'vol']).describe('vol: het beeld neemt het hele scherm over');
const wanneer = {bij: moment, tot: moment.optional(), eerder: z.number().min(0).max(1.5).default(0).describe('begint zoveel seconden vóór het woord, zodat het op het woord zelf al leesbaar is')};
const cijfer = z.object({soort: z.literal('cijfer'), boven: z.string().optional(), waarde: z.string(), onder: z.string(), bron: z.string(), groot: z.boolean().default(false), maat: z.number().positive().default(400).describe('lettergrootte bij groot, kleiner als er iets op de kaart onder staat'), oploopt: z.boolean().default(false).describe('telt in ruim een seconde op naar de waarde'), telt: z.boolean().default(false).describe('telt op naar de waarde terwijl het netwerk in dezelfde scène dooft'),
  overname: z.boolean().default(false).describe('het cijfer neemt de compositie over, voor een bedrag of gevolg dat de kern van het bericht is'),
  per: z.string().optional().describe('eenheid die bij het bedrag hoort en even leesbaar moet zijn, bijvoorbeeld "per dag"'),
  vanaf: z.string().optional().describe('ingangsdatum, bijvoorbeeld "Vanaf 18 januari"')});
const streepjes = z.object({
  soort: z.literal('klimaatstreepjes'), boven: z.string(), data: z.string(), bron: z.string(),
  breed: z.boolean().default(false).describe('neemt het midden van het scherm over'),
  jaren: z.array(z.object({jaar: z.number().int(), bij: moment, voorlopig: z.boolean().default(false)})).default([]).describe('jaren die met hun waarde worden uitgelicht'),
  staven: z.boolean().default(false).describe('schermvullende staven die in één beweging per jaar worden opgebouwd'),
  overzichtBij: moment.optional().describe('hier komt de hele reeks weer in beeld'),
});
const camerabril = z.object({soort: z.literal('camerabril'), boven: z.string(), bron: z.string()});
const bronkaart = z.object({
  soort: z.literal('bronkaart'), afzender: z.string(), datum: z.string(), tekst: z.string(), regel: z.string().optional(),
  vanPlaats: plaats.optional().describe('de plek op de kaart waar de bronkaart uit voortkomt'),
});
/** Een vergelijking of ontwikkeling in staven vanaf nul, voor elk onderwerp met echte waarden. */
const grafiek = z.object({
  soort: z.literal('grafiek'), boven: z.string().describe('wat er gemeten is en over welke periode'), eenheid: z.string(), bron: z.string(),
  decimalen: z.number().int().min(0).max(3).default(0),
  punten: z.array(z.object({naam: z.string(), waarde: z.number().min(0), bij: moment.optional().describe('op dit woord staat de waarde leesbaar in beeld'), hoofd: z.boolean().default(false).describe('het punt waar het bericht om draait'), voorlopig: z.boolean().default(false)})).min(2).max(130),
});
/** Werkwijze 3: de kop van een nieuwsartikel zoals gepubliceerd, met een markeerstift die meeloopt. Alleen de kop, nooit de tekst. */
const headline = z.object({
  soort: z.literal('headline'), uitgever: z.string(), datum: z.iso.date(), kop: z.string().max(130).describe('letterlijk de kop van het artikel'), url: z.url().describe('dezelfde link als in bronnen'),
  markeer: z.string().describe('het deel van de kop dat de stift aanwijst'),
});
const kaartje = z.discriminatedUnion('soort', [headline.extend(wanneer), cijfer.extend(wanneer), streepjes.extend(wanneer), camerabril.extend(wanneer), bronkaart.extend(wanneer), grafiek.extend(wanneer)]);
const punt = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).describe('[van links, van boven], als deel van het beeld');
/** Venster met een foto of videofragment uit public/beeld/<editie>/beeld.json. */
const venster = z.object({
  beeld: z.string(), ...wanneer, plek: plek.default('midden'),
  titel: z.string(),
  label: z.enum(['Archiefbeeld', 'Illustratief beeld', 'Productfoto', 'Illustratie', 'Foto', 'Video', 'File', 'Illustrative image']).optional(),
  uitleg: z.string().optional().describe('aanvulling bij het label, bijvoorbeeld een jaartal'),
  vanPlaats: plaats.optional().describe('de plek op de kaart waar het venster uit voortkomt'),
  rol: z.string().optional().describe('maakt van het venster een rond portret met naam (titel) en rol, voor iemand die iets aankondigt of reageert. Gebruik plek onder of midden'),
  focus: punt.default([0.5, 0.5]),
  zoom: z.number().min(1).max(8).default(1),
  naar: z.object({bij: moment, focus: punt, zoom: z.number().min(1).max(8), duur: z.number().positive().default(0.9), kring: z.number().positive().optional().describe('straal van de kring om het focuspunt, in pixels')}).optional(),
  bronGeluid: z.object({volume: z.number().min(0).max(1).default(0.8), onderStem: z.number().min(0).max(1).default(0.15).describe('volume zolang de stem praat')}).optional().describe('laat het originele geluid van een clip horen. Geef de stem daar een pauze en zet er geen accent in'),
  gebruik: z.enum(['beeld', 'alternatief']).default('beeld').describe('alternatief: bewust gekozen in plaats van het beeld, met de reden in gebruikReden'),
  gebruikReden: z.string().optional(),
  uitsnedeVoor: z.string().optional().describe('de eerste acht tekens van de sha256 van het bestand waarvoor focus, zoom, naar, kring, label en timing zijn nagekeken. Na een vervanging klopt dit niet meer en vraagt de render om een nieuwe controle'),
  alternatief: z.discriminatedUnion('soort', [cijfer, streepjes, camerabril, bronkaart, grafiek]).optional().describe('werkwijze 1: verschijnt als het beeld ontbreekt of niet te laden is. Werkwijze 2: verschijnt alleen als gebruik op alternatief staat'),
});
const geo = z.string().describe('bestand uit public/geo/<editie>/, gemaakt met scripts/geodata.py');
/** Alles wat op de kaart gebeurt. Deze onderdelen zitten vast aan de wereld en bewegen met de camera mee. */
const object = z.discriminatedUnion('soort', [
  z.object({soort: z.literal('luchtfoto'), data: geo, onthulBij: moment.optional().describe('schuift op dit moment van links naar rechts over de vorige luchtfoto'), tot: moment.optional(), duur: z.number().positive().default(2), heel: z.boolean().default(false).describe('de datums wisselen in hun geheel in plaats van half in beeld te schuiven. Zet dit aan in elke nieuwe aflevering'),
    voor: z.string().optional().describe('naam van het oude beeld'), na: z.string().optional().describe('naam van het nieuwe beeld'), credit: z.string().max(48).optional().describe('klein onder de namen, wie de beelden maakte')}),
  z.object({soort: z.literal('gebouwen'), data: geo, ...wanneer, omgevingBij: moment.default('begin'), label: z.string(), onderregel: z.string().optional()}),
  z.object({soort: z.literal('netwerk'), data: geo, van: plaats, ...wanneer, dooftBij: moment, dooftTot: moment}),
  z.object({soort: z.literal('route'), data: geo, ...wanneer, duur: z.number().positive().default(1), voertuig: z.enum(['trein', 'vliegtuig', 'schip']).optional(),
    aantal: z.number().int().min(0).default(0), snelheid: z.number().default(1).describe('kilometer per seconde in de video'),
    stilBij: moment.optional().describe('de verbinding valt weg'), herstelBij: moment.optional(), herstelAantal: z.number().int().min(0).default(0),
    stijl: z.enum(['lijn', 'spoorbaan']).default('lijn').describe('spoorbaan: herkenbaar spoor met grote grafische voertuigen die elk hun eigen verloop hebben'),
    voertuigen: z.array(z.object({
      stopt: z.number().min(0).describe('waar de voorkant tot stilstand komt, in kilometer vanaf het begin van de route'),
      richting: z.enum(['heen', 'terug']).default('heen'),
      hervat: z.boolean().default(false).describe('rijdt weer vanaf herstelBij, de andere blijven zichtbaar stilstaan'),
    })).default([]),
    maat: z.number().positive().default(2.2).describe('lengte van een grafisch voertuig in kilometer op de kaart, dus groter dan echt'),
    remtijd: z.number().positive().default(1.2).describe('seconden remmen, het voertuig staat precies op het woord van stilBij stil'),
    bijschrift: z.string().optional().describe('bijvoorbeeld "Schematische weergave"')}),
  z.object({soort: z.literal('gebied'), data: geo, ...wanneer, namen: z.array(z.string()).optional(), label: z.string().optional(), stijl: z.enum(['vlak', 'lijn', 'stippellijn']).default('vlak').describe('lijn en stippellijn tekenen alleen de rand, bijvoorbeeld de nieuwe en de oude oever')}),
  z.object({soort: z.literal('rook'), plaats, ...wanneer, straal: z.number().positive().default(0.4).describe('kilometer')}),
  z.object({soort: z.literal('neerslag'), data: geo, ...wanneer, vorm: z.enum(['sneeuw', 'regen']), aard: z.enum(['Meting', 'Verwachting']), hoogte: z.number().positive().default(20).describe('kilometer waarover de vlokken vallen')}),
  // Kaartacties, getekend in src/kaart/acties.ts. Maat is steeds in kilometers op de kaart en dus veel groter dan echt.
  z.object({soort: z.literal('controle'), data: geo, ...wanneer, stopBij: moment.describe('de auto staat op dit woord stil bij de post'), buitBij: moment.optional().describe('de dozen komen uit de auto'),
    post: z.number().positive().describe('plek van de controle, in kilometer vanaf het begin van de weg'), grens: z.number().positive().optional().describe('plek van de landsgrens op de weg, in kilometer'), maat: z.number().positive().default(1).describe('lengte van een auto'), snelheid: z.number().positive().default(2).describe('kilometer per seconde in de video')}).describe('verkeer op een echte weg, een motoragent haalt er een auto uit en politieauto\'s met zwaailicht staan klaar'),
  z.object({soort: z.literal('politie'), plaats, ...wanneer, maat: z.number().positive(), richting: z.number().default(0).describe('graden vanaf het oosten, tegen de klok in')}),
  z.object({soort: z.literal('dozen'), plaats, ...wanneer, aantal: z.number().int().min(1).max(6), maat: z.number().positive().describe('breedte van een doos'), duur: z.number().positive().default(1.2), naam: z.string().optional().describe('staat links van de stapel'), onderregel: z.string().optional()}).describe('stapel die uit de lucht valt, leg in een bijschrift uit wat één doos betekent'),
  z.object({soort: z.literal('rit'), data: geo, ...wanneer, maat: z.number().positive(), duur: z.number().positive().default(1.8), bijschrift: z.string().describe('bijvoorbeeld "Schematische weergave", want de lijn is geen gereden route')}).describe('een politieauto rijdt van begin naar eind van een verbinding'),
  z.object({soort: z.literal('val'), plaats, ...wanneer, dichtBij: moment.describe('op dit woord klapt de klem dicht'), maat: z.number().positive()}).describe('symbolische klem om een reiskoffer'),
  z.object({soort: z.literal('munten'), plaats, ...wanneer, duur: z.number().positive().default(2), hoogte: z.number().min(0).default(0).describe('kilometer boven de grond waar ze vertrekken'), naar: punt.describe('waar op het scherm ze heen gaan')}),
  z.object({soort: z.literal('inslag'), plaats, ...wanneer, maat: z.number().positive()}),
  z.object({soort: z.literal('oordeel'), plaats, ...wanneer, naam: z.string().optional(), teken: z.enum(['kruis', 'vink']).describe('kruis is kritiek, vink is steun')}),
  z.object({soort: z.literal('dartbord'), plaats, ...wanneer, maat: z.number().positive().describe('straal van het bord'), pijlen: z.array(z.object({naam: z.string(), onderregel: z.string().optional(), kleur: z.enum(['oranje', 'groen']), raakBij: moment, valtBij: moment.optional(), plek: z.tuple([z.number().min(-0.8).max(0.8), z.number().min(-0.8).max(0.8)]).describe('vanaf het midden, als deel van de straal')})).min(1).max(3)}),
  z.object({soort: z.literal('sterretje'), plaats, ...wanneer}),
  // Wanneer een vlag past, staat in docs/regie.md onder Vlaggen over landen.
  z.object({soort: z.literal('vlag'), land: z.string().describe('Nederlandse landnaam, met een vlag in src/kaart/vlaggen.ts'), ...wanneer, duur: z.number().positive().default(1.6).describe('seconden uitrollen'),
    vak: z.tuple([z.number(), z.number(), z.number(), z.number()]).refine(([w, zuid, o, n]) => w < o && zuid < n, 'Een vak is [west, zuid, oost, noord].').optional().describe('[west, zuid, oost, noord] waarin de hele vlag past, voor een groot land dat maar deels in beeld is. Daarbuiten lopen de kleuren door'),
    rol: z.enum(['oost', 'west']).default('oost').describe('kant waar de vlag naartoe rolt')}).describe('de vlag rolt uit over het hele land'),
  z.object({soort: z.literal('front'), ...wanneer, tussen: z.tuple([z.string(), z.string()]).optional().describe('twee landen, de lijn is dan hun landgrens'),
    punten: z.array(plaats).min(2).optional().describe('de echte frontlijn volgens een gedateerde bron, als die niet op de landgrens ligt'), bron: z.string().optional().describe('kaart en datum waar de punten vandaan komen'),
    duur: z.number().positive().default(1.2), maat: z.number().positive().default(110).describe('hoe ver het vuur aan elke kant reikt'), bijschrift: z.string().describe('bijvoorbeeld "Schematische weergave", want de inslagen zijn geen echte plekken')}).describe('vuur over en weer langs een grens of frontlijn, zonder mensen'),
  // Het verhaaltemplate, getekend in src/kaart/verhaal.ts en vormen.ts. Hier is maat een deel van de beeldbreedte: 0.1 is een tiende.
  z.object({soort: z.literal('eenheden'), vorm: z.enum(VORMEN), aantal: z.number().int().min(1).max(60), ...wanneer, plaats, vanaf: plaats.optional().describe('beginpunt bij aankomst en stroom'),
    beweging: z.enum(['aankomst', 'stroom', 'cirkel', 'opstelling']).describe('aankomst: een formatie komt van vanaf naar plaats en beweegt door. stroom: doorlopend verkeer van vanaf naar plaats. cirkel: rondjes om plaats. opstelling: rijen die één voor één verschijnen'),
    duur: z.number().positive().default(1.6).describe('seconden van de aankomst, van één rit bij stroom of tot de opstelling compleet is'), spreiding: z.number().positive().default(1).describe('ruimte tussen de voorwerpen. Bij cirkel de straal, in voorwerpen'),
    maat: z.number().min(0.02).max(0.5).default(0.1), kleur: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(), hoogte: z.number().min(0).default(0.7).describe('vlieghoogte, in voorwerpen'), richting: z.number().optional().describe('graden vanaf het oosten, tegen de klok in'),
    stilBij: moment.optional().describe('vanaf hier staat alles stil, alleen als stilvallen het nieuws is'), bijschrift}).describe('groep bewegende voorwerpen: vliegtuigen, schepen, vrachtwagens'),
  z.object({soort: z.literal('aanval'), vorm: z.enum(['raket', 'drone', 'jet']), ...wanneer, bijschrift, vanaf: plaats, plaats, raakBij: moment.describe('op dit woord slaat de eerste in'), recht: z.boolean().optional().describe('volgt de lijn over de grond in plaats van een boog, voor een gevlogen route'), aantal: z.number().int().min(1).max(30).default(1),
    onderschept: z.number().int().min(0).default(0).describe('hoeveel er onderweg worden neergehaald'), spreiding: z.number().min(0).default(2), spreidingDoel: z.number().min(0).optional().describe('spreiding van de inslagen. Zonder waarde gelijk aan `spreiding`. Zet hem klein als de toestellen ver uit elkaar vliegen en toch één stad raken'), maat: z.number().min(0.02).max(0.4).default(0.09), kleur: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional()}).refine((o) => o.onderschept <= o.aantal, 'Er kunnen er niet meer onderschept zijn dan er vliegen.'),
  z.object({soort: z.literal('knal'), ...wanneer, plaats, maat: z.number().min(0.02).max(0.5).default(0.1), rook: z.boolean().default(true)}).describe('ontploffing met schokgolf en rook die doorloopt'),
  z.object({soort: z.literal('boog'), ...wanneer, vanaf: plaats, plaats, duur: z.number().positive().default(1), tint: z.enum(['licht', 'rood', 'groen']).default('licht'), recht: z.boolean().optional().describe('volgt de lijn over de grond in plaats van een boog, voor een gevlogen route'), breekBij: moment.optional().describe('de verbinding breekt met een kruis'), bijschrift}).describe('lichtboog tussen twee plekken: een telefoontje, besluit, handel of ruzie'),
  z.object({soort: z.literal('zone'), ...wanneer, plaats, straal: z.number().positive().describe('kilometer, volgens de bron'), tint: z.enum(['rood', 'licht', 'blauw', 'oranje']).default('rood'), vulling: z.enum(['puls', 'radar', 'sneeuw', 'regen', 'ongeveer']).default('puls').describe('ongeveer: een rustige stippelrand om een plek die maar bij benadering bekend is, zonder puls of arcering')}),
  z.object({soort: z.literal('storm'), ...wanneer, plaats, naar: plaats.optional(), duur: z.number().positive().default(6), straal: z.number().positive().describe('kilometer')}),
  z.object({soort: z.literal('bouwsel'), vorm: z.enum(GEBOUWEN), ...wanneer, plaats, maat: z.number().min(0.04).max(0.6).default(0.2), richting: z.number().default(-90), brandBij: moment.optional(), donkerBij: moment.optional().describe('de stroom valt uit'), bijschrift}).describe('herkenbaar gebouw, geen kopie van het echte'),
  z.object({soort: z.literal('meteoren'), ...wanneer, plaats, straal: z.number().positive().describe('kilometer'), aantal: z.number().int().min(1).max(60).default(16)}),
  z.object({soort: z.literal('sterren'), ...wanneer, plaats, straal: z.number().positive().describe('kilometer, waar de kring uitkomt'), vanStraal: z.number().positive().optional().describe('kilometer, waar de kring begint. Zonder waarde sluit hij van buiten naar binnen'), duur: z.number().positive().default(1.4)}).describe('kring van twaalf gouden EU-sterren die zich om een lidstaat sluit of juist wijder wordt'),
  z.object({soort: z.literal('stempel'), ...wanneer, plaats, tekst: z.string().max(24), wie: z.string().max(34).optional().describe('kleine regel erboven: wie dit zegt of waar het bij hoort'), tint: z.enum(['rood', 'groen', 'neutraal']).default('rood').describe('neutraal voor een bewering of verklaring, zodat de kleur geen partij kiest'), dy: z.number().default(0).describe('pixels omlaag vanaf de plek')}),
]);
/** Objecten die iets laten gebeuren op de plek van het nieuws. Een luchtfoto of een ingekleurd gebied is decor. */
export const ACTIES = ['netwerk', 'route', 'rook', 'neerslag', 'gebouwen', 'controle', 'dozen', 'rit', 'val', 'munten', 'inslag', 'oordeel', 'dartbord', 'front', ...VERHAAL];
/** Het draaiboek. Elke regel hoort bij een onderdeel dat echt op dat moment in beeld komt. */
const regel = z.object({
  op: moment, passage: z.string(), kijker: z.string().describe('wat op dit woord al herkenbaar in beeld is'),
  vorm: z.enum(['kaart', 'video', 'foto', 'bronkaart', 'cijfer', 'grafiek', 'titel', 'object']), bron: z.string(),
});
const bron = z.object({
  titel: z.string(),
  uitgever: z.string(),
  url: z.url(),
  soort: z.enum(['primair', 'nieuwsmedium']),
  gepubliceerd: z.iso.date(),
  opmerking: z.string().optional(),
});

/** Een kort geluidsaccent uit public/geluid/. Het plannen gebeurt in src/geluid.ts. */
const accent = z.object({
  soort: z.enum(['woosh', 'tik', 'puls']).describe('woosh: kaartvlucht. tik: bronvenster of detail. puls: belangrijk cijfer'),
  bij: moment,
  actie: z.enum(['camera', 'venster', 'detail', 'cijfer', 'object']).optional().describe('de beeldactie die op dit moment begint. Het accent valt dan op hetzelfde frame, ook als het beeld iets eerder dan het woord komt. Zonder actie valt het op het woord zelf'),
  volume: z.number().min(0).max(1).optional().describe('0 tot 1. Zonder waarde geldt het standaardvolume van het effect in src/geluid.ts'),
}).strict();
/** De eerste vijf klanken, opgewekt in scripts/geluid.py. Alleen nog voor afleveringen die ze al gebruiken. */
const oudGeluid = z.object({bij: moment, soort: z.enum(['overgang', 'detail', 'onthulling', 'stilval', 'herstart']), sterkte: z.number().min(0.2).max(1.5).default(1), eerder: z.number().min(0).max(1.5).default(0)});
const geluid = z.discriminatedUnion('soort', [accent, oudGeluid]);
/** Tempo van één zin. Een naam staat vast in scripts/spraak.py, een getal is een factor op het tempo van de stem en hoger is langzamer. */
const voordracht = z.union([z.enum(['vlot', 'rustig', 'gevolg']), z.number().min(0.8).max(1.25)]);

export const TEKENS = ['vraag', 'klok', 'hamer', 'stem', 'vliegtuig', 'huis', 'slot', 'vink', 'kalender', 'telefoon', 'geld', 'ambassade'] as const;
/** Een korte uitspraak van een betrokkene. `tekst` van de zin is wat er in de ondertitel staat, dus bij een andere taal de Engelse vertaling. */
export const origineelSchema = z.object({
  beeld: z.string().describe('de clip waarin de uitspraak te horen is'), van: z.number().min(0).default(0.15).describe('seconden in de clip waarop de uitspraak begint'),
  duur: z.number().min(0.5).max(6).describe('seconden van de eerste tot en met de laatste klank'), taal: z.string().optional().describe('taal van de spreker, in het Engels geschreven. Alleen als de ondertitel een vertaling is'),
  woorden: z.array(z.number().min(0)).optional().describe('begin van elk woord van de ondertitel, in seconden vanaf het begin van de uitspraak. Zonder waarde gelijk verdeeld'),
  letterlijk: z.string().describe('wat er in de eigen taal wordt gezegd'), context: z.string().min(20).describe('waar de uitspraak vandaan komt en waarom de betekenis door het knippen niet verandert'),
}).strict();
const basisSchema = z.object({
  soort: z.enum(['proefshot', 'nieuws', 'demo']),
  titel: z.string(),
  productie: z.object({
    format: z.enum(PRODUCTIEFORMATS).describe('news of explainer. Elke volgende stap leest dit en kiest nooit opnieuw'),
    waarom: z.string().min(10).describe('waaraan het format in de opdracht is herkend, of wat de gebruiker antwoordde'),
  }).strict().optional().describe('het format, vastgelegd bij het begin: news of explainer. Zonder waarde een nieuwsaflevering van vóór deze keuze. Zie docs/formatkeuze.md'),
  werkwijze: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1).describe('3: het Engelse verhaaltemplate voor nieuwe afleveringen, zie docs/verhaal.md. 2: bronbeeld met toestemmingsstatus, verhaalkeuze, hoofdhandeling en overgang per bericht. Eerdere afleveringen blijven 1 en veranderen dus niet'),
  formaat: z.number().int().optional().describe('versie van het vaste format in config/format.json, of vanaf 101 die van een explainer in config/explainer.json. Zo houdt een oude film haar eigen naam en duur'),
  uitleg: uitlegSchema.optional().describe('alleen in een explainer van The World Explained: de centrale vraag, het antwoord en de onderbouwing, zie docs/explainer.md'),
  audiobranding: z.string().optional().describe('versie van de audio-identiteit in config/audio-branding.json, met de klank van intro en outro. scripts/nieuw.ts vult de actieve versie in. Verplicht vanaf versie 6 van het format en zonder deze regel blijft het geluid van een oude aflevering gelijk'),
  cameravoering: z.object({versie: z.number().int().min(1).max(CAMERAVERSIE), sleutel: z.string().optional().describe('ingevuld door scripts/camera.ts. Verandert er daarna iets wat de camera raakt, dan vraagt de render om een nieuwe berekening')}).strict().optional().describe('de automatische camera uit docs/camera.md. Zonder dit veld is elke stand handwerk, zoals in alle films tot en met 30 december 2026'),
  basis: z.string().regex(/^[\w-]+$/).optional().describe('eerdere aflevering waarvan de geodata en beelden worden hergebruikt'),
  proefscene: z.object({scene: z.string(), aanloop: z.number().min(0).max(5).default(2)}).optional().describe('rendert alleen deze scène, met een stukje van de vorige ervoor'),
  theme: z.string().optional().describe('ontwerpstijl, zie docs/themas.md. Een nieuwe aflevering is altijd NOS en hoeft hier niets te zetten. default staat alleen nog bij historische afleveringen'),
  taal: z.enum(['nl', 'en']).default('nl').describe('taal van stem en beeld. Werkwijze 3 is altijd en'),
  volg: z.object({bij: moment, naam: z.string().min(1).max(28).optional().describe('wat er na Follow staat, gelijk aan wat de stem zegt. Zonder waarde de naam uit config/merk.json'), eerder: z.number().min(0).max(2).default(0).describe('zoveel seconden vóór dat woord vertrekt de camera al. Laat eerst een pauze in de vorige zin, zodat het laatste bericht zijn gedachte afmaakt')}).optional().describe('werkwijze 3: vanaf dit woord in het laatste bericht staat het volgscherm er'),
  vlaggen: z.boolean().optional().describe('alleen de wens van de gebruiker. true: vlaggen gevraagd, ze blijven dan ook staan als de camera inzoomt. false: geen vlaggen. Weglaten: de redactie kiest'),
  regie: z.boolean().default(false).describe('elk bericht heeft een eigen visueel idee, een eigen handeling en een echt beeld; scripts/controle.py controleert dat'),
  datum: z.iso.date().optional(),
  periode: z.object({van: z.iso.date(), tot: z.iso.date()}).optional(),
  selectie: z.object({
    soort: z.enum(['dag', 'week', 'periode', 'onderwerp']).describe('onderwerp: een explainer over één onderwerp, zonder nieuwsperiode. dag: de peildatum, eventueel met de dag ervoor. week: precies zeven dagen. periode: door de gebruiker opgegeven en dus leidend'),
    peildatum: z.iso.date().describe('dag waarop de feiten voor het laatst zijn nagekeken'),
    opdracht: z.string().describe('de vraag van de gebruiker, zodat later te zien is waarom deze periode geldt'),
    bereik: z.enum(['wereld', 'uitleg']).optional().describe('uitleg: een explainer van The World Explained. wereld: de internationale weekaflevering met de vier of vijf belangrijkste gebeurtenissen ter wereld. Vraagt een ranglijst in redactie/<naam>-longlist.json, zie docs/editorial.md'),
    berichten: z.number().int().min(3).max(5).optional().describe('alleen als de gebruiker voor deze ene editie zelf om minder berichten vroeg, zet die vraag ook in opdracht. Zonder waarde geldt het vaste aantal'),
    duur: z.number().min(30).max(300).optional().describe('grootste duur in seconden, bij een explainer de gewenste duur, alleen als de gebruiker voor deze ene editie zelf om een langere film vroeg, zet die vraag ook in opdracht'),
    duurReden: z.string().min(20).optional().describe('waarom de film inhoudelijk meer tijd nodig heeft dan de gewone bandbreedte van config/format.json, zie Duur in docs/format.md'),
  }).optional(),
  bronnenGeraadpleegd: z.string().optional(),
  stem: z.record(z.string(), z.unknown()).optional().describe('de stem van deze aflevering, uit config/stemmen.json. Wisselen gaat met scripts/stem.ts. Zonder waarde de oude stem uit config/stem-en.json'),
  uitspraak: z.record(z.string(), z.string()).optional(),
  aanloop: z.number().optional(),
  uitloop: z.number().optional(),
  /** Zonder opening begint de film op het beeld en de kop van het eerste bericht zelf. */
  opening: z.object({bovenregel: z.string(), kop: z.string(), onderregel: z.string().optional().describe('met onderregel staat de kop vrij boven de horizon, leesbaar vanaf het eerste frame'), klok: z.boolean().default(false).describe('werkwijze 3: digitale klok die 24 uur terugloopt'), tot: moment}).optional(),
  slot: z.object({kop: z.string(), regel: z.string()}).optional(),
  /** De vaste opening en afsluiting van de serie, zie docs/verhaal.md. De intro duurt `aanloop` seconden, daarna vliegt de camera naar het eerste bericht. */
  intro: z.object({naam: z.string().max(40).describe('serienaam in beeld, met \n tussen de twee regels. De outro toont dezelfde naam'), regel: z.string().max(36).describe('periode van de editie, bijvoorbeeld 24\u201330 December 2026'),
    zegt: z.string().max(60).optional().describe('de serienaam zoals de stem die uitspreekt'), van: standpunt.describe('beginstand van de draaiende bol'), camera: standpunt.describe('stand waarin de serietitel boven de horizon staat'),
    opening: z.enum([...OPENINGEN, ...UITLEGOPENINGEN]).optional().describe('opening met de draaiende wereldbol, vanaf versie 3 van config/format.json. De standaard staat daar'),
    direct: z.number().min(0.2).max(1.5).optional().describe('de film begint meteen met het eerste nieuwsbeeld en zoveel seconden origineel geluid, daarna de stem. De serietitel staat er bovenin bij. Dit is de standaard vanaf versie 2 van config/format.json')}).optional(),
  outro: z.object({regel: z.string().max(60).optional().describe('kleine regel bij de volgknop, bijvoorbeeld waar de bronnen staan. Laat hem weg als de bronnen niet in de beschrijving komen'), knopBij: moment.default('Follow').describe('op dit woord komt de volgknop'), camera: standpunt.optional().describe('zonder waarde de stand van de intro')}).optional(),
  afsluiting: z.object({regel: z.string(), bij: moment}).optional().describe('bronregel in het laatste nieuwsbeeld, in plaats van een los eindscherm'),
  scenes: z.array(z.object({
    id: z.string(),
    kop: z.string().optional(),
    kopBij: moment.default('begin'),
    kernclaim: z.string().optional(),
    keuze: z.object({
      door: z.enum(['gebruiker', 'claude']).describe('gebruiker: zelf aangeleverd als onderwerp. claude: aangevuld of gekozen uit de shortlist'),
      aangeleverd: z.array(z.string()).default([]).describe('de links, of een korte omschrijving van geplakte tekst of een bijlage. Nooit de tekst van het artikel zelf'),
      wens: z.string().optional().describe('door de gebruiker gevraagde invalshoek, foto, clip of tijdcode'),
      plek: z.number().int().min(1).max(6).optional().describe('plaats in de aflevering, alleen als de gebruiker zelf een volgorde gaf'),
      buitenPeriode: z.string().optional().describe('alleen bij een keuze van de gebruiker die buiten de periode valt: wanneer en hoe de gebruiker daarmee instemde'),
    }).optional().describe('wie dit onderwerp koos. Dit zegt niets over toestemming voor beeld, die staat in beeld.json'),
    budget: z.object({seconden: z.number().min(5).max(60).describe('zoveel tijd krijgt het bericht, met de vlucht erheen en de rust erna en zonder de outro. Kies het vóór het schrijven'),
      waarom: z.string().min(20).describe('waarom dit bericht zoveel tijd krijgt, naar nieuwswaarde, ingewikkeldheid en uitleg'),
      langer: z.string().min(20).optional().describe('alleen als het bericht boven "max" uit config/format.json komt: wat de kijker zonder die extra tijd niet zou begrijpen')}).strict().optional().describe('het tijdsbudget, vanaf versie 7 van het format. scripts/stem.ts neemt zonder budget geen stem op, zie Duur in docs/format.md'),
    verhaal: z.object({vraag: z.string(), feit: z.string(), gevolg: z.string(), opening: z.enum(['vraag', 'situatie', 'feit', 'gevolg']),
      moment: z.string().optional().describe('het echte moment dat de kijker nu wil zien, in één zin'),
      antwoordBij: moment.optional().describe('op dit woord krijgt de kijker het antwoord op de vraag, in beeld of van de stem'),
      gevoel: z.enum(['verbazing', 'spanning', 'herkenning', 'plezier', 'nieuwsgierigheid', 'ernst']).optional(),
      speelrichting: z.string().optional().describe('regie voor de nieuwslezer, bijvoorbeeld "nieuwsgierig bij de onthulling, beheerst bij het gevolg"'),
    }).optional().describe('mogelijke kijkersvraag, verrassend feit en direct gevolg, en met welke van de vier de stem opent'),
    handeling: z.object({eerst: z.string(), verandert: z.string(), eind: z.string()}).optional().describe('de ene zichtbare hoofdhandeling: beginbeeld, verandering en eindbeeld'),
    overgang: z.object({soort: z.enum(['doorvliegen', 'uitzoomen', 'beeld']), waarom: z.string()}).optional().describe('hoe de kijker vanaf het vorige bericht op deze plek komt'),
    idee: z.string().optional().describe('het visuele idee dat alleen bij dit bericht past'),
    draaiboek: z.array(regel).default([]),
    gebeurtenisdatum: z.iso.date().optional(),
    toelichtingDatum: z.string().optional(),
    bronnen: z.array(bron).default([]),
    pauzeNa: z.number().optional(),
    wissel: z.object({
      plek: z.string().max(24).describe('waar het is, in het rode vlak'), kop: z.string().max(34).describe('het nieuws in twee tot vijf woorden'),
      rust: z.number().min(0.3).max(2).optional().describe('zoveel seconden blijft het vorige beeld staan na de laatste zin. Zonder waarde die van het format'), vlucht: z.number().min(1).max(3).optional().describe('zoveel seconden vliegt de camera voordat de stem begint. Laat dit weg: scripts/formaat.py rekent het uit de afstand uit. Vul het alleen in bij een omschakeling die meer tijd vraagt'),
      soort: z.enum([...VLUCHTEN, DOOR]).optional().describe('door: alleen in een explainer, dan loopt de kaart door. Anders hoe de camera vliegt, vanaf versie 3 van het format. Zie VLUCHTEN in src/opening.ts'),
      punt: plaats.optional().describe('plek van dit bericht op de bol in de opening. Zonder waarde de eerste markering'),
      tot: moment.optional().describe('de kop blijft staan tot dit woord. Zonder waarde ruim een seconde na het begin van de stem'),
    }).optional().describe('de vaste wissel naar dit bericht: rust, vlucht met kop, dan de stem. Hoort bij een aflevering met intro'),
    zinnen: z.array(z.object({tekst: z.string(), uitspraak: z.record(z.string(), z.string()).optional(), pauze: z.number().optional(), voordracht: voordracht.optional(), nadruk: z.array(z.string()).optional().describe('woorden die iets meer volume krijgen'),
      origineel: origineelSchema.optional().describe('deze zin zegt een betrokkene zelf. De nieuwslezer zwijgt en je hoort het geluid van de clip, zie docs/video-first.md')})).min(1),
    camera: z.array(z.object({
      op: moment,
      toon: toonSchema.optional().describe('wat de kijker moet zien. scripts/camera.ts rekent daaruit "naar" en "duur" uit, zie docs/camera.md'),
      naar: z.union([z.enum(['europa', 'nederland']), standpunt]).optional().describe('de camerastand zelf. Met "cameravoering" vult scripts/camera.ts hem in. Zet je hem daar zelf neer, dan hoort er "handmatig" bij'),
      duur: z.number().positive().default(3),
      eerder: z.number().min(0).max(0.6).default(0).describe('de camera vertrekt zoveel seconden vóór het woord, in de stilte tussen twee zinnen'),
      zweef: z.object({zoom: z.number().default(0.007), draai: z.number().default(0), oost: z.number().optional().describe('graden per seconde dat de bol zelf doordraait, positief naar het oosten')}).optional().describe('beweging na aankomst. Zonder waarde rustig, en in werkwijze 3 duidelijk zichtbaar'),
      aankomst: z.boolean().default(false).describe('true: de camera komt op dit moment aan in plaats van te vertrekken'),
      handmatig: z.string().min(20).optional().describe('reden waarom deze stand met de hand is gekozen. Het systeem blijft er dan vanaf, maar de controle kijkt gewoon mee'),
      berekend: berekendSchema.optional().describe('ingevuld door scripts/camera.ts'),
    })).default([]).describe('leeg bij een film met "cameravoering": het systeem kiest dan zelf de shots en de momenten'),
    zonderKaartactie: z.string().optional().describe('reden waarom dit bericht geen animatie op de kaart heeft'),
    uitlichten: z.array(z.object({gebied: z.string(), bij: moment, tot: moment.optional().describe('vanaf hier licht het gebied niet meer op, anders blijft het tot het eind van het bericht')})).default([]),
    markeringen: z.array(z.object({
      naam: z.string(), plaats, bij: moment, klein: z.boolean().default(false),
      reeks: z.boolean().default(false).describe('de plaatsen lichten één voor één op, de vorige worden rustiger'), tot: moment.optional(), boven: z.boolean().default(false).describe('naam boven de stip'),
      onderregel: z.string().optional(), onderregelBij: moment.optional(),
      kant: z.enum(['links', 'rechts']).default('rechts'),
    })).default([]),
    kaartjes: z.array(kaartje).default([]),
    vensters: z.array(venster).default([]),
    regieplan: z.array(z.object({
      bij: moment, kijker: z.string().min(12).describe('wat de kijker hier moet begrijpen'),
      blik: z.enum(['kaart', 'video', 'persoon', 'grafiek', 'citaat', 'satelliet']).describe('waar hij dan naar kijkt. Dat is er altijd één'),
      kaartrol: z.enum(KAARTROLLEN).describe('context: de kaart is rustige achtergrond. steun: kaart en beeld vertellen samen. hoofdrol: de kaart legt het zelf uit'),
      niveau: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional().describe('wat de kaart hier doet: 1 laat zien waar, 2 legt een verband uit, 3 speelt na wat er gebeurt. Verplicht vanaf versie 8 van het format, zie docs/visual-direction.md'),
      mist: z.string().min(20).optional().describe('bij niveau 2 en 3: wat de kijker minder goed begrijpt als je deze kaart weghaalt'),
      bron: z.string().optional().describe('waarop een animatie of plek rust, als dat niet uit het object zelf blijkt'),
    }).strict()).default([]).describe('vanaf versie 3 van het format: per passage de regie, zie docs/visual-direction.md'),
    visuals: z.array(visualSchema).default([]).describe('werkwijze 3: de beelden boven de kaart, gekozen volgens docs/visuals.md. Vervangt vensters en kaartjes'),
    rustpunten: z.array(z.object({bij: moment, tot: moment, waarom: z.string().min(20)})).max(2).default([]).describe('hier staat een sterk beeld of een belangrijke uitspraak bewust even alleen, zonder nieuwe animatie. Hooguit drie seconden'),
    alleenKaart: z.array(z.object({bij: moment, tot: moment.optional(), waarom: z.string().min(20)})).default([]).describe('stukken waarin de kaart het hele verhaal vertelt en er bewust niets boven staat'),
    effecten: z.array(kaartEffectSchema).max(3).default([]).describe('werkwijze 3: een kring, pijl of spot op een plek op de kaart, zie docs/effects.md. Het effect volgt de plek terwijl de camera beweegt'),
    objecten: z.array(object).default([]),
    gegevens: z.array(gegevensSchema).default([]).describe('werkwijze 3: de cijfers van dit bericht op één plek. Kaart, grafiek en kerncijfer lezen hieruit'),
    geo: z.array(geoSchema).max(6).default([]).describe('werkwijze 3: wat er op en met de kaart gebeurt, zie docs/map-effects.md'),
    geluiden: z.array(geluid).default([]),
    accent: z.array(z.string()).default([]).describe('werkwijze 3: woorden die in de ondertitel een kleur krijgen, hooguit een paar per bericht'),
    tekens: z.array(z.object({teken: z.enum(TEKENS), verbod: z.boolean().default(false), tekst: z.string().max(4).optional().describe('alleen bij kalender, bijvoorbeeld JAN'), ...wanneer})).default([]).describe('werkwijze 3: rond pictogram bij een besluit, twijfel of termijn'),
  })).min(1),
});

const leesThemaVeilig = (naam: string) => {
  try {
    return leesThema(naam);
  } catch {
    return undefined;
  }
};
const gekeurd = basisSchema.superRefine((a, ctx) => {
  const fout = (message: string) => ctx.addIssue({code: 'custom', message});
  if (a.theme) try {
    if (leesThema(a.theme) !== 'default' && a.werkwijze !== 3) fout(`Thema ${a.theme} hoort bij het verhaaltemplate, werkwijze 3.`);
  } catch (e) {
    fout((e as Error).message);
  }
  if (a.werkwijze === 3 && a.soort === 'nieuws' && (a.datum ?? '') > '2026-12-30' && a.theme && leesThemaVeilig(a.theme) !== 'NOS') fout('Een nieuwe aflevering is altijd in de stijl NOS. Laat "theme" weg.');
  for (const m of keurProductie(a, isUitleg(a))) fout(m);
  if (a.soort === 'proefshot' && !a.opening) fout('Een proefshot heeft een opening nodig.');
  for (const v of a.scenes.flatMap((s) => s.vensters)) if (!v.alternatief && (a.werkwijze === 1 || v.gebruik === 'alternatief')) fout(`Venster "${v.beeld}" mist een alternatief.`);
  for (const s of a.scenes) {
    for (const o of s.objecten) {
      if (o.soort === 'vlag' && a.vlaggen === false) fout(`Vlag "${o.land}" in "${s.id}": de gebruiker wil in deze aflevering geen vlaggen.`);
      if (o.soort === 'vlag' && !metVlag.includes(o.land)) fout(`Van "${o.land}" is nog geen vlag getekend. Voeg haar toe in src/kaart/vlaggen.ts. Er zijn er van ${metVlag.join(', ')}.`);
      if (o.soort === 'front' && !o.tussen === !o.punten) fout(`Front in "${s.id}": geef "tussen" voor de landgrens of "punten" voor de echte frontlijn, niet allebei.`);
      if (o.soort === 'front' && o.punten && !o.bron) fout(`Front in "${s.id}": bij "punten" hoort een "bron" met datum.`);
    }
    // Bij de automatische camera verhuist scripts/camera.ts een woosh naar de beweging die er het dichtst bij ligt.
    for (const g of s.geluiden) if ('actie' in g && g.actie && !(a.cameravoering && g.actie === 'camera' && !s.camera.some((c) => c.naar)) && !zoekActie(s, g.actie, g.bij)) fout(`Geluid "${g.soort}" in "${s.id}": bij "${g.bij}" begint geen ${g.actie}. Koppel het aan een beeldactie die daar echt begint, of laat "actie" weg.`);
  }
  for (const s of a.scenes) for (const c of s.camera) {
    if (!a.cameravoering && (c.toon || c.berekend || c.handmatig || !c.naar)) fout(`Camera op "${c.op}" in "${s.id}": ${c.naar ? '"toon", "berekend" en "handmatig" horen' : 'een stap zonder "naar" hoort'} bij "cameravoering".`);
    if (a.cameravoering && c.naar && !c.berekend && !c.handmatig) fout(`Camera op "${c.op}" in "${s.id}" is met de hand gezet. Leg in "handmatig" uit waarom, of beschrijf met "toon" wat de kijker moet zien.`);
    if (a.cameravoering && !c.naar && !c.toon) fout(`Camera op "${c.op}" in "${s.id}" heeft "toon" nodig. Laat "camera" leeg als het systeem alles mag kiezen.`);
  }
  // De camera rekent met de plek en maat van elke visual. Zonder compositie weet hij niet welke ruimte er vrij is.
  if (a.cameravoering) for (const s of a.scenes) for (const v of s.visuals) if (!v.compositie && !v.samen) fout(`Visual "${v.soort}" op "${v.bij}" in "${s.id}" heeft een "compositie" nodig, want de automatische camera rekent met zijn plek. Zie docs/compositions.md.`);
  if (a.cameravoering && a.werkwijze !== 3) fout('"cameravoering" hoort bij werkwijze 3.');
  if (a.werkwijze === 3) controleerVerhaal(a, fout);
  else if (a.scenes.some((s) => s.accent.length || s.tekens.length || s.kaartjes.some((k) => k.soort === 'headline') || s.geo.length || s.gegevens.length || s.objecten.some((o) => (VERHAAL as readonly string[]).includes(o.soort)))) fout('Accentwoorden, tekens, headlines, geo-effecten, gegevens en de objecten uit het verhaaltemplate horen bij "werkwijze": 3.');
  if (a.soort !== 'nieuws') return;
  // Een explainer gaat over een onderwerp en niet over een nieuwsperiode. Al het andere geldt ook daar.
  const uitleg = isUitleg(a);
  if (!a.datum || (!a.periode && !uitleg)) return fout('Een nieuwsaflevering heeft een datum en een periode nodig.');
  const periode = a.periode ?? {van: '0000-01-01', tot: a.datum};
  const dagen = uitleg ? 0 : (Date.parse(periode.tot) - Date.parse(periode.van)) / 86400000;
  if (dagen < 0 || (dagen > 13 && a.selectie?.soort !== 'periode') || periode.tot !== a.datum) fout('De periode eindigt op de afleveringsdatum en duurt zonder uitdrukkelijke opdracht hooguit twee weken.');
  for (const s of a.scenes.filter((x) => x.kop)) {
    if (!s.kernclaim || (!s.gebeurtenisdatum && !uitleg) || !s.bronnen.length) fout(`Scène "${s.id}" mist een kernclaim, gebeurtenisdatum of bron.`);
    else if (s.gebeurtenisdatum && ((s.gebeurtenisdatum < periode.van && !(s.keuze?.door === 'gebruiker' && s.keuze.buitenPeriode)) || s.gebeurtenisdatum > periode.tot)) fout(`Scène "${s.id}" valt buiten de nieuwsperiode.`);
  }
  // Alles van na de drie versies van 29 december volgt het vaste format, ook als iemand de werkwijze vergeet.
  if (a.datum > '2026-12-29' && (a.werkwijze < 2 || !a.regie)) fout('Een nieuwe aflevering heeft "regie": true en "werkwijze": 3 nodig.');
  if (a.werkwijze === 3 && a.datum > '2026-12-30' && a.scenes.some((s) => s.vensters.length || s.kaartjes.length)) fout('Een nieuwe aflevering gebruikt "visuals" in plaats van vensters en kaartjes, zie docs/visuals.md.');
  // Vanaf 2027 is alles Engels en volgt het verhaaltemplate.
  if (a.datum > '2026-12-31' && a.werkwijze !== 3) fout('Een nieuwe aflevering volgt het Engelse verhaaltemplate met "werkwijze": 3.');
  if (a.datum > '2026-12-29' && a.scenes.some((s) => s.geluiden.some((g) => 'sterkte' in g))) fout('Een nieuwe aflevering kiest uit de vaste geluiden woosh, tik en puls.');
  if (isStandaard(a)) (uitleg ? controleerUitleg(a, fout) : controleerFormat(a, dagen, fout));
  if (a.regie && a.werkwijze < 3) {
    for (const s of a.scenes.filter((x) => x.kop)) {
      const eigen = s.objecten.some((o) => o.soort !== 'luchtfoto' || o.onthulBij) || s.kaartjes.some((k) => k.soort === 'klimaatstreepjes' || k.soort === 'grafiek') || (a.werkwijze >= 2 && s.vensters.some((v) => v.naar));
      if (!s.idee || !s.vensters.length || !eigen || s.draaiboek.length < 3) fout(`Scène "${s.id}" mist een eigen visueel idee, een handeling op de kaart, in een grafiek of naar een detail in het beeld, een echte foto of clip, of drie regels draaiboek.`);
    }
  }
  if (a.proefscene && !a.scenes.some((s) => s.id === a.proefscene!.scene)) fout(`De proefscène "${a.proefscene.scene}" bestaat niet.`);
  if (a.werkwijze === 2) {
    for (const s of a.scenes.filter((x) => x.kop && (!a.proefscene || x.id === a.proefscene.scene))) {
      const acties = s.objecten.filter((o) => ACTIES.includes(o.soort) || (o.soort === 'luchtfoto' && o.onthulBij));
      if (!s.zonderKaartactie && !acties.length) fout(`Scène "${s.id}" heeft geen animatie op de kaart. Kies of bouw er een die het nieuws naspeelt, zie Zo vertel je met de kaart in docs/verhaal.md. Alleen als er geen plek of handeling is, leg je dat uit in "zonderKaartactie".`);
      else if (!s.zonderKaartactie && !s.draaiboek.some((r) => r.vorm === 'object' && acties.flatMap(objectMomenten).includes(r.op))) fout(`De animatie op de kaart in "${s.id}" heeft geen eigen regel met vorm "object" in het draaiboek.`);
      if (!s.verhaal || !s.handeling || !s.overgang) fout(`Scène "${s.id}" mist verhaal, handeling of overgang.`);
      for (const v of s.vensters) if (v.gebruik === 'alternatief' && !v.gebruikReden) fout(`Venster "${v.beeld}" kiest het alternatief zonder gebruikReden.`);
      for (const o of s.objecten) if (o.soort === 'route' && o.herstelBij && !o.stilBij) fout(`De route in "${s.id}" herstelt zonder stilBij.`);
    }
  }
  // Het draaiboek stuurt de montage, dus elke regel moet terugkomen in een onderdeel op hetzelfde woord.
  for (const s of a.scenes) {
    for (const r of s.draaiboek) {
      const starts: Record<typeof r.vorm, string[]> = {
        kaart: [...s.camera.map((c) => c.op), ...s.markeringen.map((m) => m.bij), ...s.uitlichten.map((u) => u.bij)],
        video: s.vensters.map((v) => v.bij), foto: s.vensters.flatMap((v) => [v.bij, ...(v.naar ? [v.naar.bij] : [])]),
        bronkaart: s.kaartjes.filter((k) => k.soort === 'bronkaart' || k.soort === 'headline').map((k) => k.bij),
        cijfer: s.kaartjes.filter((k) => k.soort === 'cijfer').map((k) => k.bij),
        grafiek: s.kaartjes.flatMap((k) => (k.soort === 'grafiek' ? [k.bij, ...k.punten.flatMap((p) => p.bij ?? [])] : k.soort === 'klimaatstreepjes' ? [k.bij, ...k.jaren.map((j) => j.bij), ...(k.overzichtBij ? [k.overzichtBij] : [])] : [])),
        titel: ['begin', s.kopBij],
        object: s.objecten.flatMap(objectMomenten),
      };
      if (!starts[r.vorm].includes(r.op)) fout(`Draaiboek van "${s.id}": bij "${r.op}" staat ${r.vorm}, maar daar begint niets van die soort.`);
    }
  }
});
/** Vult eerst de visuals die naar `gegevens` verwijzen en controleert daarna alles, dus een grafiek kan nooit iets anders zeggen dan de kaart. */
export const afleveringSchema = z.preprocess((ruw) => vulMaten(vulGegevens(ruw)), gekeurd);
export type Aflevering = z.infer<typeof afleveringSchema>;
/** Alle geobestanden van een bericht, uit objecten, geo-effecten en gegevens. */
export const geobestanden = (s: Pick<Aflevering['scenes'][number], 'objecten' | 'geo' | 'gegevens'>): string[] => [...new Set([...s.objecten.flatMap((o) => ('data' in o ? [o.data] : [])), ...s.geo.flatMap(bestandenVan), ...s.gegevens.flatMap((g) => g.grenzen ?? [])])];
/** Alle woorden waarop er met een object iets gebeurt. */
export function objectMomenten(o: z.infer<typeof object>): string[] {
  const rij = o.soort === 'luchtfoto' ? [o.onthulBij] : [o.bij, ...(o.soort === 'controle' ? [o.stopBij, o.buitBij] : o.soort === 'val' ? [o.dichtBij] : o.soort === 'dartbord' ? o.pijlen.flatMap((p) => [p.raakBij, p.valtBij]) : o.soort === 'netwerk' ? [o.dooftBij] : o.soort === 'route' ? [o.stilBij, o.herstelBij] : o.soort === 'aanval' ? [o.raakBij] : o.soort === 'eenheden' ? [o.stilBij] : o.soort === 'boog' ? [o.breekBij] : o.soort === 'bouwsel' ? [o.brandBij, o.donkerBij] : [])];
  return rij.filter((m) => m !== undefined);
}
type Actie = NonNullable<z.infer<typeof accent>['actie']>;
/** Zoekt de beeldactie waar een accent bij hoort. `eerder` en `later` zijn seconden ten opzichte van het woord. */
export function zoekActie(s: z.infer<typeof basisSchema>['scenes'][number], actie: Actie, bij: string): {eerder: number; later: number} | undefined {
  const op = (o?: {eerder?: number}) => o && {eerder: o.eerder ?? 0, later: 0};
  if (actie === 'camera') return op(s.camera.find((c) => c.op === bij) && {});
  if (actie === 'venster') return op([...s.vensters, ...s.visuals, ...s.kaartjes.filter((k) => k.soort === 'bronkaart')].find((v) => v.bij === bij));
  if (actie === 'detail') {
    const naar = s.vensters.find((v) => v.naar?.bij === bij)?.naar;
    // De kring verschijnt pas als het beeld er bijna is, en dat is het moment van de tik.
    return naar && {eerder: 0, later: naar.kring ? 0.55 * naar.duur : 0};
  }
  if (actie === 'cijfer') return op(s.kaartjes.find((k) => k.soort !== 'bronkaart' && k.bij === bij) ?? (s.kaartjes.some((k) => k.soort === 'grafiek' && k.punten.some((p) => p.bij === bij)) ? {} : undefined));
  const g = s.geo.find((x) => woordenVan(x).includes(bij));
  if (g) return {eerder: g.bij === bij ? g.eerder : 0, later: 0};
  const o = s.objecten.find((x) => objectMomenten(x).includes(bij));
  return o && {eerder: 'bij' in o && o.bij === bij ? o.eerder : 0, later: 0};
}
/** Aantal berichten en grootste duur in seconden, per werkwijze. scripts/formaat.py gebruikt dezelfde getallen. `wereld` geldt voor de eerste weekafleveringen, van vóór config/format.json. */
export const FORMAT = {2: {berichten: 4, duur: 60}, 3: {berichten: 6, duur: 75}, wereld: {berichten: 5, duur: 75}} as const;
/** Het vaste format. Zonder grootste duur is `duur` oneindig, zie keurDuur in src/format.ts. Een internationale weekaflevering volgt de versie van config/format.json die ze in `formaat` noemt. Alleen een uitdrukkelijke vraag van de gebruiker in `selectie` verandert voor één editie het aantal of de duur. */
export const formatVan = (a: {werkwijze: number; formaat?: number; scenes?: unknown[]; selectie?: {berichten?: number; bereik?: string; duur?: number}}): {berichten: number; duur: number} => {
  // Een explainer heeft zoveel hoofdstukken als het verhaal vraagt. Zijn duur keurt keurDuur, ook als de gebruiker een lengte noemde.
  if (isUitleg(a)) return {berichten: a.scenes?.length ?? 0, duur: Infinity};
  const eigen = formaatVan(a.formaat);
  const vast = eigen ? {berichten: eigen.berichten, duur: 'ruim' in eigen.duur ? Infinity : eigen.duur.max} : FORMAT[a.werkwijze === 3 ? (a.selectie?.bereik === 'wereld' ? 'wereld' : 3) : 2];
  return {berichten: a.selectie?.berichten ?? vast.berichten, duur: a.selectie?.duur ?? vast.duur};
};
type Vorm = {soort: string; werkwijze: number; proefscene?: unknown};
/** Een gewone nieuwe aflevering. Eerdere afleveringen en losse proefscènes houden hun eigen aantal berichten. */
export const isStandaard = (a: Vorm) => a.soort === 'nieuws' && a.werkwijze >= 2 && !a.proefscene;
/** Wat het Engelse verhaaltemplate vraagt, ook van een proef. Het ritme zelf hangt van de stem af en staat in src/ritme.ts. */
function controleerVerhaal(a: z.infer<typeof basisSchema>, fout: (m: string) => void) {
  if (a.taal !== 'en') fout('Het verhaaltemplate is Engels. Zet "taal" op "en".');
  if (a.slot || a.afsluiting) fout('Het verhaaltemplate eindigt met "volg", zonder "slot" of "afsluiting".');
  if (!a.volg) fout('Leg in "volg" vast op welk woord het volgscherm begint.');
  if (!!a.intro !== !!a.outro || (a.intro ? !a.scenes.every((s) => s.wissel) : a.scenes.some((s) => s.wissel))) fout('Intro, outro en een wissel bij elk bericht horen bij elkaar. Vul ze alle drie in.');
  if (a.intro && a.opening) fout('Met een intro opent de film met de serietitel. De kop van het eerste bericht staat in zijn "wissel", dus laat "opening" weg.');
  if (a.intro && a.theme && leesThemaVeilig(a.theme) !== 'NOS') fout('De intro, de wissel en de outro bestaan alleen in de stijl NOS.');
  if (a.scenes.flatMap((s) => s.visuals).filter((v) => 'groot' in v && v.groot).length > 1) fout('Hooguit één foto of clip per film mag groot.');
  for (const s of a.scenes) {
    if (a.soort === 'nieuws' && (!s.verhaal || !s.handeling)) fout(`Bericht "${s.id}" mist verhaal of handeling. Schrijf op wat er eerst te zien is, wat er verandert en hoe het eindigt.`);
    for (const v of s.vensters) if (v.gebruik === 'alternatief' && !v.gebruikReden) fout(`Venster "${v.beeld}" kiest het alternatief zonder gebruikReden.`);
    const acties = s.objecten.filter((o) => ACTIES.includes(o.soort));
    // Een los voorbeeld uit de proefbank is een demo zonder verhaal en hoeft het nieuws niet na te spelen.
    const handelingen = acties.length + s.geo.length;
    // In een explainer is een hoofdstuk een stap in één verhaal. Daar volstaat één animatie, of een reden waarom de kaart even achtergrond is.
    if (isUitleg(a)) { if (!handelingen && !s.zonderKaartactie) fout(`Hoofdstuk "${s.id}" heeft geen animatie op de kaart. Kies er een die iets uitlegt, of leg in "zonderKaartactie" vast waarom een grafiek, schema of beeld dat hier beter doet.`); }
    else if (handelingen < 2 && (a.soort === 'nieuws' || s.verhaal)) fout(`Bericht "${s.id}" heeft ${handelingen} animatie${handelingen === 1 ? '' : 's'} op de kaart. Een verhaal heeft er minstens twee: iets komt aan of gebeurt, en daarna het gevolg.`);
    if (!s.vensters.length && !s.kaartjes.length && !s.visuals.length && !s.alleenKaart.length) fout(`Bericht "${s.id}" heeft geen tweede beeld. Kies een visual uit docs/visuals.md of leg in "alleenKaart" vast waarom de kaart genoeg vertelt.`);
    if (s.visuals.length && (s.vensters.length || s.kaartjes.length)) fout(`Bericht "${s.id}" gebruikt visuals en ook vensters of kaartjes. Kies alles uit de visuals.`);
    for (const m of keurGeo(s, a.soort === 'nieuws')) fout(`Bericht "${s.id}", ${m}.`);
    for (const m of keurSamen(s.visuals)) fout(`Bericht "${s.id}": ${m}.`);
    for (const v of s.visuals) {
      for (const m of keur(v)) fout(`Visual "${v.soort}" in "${s.id}": ${m}.`);
      if (a.soort === 'nieuws') for (const u of linksVan(v)) if (!s.bronnen.some((b) => b.url === u)) fout(`Visual "${v.soort}" in "${s.id}": ${u} staat niet bij de bronnen van dit bericht.`);
    }
    for (const k of s.kaartjes) {
      if (!['headline', 'cijfer', 'grafiek'].includes(k.soort)) fout(`Kaart "${k.soort}" in "${s.id}" bestaat niet in het verhaaltemplate. Kies headline, cijfer of grafiek.`);
      if (k.soort === 'headline' && !k.kop.includes(k.markeer)) fout(`Headline in "${s.id}": "${k.markeer}" staat niet letterlijk in de kop.`);
      if (k.soort === 'headline' && a.soort === 'nieuws' && !s.bronnen.some((b) => b.url === k.url)) fout(`Headline in "${s.id}": de link staat niet bij de bronnen van dit bericht.`);
      if (k.soort === 'grafiek' && k.punten.length > 6) fout(`De grafiek in "${s.id}" heeft ruimte voor hooguit zes balken.`);
    }
    for (const v of s.vensters) if (v.plek === 'vol' || v.rol) fout(`Venster "${v.beeld}" in "${s.id}": in het verhaaltemplate staat elk beeld in het vaste venster onder de kaart, zonder plek vol of rol.`);
    for (const o of s.objecten) if (o.soort === 'eenheden' && ['aankomst', 'stroom'].includes(o.beweging) && !o.vanaf) fout(`Eenheden in "${s.id}": bij ${o.beweging} hoort "vanaf".`);
  }
}
/** De regie vanaf versie 3 van het format. De redenen staan in docs/visual-direction.md. */
export const keurRegie = (a: Pick<z.infer<typeof basisSchema>, 'scenes'> & {formaat?: number}): string[] => a.scenes.flatMap((s, i) => {
  const uit: string[] = [];
  if (s.regieplan.length < 2) uit.push(`Bericht "${s.id}" heeft geen regieplan. Leg per passage vast wat de kijker moet begrijpen, waar hij kijkt en welke rol de kaart heeft.`);
  for (const v of s.visuals) if (v.soort === 'video' && !v.samen && (!v.compositie || [v.compositie, ...v.compositie.dan].some((c) => c.vorm !== 'venster'))) uit.push(`Clip "${v.beeld}" in "${s.id}" staat niet in compositie venster. Kies een maat en een plek.`);
  if ('kaart' in (formaatVan(a.formaat) ?? {})) {
    for (const p of s.regieplan) {
      if (!p.niveau) uit.push(`Het regieplan van "${s.id}" bij "${p.bij}" noemt geen "niveau". Kies 1 waar, 2 uitleg of 3 naspelen, zie docs/visual-direction.md.`);
      else if (p.niveau > 1 && !p.mist) uit.push(`Het regieplan van "${s.id}" bij "${p.bij}" is niveau ${p.niveau}. Zet in "mist" wat de kijker minder goed begrijpt zonder deze kaart. Is dat niets, haal de animatie dan weg.`);
    }
    for (const o of s.objecten) if (['eenheden', 'aanval', 'bouwsel'].includes(o.soort) && !('bijschrift' in o && o.bijschrift)) uit.push(`"${o.soort}" in "${s.id}" bij "${'bij' in o ? o.bij : ''}" heeft geen "bijschrift". Zeg in beeld of dit een illustratie, een schema of een bevestigde plek is, zie Zekerheid in docs/map-effects.md.`);
  }
  if (i && !s.wissel?.soort) uit.push(`Bericht "${s.id}" noemt in "wissel" geen "soort". Kies ${VLUCHTEN.join(', ')}.`);
  const soorten = a.scenes.slice(Math.max(1, i - 2), i + 1).map((x) => x.wissel?.soort);
  if (soorten.length === 3 && soorten[0] && soorten[0] !== DOOR && new Set(soorten).size === 1) uit.push(`De wissel naar "${s.id}" is de derde van dezelfde soort op rij.`);
  // De vlucht begint waar de camera het vorige bericht verlaat, en dat is niet altijd waar dat bericht begon. Is de camera
  // nog niet uitgerekend, dan is dat onbekend en keurt de render het later.
  const laatste = a.scenes[i - 1]?.camera.at(-1)?.naar;
  const daar = typeof laatste === 'object' ? laatste.plaats : undefined;
  const hier = s.wissel?.punt ?? s.markeringen[0]?.plaats;
  const ver = hier && daar ? afstand(daar as [number, number], hier as [number, number]) : 0;
  if (i && s.wissel?.soort === 'streek' && ver > STREEK_MAX) uit.push(`De wissel naar "${s.id}" gaat laag over de kaart, maar de afstand is ${Math.round(ver)} km. Kies "uit" of "bol".`);
  return uit;
});

/** Het vaste format van een explainer. De regels voor bronnen, beeld, kaart en camera zijn dezelfde als bij het nieuws. */
function controleerUitleg(a: z.infer<typeof basisSchema>, fout: (m: string) => void) {
  for (const m of [...keurUitleg(a), ...keurFormaat(a), ...keurRegie(a)]) fout(m);
  const s = a.selectie;
  if (s?.bereik !== 'uitleg' || s.soort !== 'onderwerp' || !s.opdracht.trim()) fout('Een explainer heeft in "selectie" soort onderwerp, bereik uitleg en de letterlijke vraag van de gebruiker als opdracht.');
  if (!a.cameravoering) fout('Een explainer gebruikt de automatische camera. Zet "cameravoering": {"versie": 2} erin en draai node scripts/camera.ts.');
  if (!a.intro) fout('Een explainer opent met "intro" en sluit met "outro".');
  if (a.scenes.some((x) => !x.kop)) fout('Elk hoofdstuk heeft een kop.');
  if (new Set(a.scenes.map((x) => x.id)).size !== a.scenes.length || new Set(a.scenes.map((x) => x.kernclaim)).size !== a.scenes.length) fout('Twee hoofdstukken hebben dezelfde id of kernclaim.');
  for (const x of a.scenes) {
    if (x.verhaal && !(x.verhaal.moment && x.verhaal.antwoordBij && x.verhaal.gevoel && x.verhaal.speelrichting)) fout(`Hoofdstuk "${x.id}" mist in "verhaal" het moment, antwoordBij, gevoel of de speelrichting.`);
    if (s && ((x.gebeurtenisdatum ?? '') > s.peildatum || x.bronnen.some((b) => b.gepubliceerd > s.peildatum))) fout(`Hoofdstuk "${x.id}" gebruikt iets van na de peildatum.`);
  }
}

/** Het vaste format: vier berichten, een vastgelegde periode en geen los begin- of eindscherm. */
function controleerFormat(a: z.infer<typeof basisSchema>, dagen: number, fout: (m: string) => void) {
  const {berichten} = formatVan(a);
  if (a.uitleg || a.selectie?.bereik === 'uitleg' || a.selectie?.soort === 'onderwerp' || a.scenes.some((s) => s.wissel?.soort === DOOR) || (UITLEGOPENINGEN as readonly string[]).includes(a.intro?.opening ?? '')) fout('"uitleg", bereik uitleg, soort onderwerp, de overgang door en de openingen merk en vraag horen bij een explainer, met "formaat" uit config/explainer.json.');
  if ((a.selectie?.duur ?? 0) > 120 || a.scenes.some((s) => s.budget && s.budget.seconden < 10)) fout('Een nieuwsfilm duurt hooguit 120 seconden en een bericht krijgt minstens 10.');
  if (a.formaat !== undefined && a.selectie?.bereik !== 'wereld') fout('"formaat" hoort bij een internationale weekaflevering, met "selectie.bereik" op wereld.');
  if (a.datum! > '2026-12-30' && a.werkwijze === 3 && !a.cameravoering) fout('Een nieuwe aflevering gebruikt de automatische camera. Zet "cameravoering": {"versie": 2} erin en draai node scripts/camera.ts, zie docs/camera.md.');
  if (a.selectie?.bereik === 'wereld' && a.datum! > '2026-12-30' && a.formaat === undefined) fout(`Een nieuwe internationale weekaflevering noemt in "formaat" de versie uit config/format.json, nu ${HUIDIG.versie}. Begin met node scripts/nieuw.ts.`);
  for (const m of keurFormaat(a)) fout(m);
  if ((a.formaat ?? 0) >= 3) for (const m of keurRegie(a)) fout(m);
  if (a.selectie?.bereik === 'wereld' && (a.selectie.soort !== 'week' || berichten < 4)) fout('Een internationale weekaflevering gaat over precies zeven dagen en heeft vier of vijf berichten.');
  if (a.scenes.length !== berichten || a.scenes.some((s) => !s.kop)) fout(`Een aflevering heeft precies ${berichten} berichten met elk een kop. Dit zijn er ${a.scenes.filter((s) => s.kop).length}, in ${a.scenes.length} scènes.`);
  if (new Set(a.scenes.map((s) => s.id)).size !== a.scenes.length || new Set(a.scenes.map((s) => s.kernclaim)).size !== a.scenes.length) fout('Twee berichten hebben dezelfde id of kernclaim.');
  if (a.werkwijze === 2 && (a.slot || !a.afsluiting)) fout('De bronregel staat als "afsluiting" in het laatste bericht, zonder los "slot".');
  if (a.intro ? (a.aanloop ?? 0) < 1.5 || a.aanloop! > 2.5 : (a.aanloop ?? 1) > 0.5) fout(a.intro ? 'Met een intro is "aanloop" de duur van de serietitel, 1.5 tot 2.5 seconden.' : 'Zet "aanloop" op hooguit 0.5, zodat de stem meteen met het eerste bericht begint.');
  if (a.werkwijze === 3 && a.datum! > '2026-12-30' && !a.intro) fout('Een nieuwe aflevering opent met "intro", heeft bij elk bericht een "wissel" en sluit met "outro", zie docs/verhaal.md.');
  if (a.werkwijze === 3 && !a.opening && !a.intro) fout('Het verhaaltemplate opent met een grote titel. Vul "opening" in met een korte regel en één of twee woorden.');
  if (a.werkwijze === 2 && (a.opening ? !a.opening.onderregel : a.scenes[0].kopBij !== 'begin')) fout('De eerste kop is niet leesbaar vanaf het eerste frame. Geef "opening" een onderregel, of laat "opening" weg en zet kopBij op begin.');
  a.scenes.forEach((x, i) => {
    if (!x.keuze) fout(`Scène "${x.id}" mist "keuze": is dit onderwerp van de gebruiker of aangevuld door Claude?`);
    else if (x.keuze.door === 'gebruiker' ? !x.keuze.aangeleverd.length : x.keuze.plek || x.keuze.buitenPeriode) fout(`Scène "${x.id}": bij een keuze van de gebruiker hoort wat er is aangeleverd, en alleen dan bestaan plek en buitenPeriode.`);
    else if (x.keuze.plek && x.keuze.plek !== i + 1) fout(`Scène "${x.id}" staat op plek ${i + 1}, maar de gebruiker vroeg plek ${x.keuze.plek}.`);
    if (x.verhaal && !(x.verhaal.moment && x.verhaal.antwoordBij && x.verhaal.gevoel && x.verhaal.speelrichting)) fout(`Scène "${x.id}" mist in "verhaal" het moment, antwoordBij, gevoel of de speelrichting.`);
  });
  const s = a.selectie;
  if (!s) return fout('Leg in "selectie" vast of dit een dag, week of opgegeven periode is, met peildatum en opdracht.');
  if (s.soort === 'dag' && dagen > 1) fout(`Een dagselectie beslaat de dag zelf en hooguit de dag ervoor, geen ${dagen + 1} dagen.`);
  if (s.soort === 'week' && dagen !== 6) fout(`Een weekselectie beslaat precies zeven dagen, geen ${dagen + 1}.`);
  for (const x of a.scenes) if ((x.gebeurtenisdatum ?? '') > s.peildatum || x.bronnen.some((b) => b.gepubliceerd > s.peildatum)) fout(`Scène "${x.id}" gebruikt iets van na de peildatum.`);
}
export type Standpunt = z.infer<typeof standpunt>;
export type Kaartje = z.infer<typeof kaartje>;
export type Venster = z.infer<typeof venster>;
/** Een kaart zonder timing, zoals die ook als alternatief voor een beeld dient. */
export type Inhoud = NonNullable<Venster['alternatief']>;
/** Een beeld dat vlak voor de render is gecontroleerd en klaargezet. Video staat er als losse frames. */
export type Beeld = {soort: 'foto' | 'video' | 'proef'; breedte: number; hoogte: number; credit: string; pad: string; frames?: number;
  /** Het originele geluid van een clip, alleen als een venster daarom vraagt. */ geluid?: string;
  /** Eerste acht tekens van de sha256. Hoort gelijk te zijn aan uitsnedeVoor van het venster. */ versie?: string;
  /** Het echte beeld in een conceptversie, terwijl de vrijgave nog openstaat. */ concept?: string;
  /** Het portret of voorwerp zonder achtergrond, als dat is uitgeknipt. `vak` is de plek in de hele foto. */ vrij?: {pad: string; vak?: [number, number, number, number]};
  /** Hoogte van de geluidsgolf, van 0 tot 1, uit het echte geluid van de clip. */ golf?: number[]; /** Lengte van dat geluid in seconden. */ duur?: number;
  /** Alleen bij een proefvenster: het gekozen beeld mag of kan nog niet getoond worden. */
  proef?: {status: string; toont: string; herkomst: string}};
export type Kaartobject = z.infer<typeof object>;
/** Alle beelden van een bericht, uit vensters én visuals, met wat er bij de voorbereiding over bekend moet zijn. */
export const beeldgebruik = (s: Pick<Aflevering['scenes'][number], 'vensters' | 'visuals'>): (Beeldgebruik & Partial<Pick<Venster, 'gebruik' | 'gebruikReden'>>)[] => [...s.vensters, ...s.visuals.flatMap(beeldenVan)];
export type Scene = Aflevering['scenes'][number];

export type Woord = {woord: string; begin: number; eind: number};
export type Zin = {tekst: string; begin: number; eind: number; woorden: Woord[]; /** Een betrokkene zegt dit zelf. */ origineel?: {beeld: string; taal?: string}};
export type TijdlijnScene = {id: string; begin: number; eind: number; zinnen: Zin[]};
export type Tijdlijn = {aflevering: string; stem: string; audio: string; /** Stem met montagegeluiden. Ontbreekt als er geen geluiden zijn. */ mix?: string; duur: number; /** De serietitel voor het eerste bericht, met de gesproken serienaam. */ intro?: {begin: number; eind: number; zinnen: Zin[]; /** Eerste seconde waarop een beeld over de kaart mag, zie src/opening.ts. */ venster?: number}; scenes: TijdlijnScene[]};

const kaal = (s: string) => s.toLowerCase().replace(/^[^\p{L}\p{N}€]+|[^\p{L}\p{N}%]+$/gu, '');

/** Zoekt op wanneer een woord of woordgroep echt wordt uitgesproken (in seconden). */
export const zoekMoment = (scene: TijdlijnScene, wat: string): number => {
  if (wat === 'begin') return scene.begin;
  if (wat === 'eind') return scene.eind;
  const doel = wat.split(/\s+/).map(kaal);
  const woorden = scene.zinnen.flatMap((z) => z.woorden);
  const plek = woorden.findIndex((_, i) => doel.every((d, j) => woorden[i + j] && kaal(woorden[i + j].woord) === d));
  if (plek < 0) throw new Error(`Scène "${scene.id}": het moment "${wat}" komt niet voor in de uitgesproken tekst.`);
  return woorden[plek].begin;
};

/** Het begin van het volgscherm of de outro, in seconden. */
export const volgMoment = (a: Pick<Aflevering, 'volg'>, t: Pick<Tijdlijn, 'scenes'>): number => zoekMoment(t.scenes.at(-1)!, a.volg!.bij) - (a.volg!.eerder ?? 0);
