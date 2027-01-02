import {BESTAAND} from './bestaand.ts';
import {ELDERS} from './elders.ts';
import {OBJECTEN} from './objecten.ts';
import type {Item} from './soorten.ts';

/** De hele catalogus. Node leest dit zonder browser en zonder three. */
export const CATALOGUS: Item[] = [...OBJECTEN, ...BESTAAND, ...ELDERS];
export type {Item, Status, Categorie, Format} from './soorten.ts';
export const vind = (id: string) => CATALOGUS.find((i) => i.id === id);

const STOP = new Set('maak een over het de van op in en is dat bij hoe met voor werkt werken explainer nieuwsitem nieuws uitleg geografische internationale internationaal belang opdracht make an about the of on and how with for works story news item explain international heeft naar uit door wat waarom a to import belangrijk stijgende wereld'.split(' '));
const plat = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const woorden = (s: string) => plat(s).split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !STOP.has(x));
/** Twee woorden horen bij elkaar als ze gelijk zijn of alleen in hun uitgang verschillen, zoals prijs en prijzen. */
const gelijk = (a: string, b: string) => { if (a === b) return 1; const n = Math.min(a.length, b.length); if (n < 4) return 0; let i = 0; while (i < n && a[i] === b[i]) i++; if (i >= Math.max(4, Math.max(a.length, b.length) - 3)) return 0.9; return 0; };
/** Een samenstelling telt half mee: `containeroverslag` raakt ook `container`. */
const deels = (vraag: string, sleutel: string) => (sleutel.length >= 4 && vraag.length > sleutel.length + 2 && (vraag.startsWith(sleutel) || (sleutel.length > 4 && vraag.endsWith(sleutel))) ? 0.5 : 0);
export type Treffer = {item: Item; score: number; op: string[]};
/** Zoekt op gewone taal, in het Nederlands of Engels. Geeft de beste onderdelen eerst en zegt op welke woorden ze gevonden zijn. */
export const zoek = (vraag: string, {format, type, ook = true}: {format?: 'news' | 'explainer'; type?: Item['type']; /** Ook onderdelen van andere branches. */ ook?: boolean} = {}): Treffer[] => {
  const v = woorden(vraag), zin = ` ${plat(vraag)} `;
  return CATALOGUS.filter((i) => (!format || i.formats.includes(format)) && (!type || i.type === type) && (ook || i.waar === 'hier')).map((item): Treffer => {
    const op = new Set<string>(); let score = 0;
    const velden: [string[], number][] = [[[item.id.replaceAll('-', ' '), item.naam, item.nl], 5], [[...item.nlWoorden, ...item.enWoorden], 3], [item.onderwerpen, 4], [[item.uitleg], 0.6]];
    for (const q of v) { let best = 0; for (const [lijst, kracht] of velden) for (const zinsdeel of lijst) for (const s of woorden(zinsdeel)) { const g = Math.max(gelijk(q, s), deels(q, s)) * kracht; if (g > best) best = g; } if (best) { score += best; op.add(q); } }
    for (const s of [...item.nlWoorden, ...item.enWoorden, ...item.onderwerpen]) if (s.includes(' ') && zin.includes(plat(s))) { score += 4; op.add(s); }
    // Wat in de bibliotheek een opvolger heeft, komt na die opvolger.
    return {item, op: [...op], score: score * (item.opvolger ? 0.7 : 1) * (item.type === 'object' || item.type === 'scene' ? 1 : 0.85) * (item.waar === 'hier' ? 1 : 0.8)};
  }).filter((t) => t.score >= 2.4).sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
};
