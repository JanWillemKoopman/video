import type {Tijdlijn, Woord} from './aflevering.ts';
import {formaatVan} from './format.ts';
import {breukstraf, inCijfers} from './woordgroepen.ts';

export type Ondertitel = {begin: number; eind: number; regels: Woord[][]; /** Een betrokkene zegt dit zelf. Alleen het eerste en laatste blok krijgen een aanhalingsteken. */ zelf?: {taal?: string; eerste: boolean; laatste: boolean}};
const PER_REGEL = 27;
type Knip = {perRegel: number; regels: 1 | 2; zwak: RegExp; /** Houdt getallen, namen en ontkenningen bij elkaar en schrijft getallen in cijfers. */ groepen?: boolean};
const ZWAK = /^(de|het|een|in|van|op|en|of|te|bij|om|door|voor|met|dat|die|naar|aan|per|dan|zoals|is|zijn)$/i;
const ENGELS = /^(the|a|an|in|on|of|and|or|at|by|to|for|with|that|as|from|its|their|his|her|is|are|was|were|has|have|than|but|over|into|one|more|this|these|those)$/i;
const GEWOON: Knip = {perRegel: PER_REGEL, regels: 2, zwak: ZWAK};
/** Eén rustige regel, voor Engelse en Nederlandse tekst. */
export const ENKEL: Knip = {perRegel: PER_REGEL, regels: 1, zwak: new RegExp(`${ZWAK.source}|${ENGELS.source}`, 'i')};
/** Hoort bij het format: vanaf versie 9 bewaakt de ondertitel woorden die bij elkaar horen. */
export const knipVoor = (formaat: number | undefined, taal: string, regels: 1 | 2): Knip => ({...(regels === 1 ? ENKEL : GEWOON), groepen: !!formaatVan(formaat)?.woordgroepen && taal === 'en'});
const lengte = (w: Woord[]) => w.map((x) => x.woord).join(' ').length;

/** Beste verdeling over hooguit twee regels, of null als het niet past. */
const inRegels = (woorden: Woord[], {perRegel, regels, zwak, groepen}: Knip): Woord[][] | null => {
  if (lengte(woorden) <= perRegel) return [woorden];
  if (regels === 1) return null;
  let beste: Woord[][] | null = null;
  let score = Infinity;
  for (let i = 1; i < woorden.length; i++) {
    const a = woorden.slice(0, i);
    const b = woorden.slice(i);
    const langste = Math.max(lengte(a), lengte(b));
    // Houd een getal bij wat erop volgt en laat een regel niet op een lidwoord eindigen.
    const straf = /\d$/.test(a[i - 1].woord) || zwak.test(a[i - 1].woord) ? 6 : 0;
    const groep = groepen ? breukstraf(woorden, i) : 0;
    if (langste <= perRegel && langste + straf + groep < score) {
      score = langste + straf + groep;
      beste = [a, b];
    }
  }
  return beste;
};

/** Knipt elke zin in blokken van maximaal twee regels, het liefst bij een leesteken. */
export const maakOndertitels = (tijdlijn: Tijdlijn, knip: Knip = GEWOON): Ondertitel[] => {
  const uit: Ondertitel[] = [];
  for (const zin of tijdlijn.scenes.flatMap((s) => s.zinnen)) {
    const w = knip.groepen ? inCijfers(zin.woorden) : zin.woorden;
    const n = w.length;
    // Kortste pad over alle knippunten, met straf voor lelijke breuken en losse restjes.
    const kosten = Array<number>(n + 1).fill(Infinity);
    const vorige = Array<number>(n + 1).fill(0);
    kosten[0] = 0;
    for (let tot = 1; tot <= n; tot++) {
      for (let van = 0; van < tot; van++) {
        const blok = w.slice(van, tot);
        if (kosten[van] === Infinity || !inRegels(blok, knip)) continue;
        const los = tot < n && !/[,.:;?!]$/.test(w[tot - 1].woord) ? 14 : 0;
        const zwak = tot < n && knip.zwak.test(w[tot - 1].woord) ? 25 : 0;
        // Een nieuw zinsdeel hoort niet halverwege een blok te beginnen en dan af te breken.
        const half = los && blok.slice(0, -1).some((x) => /[,;:]$/.test(x.woord)) ? 20 : 0;
        const groep = knip.groepen && tot < n ? breukstraf(w, tot) : 0;
        // Een blok dat korter dan 0,7 seconde staat, is een flits die niemand leest.
        const flits = knip.groepen && (tot < n ? w[tot].begin : zin.eind) - w[van].begin < 0.7 ? 30 : 0;
        const k = kosten[van] + 10 + los + zwak + half + groep + flits + (lengte(blok) < 14 ? 12 : 0);
        if (k < kosten[tot]) {
          kosten[tot] = k;
          vorige[tot] = van;
        }
      }
    }
    if (kosten[n] === Infinity) throw new Error(`Een woord is te lang voor de ondertitel: "${zin.tekst}"`);
    const knippen: number[] = [];
    for (let i = n; i > 0; i = vorige[i]) knippen.unshift(i);
    let van = 0;
    for (const tot of knippen) {
      const blok = w.slice(van, tot);
      uit.push({
        begin: blok[0].begin,
        eind: tot < n ? w[tot].begin : zin.eind + 0.25,
        regels: inRegels(blok, knip)!,
        ...(zin.origineel ? {zelf: {taal: zin.origineel.taal, eerste: van === 0, laatste: tot === n}} : {}),
      });
      van = tot;
    }
  }
  // Nooit twee ondertitels tegelijk.
  uit.forEach((o, i) => {
    if (uit[i + 1]) o.eind = Math.min(o.eind, uit[i + 1].begin);
  });
  return uit;
};
