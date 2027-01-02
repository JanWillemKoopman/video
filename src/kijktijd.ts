import {zoekMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';
import type {Verdeling} from './beeldverdeling.ts';
import {formaatVan} from './format.ts';
import {FPS} from './maten.ts';
import {opKlok, type Beelden} from './visuals/kaartruimte.ts';
import {aardVan} from './visuals/composities.ts';
import {beeldenVan} from './visuals/soorten.ts';
import {filmdelen} from './wissel.ts';

/**
 * Waar kijkt en luistert de kijker naar, in tien soorten tijd. Ze mogen elkaar overlappen, dus tel ze nooit bij elkaar op. Alles is
 * gerekend over de nieuwstijd: van het begin van het eerste bericht tot de outro. De uitleg per soort staat in docs/meten.md.
 */
export const KIJKTIJD = {
  nieuwsbeeld: 'Bewegend nieuwsbeeld', foto: 'Stilstaand beeld', kaart: 'Kaart legt iets uit', grafiek: 'Grafiek of getal', uitspraak: 'Uitspraakkaart of citaat',
  plek: 'Kaart toont alleen waar, zonder iets erboven', samen: 'Nieuwsbeeld terwijl de kaart uitlegt', eigen: 'Betrokkene in eigen woorden', omgeving: 'Omgevingsgeluid uit een clip', stil: 'Zonder nieuwslezer',
} as const;
export type Kijksoort = keyof typeof KIJKTIJD;
export type Kijktijd = {nieuws: number; seconden: Record<Kijksoort, number>; /** De kaart legt uit, gesplitst naar wat erboven staat. Deze vier sluiten elkaar uit en zijn samen `kaart`. */ kaartMet: Record<'niets' | 'nieuwsbeeld' | 'uitspraak' | 'anders', number>};

export const meetKijktijd = (a: Aflevering, t: Tijdlijn, beelden: Beelden): Kijktijd => {
  const delen = filmdelen(a, t);
  const begin = Math.round((delen.find((d) => d.soort === 'intro')?.tot ?? 0) * FPS);
  const slot = Math.round((delen.find((d) => d.soort === 'outro')?.van ?? t.duur) * FPS);
  const tel = Object.fromEntries(Object.keys(KIJKTIJD).map((k) => [k, 0])) as Record<Kijksoort, number>;
  const met = {niets: 0, nieuwsbeeld: 0, uitspraak: 0, anders: 0};
  const rijen = a.scenes.flatMap((_, i) => opKlok(a, t, i, beelden));
  // Van elk frame: legt de kaart hier iets uit? Oude films hebben geen niveau, daar telt elke rol behalve context.
  const uitleg = new Set<number>();
  const klinkt: {van: number; tot: number}[] = [];
  a.scenes.forEach((s, i) => {
    const op = (m: string) => zoekMoment(t.scenes[i], m);
    s.regieplan.forEach((p, k) => {
      if (p.niveau ? p.niveau < 2 : p.kaartrol === 'context') return;
      const [v, w] = [k ? op(p.bij) : t.scenes[i].begin, s.regieplan[k + 1] ? op(s.regieplan[k + 1].bij) : t.scenes[i].eind];
      for (let f = Math.round(v * FPS); f < Math.round(w * FPS); f++) uitleg.add(f);
    });
    for (const r of opKlok(a, t, i, beelden)) if (r.v.soort === 'video') {
      const stukken = beeldenVan(r.v);
      stukken.forEach((b, k) => { if (b.bronGeluid) klinkt.push({van: k ? op(b.bij!) * FPS : r.van, tot: stukken[k + 1] ? op(stukken[k + 1].bij!) * FPS : r.tot}); });
    }
  });
  const zinnen = t.scenes.flatMap((s) => s.zinnen);
  for (let f = begin; f < slot; f++) {
    const nu = rijen.filter((r) => f >= r.van && f < r.tot).map((r) => r.v.soort);
    const is = {
      nieuwsbeeld: nu.includes('video'), foto: nu.some((x) => ['foto', 'portret', 'duo', 'object'].includes(x)), uitspraak: nu.some((x) => ['uitspraak', 'quote', 'post'].includes(x)),
      grafiek: nu.some((x) => aardVan(x) === 'grafiek' || x === 'kerncijfer'),
    };
    const zin = zinnen.find((z) => f / FPS >= z.begin && f / FPS < z.eind);
    const kaart = uitleg.has(f);
    for (const k of ['nieuwsbeeld', 'foto', 'uitspraak', 'grafiek'] as const) if (is[k]) tel[k]++;
    if (kaart) { tel.kaart++; met[!nu.length ? 'niets' : is.nieuwsbeeld ? 'nieuwsbeeld' : is.uitspraak ? 'uitspraak' : 'anders']++; }
    if (kaart && is.nieuwsbeeld) tel.samen++;
    if (!kaart && !nu.length) tel.plek++;
    if (zin?.origineel) tel.eigen++;
    else if (klinkt.some((k) => f >= k.van && f < k.tot)) tel.omgeving++;
    if (!zin || zin.origineel) tel.stil++;
  }
  const s = <K extends string>(r: Record<K, number>) => Object.fromEntries(Object.entries<number>(r).map(([k, n]) => [k, n / FPS])) as Record<K, number>;
  return {nieuws: (slot - begin) / FPS, seconden: s(tel), kaartMet: s(met)};
};

/**
 * De grenzen staan bij `beeld.keuze` in het format, in seconden. `zelfde` is hoelang bijna hetzelfde beeld mag staan voordat je er bewust
 * naar kijkt en voordat het extra aandacht vraagt. `mens` is hoelang een menselijk moment minstens duurt en `fragment` elk beeld erin.
 */
export type Beeldgrens = {zelfde: [number, number]; mens: number; fragment: number};

type Regel = {hoorbaar?: string};
/**
 * Vragen over de gekozen clips, voor een format met `beeld.keuze`. Nooit een blokkade. Twee bestanden kunnen voor de kijker hetzelfde
 * beeld zijn, en dat ziet geen script. Daarom zegt de montage zelf met `tafereel` wat er te zien is, en telt dit alleen de tijd.
 */
export const beeldkeuze = (a: Aflevering, t: Tijdlijn, m: Verdeling, lijst: Record<string, Regel | undefined> = {}): string[] => {
  const grens = (formaatVan(a.formaat)?.beeld as {keuze?: Beeldgrens} | undefined)?.keuze;
  if (!grens) return [];
  const [kijk, lang] = grens.zelfde;
  const uit: string[] = [];
  const nieuwslezer = t.scenes.flatMap((s) => s.zinnen).filter((z) => !z.origineel);
  const alle = a.scenes.flatMap((s) => s.visuals.flatMap((v) => (v.soort === 'video' ? [{...v, scene: s.id}, ...(v.knippen ?? []).map((k) => ({...k, mens: v.mens, scene: s.id}))] : [])));
  const zonder = alle.filter((c) => !c.tafereel).map((c) => c.beeld);
  if (zonder.length) uit.push(`Zet "tafereel" bij ${zonder.join(', ')}: wie of wat de kijker ziet, in een paar woorden. Dan is te tellen of hetzelfde beeld te lang staat.`);
  const rij = m.fragmenten.map((f) => ({...f, tafereel: alle.find((c) => c.beeld === f.beeld)?.tafereel})).sort((x, y) => x.van - y.van);
  for (let i = 0; i < rij.length;) {
    let j = i + 1;
    while (rij[i].tafereel && rij[j]?.tafereel === rij[i].tafereel && rij[j].van - rij[j - 1].tot < 1.5 * FPS) j++;
    const [van, tot] = [rij[i].van / FPS, rij[j - 1].tot / FPS];
    const mens = alle.some((c) => c.beeld === rij[i].beeld && c.mens);
    const woorden = t.scenes.flatMap((s) => s.zinnen).filter((z) => z.origineel && z.begin < tot && z.eind > van).reduce((n, z) => n + Math.min(z.eind, tot) - Math.max(z.begin, van), 0);
    const duur = tot - van;
    if (duur > kijk && !mens) {
      const wat = `${van.toFixed(1)} tot ${tot.toFixed(1)} s toont ${duur.toFixed(1)} s ${j - i > 1 ? `in ${j - i} fragmenten ` : ''}hetzelfde: ${rij[i].tafereel ?? rij[i].beeld}.`;
      if (duur - woorden > kijk || (duur > lang && duur - woorden > 2)) uit.push(`${wat} ${duur > lang ? 'Dat is lang.' : ''} Kan een ander gezichtspunt, de gebeurtenis zelf of de kaart een deel overnemen?`.replace('  ', ' '));
    }
    i = j;
  }
  const mensen = a.scenes.flatMap((s) => s.visuals.flatMap((v) => (v.soort === 'video' && v.mens ? [{v, s}] : [])));
  if (!mensen.length) uit.push('Geen clip is een menselijk moment (`mens`). Is er een thuiskomst, redding, ooggetuige of reactie die tijd verdient? Zo niet, schrijf dat in de redactie.');
  for (const {v, s} of mensen) {
    const i = a.scenes.indexOf(s);
    const van = zoekMoment(t.scenes[i], v.bij) - v.eerder;
    const tot = v.tot ? zoekMoment(t.scenes[i], v.tot) : t.scenes[i].eind;
    const praat = nieuwslezer.filter((z) => z.begin < tot && z.eind > van).reduce((n, z) => n + Math.min(z.eind, tot) - Math.max(z.begin, van), 0);
    if (tot - van < grens.mens) uit.push(`Het menselijke moment "${v.titel}" duurt ${(tot - van).toFixed(1)} s. Vanaf ${grens.mens} s kan de kijker begrijpen wat er gebeurt.`);
    if (tot - van - praat < 1.5) uit.push(`Bij het menselijke moment "${v.titel}" praat de nieuwslezer bijna steeds. Geef de zin ervoor een langere \`pauze\`, zodat het echte geluid te horen is.`);
    for (const f of m.fragmenten.filter((x) => x.van >= van * FPS - 8 && x.van < tot * FPS)) if ((f.tot - f.van) / FPS < grens.fragment) uit.push(`${f.beeld} staat in een menselijk moment maar ${((f.tot - f.van) / FPS).toFixed(1)} s. Laat hem langer staan of laat hem weg.`);
    for (const o of s.objecten) if ('bij' in o && o.bij) { const b = zoekMoment(t.scenes[i], o.bij); if (b > van && b < tot) uit.push(`Tijdens het menselijke moment "${v.titel}" komt er op de kaart iets bij (${o.soort}). Laat de kaart dan rustig.`); }
  }
  const stil = alle.filter((c) => lijst[c.beeld] && !lijst[c.beeld]!.hoorbaar).map((c) => c.beeld);
  if (stil.length) uit.push(`Van ${stil.join(', ')} is niet vastgelegd wat er te horen is. Zet met --hoorbaar wat het geluid is en waarom het wel of niet klinkt.`);
  return uit;
};
