import maten from './lettermaten.json' with {type: 'json'};

/**
 * De echte breedte van een tekst in Inter, ook zonder browser. De camera, de plaatsing van namen en de controle rekenen hierdoor
 * met dezelfde maat als het scherm. De tabel komt uit scripts/lettermaten.ts.
 */
type Dikte = {/** Breedte per letter, in duizendsten van de lettergrootte. */ b: Record<string, number>; /** Correctie voor twee letters naast elkaar. */ k: Record<string, number>; /** Breedte van een cijfer in een kolom. */ t: number};
const tabel = maten as unknown as Record<string, Dikte>;
export const tekstbreed = (tekst: string, maat: number, dikte: number, spatie = 0, kolom = false): number => {
  const d = tabel[dikte];
  if (!d) throw new Error(`Voor dikte ${dikte} zijn geen lettermaten gemeten. Voeg hem toe in scripts/lettermaten.ts.`);
  const letters = [...tekst];
  let som = 0;
  letters.forEach((c, i) => {
    const cijfer = kolom && c >= '0' && c <= '9';
    // Een letter die niet in de tabel staat, telt als een brede letter. Dan is de ruimte hooguit iets te groot.
    som += cijfer ? d.t : d.b[c] ?? 1000;
    if (i && !cijfer) som += d.k[letters[i - 1] + c] ?? 0;
  });
  return (som / 1000 + spatie * letters.length) * maat;
};
