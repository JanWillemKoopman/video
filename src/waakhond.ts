// Twee dingen die pas in een echte film opvielen en die geen fout zijn, maar wel een blik waard. scripts/overzicht.ts toont ze.

// Een zin die alleen klopt op de dag dat hij is ingesproken. Gaat de film later online, dan klopt hij niet meer.
const DAGWOORD = /\b(today|tonight|tomorrow|yesterday|this (?:morning|afternoon|evening)|vandaag|vanavond|vannacht|morgen|gisteren)\b/i;
export const dagwoorden = (zinnen: {tekst: string}[]) => zinnen.map((z) => z.tekst).filter((t) => DAGWOORD.test(t));

// Twee satellietbeelden na elkaar. Verdwijnt het ene op het woord waarop het andere verschijnt, dan flitst de gewone kaart ertussen.
type Geo = {soort: string; bij?: string; tot?: string};
export const satellietflits = (geo: Geo[]) => {
  const beelden = geo.filter((g) => g.soort === 'satelliet');
  return beelden.flatMap((g) => beelden.filter((x) => x !== g && g.tot && x.bij === g.tot).map(() => g.tot!));
};
