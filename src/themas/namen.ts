/**
 * De namen van de ontwerpstijlen, zonder tekencode, zodat ook de scripts en het schema ze kunnen lezen.
 * NOS is de enige actieve stijl. default bestaat alleen nog zodat afleveringen van vóór 31 december 2026 te renderen blijven.
 */
export const THEMANAMEN = ['default', 'NOS'] as const;
export type Themanaam = (typeof THEMANAMEN)[number];

/** Hoofdletters maken niet uit. Een onbekende naam stopt met een uitleg en valt nooit stil terug op een andere stijl. */
export const leesThema = (naam: string): Themanaam => {
  const thema = THEMANAMEN.find((t) => t.toLowerCase() === naam.trim().toLowerCase());
  if (!thema) throw new Error(`Onbekend thema "${naam}". Kies uit ${THEMANAMEN.join(' of ')}.`);
  return thema;
};
/** Alles is NOS. Alleen een oude werkwijze, of een historisch bestand waar `"theme": "default"` in staat, houdt de eerste stijl. */
export const kiesThema = (keuze: string | null | undefined, aflevering?: {theme?: string; werkwijze?: number} | null): Themanaam => {
  const eigen = leesThema(aflevering?.theme ?? (aflevering && (aflevering.werkwijze ?? 1) < 3 ? 'default' : 'NOS'));
  const thema = keuze ? leesThema(keuze) : eigen;
  if (thema === 'default' && eigen !== 'default') throw new Error('De stijl default is gestopt en geldt alleen nog voor historische afleveringen die er al in gemaakt zijn. Laat --theme weg.');
  return thema;
};

/** Historische films in default houden hun bestandsnaam. NOS krijgt een eigen map en naam, zodat niets wordt overschreven. */
export const uitvoernaam = (naam: string, thema: Themanaam) => (thema === 'default' ? naam : `${naam}-${thema}`);
