import {RIJEN} from './formaten.ts';
import type {Stand} from './kaart/camera.ts';

/**
 * De opening met de wereldbol, vanaf versie 3 van het format. De bol draait met de serietitel erboven, daarna vliegt de camera
 * naar het eerste bericht. Pas vanaf `venster` mag er een beeld over de kaart. De tijden staan in config/format.json:
 * `stem` eerste gesproken letter, `titel` eind van de serietitel, `van` en `tot` de vlucht, `kop` de kop van het eerste bericht.
 */
export const OPENINGEN = ['titel', 'snel', 'punten'] as const;
/**
 * De twee openingen van The World Explained, zie docs/explainer-regie.md. `merk`: eerst de serietitel, dan de vraag. `vraag`: de vraag
 * staat er vanaf het eerste frame groot, met de serienaam klein erboven. De bol en de vlucht zijn dezelfde als bij het nieuws.
 */
export const UITLEGOPENINGEN = ['merk', 'vraag'] as const;
export type Openingsnaam = (typeof OPENINGEN)[number] | (typeof UITLEGOPENINGEN)[number];
export type Opening = {naam: Openingsnaam; stem: number; titel: number; van: number; tot: number; kop: number; venster: number};
type Plaats = [number, number];
type Met = {formaat?: number; intro?: {opening?: Openingsnaam}; scenes: {wissel?: {punt?: number[]}; markeringen: {plaats: number[]}[]}[]};

export const openingVan = (a: Pick<Met, 'formaat' | 'intro'>): Opening | undefined => {
  const naam = a.intro?.opening;
  if (!naam) return undefined;
  const f = RIJEN.find((x) => x.versie === a.formaat) as {openingen?: Record<Openingsnaam, Omit<Opening, 'naam'>>} | undefined;
  if (!f?.openingen) throw new Error(`Formaat ${a.formaat} kent geen opening "${naam}".`);
  return {naam, ...f.openingen[naam]};
};

/** Waar elk bericht begint op de wereldbol, in de volgorde van de film. */
export const weekpunten = (a: Met): Plaats[] => a.scenes.flatMap((s) => {
  const p = s.wissel?.punt ?? s.markeringen[0]?.plaats;
  return p ? [p as Plaats] : [];
});

/** Zo breed is het beeld als de hele bol eronder past, met boven ruimte voor de serietitel. */
const BREEDTE = 14000;
const HOOGTE = 0.635;
/** Graden die de bol draait voordat de camera vertrekt. */
const DRAAI = 24;
/**
 * De twee standen van de draaiende bol. Hij kijkt naar het midden van alle plekken uit de film, zodat ze samen te zien zijn,
 * en draait in de richting van het eerste bericht.
 */
export const openingStanden = (a: Met): [Stand, Stand] => {
  const punten = weekpunten(a);
  if (!punten.length) throw new Error('De opening weet niet waar de berichten liggen. Geef elk bericht een markering of een "punt" in "wissel".');
  const r = Math.PI / 180;
  const som = punten.reduce((s, [lon, lat]) => [s[0] + Math.cos(lat * r) * Math.cos(lon * r), s[1] + Math.cos(lat * r) * Math.sin(lon * r), s[2] + Math.sin(lat * r)], [0, 0, 0]);
  const lon = Math.atan2(som[1], som[0]) / r;
  const lat = Math.max(-35, Math.min(35, Math.atan2(som[2], Math.hypot(som[0], som[1])) / r));
  const kant = ((punten[0][0] - lon + 540) % 360) - 180 >= 0 ? 1 : -1;
  const stand = (x: number): Stand => ({lon: x, lat, breedte: BREEDTE, kanteling: 0, hoogte: HOOGTE, draaiing: 0});
  return [stand(lon - kant * DRAAI), stand(lon)];
};

/**
 * Hoe de camera van het ene bericht naar het andere gaat, vanaf versie 3 van het format. `bol`: helemaal uit tot de hele aarde,
 * voor een sprong tussen werelddelen. `uit`: uitzoomen tot beide plekken in beeld zijn en weer in. `streek`: laag over de kaart
 * naar een plek dichtbij. `rustig`: traag en zonder geluid, na een zwaar einde. Hoe lang ze duren staat in config/format.json.
 */
export const VLUCHTEN = ['bol', 'uit', 'streek', 'rustig'] as const;
export type Vlucht = (typeof VLUCHTEN)[number];
/** Alleen in een explainer: geen vlucht maar een adem. Kaart, kleuren en camera lopen door naar het volgende hoofdstuk van hetzelfde verhaal. */
export const DOOR = 'door';
/** Verder dan dit in kilometers is een lage vlucht niet meer te volgen. */
export const STREEK_MAX = 4500;

/** De rol van de kaart in een passage, zie docs/visual-direction.md. */
export const KAARTROLLEN = ['context', 'steun', 'hoofdrol'] as const;
export type Kaartrol = (typeof KAARTROLLEN)[number];
