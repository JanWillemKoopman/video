import {volgMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';
import {zoekMoment} from './aflevering.ts';
import {FPS} from './maten.ts';
import {openingVan} from './opening.ts';

/**
 * De vaste wissel tussen twee berichten, voor afleveringen met een intro. De stem maakt de zin af, het beeld blijft `rust`
 * seconden staan, dan vertrekt de camera en komt de kop met de nieuwe plek op. Pas na `vlucht` seconden begint de stem.
 * De tijd zelf zit in de stem, zie scripts/spraak.py. Hier staat alleen wanneer de kop te zien is.
 */
export type Kopkaart = {plek: string; kop: string; nummer: number; aantal: number; /** Iets vóór het vertrek van de camera, want een effect mag al voor zijn woord opkomen. Vanaf hier is de plek linksboven van de kop. */ begin: number; van: number; tot: number};
/** Wanneer de kop opkomt. Bij een wissel na zoveel frames, want dan is het oude beeld weg. Na de intro na dit deel van de vlucht, want dan is de serietitel achter de aarde. */
const NA_VERTREK = {intro: 0.47, wissel: 7};
/** Zoveel seconden blijft de kop nog staan nadat de stem is begonnen. */
export const KOP_NA = 1.1;
/** En nooit korter dan dit in beeld, ook niet na een korte vlucht. */
const KOP_MINSTENS = 2;

/** De directe opening: zoveel seconden staat de serietitel bovenin en zo lang vliegt de camera onder het nieuwsbeeld door. */
export const DIRECT = {titel: 2.1, vlucht: 2.2};

export const kopkaarten = (a: Aflevering, t: Tijdlijn): Kopkaart[] => a.scenes.flatMap((s, i) => {
  if (!s.wissel) return [];
  const tijd = t.scenes[i];
  const f = (sec: number) => Math.round(sec * FPS);
  // Opent de film meteen met nieuws, dan staat eerst de serietitel bovenin en neemt de kop daarna die plek over.
  const van = !i && a.intro?.opening ? f(openingVan(a)!.kop) : !i && a.intro?.direct ? f(DIRECT.titel) : f(tijd.begin) + (i ? NA_VERTREK.wissel : f(NA_VERTREK.intro * (tijd.zinnen[0].begin - tijd.begin)));
  return [{plek: s.wissel.plek, kop: s.wissel.kop, nummer: i + 1, aantal: a.scenes.length, begin: f(tijd.begin) - 15, van, tot: s.wissel.tot ? f(zoekMoment(tijd, s.wissel.tot)) : Math.max(f(tijd.zinnen[0].begin + KOP_NA), van + f(KOP_MINSTENS))}];
});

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
    if (s.wissel) uit.push({soort: 'overgang', naam: `naar ${s.wissel.plek}`, van: tijd.begin, tot: eerste});
    uit.push({soort: 'bericht', naam: s.wissel?.plek ?? s.id, van: s.wissel ? eerste : tijd.begin, tot: slot});
  });
  if (a.volg) uit.push({soort: 'outro', naam: a.outro ? 'serietitel en volgknop' : 'volgscherm', van: volgMoment(a, t), tot: t.duur});
  return uit;
};
