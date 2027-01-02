import type {Tijdlijn} from '../aflevering.ts';
import type {Citaat, Clip, Montage} from './plan.ts';

/**
 * Een film van The World Explained staat op de stem. Elk moment hangt aan een gesproken woord, niet aan een seconde. Verandert de
 * tekst of de stem, dan schuiven beeld, camera en geluid vanzelf mee. `scripts/ateliertijden.ts` rekent alles om naar seconden.
 *
 *   "olie"            het begin van de zin of het citaat met die naam
 *   "olie$"           het einde ervan
 *   "olie:reserves"   het begin van dat woord, "olie:the#2" de tweede keer dat het klinkt
 *   "@duik"           een ander moment uit `momenten`
 *   Achter alles mag een verschuiving in seconden, zoals "olie:reserves-0.2". Een gewoon getal is een vaste seconde.
 */
export type Anker = string | number;
type Los<T> = {[K in keyof T]: K extends 'op' | 'tot' ? Anker : T[K]};
export type Film = {
  naam: string; /** Het format ligt vast vanaf het begin, zie docs/formatkeuze.md. */ productie: {format: 'explainer'; waarom: string; opdracht?: string}; vraag: string; /** Het antwoord in een of twee zinnen, geschreven vóór het script. */ antwoord: string; /** Alleen wat de gebruiker zelf extra vroeg of meegaf. */ invalshoek?: string; aangeleverd?: string[]; aard?: 'gebeurtenis' | 'ontwikkeling' | 'proces'; /** De gewenste lengte in seconden. */ lengte?: number; /** Een technische proef zonder echte bronnen. Die kan nooit gepubliceerd worden. */ proef?: boolean; stem: {bestand: string};
  /** Wat er na elkaar klinkt. `na` is de stilte ervoor in seconden. */
  verloop: ({zin: number; id: string; na?: number} | {citaat: string; na?: number})[];
  citaten: Record<string, Omit<Citaat, 'op'>>;
  momenten: Record<string, Anker>;
  nadruk: string[];
  beelden: (Los<Omit<Clip, 'op' | 'tot'>> & {op: Anker; tot: Anker; /** Laat beeld en geluid van een citaat gelijk lopen: `van` volgt dan uit dat citaat. */ bijCitaat?: string})[];
  orbit?: Anker; orbitUit?: Anker;
  effecten: {soort: string; op: Anker; tot?: Anker; db: number; [k: string]: unknown}[];
  hoofdstukken: {id: string; naam: string; op: Anker; budget: number; begrijpt: string}[];
  einde: Anker;
  /** Alles wat de kijker nieuw ziet, met de hand benoemd. Dit is het storyboard en de basis voor de tempometing. Een bewegend detail telt niet. */
  onthullingen?: {op: Anker; wat: string; groot?: boolean; soort: 'nieuwsbeeld' | 'kaart' | '3d' | 'grafiek'}[];
  /** Bewuste rust, met de reden. */ rust?: {op: Anker; tot: Anker; waarom: string}[];
};
const kaal = (w: string) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

export const reken = (f: Film, opname: Tijdlijn): Montage => {
  const bron = opname.scenes[0].zinnen; const stuk = new Map<string, {begin: number; eind: number; woorden: {woord: string; begin: number}[]}>();
  const rond = (x: number) => Math.round(x * 1000) / 1000;
  const zinnen: {nr: number; op: number}[] = [], citaten: Citaat[] = []; let nu = 0;
  for (const v of f.verloop) {
    const op = rond(nu + (v.na ?? 0.15)); const id = 'zin' in v ? v.id : v.citaat; if (stuk.has(id)) throw new Error(`De naam ${id} komt twee keer voor.`);
    if ('zin' in v) { const z = bron[v.zin]; if (!z) throw new Error(`Zin ${v.zin} staat niet in de opname.`); zinnen.push({nr: v.zin, op}); stuk.set(id, {begin: op, eind: op + z.eind - z.begin, woorden: z.woorden.map((w) => ({woord: w.woord, begin: w.begin - z.begin + op}))}); }
    else { const c = f.citaten[id]; if (!c) throw new Error(`Citaat ${id} ontbreekt.`); citaten.push({...c, op}); stuk.set(id, {begin: op, eind: op + c.duur, woorden: c.tekst.split(' ').map((woord, i) => ({woord, begin: op + c.woorden[i]}))}); }
    nu = stuk.get(id)!.eind;
  }
  const momenten = new Map<string, number>();
  const tijd = (a: Anker, diep = 0): number => {
    if (typeof a === 'number') return a; if (diep > 20) throw new Error(`Het anker ${a} verwijst naar zichzelf.`);
    const m = /^(.*?)([+-]\d+(?:\.\d+)?)?$/.exec(a)!; const [kern, bij] = [m[1], Number(m[2] ?? 0)];
    if (kern.startsWith('@')) { const n = kern.slice(1); if (!momenten.has(n)) { if (!(n in f.momenten)) throw new Error(`Moment ${n} bestaat niet.`); momenten.set(n, tijd(f.momenten[n], diep + 1)); } return rond(momenten.get(n)! + bij); }
    const [, id, woord, keer, slot] = /^([^:$#]+)(?::([^#$]+)(?:#(\d+))?)?(\$)?$/.exec(kern) ?? []; const s = stuk.get(id); if (!s) throw new Error(`Het anker ${a} kent geen zin of citaat ${id}.`);
    if (!woord) return rond((slot ? s.eind : s.begin) + bij);
    const w = s.woorden.filter((x) => kaal(x.woord) === kaal(woord))[Number(keer ?? 1) - 1]; if (!w) throw new Error(`Het woord ${woord} staat niet in ${id}.`); return rond(w.begin + bij);
  };
  const op = <T extends {op: Anker; tot?: Anker}>(x: T) => ({...x, op: tijd(x.op), ...(x.tot === undefined ? {} : {tot: tijd(x.tot)})});
  return {
    naam: f.naam, productie: f.productie, vraag: f.vraag, antwoord: f.antwoord, aard: f.aard, lengte: f.lengte, ...(f.proef ? {proef: true} : {}), duur: Math.round(tijd(f.einde) * 30) / 30, stem: {bestand: f.stem.bestand, zinnen}, citaten, nadruk: [], accenten: f.nadruk.map((a) => tijd(a)),
    momenten: Object.fromEntries(Object.keys(f.momenten).map((k) => [k, tijd(`@${k}`)])), hoofdstukken: f.hoofdstukken.map(op) as Montage['hoofdstukken'],
    // Een clip begint en eindigt op een heel beeld, zodat twee clips altijd precies op elkaar aansluiten.
    beelden: f.beelden.map((b) => { const {bijCitaat, ...c} = op(b); const o = Math.round(c.op * 30) / 30; const q = bijCitaat ? citaten.find((x) => x.op === stuk.get(bijCitaat)?.begin) : undefined; if (bijCitaat && !q) throw new Error(`Clip ${b.id} noemt een onbekend citaat ${bijCitaat}.`); const van = q ? rond(q.van! - (q.op - o)) : c.van; if (van < 0) throw new Error(`Clip ${b.id} begint ${-van} s voor het begin van het bestand.`); return {...c, van, op: o, tot: Math.round(c.tot! * 30) / 30}; }) as Clip[],
    orbit: f.orbit === undefined ? undefined : tijd(f.orbit), orbitUit: f.orbitUit === undefined ? undefined : tijd(f.orbitUit), effecten: f.effecten.map(op) as Montage['effecten'],
    onthullingen: f.onthullingen?.map(op) as Montage['onthullingen'], rust: f.rust?.map(op) as Montage['rust'],
  };
};
