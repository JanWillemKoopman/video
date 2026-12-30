import {z} from 'zod';
import {metVlag} from './kaart/vlaggen.ts';

const plaats = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).describe('[lengtegraad, breedtegraad]');
const standpunt = z.object({
  plaats,
  breedte: z.number().positive().describe('zichtbare breedte in kilometer'),
  kanteling: z.number().min(0).max(60).default(20),
  hoogte: z.number().min(0).max(1).default(0.44).describe('waar de plaats staat, van boven (0) naar onder (1)'),
  draaiing: z.number().min(-180).max(180).default(0).describe('kijkrichting in graden, 0 is naar het noorden'),
});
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
const kaartje = z.discriminatedUnion('soort', [cijfer.extend(wanneer), streepjes.extend(wanneer), camerabril.extend(wanneer), bronkaart.extend(wanneer), grafiek.extend(wanneer)]);
const punt = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).describe('[van links, van boven], als deel van het beeld');
/** Venster met een foto of videofragment uit public/beeld/<editie>/beeld.json. */
const venster = z.object({
  beeld: z.string(), ...wanneer, plek: plek.default('midden'),
  titel: z.string(),
  label: z.enum(['Archiefbeeld', 'Illustratief beeld', 'Productfoto', 'Illustratie', 'Foto', 'Video']).optional(),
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
  z.object({soort: z.literal('luchtfoto'), data: geo, onthulBij: moment.optional().describe('schuift op dit moment van links naar rechts over de vorige luchtfoto'), tot: moment.optional(), duur: z.number().positive().default(2),
    voor: z.string().optional().describe('naam van het oude beeld'), na: z.string().optional().describe('naam van het nieuwe beeld')}),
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
]);
/** Objecten die iets laten gebeuren op de plek van het nieuws. Een luchtfoto of een ingekleurd gebied is decor. */
export const ACTIES = ['netwerk', 'route', 'rook', 'neerslag', 'gebouwen', 'controle', 'dozen', 'rit', 'val', 'munten', 'inslag', 'oordeel', 'dartbord', 'front'];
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

const basisSchema = z.object({
  soort: z.enum(['proefshot', 'nieuws', 'demo']),
  titel: z.string(),
  werkwijze: z.union([z.literal(1), z.literal(2)]).default(1).describe('2: bronbeeld met toestemmingsstatus, verhaalkeuze, hoofdhandeling en overgang per bericht. Eerdere afleveringen blijven 1 en veranderen dus niet'),
  basis: z.string().regex(/^[\w-]+$/).optional().describe('eerdere aflevering waarvan de geodata en beelden worden hergebruikt'),
  proefscene: z.object({scene: z.string(), aanloop: z.number().min(0).max(5).default(2)}).optional().describe('rendert alleen deze scène, met een stukje van de vorige ervoor'),
  vlaggen: z.boolean().optional().describe('alleen de wens van de gebruiker. true: vlaggen gevraagd, ze blijven dan ook staan als de camera inzoomt. false: geen vlaggen. Weglaten: de redactie kiest'),
  regie: z.boolean().default(false).describe('elk bericht heeft een eigen visueel idee, een eigen handeling en een echt beeld; scripts/controle.py controleert dat'),
  datum: z.iso.date().optional(),
  periode: z.object({van: z.iso.date(), tot: z.iso.date()}).optional(),
  selectie: z.object({
    soort: z.enum(['dag', 'week', 'periode']).describe('dag: de peildatum, eventueel met de dag ervoor. week: precies zeven dagen. periode: door de gebruiker opgegeven en dus leidend'),
    peildatum: z.iso.date().describe('dag waarop de feiten voor het laatst zijn nagekeken'),
    opdracht: z.string().describe('de vraag van de gebruiker, zodat later te zien is waarom deze periode geldt'),
  }).optional(),
  bronnenGeraadpleegd: z.string().optional(),
  stem: z.record(z.string(), z.unknown()).optional(),
  uitspraak: z.record(z.string(), z.string()).optional(),
  aanloop: z.number().optional(),
  uitloop: z.number().optional(),
  /** Zonder opening begint de film op het beeld en de kop van het eerste bericht zelf. */
  opening: z.object({bovenregel: z.string(), kop: z.string(), onderregel: z.string().optional().describe('met onderregel staat de kop vrij boven de horizon, leesbaar vanaf het eerste frame'), tot: moment}).optional(),
  slot: z.object({kop: z.string(), regel: z.string()}).optional(),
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
      plek: z.number().int().min(1).max(4).optional().describe('plaats in de aflevering, alleen als de gebruiker zelf een volgorde gaf'),
      buitenPeriode: z.string().optional().describe('alleen bij een keuze van de gebruiker die buiten de periode valt: wanneer en hoe de gebruiker daarmee instemde'),
    }).optional().describe('wie dit onderwerp koos. Dit zegt niets over toestemming voor beeld, die staat in beeld.json'),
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
    zinnen: z.array(z.object({tekst: z.string(), uitspraak: z.record(z.string(), z.string()).optional(), pauze: z.number().optional(), voordracht: voordracht.optional(), nadruk: z.array(z.string()).optional().describe('woorden die iets meer volume krijgen')})).min(1),
    camera: z.array(z.object({
      op: moment,
      naar: z.union([z.enum(['europa', 'nederland']), standpunt]),
      duur: z.number().positive().default(3),
      zweef: z.object({zoom: z.number().default(0.007), draai: z.number().default(0)}).default({zoom: 0.007, draai: 0}).describe('langzame beweging na aankomst'),
      aankomst: z.boolean().default(false).describe('true: de camera komt op dit moment aan in plaats van te vertrekken'),
    })).default([]),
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
    objecten: z.array(object).default([]),
    geluiden: z.array(geluid).default([]),
  })).min(1),
});

export const afleveringSchema = basisSchema.superRefine((a, ctx) => {
  const fout = (message: string) => ctx.addIssue({code: 'custom', message});
  if (a.soort === 'proefshot' && !a.opening) fout('Een proefshot heeft een opening nodig.');
  for (const v of a.scenes.flatMap((s) => s.vensters)) if (!v.alternatief && (a.werkwijze === 1 || v.gebruik === 'alternatief')) fout(`Venster "${v.beeld}" mist een alternatief.`);
  for (const s of a.scenes) {
    for (const o of s.objecten) {
      if (o.soort === 'vlag' && a.vlaggen === false) fout(`Vlag "${o.land}" in "${s.id}": de gebruiker wil in deze aflevering geen vlaggen.`);
      if (o.soort === 'vlag' && !metVlag.includes(o.land)) fout(`Van "${o.land}" is nog geen vlag getekend. Voeg haar toe in src/kaart/vlaggen.ts. Er zijn er van ${metVlag.join(', ')}.`);
      if (o.soort === 'front' && !o.tussen === !o.punten) fout(`Front in "${s.id}": geef "tussen" voor de landgrens of "punten" voor de echte frontlijn, niet allebei.`);
      if (o.soort === 'front' && o.punten && !o.bron) fout(`Front in "${s.id}": bij "punten" hoort een "bron" met datum.`);
    }
    for (const g of s.geluiden) if ('actie' in g && g.actie && !zoekActie(s, g.actie, g.bij)) fout(`Geluid "${g.soort}" in "${s.id}": bij "${g.bij}" begint geen ${g.actie}. Koppel het aan een beeldactie die daar echt begint, of laat "actie" weg.`);
  }
  if (a.soort !== 'nieuws') return;
  if (!a.periode || !a.datum) return fout('Een nieuwsaflevering heeft een datum en een periode nodig.');
  const dagen = (Date.parse(a.periode.tot) - Date.parse(a.periode.van)) / 86400000;
  if (dagen < 0 || (dagen > 13 && a.selectie?.soort !== 'periode') || a.periode.tot !== a.datum) fout('De periode eindigt op de afleveringsdatum en duurt zonder uitdrukkelijke opdracht hooguit twee weken.');
  for (const s of a.scenes.filter((x) => x.kop)) {
    if (!s.kernclaim || !s.gebeurtenisdatum || !s.bronnen.length) fout(`Scène "${s.id}" mist een kernclaim, gebeurtenisdatum of bron.`);
    else if ((s.gebeurtenisdatum < a.periode.van && !(s.keuze?.door === 'gebruiker' && s.keuze.buitenPeriode)) || s.gebeurtenisdatum > a.periode.tot) fout(`Scène "${s.id}" valt buiten de nieuwsperiode.`);
  }
  // Alles van na de drie versies van 29 december volgt het vaste format, ook als iemand de werkwijze vergeet.
  if (a.datum > '2026-12-29' && (a.werkwijze !== 2 || !a.regie)) fout('Een nieuwe aflevering heeft "regie": true en "werkwijze": 2 nodig.');
  if (a.datum > '2026-12-29' && a.scenes.some((s) => s.geluiden.some((g) => 'sterkte' in g))) fout('Een nieuwe aflevering kiest uit de vaste geluiden woosh, tik en puls.');
  if (isStandaard(a)) controleerFormat(a, dagen, fout);
  if (a.regie) {
    for (const s of a.scenes.filter((x) => x.kop)) {
      const eigen = s.objecten.some((o) => o.soort !== 'luchtfoto' || o.onthulBij) || s.kaartjes.some((k) => k.soort === 'klimaatstreepjes' || k.soort === 'grafiek') || (a.werkwijze === 2 && s.vensters.some((v) => v.naar));
      if (!s.idee || !s.vensters.length || !eigen || s.draaiboek.length < 3) fout(`Scène "${s.id}" mist een eigen visueel idee, een handeling op de kaart, in een grafiek of naar een detail in het beeld, een echte foto of clip, of drie regels draaiboek.`);
    }
  }
  if (a.proefscene && !a.scenes.some((s) => s.id === a.proefscene!.scene)) fout(`De proefscène "${a.proefscene.scene}" bestaat niet.`);
  if (a.werkwijze === 2) {
    for (const s of a.scenes.filter((x) => x.kop && (!a.proefscene || x.id === a.proefscene.scene))) {
      const acties = s.objecten.filter((o) => ACTIES.includes(o.soort) || (o.soort === 'luchtfoto' && o.onthulBij));
      if (!s.zonderKaartactie && !acties.length) fout(`Scène "${s.id}" heeft geen animatie op de kaart. Kies of bouw er een die het nieuws naspeelt, zie De animatie op de kaart in docs/regie.md. Alleen als er geen plek of handeling is, leg je dat uit in "zonderKaartactie".`);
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
        bronkaart: s.kaartjes.filter((k) => k.soort === 'bronkaart').map((k) => k.bij),
        cijfer: s.kaartjes.filter((k) => k.soort === 'cijfer').map((k) => k.bij),
        grafiek: s.kaartjes.flatMap((k) => (k.soort === 'grafiek' ? [k.bij, ...k.punten.flatMap((p) => p.bij ?? [])] : k.soort === 'klimaatstreepjes' ? [k.bij, ...k.jaren.map((j) => j.bij), ...(k.overzichtBij ? [k.overzichtBij] : [])] : [])),
        titel: ['begin', s.kopBij],
        object: s.objecten.flatMap(objectMomenten),
      };
      if (!starts[r.vorm].includes(r.op)) fout(`Draaiboek van "${s.id}": bij "${r.op}" staat ${r.vorm}, maar daar begint niets van die soort.`);
    }
  }
});
export type Aflevering = z.infer<typeof afleveringSchema>;
/** Alle woorden waarop er met een object iets gebeurt. */
function objectMomenten(o: z.infer<typeof object>): string[] {
  const rij = o.soort === 'luchtfoto' ? [o.onthulBij] : [o.bij, ...(o.soort === 'controle' ? [o.stopBij, o.buitBij] : o.soort === 'val' ? [o.dichtBij] : o.soort === 'dartbord' ? o.pijlen.flatMap((p) => [p.raakBij, p.valtBij]) : o.soort === 'netwerk' ? [o.dooftBij] : o.soort === 'route' ? [o.stilBij, o.herstelBij] : [])];
  return rij.filter((m) => m !== undefined);
}
type Actie = NonNullable<z.infer<typeof accent>['actie']>;
/** Zoekt de beeldactie waar een accent bij hoort. `eerder` en `later` zijn seconden ten opzichte van het woord. */
export function zoekActie(s: z.infer<typeof basisSchema>['scenes'][number], actie: Actie, bij: string): {eerder: number; later: number} | undefined {
  const op = (o?: {eerder?: number}) => o && {eerder: o.eerder ?? 0, later: 0};
  if (actie === 'camera') return op(s.camera.find((c) => c.op === bij) && {});
  if (actie === 'venster') return op([...s.vensters, ...s.kaartjes.filter((k) => k.soort === 'bronkaart')].find((v) => v.bij === bij));
  if (actie === 'detail') {
    const naar = s.vensters.find((v) => v.naar?.bij === bij)?.naar;
    // De kring verschijnt pas als het beeld er bijna is, en dat is het moment van de tik.
    return naar && {eerder: 0, later: naar.kring ? 0.55 * naar.duur : 0};
  }
  if (actie === 'cijfer') return op(s.kaartjes.find((k) => k.soort !== 'bronkaart' && k.bij === bij) ?? (s.kaartjes.some((k) => k.soort === 'grafiek' && k.punten.some((p) => p.bij === bij)) ? {} : undefined));
  const o = s.objecten.find((x) => objectMomenten(x).includes(bij));
  return o && {eerder: 'bij' in o && o.bij === bij ? o.eerder : 0, later: 0};
}
export const BERICHTEN = 4;
export const MAXDUUR = 60;
type Vorm = {soort: string; werkwijze: number; proefscene?: unknown};
/** Een gewone nieuwe aflevering. Eerdere afleveringen en losse proefscènes houden hun eigen aantal berichten. */
export const isStandaard = (a: Vorm) => a.soort === 'nieuws' && a.werkwijze === 2 && !a.proefscene;
/** Het vaste format: vier berichten, een vastgelegde periode en geen los begin- of eindscherm. */
function controleerFormat(a: z.infer<typeof basisSchema>, dagen: number, fout: (m: string) => void) {
  if (a.scenes.length !== BERICHTEN || a.scenes.some((s) => !s.kop)) fout(`Een aflevering heeft precies ${BERICHTEN} berichten met elk een kop. Dit zijn er ${a.scenes.filter((s) => s.kop).length}, in ${a.scenes.length} scènes.`);
  if (new Set(a.scenes.map((s) => s.id)).size !== a.scenes.length || new Set(a.scenes.map((s) => s.kernclaim)).size !== a.scenes.length) fout('Twee berichten hebben dezelfde id of kernclaim.');
  if (a.slot || !a.afsluiting) fout('De bronregel staat als "afsluiting" in het laatste bericht, zonder los "slot".');
  if ((a.aanloop ?? 1) > 0.5) fout('Zet "aanloop" op hooguit 0.5, zodat de stem meteen met het eerste bericht begint.');
  if (a.opening ? !a.opening.onderregel : a.scenes[0].kopBij !== 'begin') fout('De eerste kop is niet leesbaar vanaf het eerste frame. Geef "opening" een onderregel, of laat "opening" weg en zet kopBij op begin.');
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
  /** Alleen bij een proefvenster: het gekozen beeld mag of kan nog niet getoond worden. */
  proef?: {status: string; toont: string; herkomst: string}};
export type Kaartobject = z.infer<typeof object>;
export type Scene = Aflevering['scenes'][number];

export type Woord = {woord: string; begin: number; eind: number};
export type Zin = {tekst: string; begin: number; eind: number; woorden: Woord[]};
export type TijdlijnScene = {id: string; begin: number; eind: number; zinnen: Zin[]};
export type Tijdlijn = {aflevering: string; stem: string; audio: string; /** Stem met montagegeluiden. Ontbreekt als er geen geluiden zijn. */ mix?: string; duur: number; scenes: TijdlijnScene[]};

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
