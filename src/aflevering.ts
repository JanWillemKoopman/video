import {z} from 'zod';

const plaats = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).describe('[lengtegraad, breedtegraad]');
const standpunt = z.object({
  plaats,
  breedte: z.number().positive().describe('zichtbare breedte in kilometer'),
  kanteling: z.number().min(0).max(60).default(20),
  hoogte: z.number().min(0).max(1).default(0.44).describe('waar de plaats staat, van boven (0) naar onder (1)'),
});
/** Een moment is "begin", "eind" of een woord of woordgroep uit de zinnen van de scène. */
const moment = z.string();
const kaartje = z.discriminatedUnion('soort', [
  z.object({soort: z.literal('cijfer'), bij: moment, tot: moment.optional(), boven: z.string().optional(), waarde: z.string(), onder: z.string(), bron: z.string()}),
  z.object({soort: z.literal('klimaatstreepjes'), bij: moment, tot: moment.optional(), boven: z.string(), data: z.string(), bron: z.string()}),
  z.object({soort: z.literal('camerabril'), bij: moment, tot: moment.optional(), boven: z.string(), bron: z.string()}),
]);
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
  datum: z.iso.date().optional(),
  periode: z.object({van: z.iso.date(), tot: z.iso.date()}).optional(),
  bronnenGeraadpleegd: z.string().optional(),
  stem: z.record(z.string(), z.unknown()).optional(),
  uitspraak: z.record(z.string(), z.string()).optional(),
  aanloop: z.number().optional(),
  uitloop: z.number().optional(),
  opening: z.object({bovenregel: z.string(), kop: z.string(), tot: moment}),
  slot: z.object({kop: z.string(), regel: z.string()}).optional(),
  scenes: z.array(z.object({
    id: z.string(),
    kop: z.string().optional(),
    kopBij: moment.default('begin'),
    kernclaim: z.string().optional(),
    gebeurtenisdatum: z.iso.date().optional(),
    toelichtingDatum: z.string().optional(),
    bronnen: z.array(bron).default([]),
    pauzeNa: z.number().optional(),
    zinnen: z.array(z.object({tekst: z.string(), uitspraak: z.record(z.string(), z.string()).optional(), pauze: z.number().optional()})).min(1),
    camera: z.array(z.object({
      op: moment,
      naar: z.union([z.enum(['europa', 'nederland']), standpunt]),
      duur: z.number().positive().default(3),
      aankomst: z.boolean().default(false).describe('true: de camera komt op dit moment aan in plaats van te vertrekken'),
    })).default([]),
    uitlichten: z.array(z.object({gebied: z.string(), bij: moment})).default([]),
    markeringen: z.array(z.object({
      naam: z.string(), plaats, bij: moment, klein: z.boolean().default(false),
      onderregel: z.string().optional(), onderregelBij: moment.optional(),
      kant: z.enum(['links', 'rechts']).default('rechts'),
    })).default([]),
    kaartjes: z.array(kaartje).default([]),
  })).min(1),
}).superRefine((a, ctx) => {
  const fout = (message: string) => ctx.addIssue({code: 'custom', message});
  if (a.soort !== 'nieuws') return;
  if (!a.periode || !a.datum) return fout('Een nieuwsaflevering heeft een datum en een periode nodig.');
  const dagen = (Date.parse(a.periode.tot) - Date.parse(a.periode.van)) / 86400000;
  if (dagen !== 6 || a.periode.tot !== a.datum) fout('De periode is de afleveringsdatum plus de zes dagen ervoor.');
  for (const s of a.scenes.filter((x) => x.kop)) {
    if (!s.kernclaim || !s.gebeurtenisdatum || !s.bronnen.length) fout(`Scène "${s.id}" mist een kernclaim, gebeurtenisdatum of bron.`);
    else if (s.gebeurtenisdatum < a.periode.van || s.gebeurtenisdatum > a.periode.tot) fout(`Scène "${s.id}" valt buiten de nieuwsperiode.`);
  }
});
export type Aflevering = z.infer<typeof afleveringSchema>;
export type Standpunt = z.infer<typeof standpunt>;
export type Kaartje = z.infer<typeof kaartje>;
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
