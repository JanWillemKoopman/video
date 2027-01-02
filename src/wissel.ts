import {volgMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';
import {zoekMoment} from './aflevering.ts';
import {FPS} from './maten.ts';
import {DOOR, openingVan} from './opening.ts';
import {vraagregels} from './uitleg.ts';

/**
 * De vaste wissel tussen twee berichten, voor afleveringen met een intro. De stem maakt de zin af, het beeld blijft `rust`
 * seconden staan, dan vertrekt de camera en komt de kop met de nieuwe plek op. Pas na `vlucht` seconden begint de stem.
 * De tijd zelf zit in de stem, zie scripts/spraak.py. Hier staat alleen wanneer de kop te zien is.
 */
export type Kopkaart = {plek: string; kop: string; nummer: number; aantal: number; /** Iets vóór het vertrek van de camera, want een effect mag al voor zijn woord opkomen. Vanaf hier is de plek linksboven van de kop. */ begin: number; van: number; tot: number;
  /** Alleen in een explainer: de centrale vraag aan het begin, of het antwoord aan het eind. De andere koppen zijn die van een hoofdstuk. */ soort?: 'vraag' | 'antwoord'; regels?: {tekst: string; van: number}[]; /** Onderkant in pixels, voor de camera en de namen op de kaart. */ hoog?: number};
/** Wanneer de kop opkomt. Bij een wissel na zoveel frames, want dan is het oude beeld weg. Na de intro na dit deel van de vlucht, want dan is de serietitel achter de aarde. */
const NA_VERTREK = {intro: 0.47, wissel: 7};
/** Zoveel seconden blijft de kop nog staan nadat de stem is begonnen. */
export const KOP_NA = 1.1;
/** En nooit korter dan dit in beeld, ook niet na een korte vlucht. */
const KOP_MINSTENS = 2;

/** De directe opening: zoveel seconden staat de serietitel bovenin en zo lang vliegt de camera onder het nieuwsbeeld door. */
export const DIRECT = {titel: 2.1, vlucht: 2.2};

/** De vraag en het antwoord van een explainer, zie docs/explainer-regie.md. De hoogtes horen bij `Vraag` en `Antwoord` in src/themas/nos/Uitleg.tsx. */
const VRAAG = {boven: 250, regel: 142, na: 0.45, minstens: 2.4};
const ANTWOORD = {boven: 250, regel: 118};
const uitlegkaart = (a: Aflevering, t: Tijdlijn, deel: 'vraag' | 'antwoord'): Kopkaart => {
  const f = (sec: number) => Math.round(sec * FPS);
  const u = a.uitleg!;
  const basis = {plek: a.intro!.naam.replace(/\n/g, ' '), kop: u.vraag, nummer: deel === 'vraag' ? 0 : a.scenes.length + 1, aantal: a.scenes.length, soort: deel};
  if (deel === 'vraag') {
    const van = f(openingVan(a)!.kop);
    const regels = vraagregels(u).map((tekst) => ({tekst, van}));
    // De vraag blijft staan tot ze is uitgesproken, en lang genoeg om haar zonder geluid te lezen.
    return {...basis, begin: 0, van, tot: Math.max(f(t.scenes[0].zinnen[0].eind + VRAAG.na), van + f(VRAAG.minstens)), regels, hoog: VRAAG.boven + regels.length * VRAAG.regel};
  }
  const [s, k] = [t.scenes.at(-1)!, u.slotkaart!];
  const van = f(zoekMoment(s, k.bij));
  return {...basis, begin: van - 6, van, tot: k.tot ? f(zoekMoment(s, k.tot)) : f(volgMoment(a, t)), regels: k.regels.map((r) => ({tekst: r.tekst, van: Math.max(van, f(zoekMoment(s, r.bij)))})), hoog: ANTWOORD.boven + k.regels.length * ANTWOORD.regel};
};

export const kopkaarten = (a: Aflevering, t: Tijdlijn): Kopkaart[] => [...a.scenes.flatMap((s, i): Kopkaart[] => {
  if (!s.wissel) return [];
  const tijd = t.scenes[i];
  const f = (sec: number) => Math.round(sec * FPS);
  // In een explainer is de centrale vraag de kop van het eerste hoofdstuk.
  if (!i && a.uitleg) return [uitlegkaart(a, t, 'vraag')];
  // Opent de film meteen met nieuws, dan staat eerst de serietitel bovenin en neemt de kop daarna die plek over.
  const van = !i && a.intro?.opening ? f(openingVan(a)!.kop) : !i && a.intro?.direct ? f(DIRECT.titel) : f(tijd.begin) + (i ? NA_VERTREK.wissel : f(NA_VERTREK.intro * (tijd.zinnen[0].begin - tijd.begin)));
  return [{plek: s.wissel.plek, kop: s.wissel.kop, nummer: i + 1, aantal: a.scenes.length, begin: f(tijd.begin) - 15, van, tot: s.wissel.tot ? f(zoekMoment(tijd, s.wissel.tot)) : Math.max(f(tijd.zinnen[0].begin + KOP_NA), van + f(KOP_MINSTENS))}];
}), ...(a.uitleg?.slotkaart ? [uitlegkaart(a, t, 'antwoord')] : [])];

/** Tot welk frame de plek linksboven bezet is, gezien vanaf frame f. De strook van een geo-effect wacht daarop. */
export const bezetTot = (koppen: Pick<Kopkaart, 'begin' | 'tot'>[], openingTot: number, f: number): number => koppen.findLast((k) => f >= k.begin)?.tot ?? openingTot;

/** De delen van de film op de klok, voor het overzicht en het verslag. */
export type Deel = {soort: 'intro' | 'overgang' | 'bericht' | 'outro'; naam: string; van: number; tot: number};
export const filmdelen = (a: Aflevering, t: Tijdlijn): Deel[] => {
  const uit: Deel[] = [];
  if (a.intro) uit.push({soort: 'intro', naam: a.intro.naam.replace(/\n/g, ' '), van: 0, tot: t.scenes[0].begin});
  a.scenes.forEach((s, i) => {
    const tijd = t.scenes[i];
    const [eerste, slot] = [tijd.zinnen[0].begin, i === a.scenes.length - 1 && a.volg ? volgMoment(a, t) : tijd.eind];
    // Een hoofdstuk van een explainer begint zonder vlucht. Die adem hoort bij het hoofdstuk zelf.
    if (s.wissel && s.wissel.soort !== DOOR) uit.push({soort: 'overgang', naam: `naar ${s.wissel.plek}`, van: tijd.begin, tot: eerste});
    uit.push({soort: 'bericht', naam: s.wissel?.plek ?? s.id, van: s.wissel && s.wissel.soort !== DOOR ? eerste : tijd.begin, tot: slot});
  });
  if (a.volg) uit.push({soort: 'outro', naam: a.outro ? 'serietitel en volgknop' : 'volgscherm', van: volgMoment(a, t), tot: t.duur});
  return uit;
};
