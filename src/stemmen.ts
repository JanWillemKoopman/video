import kokoro from '../config/stem-en-kokoro.json' with {type: 'json'};
import tabel from '../config/stemmen.json' with {type: 'json'};

/**
 * De twee stemmen voor nieuwe afleveringen, uit config/stemmen.json. Zonder wens van de gebruiker spreekt de standaard.
 * De keuze wordt in `stem` van de aflevering zelf geschreven, dus een andere standaard verandert nooit een oude film.
 */
export type Stemkeuze = keyof typeof tabel.stemmen;
export const STANDAARDSTEM = tabel.standaard as Stemkeuze;
export const STEMMEN = tabel.stemmen;

/** Herkent man, vrouw, mannenstem, vrouwenstem en de naam van de stem. */
export const kiesStem = (wens?: string): Stemkeuze => {
  if (wens === undefined) return STANDAARDSTEM;
  const w = wens.toLowerCase();
  const gevonden = (Object.keys(STEMMEN) as Stemkeuze[]).find((k) => [k, k === 'man' ? 'mannenstem' : 'vrouwenstem', STEMMEN[k].naam.split(' ')[1].toLowerCase(), STEMMEN[k].instelling.stem].includes(w));
  if (!gevonden) throw new Error(`Onbekende stem "${wens}". Kies ${Object.keys(STEMMEN).join(' of ')}.`);
  return gevonden;
};
/** Welke van de twee een aflevering al gebruikt. Kokoro zonder naam is Fenrir, zoals in config/stem-en-kokoro.json. */
export const stemVan = (stem: Record<string, unknown> | undefined): Stemkeuze | undefined => (Object.keys(STEMMEN) as Stemkeuze[]).find((k) => STEMMEN[k].instelling.motor === stem?.motor && STEMMEN[k].instelling.stem === (stem?.stem ?? kokoro.stem));
