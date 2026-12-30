/** De namen van de ontwerpstijlen, zonder tekencode, zodat ook de scripts en het schema ze kunnen lezen. */
export const THEMANAMEN = ['default', 'NOS'] as const;
export type Themanaam = (typeof THEMANAMEN)[number];

/** Hoofdletters maken niet uit. Een onbekende naam stopt met een uitleg en valt nooit stil terug op een andere stijl. */
export const leesThema = (naam: string): Themanaam => {
  const thema = THEMANAMEN.find((t) => t.toLowerCase() === naam.trim().toLowerCase());
  if (!thema) throw new Error(`Onbekend thema "${naam}". Kies uit ${THEMANAMEN.join(' of ')}.`);
  return thema;
};
/** De keuze bij het renderen gaat voor, dan die van de aflevering, dan default. */
export const kiesThema = (keuze: string | null | undefined, aflevering?: {theme?: string} | null): Themanaam => leesThema(keuze ?? aflevering?.theme ?? 'default');

/** Default houdt de bestaande bestandsnaam. Elk ander thema krijgt een eigen map en naam, zodat niets wordt overschreven. */
export const uitvoernaam = (naam: string, thema: Themanaam) => (thema === 'default' ? naam : `${naam}-${thema}`);
