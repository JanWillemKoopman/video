import {z} from 'zod';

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
const wanneer = {bij: moment, tot: moment.optional()};
const cijfer = z.object({soort: z.literal('cijfer'), boven: z.string().optional(), waarde: z.string(), onder: z.string(), bron: z.string(), groot: z.boolean().default(false), telt: z.boolean().default(false).describe('telt op naar de waarde terwijl het netwerk in dezelfde scène dooft')});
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
const kaartje = z.discriminatedUnion('soort', [cijfer.extend(wanneer), streepjes.extend(wanneer), camerabril.extend(wanneer), bronkaart.extend(wanneer)]);
const punt = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).describe('[van links, van boven], als deel van het beeld');
/** Venster met een foto of videofragment uit public/beeld/<editie>/beeld.json. */
const venster = z.object({
  beeld: z.string(), ...wanneer, plek: plek.default('midden'),
  titel: z.string(),
  label: z.enum(['Archiefbeeld', 'Productfoto', 'Illustratie', 'Foto', 'Video']).optional(),
  uitleg: z.string().optional().describe('aanvulling bij het label, bijvoorbeeld een jaartal'),
  vanPlaats: plaats.optional().describe('de plek op de kaart waar het venster uit voortkomt'),
  rol: z.string().optional().describe('maakt van het venster een rond portret met naam (titel) en rol, voor iemand die iets aankondigt of reageert. Gebruik plek onder of midden'),
  focus: punt.default([0.5, 0.5]),
  zoom: z.number().min(1).max(8).default(1),
  naar: z.object({bij: moment, focus: punt, zoom: z.number().min(1).max(8), duur: z.number().positive().default(0.9), kring: z.number().positive().optional().describe('straal van de kring om het focuspunt, in pixels')}).optional(),
  alternatief: z.discriminatedUnion('soort', [cijfer, streepjes, camerabril, bronkaart]).describe('verschijnt als het beeld ontbreekt of niet te laden is'),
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
    stilBij: moment.optional().describe('de verbinding valt weg'), herstelBij: moment.optional(), herstelAantal: z.number().int().min(0).default(0)}),
  z.object({soort: z.literal('gebied'), data: geo, ...wanneer, namen: z.array(z.string()).optional(), label: z.string().optional()}),
  z.object({soort: z.literal('rook'), plaats, ...wanneer, straal: z.number().positive().default(0.4).describe('kilometer')}),
  z.object({soort: z.literal('neerslag'), data: geo, ...wanneer, vorm: z.enum(['sneeuw', 'regen']), aard: z.enum(['Meting', 'Verwachting']), hoogte: z.number().positive().default(20).describe('kilometer waarover de vlokken vallen')}),
]);
/** Het draaiboek. Elke regel hoort bij een onderdeel dat echt op dat moment in beeld komt. */
const regel = z.object({
  op: moment, passage: z.string(), kijker: z.string().describe('wat de kijker hier wil zien of begrijpen'),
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

export const afleveringSchema = z.object({
  soort: z.enum(['proefshot', 'nieuws', 'demo']),
  titel: z.string(),
  regie: z.boolean().default(false).describe('elk bericht heeft een eigen visueel idee, een eigen handeling en een echt beeld; scripts/controle.py controleert dat'),
  datum: z.iso.date().optional(),
  periode: z.object({van: z.iso.date(), tot: z.iso.date()}).optional(),
  bronnenGeraadpleegd: z.string().optional(),
  stem: z.record(z.string(), z.unknown()).optional(),
  uitspraak: z.record(z.string(), z.string()).optional(),
  aanloop: z.number().optional(),
  uitloop: z.number().optional(),
  opening: z.object({bovenregel: z.string(), kop: z.string(), onderregel: z.string().optional().describe('met onderregel staat de kop vrij boven de horizon, leesbaar vanaf het eerste frame'), tot: moment}),
  slot: z.object({kop: z.string(), regel: z.string()}).optional(),
  afsluiting: z.object({regel: z.string(), bij: moment}).optional().describe('bronregel in het laatste nieuwsbeeld, in plaats van een los eindscherm'),
  scenes: z.array(z.object({
    id: z.string(),
    kop: z.string().optional(),
    kopBij: moment.default('begin'),
    kernclaim: z.string().optional(),
    idee: z.string().optional().describe('het visuele idee dat alleen bij dit bericht past'),
    draaiboek: z.array(regel).default([]),
    gebeurtenisdatum: z.iso.date().optional(),
    toelichtingDatum: z.string().optional(),
    bronnen: z.array(bron).default([]),
    pauzeNa: z.number().optional(),
    zinnen: z.array(z.object({tekst: z.string(), uitspraak: z.record(z.string(), z.string()).optional(), pauze: z.number().optional()})).min(1),
    camera: z.array(z.object({
      op: moment,
      naar: z.union([z.enum(['europa', 'nederland']), standpunt]),
      duur: z.number().positive().default(3),
      zweef: z.object({zoom: z.number().default(0.007), draai: z.number().default(0)}).default({zoom: 0.007, draai: 0}).describe('langzame beweging na aankomst'),
      aankomst: z.boolean().default(false).describe('true: de camera komt op dit moment aan in plaats van te vertrekken'),
    })).default([]),
    uitlichten: z.array(z.object({gebied: z.string(), bij: moment})).default([]),
    markeringen: z.array(z.object({
      naam: z.string(), plaats, bij: moment, klein: z.boolean().default(false),
      reeks: z.boolean().default(false).describe('de plaatsen lichten één voor één op, de vorige worden rustiger'), tot: moment.optional(), boven: z.boolean().default(false).describe('naam boven de stip'),
      onderregel: z.string().optional(), onderregelBij: moment.optional(),
      kant: z.enum(['links', 'rechts']).default('rechts'),
    })).default([]),
    kaartjes: z.array(kaartje).default([]),
    vensters: z.array(venster).default([]),
    objecten: z.array(object).default([]),
  })).min(1),
}).superRefine((a, ctx) => {
  const fout = (message: string) => ctx.addIssue({code: 'custom', message});
  if (a.soort !== 'nieuws') return;
  if (!a.periode || !a.datum) return fout('Een nieuwsaflevering heeft een datum en een periode nodig.');
  const dagen = (Date.parse(a.periode.tot) - Date.parse(a.periode.van)) / 86400000;
  if (dagen < 0 || dagen > 13 || a.periode.tot !== a.datum) fout('De periode eindigt op de afleveringsdatum en duurt hooguit twee weken.');
  for (const s of a.scenes.filter((x) => x.kop)) {
    if (!s.kernclaim || !s.gebeurtenisdatum || !s.bronnen.length) fout(`Scène "${s.id}" mist een kernclaim, gebeurtenisdatum of bron.`);
    else if (s.gebeurtenisdatum < a.periode.van || s.gebeurtenisdatum > a.periode.tot) fout(`Scène "${s.id}" valt buiten de nieuwsperiode.`);
  }
  if (a.regie) {
    for (const s of a.scenes.filter((x) => x.kop)) {
      const eigen = s.objecten.some((o) => o.soort !== 'luchtfoto' || o.onthulBij) || s.kaartjes.some((k) => k.soort === 'klimaatstreepjes');
      if (!s.idee || !s.vensters.length || !eigen || s.draaiboek.length < 3) fout(`Scène "${s.id}" mist een eigen visueel idee, een handeling op de kaart of in een grafiek, een echte foto of clip, of drie regels draaiboek.`);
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
        grafiek: s.kaartjes.flatMap((k) => (k.soort === 'klimaatstreepjes' ? [k.bij, ...k.jaren.map((j) => j.bij), ...(k.overzichtBij ? [k.overzichtBij] : [])] : [])),
        titel: ['begin', s.kopBij],
        object: s.objecten.flatMap((o) => (o.soort === 'luchtfoto' ? [o.onthulBij] : [o.bij, ...(o.soort === 'netwerk' ? [o.dooftBij] : []), ...(o.soort === 'route' ? [o.stilBij, o.herstelBij] : [])])).filter((m) => m !== undefined),
      };
      if (!starts[r.vorm].includes(r.op)) fout(`Draaiboek van "${s.id}": bij "${r.op}" staat ${r.vorm}, maar daar begint niets van die soort.`);
    }
  }
});
export type Aflevering = z.infer<typeof afleveringSchema>;
export type Standpunt = z.infer<typeof standpunt>;
export type Kaartje = z.infer<typeof kaartje>;
export type Venster = z.infer<typeof venster>;
/** Een kaart zonder timing, zoals die ook als alternatief voor een beeld dient. */
export type Inhoud = Venster['alternatief'];
/** Een beeld dat vlak voor de render is gecontroleerd en klaargezet. Video staat er als losse frames. */
export type Beeld = {soort: 'foto' | 'video'; breedte: number; hoogte: number; credit: string; pad: string; frames?: number};
export type Kaartobject = z.infer<typeof object>;
export type Scene = Aflevering['scenes'][number];

export type Woord = {woord: string; begin: number; eind: number};
export type Zin = {tekst: string; begin: number; eind: number; woorden: Woord[]};
export type TijdlijnScene = {id: string; begin: number; eind: number; zinnen: Zin[]};
export type Tijdlijn = {aflevering: string; stem: string; audio: string; duur: number; scenes: TijdlijnScene[]};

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
