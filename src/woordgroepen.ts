import type {Woord} from './aflevering.ts';

/**
 * Woorden die in de ondertitel bij elkaar horen. Een getal dat halverwege breekt, leest even als een ander getal:
 * "freed seven" en dan pas "hundred prisoners". Vanaf versie 9 van het format, Engels. Uitleg staat onder Ondertitel in docs/regie.md.
 */
const EEN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TIEN = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const GROOT = /^(million|billion|trillion)$/;
const kaal = (w: string) => w.toLowerCase().replace(/[.,:;?!“”"]+$/, '').replace(/^[“"]/, '');
/** De waarde van één telwoord onder de honderd, ook met een streepje. Anders niets. */
const klein = (w: string): number | undefined => {
  if (EEN.includes(w)) return EEN.indexOf(w);
  const [t, e] = w.split('-');
  const tien = t ? TIEN.indexOf(t) : -1;
  if (tien < 2) return undefined;
  return e === undefined ? tien * 10 : EEN.indexOf(e) > 0 && EEN.indexOf(e) < 10 ? tien * 10 + EEN.indexOf(e) : undefined;
};

/** Leest een reeks telwoorden vanaf `i`. Geeft het getal en hoeveel woorden erin zitten. */
const lees = (w: Woord[], i: number): {waarde: number; n: number} | undefined => {
  let [som, deel, n, gezien] = [0, 0, 0, false];
  for (; i + n < w.length; n++) {
    const k = kaal(w[i + n].woord);
    const c = klein(k);
    if (c !== undefined) {
      // Twee losse telwoorden achter elkaar zijn geen getal, zoals in "one two-day truce".
      if (gezien && deel % 100 && !(deel % 10 === 0 && c < 10)) break;
      deel += c; gezien = true;
    } else if (k === 'hundred' && gezien && deel < 100) deel *= 100;
    else if (k === 'thousand' && gezien) { som += deel * 1000; deel = 0; }
    else if (k === 'and' && /^(hundred|thousand)$/.test(kaal(w[i + n - 1]?.woord ?? '')) && n && w[i + n + 1] && klein(kaal(w[i + n + 1].woord)) !== undefined) continue;
    else break;
    // Een leesteken sluit het getal af.
    if (/[.,:;?!]$/.test(w[i + n].woord)) { n++; break; }
  }
  return gezien ? {waarde: som + deel, n} : undefined;
};

/** Zet uitgesproken getallen vanaf tien om in cijfers. Kleine losse getallen blijven een woord, behalve voor miljoen en procent. */
export const inCijfers = (w: Woord[]): Woord[] => {
  const uit: Woord[] = [];
  for (let i = 0; i < w.length; ) {
    const g = lees(w, i);
    const erna = g && w[i + g.n] ? kaal(w[i + g.n].woord) : '';
    if (!g || (g.waarde < 10 && !GROOT.test(erna) && !/^(percent|per)$/.test(erna)) || (g.waarde === 10 && g.n === 1)) {
      uit.push(w[i++]);
      continue;
    }
    const laatste = w[i + g.n - 1];
    uit.push({...w[i], woord: g.waarde.toLocaleString('en-US') + (laatste.woord.match(/[.,:;?!”"]+$/)?.[0] ?? ''), eind: laatste.eind});
    i += g.n;
  }
  return uit;
};

const GETAL = /^[“"]?[$€£]?\d[\d.,]*(%|st|nd|rd|th)?$|^(two|three|four|five|six|seven|eight|nine|ten|half)(-\w+)?$|^(hundred|thousand|million|billion|trillion)$/i;
const MAAND = /^(January|February|March|April|May|June|July|August|September|October|November|December)$/;
const ONTKENT = /^(no|not|never|without|nobody|cannot)$|n['’]t$/i;
const SCHAT = /^(about|around|nearly|almost|over|under|roughly|more|less|least|most|only|up)$/i;
const naam = (x: string) => /^[A-Z][\w’'-]*/.test(x);

/**
 * Hoe erg een breuk tussen `w[i - 1]` en `w[i]` is, van 0 tot 40. Na een leesteken mag het altijd.
 */
export const breukstraf = (w: Woord[], i: number): number => {
  const [a, b] = [w[i - 1]?.woord ?? '', w[i]?.woord ?? ''];
  if (!a || !b || /[.,:;?!]$/.test(a)) return 0;
  if (GETAL.test(a) || (MAAND.test(a) && /^\d/.test(b)) || (/^\d/.test(a) && MAAND.test(b))) return 40;
  if (ONTKENT.test(a)) return 30;
  if ((SCHAT.test(a) || (a === 'than' && i > 1)) && GETAL.test(b)) return 30;
  if (SCHAT.test(a) && b === 'than' && GETAL.test(w[i + 1]?.woord ?? '')) return 30;
  // Een naam van meer woorden, ook met "of" erin. Het eerste woord van een zin heeft altijd een hoofdletter en telt alleen mee als titel.
  if (naam(a) && naam(b) && (i > 1 || /^(President|Prime|King|Queen|Pope|Minister|New|North|South|East|West|United|Saudi)$/.test(a))) return 30;
  if ((a === 'of' && naam(b) && i > 1 && naam(w[i - 2].woord)) || (b === 'of' && naam(a) && w[i + 1] && naam(w[i + 1].woord))) return 30;
  if (/^(foreign|prime|defen[cs]e|interior|finance)$/i.test(a) && /^minist/i.test(b)) return 24;
  // "prisoners of war" is één begrip.
  if (b === 'of' && /^(prisoners?|state|cease|weapons)$/i.test(a)) return 24;
  return 0;
};
