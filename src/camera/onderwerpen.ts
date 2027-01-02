import {volgMoment, zoekMoment, type Aflevering, type Tijdlijn} from '../aflevering.ts';
import {geoOpKlok} from '../geo/klok.ts';
import {alleKanten, labelmaat} from '../geo/labels.ts';
import {LUCHT} from '../geo/plaatsing.ts';
import {landcode, landVorm, maakKlaar, vlakVan, type Bestanden, type GeoGetimed} from '../geo/plan.ts';
import {afstand, cirkel, maakLijn, middenVan, opLijn, oppervlakte, tussen, vulpunten, type Plek} from '../geo/rekenen.ts';
import {codeVan, landVan, type Atlas} from '../kaart/atlas.ts';
import {AARDSTRAAL, bol, bolHoog, type V3} from '../kaart/projectie.ts';
import {tussenpunt} from '../kaart/verhaal.ts';
import {FPS} from '../maten.ts';
import {tekstbreed} from '../tekstmaat.ts';
import {beeldenVan} from '../visuals/soorten.ts';
import {GRENS, type Onderwerpnaam, type Prioriteit} from './soorten.ts';

/**
 * Wat er op de kaart te zien moet zijn, met zijn vorm, zijn tijd en zijn belang. Alles komt uit het afleveringsbestand, dus
 * een marker of route hoeft nergens een tweede keer te worden opgeschreven.
 */
export type Soort = 'punt' | 'land' | 'vlak' | 'lijn' | 'foto' | 'bol';
export type Onderwerp = {
  naam: string; soort: Soort; /** Omtrek of lijn waar de uitsnede omheen past. */ rand: V3[]; /** Punten die samen de vorm vullen, om te meten hoeveel er te zien is. */ vul: V3[];
  midden: Plek; prio: Prioriteit; /** Frames waarin dit telt. */ van: number; tot: number;
  /** Ruimte voor de naam of het voorwerp zelf, in pixels rond het midden: links, boven, rechts, onder. */ om?: [number, number, number, number];
  /** Dit punt heeft een echte maat, bijvoorbeeld een kring. */ maat?: boolean;
  /** [west, zuid, oost, noord] van een satellietbeeld waar het beeld binnen moet blijven. */ vak?: [number, number, number, number];
  /** Frames waarop een satellietbeeld door het volgende wordt vervangen. */ wissels?: number[];
  /** Hoort bij iets dat beweegt. */ voorwerp?: boolean; /** Een weg met een begin en een eind. */ route?: boolean; /** Een stad of dorp, geen los gebouw. */ stad?: boolean;
  /** Een land dat te klein is om als vorm te tellen. */ dwerg?: boolean;
  /** De naam in beeld: breedte, hoogte, en waar hij hoort. Zonder `vast` kiest hij zelf een kant van zijn plek. */ naamvak?: {b: number; h: number; vast?: V3; dy?: number; land?: boolean; /** Vanaf versie 2: de kanten waar de film uit kiest, met de echte maat van de tekst. */ kanten?: [number, number][]};
  /** Vanaf dit frame neemt een foto of clip het verhaal over en is dit vlak achtergrond. */ zakt?: number;
  /** Deel dat binnen het satellietbeeld hooguit te zien is. Water dat buiten het beeld doorloopt, past er nooit helemaal in. */ haalbaar?: number;
};

const inBol = (p: Plek[]) => p.map((q) => bol(...q));
/** Elke zoveelste, zodat een kustlijn van duizenden punten niet elke keer helemaal wordt nagerekend. */
const dun = <T>(rij: T[], n: number) => (rij.length <= n ? rij : Array.from({length: n}, (_, i) => rij[Math.floor((i * rij.length) / n)]));

/** Vakken per werelddeel: de landen waarvan het midden erin ligt, vormen samen de omtrek. */
const WERELDDELEN: Record<string, {vak: [number, number, number, number]; niet?: string[]; ook?: string[]}> = {
  europe: {vak: [-25, 34.5, 41, 72], niet: ['RUS', 'TUR', 'CYP', 'SYR', 'TUN', 'DZA', 'IRQ']},
  africa: {vak: [-26, -36, 52, 33], niet: ['SAU', 'YEM', 'ISR', 'JOR', 'IRQ', 'KWT', 'PSX', 'SYR', 'LBN', 'ESP', 'PRT', 'BHR', 'QAT', 'IRN'], ook: ['DZA', 'TUN', 'MAR']},
  asia: {vak: [26, -11, 146, 56], niet: ['EGY', 'SDN', 'ETH', 'KEN', 'SOM', 'SOL', 'UKR', 'ERI', 'DJI', 'UGA', 'TZA', 'PNG', 'MDA', 'ROU', 'BGR', 'GRC', 'SSD', 'RWA', 'BDI', 'SYC', 'MDV', 'BLR', 'RUS']},
  northamerica: {vak: [-170, 7, -52, 84], niet: ['GRL', 'COL', 'VEN', 'GUY', 'SUR']},
  southamerica: {vak: [-93, -56, -34, 13], niet: ['PAN', 'CRI', 'NIC', 'TTO', 'GRD', 'ABW', 'CUW']},
  oceania: {vak: [110, -48, 180, 0], niet: ['IDN', 'TLS']},
  middleeast: {vak: [25, 12, 64, 42], niet: ['ETH', 'ERI', 'DJI', 'SDN', 'GRC', 'BGR', 'TKM', 'ARM', 'AZE', 'GEO', 'AFG']},
};
const kaal = (s: string) => s.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase();
const ANDERS: Record<string, string> = {europa: 'europe', afrika: 'africa', azie: 'asia', noordamerika: 'northamerica', zuidamerika: 'southamerica', oceanie: 'oceania', middenoosten: 'middleeast'};
const werelddeelVan = (naam: string) => { const k = ANDERS[kaal(naam)] ?? kaal(naam); return WERELDDELEN[k] && k; };

const hoofddelen = new WeakMap<Atlas, Map<string, Plek[][]>>();
/**
 * Het deel van een land dat de kijker als dat land herkent: het grootste stuk en alles wat er dichtbij ligt of zelf ook groot
 * is. Zo telt Alaska niet mee bij de Verenigde Staten en Frans-Guyana niet bij Frankrijk, maar Sicilië wel bij Italië.
 */
export const hoofddeel = (atlas: Atlas, code: string): Plek[][] => {
  const al = hoofddelen.get(atlas) ?? new Map<string, Plek[][]>();
  hoofddelen.set(atlas, al);
  if (al.has(code)) return al.get(code)!;
  const ringen = landVorm(atlas, code)!.ringen.filter((r) => r.length > 2).map((r) => ({r, vlak: oppervlakte([r]), p: dun(r, 24)})).sort((a, b) => b.vlak - a.vlak).slice(0, 40);
  const [groot, ...rest] = ringen;
  const breed = Math.max(...groot.p.map((q) => afstand(groot.p[0], q)));
  const uit = [groot];
  // Wat erbij hoort, kan zelf weer iets dichterbij brengen, zoals in een eilandenrij.
  for (let ronde = 0; ronde < 3; ronde++) for (const x of rest) {
    if (uit.includes(x) || x.vlak < groot.vlak * 0.004) continue;
    // Een flink eiland mag verder weg liggen: Kreta hoort bij Griekenland en Sardinië bij Italië, maar Alaska en Spitsbergen zijn een ander beeld.
    const ver = x.vlak > groot.vlak * 0.015 ? Math.max(breed * 0.12, Math.min(300, breed * 0.4)) : breed * 0.12;
    if (x.vlak > groot.vlak * 0.25 || uit.some((u) => u.p.some((a) => x.p.some((b) => afstand(a, b) < ver)))) uit.push(x);
  }
  al.set(code, uit.map((x) => x.r));
  return al.get(code)!;
};

/** Met de echte lettermaten en de ruimte die er tussen twee labels hoort. Dan rekent de camera met hetzelfde als de film. */
const echtNaamvak = (tekst: string, onder: string, land: boolean): Onderwerp['naamvak'] => {
  const b = Math.max(tekstbreed(tekst, land ? 38 : 34, 750, -0.022) + (land ? 102 : 26), onder ? tekstbreed(onder, 28, 500) + 26 : 0) + LUCHT;
  const h = (land ? 62 : 48) + (onder ? 41 : 0) + LUCHT;
  return {b, h, land, kanten: alleKanten(land ? 'land' : 'stad', b, h).filter((k) => !k.lijn).map((k) => k.d)};
};
const getalvak = (tekst: string, vast: V3, precies: boolean): Onderwerp['naamvak'] => {
  if (!precies) return {b: tekst.length * 20 + 26, h: 52, dy: -46, vast};
  const [b, h] = labelmaat({tekst}).map((v) => v + LUCHT);
  return {b, h, vast, dy: -46, kanten: [[0, -46], ...alleKanten('getal', b, h).filter((k) => !k.lijn).map((k) => k.d)]};
};
const naamvak = (tekst: string, onder = '', land = false, precies = false): Onderwerp['naamvak'] => precies ? echtNaamvak(tekst, onder, land) : ({b: Math.max(tekst.length * (land ? 21 : 19) + (land ? 62 : 0), onder.length * 15) + 26, h: (land ? 62 : 48) + (onder ? 34 : 0), land});
type Vorm = Pick<Onderwerp, 'naam' | 'soort' | 'rand' | 'vul' | 'midden'> & Partial<Onderwerp>;
const uitRingen = (naam: string, soort: Soort, ringen: Plek[][], midden = middenVan(ringen)): Vorm => {
  const som = ringen.reduce((n, r) => n + r.length, 0);
  return {naam, soort, rand: inBol(ringen.flatMap((r) => dun(r, Math.max(6, Math.round((90 * r.length) / som))))), vul: inBol(dun(vulpunten(ringen, 9), 48)), midden};
};
const punt = (naam: string, p: Plek, extra: Partial<Onderwerp> = {}): Vorm => ({naam, soort: 'punt', rand: [bol(...p)], vul: [bol(...p)], midden: p, ...extra});
const rondje = (naam: string, p: Plek, km: number, extra: Partial<Onderwerp> = {}): Vorm => ({naam, soort: 'punt', rand: inBol(cirkel(p, km, 16)), vul: inBol([p, ...cirkel(p, km * 0.6, 6)]), midden: p, maat: true, ...extra});
const lijn = (naam: string, p: Plek[], extra: Partial<Onderwerp> = {}): Vorm => {
  const l = maakLijn(p);
  const q = Array.from({length: 25}, (_, i) => opLijn(l, (l.lengte * i) / 24));
  return {naam, soort: 'lijn', rand: inBol(q), vul: inBol(q), midden: opLijn(l, l.lengte / 2), ...extra};
};
/** Halve doorsnede in kilometers, gemeten vanaf het midden van de omtrek. */
const straal = (rand: V3[]) => {
  const som = rand.reduce<V3>((n, p) => [n[0] + p[0], n[1] + p[1], n[2] + p[2]], [0, 0, 0]);
  const lang = Math.hypot(...som) || 1;
  return Math.max(...rand.map((p) => Math.acos(Math.min(1, (p[0] * som[0] + p[1] * som[1] + p[2] * som[2]) / lang)))) * AARDSTRAAL;
};
const landOnderwerp = (atlas: Atlas, code: string, naam = atlas.landen[code]?.en ?? code): Vorm => {
  const o = uitRingen(naam, 'land', hoofddeel(atlas, code), atlas.landen[code]?.plek);
  return straal(o.rand) < GRENS.eiland ? punt(naam, o.midden, {om: naamruimte(naam, '', true), dwerg: true}) : o;
};
const isStad = (atlas: Atlas, naam: string, p: Plek) => atlas.plaatsen.some((q) => (kaal(q.en) === kaal(naam) || kaal(q.nl) === kaal(naam)) && afstand(q.plek, p) < 40);
/** Ruimte voor een naam bij een stip of op een land, geschat uit het aantal letters. De naam kiest zelf een kant, dus dit is ruim. */
const naamruimte = (tekst: string, onder: string | undefined = '', groot = false): Onderwerp['om'] => {
  const b = Math.max(tekst.length * (groot ? 21 : 19), onder.length * 15) + 26;
  return [b / 2, onder ? 96 : 62, b / 2, onder ? 60 : 30];
};

/** Zoekt een naam op. Dezelfde naam levert altijd hetzelfde op, en een onbekende naam stopt alles. */
export const zoekOnderwerp = (n: Onderwerpnaam, s: Aflevering['scenes'][number], atlas: Atlas, geo: Bestanden): Vorm => {
  if (typeof n !== 'string') {
    if ('land' in n && !('stad' in n)) {
      const code = landcode(atlas, n.land);
      if (!code || !atlas.fijn.vlak[code]) throw new Error(`Onbekend land "${n.land}" in de camera.`);
      return landOnderwerp(atlas, code);
    }
    if ('werelddeel' in n) {
      const k = werelddeelVan(n.werelddeel);
      if (!k) throw new Error(`Onbekend werelddeel "${n.werelddeel}". Kies uit ${Object.keys(WERELDDELEN).join(', ')}.`);
      const {vak: [w, z, o, h], niet = [], ook = []} = WERELDDELEN[k];
      const ringen = Object.keys(atlas.grof.vlak).filter((c) => { const p = atlas.landen[c]?.plek; return p && (ook.includes(c) || (!niet.includes(c) && p[0] > w && p[0] < o && p[1] > z && p[1] < h)); }).flatMap((c) => hoofddeel(atlas, c).slice(0, 3));
      return {...uitRingen(n.werelddeel, 'vlak', ringen, [(w + o) / 2, (z + h) / 2]), soort: 'land'};
    }
    if ('stad' in n) {
      const rij = atlas.plaatsen.filter((p) => (kaal(p.en) === kaal(n.stad) || kaal(p.nl) === kaal(n.stad)) && (!n.land || p.land === landcode(atlas, n.land)));
      // Ze staan van groot naar klein, maar een veelvoorkomende naam is een keuze van de redactie en geen gok.
      if (!rij.length) throw new Error(`Stad "${n.stad}" staat niet in de atlas. Geef {plaats, naam} op.`);
      if (rij.length > 1 && !n.land && !rij[0].hoofdstad && rij[1].vanaf - rij[0].vanaf < 2) throw new Error(`Er zijn ${rij.length} steden met de naam "${n.stad}", in ${[...new Set(rij.map((r) => r.land))].join(', ')}. Zet het land erbij.`);
      return punt(rij[0].en, rij[0].plek, {om: naamruimte(rij[0].en), stad: true});
    }
    if ('data' in n) {
      const b = geo[n.data];
      if (!b) throw new Error(`Geobestand "${n.data}" in de camera hoort niet bij dit bericht.`);
      if (b.soort === 'luchtfoto') { const [w, z, o, h] = b.vak; return {...punt(n.data, [(w + o) / 2, (z + h) / 2]), soort: 'foto', vak: b.vak}; }
      if (b.soort === 'route') return lijn(n.naam ?? n.data, b.punten as Plek[], {route: true});
      const v = vlakVan({data: n.data, naam: n.naam}, atlas, geo);
      return v.open ? lijn(n.naam ?? n.data, v.ringen[0]) : uitRingen(n.naam ?? n.data, 'vlak', v.ringen);
    }
    return n.km ? rondje(n.naam, n.plaats, n.km) : punt(n.naam, n.plaats, {om: naamruimte(n.naam)});
  }
  const m = s.markeringen.find((x) => x.naam === n);
  if (m && (m.klein || !codeVan(atlas, n))) return punt(n, m.plaats, {om: naamruimte(n, m.onderregel, !m.klein), stad: isStad(atlas, n, m.plaats)});
  const code = landcode(atlas, n);
  if (code && atlas.fijn.vlak[code]) return landOnderwerp(atlas, code);
  if (werelddeelVan(n)) return zoekOnderwerp({werelddeel: n}, s, atlas, geo);
  if (geo[n]) return zoekOnderwerp({data: n}, s, atlas, geo);
  return zoekOnderwerp({stad: n}, s, atlas, geo);
};

/** De geo-effecten als onderwerpen. Dezelfde vormen als de tekenlaag en de controle gebruiken. */
const uitGeo = (t: GeoGetimed, atlas: Atlas, geo: Bestanden, precies: boolean): Onderwerp[] => {
  const {g} = t;
  const k = maakKlaar(t, atlas, geo);
  const titel = 'titel' in g ? g.titel : t.d!.titel;
  const duur = {van: Math.max(0, t.van), tot: t.tot};
  const P1 = {prio: 1 as const, ...duur};
  if (g.soort === 'satelliet') {
    const vakken = g.beelden.flatMap((b) => { const q = geo[b.data]; return q?.soort === 'luchtfoto' ? [q.vak] : []; });
    const vak = [Math.max(...vakken.map((v) => v[0])), Math.max(...vakken.map((v) => v[1])), Math.min(...vakken.map((v) => v[2])), Math.min(...vakken.map((v) => v[3]))] as [number, number, number, number];
    return [{...punt(titel, [(vak[0] + vak[2]) / 2, (vak[1] + vak[3]) / 2]), ...duur, soort: 'foto', prio: 2, vak, wissels: k.stap.slice(1)}];
  }
  if (g.soort === 'reis') return [
    ...k.lijnen.map((l, i): Onderwerp => ({...lijn(k.lijnen.length > 1 ? `${titel} ${g.trajecten[i].naam ?? i + 1}` : titel, l.punten, {voorwerp: !!g.voertuig, route: g.wijze !== 'verbinding', ...(g.trajecten[i].naam ? {naamvak: getalvak(g.trajecten[i].naam!, bolHoog(...opLijn(l, l.lengte / 2), g.wijze === 'verbinding' ? Math.min(800, l.lengte * 0.12) : g.wijze === 'vlucht' ? Math.min(420, l.lengte * 0.05) : 0), precies)} : {})}), ...P1, van: Math.max(0, k.stap[i])})),
    ...(k.omleiding ? [{...lijn(`omleiding van ${titel}`, k.omleiding.punten, {route: true}), ...P1, van: t.op[g.omleiding!.bij]}] : []),
  ];
  if (g.soort === 'ontwikkeling') return [{...(k.vormen[0].open ? lijn(titel, k.vormen.flatMap((v) => v.ringen[0])) : uitRingen(titel, 'vlak', k.vormen.flatMap((v) => v.ringen))), ...P1}];
  if (g.soort === 'waarden' || g.soort === 'stromen') {
    const toon = g.soort === 'waarden' ? g.toon ?? k.posten.map((p) => p.w.naam).slice(0, 8) : k.posten.map((p) => p.w.naam);
    return k.posten.flatMap((p): Onderwerp[] => [
      ...(g.soort === 'stromen' ? [{...lijn(`${titel} ${p.w.naam}`, [g.midden, p.plaats]), ...P1, van: Math.max(0, p.van)}] : []),
      ...(toon.includes(p.w.naam) ? [{...punt(p.w.naam, p.plaats, {om: [90, 60, 90, 60]}), ...P1, van: Math.max(0, p.van)}] : []),
    ]);
  }
  if (g.soort === 'status') return [{...uitRingen(titel, 'vlak', k.vormen[0].ringen), ...P1}];
  if (g.soort === 'vergelijk') return [{...punt(titel, g.naar, {om: [160, 160, 160, 160]}), ...P1}, {...uitRingen(`${titel} op zijn eigen plek`, 'vlak', k.vormen[0].ringen), ...P1, prio: 2}];
  if (g.soort === 'straal' && g.naar) return [{...lijn(`${titel} ${g.ringen[0].km} km`, [g.plaats, g.naar]), ...P1}];
  if (g.soort === 'straal') return g.ringen.map((r, i) => ({...rondje(`${titel} ${r.km} km`, g.plaats, r.km), ...P1, prio: i ? 2 : 1}));
  if (g.soort === 'dichtheid') return [{...lijn(titel, [k.punten[0], k.punten[0]]), soort: 'vlak' as const, rand: inBol(dun(k.punten, 90)), vul: inBol(dun(k.punten, 48)), midden: k.punten[k.punten.length >> 1], ...P1}];
  if (g.soort === 'stormbaan') return [{...lijn(titel, g.punten.map((p) => p.plaats), {voorwerp: true}), ...P1}];
  if (g.soort === 'weerfront') return k.lijnen.slice(0, 1).map((l) => ({...lijn(titel, l.punten), ...P1}));
  if (g.soort === 'reconstructie') return g.stappen.flatMap((s, i) => (s.plaats ? [{...punt(s.tekst, s.plaats, {om: naamruimte(s.tekst)}), ...P1, van: k.stap[i], tot: k.stap[i + 1] ?? t.tot}] : []));
  if (g.soort === 'beving') return [{...punt(titel, g.plaats, {om: [150, 130, 150, 60]}), ...P1}, ...g.naschokken.length ? [{...lijn(`${titel} naschokken`, [g.plaats, g.plaats]), rand: inBol(g.naschokken.map((n) => n.plaats)), vul: inBol(dun(g.naschokken.map((n) => n.plaats), 48)), soort: 'vlak' as const, ...P1, prio: 2 as const}] : []];
  if (g.soort === 'vulkaan') return [{...punt(titel, g.plaats, {om: [g.maat * 540, g.maat * 1080, g.maat * 540, 60], voorwerp: true}), ...P1}];
  return [];
};

/** Alles wat er in een bericht op de kaart te zien moet zijn, op de klok van de film. */
export const inhoud = (a: Aflevering, t: Tijdlijn, i: number, atlas: Atlas, geo: Bestanden): Onderwerp[] => {
  const [s, tijd] = [a.scenes[i], t.scenes[i]];
  const op = (m: string) => Math.round(zoekMoment(tijd, m) * FPS);
  const einde = a.volg && i === a.scenes.length - 1 ? Math.round(volgMoment(a, t) * FPS) : Math.round(tijd.eind * FPS);
  const uit: Onderwerp[] = [];
  const precies = (a.cameravoering?.versie ?? 0) >= 2;
  const zet = (v: Vorm, prio: Prioriteit, van: number, tot?: string, extra: Partial<Onderwerp> = {}) => uit.push({...v, ...extra, prio, van, tot: Math.min(einde, tot ? op(tot) : einde)});
  for (const m of s.markeringen) {
    const code = m.klein ? undefined : codeVan(atlas, m.naam);
    if (code) zet({...landOnderwerp(atlas, code, m.naam), midden: m.plaats, naamvak: naamvak(m.naam, m.onderregel, true, precies)}, 1, op(m.bij), m.tot);
    else zet(punt(m.naam, m.plaats, {om: naamruimte(m.naam, m.onderregel, !m.klein), naamvak: naamvak(m.naam, m.onderregel, !!codeVan(atlas, m.naam), precies), stad: isStad(atlas, m.naam, m.plaats)}), 1, op(m.bij), m.tot);
  }
  // Een grote plaatsnaam kleurt zijn land, en het eerste land blijft gekleurd (zie src/themas/nos/nadruk.ts). Dan hoort het heel in beeld.
  const stad = s.markeringen.find((m) => !m.klein && !codeVan(atlas, m.naam));
  const thuis = stad && landVan(atlas, stad.plaats);
  // Rond Moskou heel Rusland tonen maakt de stad onvindbaar. Een zeer groot land is geen omgeving maar een werelddeel.
  const omgeving = (code: string) => { const o = landOnderwerp(atlas, code); return straal(o.rand) < GRENS.thuis ? o : undefined; };
  const land = thuis && !s.uitlichten.length && !uit.some((o) => o.soort === 'land') ? omgeving(thuis) : undefined;
  if (land) zet(land, 2, op(stad!.bij));
  for (const u of s.uitlichten) {
    const code = codeVan(atlas, u.gebied);
    if (code && atlas.fijn.vlak[code] && !s.markeringen.some((m) => !m.klein && codeVan(atlas, m.naam) === code)) zet(landOnderwerp(atlas, code), 2, op(u.bij), u.tot);
  }
  for (const e of s.effecten) {
    const naam = 'tekst' in e && e.tekst ? e.tekst : e.soort;
    zet('km' in e.doel && e.doel.km ? rondje(naam, e.doel.plaats, e.doel.km) : punt(naam, e.doel.plaats), 1, op(e.bij), e.tot);
  }
  for (const o of s.objecten) {
    if (o.soort === 'luchtfoto') {
      const b = geo[o.data];
      if (b?.soort === 'luchtfoto') zet({...punt(o.na ?? o.data, [(b.vak[0] + b.vak[2]) / 2, (b.vak[1] + b.vak[3]) / 2]), soort: 'foto', vak: b.vak, wissels: o.onthulBij ? [op(o.onthulBij)] : []}, 2, Math.round(tijd.begin * FPS), o.tot);
      continue;
    }
    const van = op(o.bij) - Math.round(o.eerder * FPS);
    if ('data' in o) {
      const b = geo[o.data];
      if (b?.soort === 'route' || b?.soort === 'gebieden') zet(zoekOnderwerp({data: o.data}, s, atlas, geo), 1, van, o.tot, {voorwerp: true});
      continue;
    }
    if (o.soort === 'vlag') { const c = codeVan(atlas, o.land); if (c) zet(landOnderwerp(atlas, c), 2, van, o.tot); continue; }
    if (o.soort === 'front') {
      if (o.punten) zet(lijn('front', o.punten, {voorwerp: true}), 1, van, o.tot);
      else for (const l of o.tussen!) { const c = codeVan(atlas, l); if (c) zet(landOnderwerp(atlas, c), 2, van, o.tot); }
      continue;
    }
    if (!('plaats' in o)) continue;
    const p = o.plaats as Plek;
    const maat = 'maat' in o && typeof o.maat === 'number' && o.maat < 1 ? o.maat * 540 : 0;
    const om: Onderwerp['om'] = maat ? [maat, maat, maat, maat * 0.6] : undefined;
    const naam = 'vorm' in o ? `${o.soort} ${o.vorm}` : o.soort;
    if (o.soort === 'boog') {
      // Een telefoontje of besluit tekent een boog boven de grond. Die hoort ook in beeld.
      const ver = afstand(o.vanaf, p);
      const q = Array.from({length: 25}, (_, k) => k / 24).map((k): V3 => { const w = tussen(o.vanaf, p, k); return bolHoog(...w, o.recht ? 0 : Math.sin(k * Math.PI) * Math.min(1100, ver * 0.17)); });
      zet({naam, soort: 'lijn', rand: q, vul: q, midden: tussen(o.vanaf, p, 0.5), voorwerp: true}, 1, van, o.tot);
    } else if (o.soort === 'zone' || o.soort === 'storm' || o.soort === 'meteoren' || o.soort === 'sterren') zet(rondje(naam, p, o.straal), o.straal > 400 ? 3 : 2, van, o.tot, {voorwerp: true});
    else if (o.soort === 'stempel') zet(punt(o.tekst, p, {om: [o.tekst.length * 18, 46 - o.dy + (o.wie ? 44 : 0), o.tekst.length * 18, 46 + o.dy], voorwerp: true}), 1, van, o.tot);
    else {
      zet(punt(naam, p, {om, voorwerp: true}), 'vanaf' in o && o.vanaf ? 2 : 1, van, o.tot);
      // Waar iets vandaan komt, vertelt mee. Het laatste stuk van de weg is genoeg.
      if ('vanaf' in o && o.vanaf) { const w = o.vanaf as Plek; zet(lijn(`baan van ${naam}`, [tussenpunt(w, p, 0.3) as Plek, tussenpunt(w, p, 0.65) as Plek, p], {voorwerp: true}), 2, van, o.tot); }
    }
  }
  const rij = geoOpKlok(a, t, i);
  for (const q of rij) uit.push(...uitGeo(q, atlas, geo, precies));
  // Een nieuwe plek zonder land eromheen zegt de kijker niets. In de eerste seconden telt het land van de eerste plek dus mee.
  const eerste = uit.filter((o) => o.prio === 1).sort((x, y) => x.van - y.van)[0];
  const [van, tot] = [Math.round(tijd.begin * FPS), Math.round((tijd.zinnen[0]?.eind ?? tijd.eind) * FPS)];
  if (eerste?.soort === 'punt' && !uit.some((o) => o.soort === 'foto' && o.van < tot) && !uit.some((o) => o.soort === 'land' && o.van < tot && o.prio < 3)) {
    const code = landVan(atlas, eerste.midden) ?? dichtstbij(atlas, eerste.midden);
    // Zonder geo-effect kleurt src/themas/nos/nadruk.ts dit land het hele bericht. Dan hoort het er ook het hele bericht bij.
    const eromheen = code && omgeving(code);
    if (eromheen) uit.push({...eromheen, prio: 2, van, tot: s.geo.length ? Math.min(tot, einde) : einde});
  }
  // Er is één ding tegelijk waar de blik heen gaat. Komt er na een vlak of lijn een foto of clip, dan vertelt die verder.
  const foto = s.visuals.filter((v) => beeldenVan(v).length).map((v) => ({van: op(v.bij), tot: v.tot ? op(v.tot) : einde}));
  for (const o of uit) if (o.soort === 'vlak' || o.soort === 'lijn') o.zakt = foto.filter((v) => v.van > o.van + FPS && v.van < o.tot).sort((x, y) => x.van - y.van)[0]?.van;
  return uit.filter((o) => o.tot - o.van > 6);
};
/** Het land van een plek die op de grove kaart net in zee ligt, zoals een haven. */
const dichtstbij = (atlas: Atlas, p: Plek): string | undefined => {
  let beste: string | undefined;
  let km = 60;
  for (const [code, ringen] of Object.entries(atlas.grof.vlak)) for (const {ll} of ringen) for (let i = 0; i < ll.length; i += 2) {
    if (Math.abs(ll[i + 1] / 1000 - p[1]) > 0.6) continue;
    const d = afstand([ll[i] / 1000, ll[i + 1] / 1000], p);
    if (d < km) { km = d; beste = code; }
  }
  return beste;
};
