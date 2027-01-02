import {formaatVan} from '../format.ts';
import type {Bouwsel, Vorm} from './verhaalsoorten.ts';

/**
 * Hoe groot een voorwerp op de kaart hoort te zijn, vanaf versie 9 van het format. `maat` is de lengte van één eenheid van het model,
 * maar een drone is breder dan lang en een tanker juist smal. Daarom vergelijken we het oog: de wortel uit lengte keer breedte, als
 * deel van de schermbreedte. Zo wegen een auto, een drone en een werf naar wat de kijker ziet. De grenzen staan bij `kaart.schaal`
 * in config/format.json. Het formaat van de explainers heeft die niet en merkt hier niets van.
 */
export type Schaalklasse = 'klein' | 'middel' | 'groot';
type Trap = {min: number; gewoon: number; max: number};
export type Schaal = Record<Schaalklasse, Trap>;
/** Lengte en breedte van elk model, in eenheden. tests/schaal.test.ts meet ze na in de tekening zelf. */
export const OMVANG: Record<Vorm | Bouwsel, [number, number]> = {
  jet: [1.03, 0.8], vliegtuig: [1.05, 1], drone: [0.94, 0.92], helikopter: [1.24, 1.04], raket: [1, 0.3], schip: [1.02, 0.19], tanker: [1, 0.18], tank: [1.08, 0.49],
  vrachtwagen: [1, 0.27], bus: [1, 0.25], auto: [1, 0.44], politieauto: [1, 0.44], trein: [1.04, 0.13], doos: [0.9, 0.9], munt: [0.9, 0.88], chip: [1.04, 1.04], bal: [0.99, 0.99],
  vleugeldrone: [0.86, 1.28], versperring: [0.4, 1.12], touringcar: [1, 0.32],
  fabriek: [1.1, 0.8], stad: [0.86, 0.86], stadion: [1.24, 0.99], parlement: [0.5, 1.3], datacentrum: [0.9, 1.05], ambassade: [1, 1], haven: [0.96, 1.2], werf: [1.3, 1.08], azadi: [0.9, 1.25],
};
type Naam = keyof typeof OMVANG;
const GEBOUW: string[] = ['fabriek', 'stad', 'stadion', 'parlement', 'datacentrum', 'ambassade', 'haven', 'werf', 'azadi'];
const VLIEGT: string[] = ['jet', 'vliegtuig', 'drone', 'vleugeldrone', 'helikopter', 'raket'];
/** Een gebouw is groot, want het is zelf het onderwerp. Eén voertuig of een paar toestellen is middel, een groep of een stroom is klein. */
export const klasseVan = (vorm: string, aantal: number): Schaalklasse => (GEBOUW.includes(vorm) ? 'groot' : vorm === 'versperring' || aantal <= (VLIEGT.includes(vorm) ? 4 : 1) ? 'middel' : 'klein');
export const schaalVan = (formaat?: number) => (formaatVan(formaat) as {kaart?: {schaal?: Schaal}} | undefined)?.kaart?.schaal;
/** Hoe groot het voorwerp oogt, als deel van de schermbreedte. */
export const oog = (vorm: string, maat: number) => maat * Math.sqrt(OMVANG[vorm as Naam][0] * OMVANG[vorm as Naam][1]);
/** De gewone `maat` van een voorwerp: wat de kijker ziet is binnen een klasse voor elke vorm even groot. */
export const gewoneMaat = (vorm: string, aantal: number, schaal: Schaal) => Math.round((schaal[klasseVan(vorm, aantal)].gewoon / oog(vorm, 1)) * 1000) / 1000;

type Ruw = {soort?: string; vorm?: string; voertuig?: string; aantal?: number; maat?: number; trajecten?: unknown[]; dicht?: {voorwerp?: string}};
/** Vult de maat in die een aflevering leeg laat. Zo krijgt een nieuwe film vanzelf de schaal van haar format. */
export const vulMaten = (ruw: unknown): unknown => {
  const a = ruw as {formaat?: number; scenes?: {objecten?: Ruw[]; geo?: Ruw[]}[]} | undefined;
  const schaal = schaalVan(a?.formaat);
  if (!schaal || !Array.isArray(a!.scenes)) return ruw;
  const vul = (o: Ruw, vorm?: string, aantal = o.aantal ?? 1) => (o.maat === undefined && vorm && vorm in OMVANG ? {...o, maat: gewoneMaat(vorm, aantal, schaal)} : o);
  return {...a, scenes: a!.scenes.map((s) => ({...s,
    ...(s.objecten ? {objecten: s.objecten.map((o) => (['eenheden', 'aanval', 'bouwsel'].includes(o.soort!) ? vul(o, o.vorm) : o))} : {}),
    ...(s.geo ? {geo: s.geo.map((g) => (g.soort === 'reis' ? vul(g, g.voertuig, (g.aantal ?? 1) * (g.trajecten?.length ?? 1)) : g))} : {}),
  }))};
};
/** Past de maat bij de rol? `fout` is ver buiten de trap, `vraag` is het nakijken waard. */
export const keurMaat = (vorm: string, aantal: number, maat: number, schaal: Schaal): {fout?: string; vraag?: string} => {
  const klasse = klasseVan(vorm, aantal);
  const {min, max} = schaal[klasse];
  const ziet = oog(vorm, maat);
  const beter = gewoneMaat(vorm, aantal, schaal);
  const zin = `oogt ${Math.round(ziet * 360)} van 360 pixels op een telefoon`;
  if (ziet < min * 0.8) return {fout: `${zin}. Dat is te klein om te herkennen. Gewoon is "maat" ${beter}, of laat hem weg.`};
  if (ziet > max * 1.25) return {fout: `${zin}. Voor klasse ${klasse} is dat te groot, het voorwerp ligt dan als een sticker op de kaart. Gewoon is "maat" ${beter}, of laat hem weg.`};
  if (ziet < min) return {vraag: `${zin}, aan de kleine kant voor klasse ${klasse}. Bekijk of je hem herkent. Gewoon is "maat" ${beter}.`};
  if (ziet > max) return {vraag: `${zin}, groot voor klasse ${klasse}. Is dit voorwerp zelf het nieuws? Gewoon is "maat" ${beter}.`};
  return {};
};
