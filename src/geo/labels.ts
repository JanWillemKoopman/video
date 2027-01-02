import {codeVan, type Atlas} from '../kaart/atlas.ts';
import {verloop} from '../kaart/geo.ts';
import {bol, projecteer, type Lens} from '../kaart/projectie.ts';
import {FPS} from '../maten.ts';
import {tekstbreed} from '../tekstmaat.ts';
import {toon} from '../visuals/getal.ts';
import {AARD} from './gegevens.ts';
import {helderheid, inFocus, landOp, maakKlaar, stapOp, type Bestanden, type GeoGetimed, type Vorm} from './plan.ts';
import {afstand, cirkel, opLijn, symboolStraal, tussen, type Plek} from './rekenen.ts';
import {zekerheid} from './soorten.ts';

/**
 * De tekst die bij een geo-effect hoort: getallen op hun plek en de strook boven in beeld. De plek en de maat worden hier
 * uitgerekend, zodat de namen op de kaart en de controle precies weten welke ruimte bezet is.
 */
export type Doos = [number, number, number, number];
export type Geolabel = {/** De naam van dit land. Die hoort op of vlak bij dat land te staan. */ land?: string; id: string; boven?: string; tekst: string; klein?: string; /** Midden van het label. */ x: number; y: number; doos: Doos; vorm: 'kaart' | 'wit' | 'los'; dekking: number; nadruk: boolean; plaats: Plek;
  /** De plek op het scherm waar het label bij hoort. */ punt: [number, number]; /** Een dunne lijn naar die plek, als het label er niet tegenaan kan staan. */ lijn?: [number, number, number, number]};
/** Kleinste letters in beeld, in pixels van 1080 breed. Op een telefoon van 360 breed is dat een derde. */
export const LETTER = {waarde: 36, naam: 27, titel: 33, regel: 27, tijd: 46};
export const STROOK = {links: 64, breed: 640};
/** Kanten waar een plaatsnaam mag staan, met de voorkeur vooraan. Het midden van de naam, gerekend vanaf de plek. De camera telt hier ook mee. */
export const naamkanten = (soort: string, b: number, h: number): [number, number][] => soort === 'land'
  ? [[0, 0], [0, 74], [0, -74], [0, 130], [0, -130], [90, 0], [-90, 0], [130, 90], [-130, 90], [130, -90], [-130, -90], [0, 200], [0, -200]]
  : [[b / 2 + 20, 0], [-b / 2 - 20, 0], [0, -h / 2 - 20], [0, h / 2 + 20], [b / 2 + 14, -h / 2 - 8], [-b / 2 - 14, -h / 2 - 8]];
/** Een schatting. Films van voor versie 2 van de camera houden die, zodat hun labels niet verschuiven. */
const breedte = (t: string, maat: number) => t.length * maat * 0.56;
/** Letterdikte van de labels in het thema NOS, zoals src/geo/GeoLaag.tsx ze zet. De spatie staat daar op het buitenste vlak en is dus voor elke lettermaat hetzelfde aantal pixels. */
const ZET = {kop: 750, sterk: 650, gewoon: 500, spatie: -0.03 * 0.7 * 16};
const echtbreed = (tekst: string, maat: number, dikte: number, kolom = false) => tekstbreed(tekst, maat, dikte, ZET.spatie / maat, kolom);
/**
 * Alle kanten waar een naam of getal mag staan als de plaatsing alles tegelijk afweegt, met de voorkeur vooraan: eerst tegen de plek
 * aan, dan aan de andere kant en pas daarna verderop met een dunne lijn. Het midden van het label, gerekend vanaf de plek.
 */
export type Kant = {d: [number, number]; lijn?: boolean};
/** Extra plekken aan een korte lijn voor een land dat kleiner is dan zijn naam, zoals Qatar of Luxemburg. */
export const lijnkanten = (b: number, h: number): Kant[] => [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => ([[b / 2 + 34, h / 2 + 96], [b / 2 + 110, h / 2 + 26], [b / 4, h / 2 + 130]] as [number, number][]).map(([p, q]): Kant => ({d: [x * p, y * q], lijn: true}))));
export const alleKanten = (soort: 'land' | 'stad' | 'getal', b: number, h: number): Kant[] => {
  const los = (d: [number, number][], lijn?: boolean): Kant[] => d.map((q) => (lijn ? {d: q, lijn} : {d: q}));
  const schuin: [number, number][] = [[b / 2 + 60, -h / 2 - 50], [-b / 2 - 60, -h / 2 - 50], [b / 2 + 60, h / 2 + 50], [-b / 2 - 60, h / 2 + 50], [0, -h / 2 - 90], [0, h / 2 + 90], [b / 2 + 120, 0], [-b / 2 - 120, 0]];
  if (soort === 'land') return [...los(naamkanten('land', b, h)), ...los(schuin, true)];
  if (soort === 'stad') return [...los([...naamkanten('stad', b, h), [b / 2 + 14, h / 2 + 8], [-b / 2 - 14, h / 2 + 8]]), ...los(schuin, true)];
  return [...los([[0, -h / 2 - 20], [0, h / 2 + 20], [b / 2 + 22, 0], [-b / 2 - 22, 0], [b / 2 + 14, -h / 2 - 12], [-b / 2 - 14, -h / 2 - 12], [b / 2 + 14, h / 2 + 12], [-b / 2 - 14, h / 2 + 12]]), ...los(schuin, true)];
};
/** Echte maat van een label op de kaart. */
export const labelmaat = (q: {tekst: string; boven?: string; klein?: string}): [number, number] => [
  Math.max(echtbreed(q.tekst, LETTER.waarde, ZET.kop, true), echtbreed(q.boven ?? '', LETTER.naam, ZET.sterk), echtbreed(q.klein ?? '', LETTER.naam, ZET.gewoon)) + 26,
  (LETTER.waarde + (q.boven ? LETTER.naam : 0) + (q.klein ? LETTER.naam : 0)) * 1.12 + 12,
];

/** Noemt een lijn een land, dan is dit het eind dat in dat land ligt. */
const eindVan = (atlas: Atlas, naam: string, punten: Plek[]): {code: string; plaats: Plek} | undefined => {
  const code = codeVan(atlas, naam);
  const plaats = code && [punten[0], punten.at(-1)!].find((p) => landOp(atlas, p) === code || (atlas.landen[code] && afstand(p, atlas.landen[code].plek) < 150 + atlas.landen[code].maat * 30));
  return code && plaats ? {code, plaats} : undefined;
};
const maakLabel = (precies: boolean) => (id: string, plaats: Plek, s: [number, number], dekking: number, q: Partial<Geolabel> & {tekst: string}, dy = 0): Geolabel => {
  const [eb, eh] = precies ? labelmaat(q) : [0, 0];
  const b = eb || Math.max(breedte(q.tekst, LETTER.waarde), breedte(q.boven ?? '', LETTER.naam), breedte(q.klein ?? '', LETTER.naam)) + 26;
  const h = eh || LETTER.waarde * 1.12 + (q.boven ? LETTER.naam * 1.15 : 0) + (q.klein ? LETTER.naam * 1.15 : 0) + 12;
  // Een label mag niet half buiten beeld vallen. Het schuift een stukje mee en blijft bij zijn plek.
  const [x, y] = [Math.min(1080 - 30 - b / 2, Math.max(30 + b / 2, s[0])), s[1] + dy];
  return {vorm: 'kaart', nadruk: false, ...q, id, plaats, punt: s, dekking, x, y, doos: [x - b / 2, y - h / 2, x + b / 2, y + h / 2]};
};

/** Zoveel lager dan het midden staat een getal om net onder het gebied te vallen. Een klein gebied blijft zo zelf te zien. */
const onder = (vormen: Vorm[], lens: Lens, [naast, midden]: [number, number]) => {
  let laag = midden;
  for (const v of vormen) for (const s of v.stukken) for (let i = 0; i < s.xyz.length; i += 3 * Math.max(1, Math.floor(s.xyz.length / 240))) {
    const q = projecteer(lens, [s.xyz[i], s.xyz[i + 1], s.xyz[i + 2]]);
    if (q && Math.abs(q[0] - naast) < 170) laag = Math.max(laag, q[1]);
  }
  return laag - midden < 480 ? laag - midden + 46 : 0;
};
/** Alle labels van een effect op dit frame. */
export const labelsVan = (t: GeoGetimed, f: number, lens: Lens, atlas: Atlas, geo: Bestanden, precies = false, thuis = false): Geolabel[] => {
  if (f < t.van || f >= t.tot) return [];
  const maak = maakLabel(precies);
  const k = maakKlaar(t, atlas, geo);
  const {g, d} = t;
  const weg = Math.min(1, Math.max(0, (t.tot - f) / 8));
  const p = (q: Plek, km = 0) => projecteer(lens, km ? (bol(...q).map((v) => v * (1 + km / 6371)) as [number, number, number]) : bol(...q));
  const uit: Geolabel[] = [];
  const binnen = (s: [number, number] | null): s is [number, number] => !!s && s[0] > -20 && s[0] < 1100 && s[1] > 60 && s[1] < 1500;
  if ((g.soort === 'waarden' || g.soort === 'stromen') && d) {
    const top = Math.max(...k.posten.map((q) => q.w.waarde ?? 0));
    const kies = g.soort === 'waarden' ? g.toon ?? k.posten.map((q) => q.w.naam).slice(0, 8) : k.posten.map((q) => q.w.naam);
    for (const q of k.posten) {
      const nu = inFocus(t, q.w.naam, f);
      if (!kies.includes(q.w.naam) && !nu) continue;
      const s = p(q.plaats);
      const na = g.soort === 'stromen' ? Math.round(g.duur * FPS * 0.7) : 4;
      const aan = Math.min(1, Math.max(0, (f - q.van - na) / 7)) * weg * (0.3 + 0.7 * helderheid(t, q.w.naam, f));
      if (!binnen(s) || aan <= 0) continue;
      const aard = q.w.aard ? AARD[q.w.aard] : '';
      const tekst = q.w.waarde === null ? 'No data' : toon(q.w.waarde, d.maat);
      const r = g.soort === 'waarden' && g.vorm === 'symbool' && q.w.waarde ? symboolStraal(q.w.waarde, top, g.maxStraal) : 0;
      // In een grote cirkel past het getal erin. Anders staat het eronder, zodat de cirkel zelf vrij blijft.
      const past = r > (precies ? labelmaat({tekst, boven: q.w.naam})[0] - 26 : Math.max(breedte(tekst, LETTER.waarde), breedte(q.w.naam, LETTER.naam))) / 2 + 14;
      const dy = g.soort === 'stromen' ? 66 : g.soort === 'waarden' && g.vorm === 'getal' ? -58 : past ? 0 : r ? r + 48 : g.soort === 'waarden' && g.vorm === 'symbool' ? 62 : 0;
      uit.push(maak(`${d.id}-${q.w.naam}`, q.plaats, s, aan, {...(thuis && q.code ? {land: q.code} : {}), boven: q.w.naam, tekst, klein: aard || undefined, nadruk: nu, vorm: past ? 'wit' : 'kaart'}, dy));
    }
  }
  if (g.soort === 'reis') {
    g.trajecten.forEach((q, i) => {
      if (!q.naam || f < k.stap[i]) return;
      const w = k.lijnen[i];
      // Een landnaam hoort bij het land en niet halverwege de lijn, want daar ligt vaak een ander land.
      const land = thuis ? eindVan(atlas, q.naam, w.punten) : undefined;
      if (land) {
        const e = p(land.plaats);
        if (binnen(e)) uit.push(maak(`reis-${i}`, land.plaats, e, verloop(f, k.stap[i] + 4, k.stap[i] + 12) * weg, {tekst: q.naam, land: land.code}, -46));
        return;
      }
      const s = p(opLijn(w, w.lengte / 2), g.wijze === 'vlucht' ? Math.min(420, w.lengte * 0.05) : g.wijze === 'verbinding' ? Math.min(800, w.lengte * 0.12) : 0);
      const oud = g.omleiding ? 1 - 0.65 * verloop(f, t.op[g.omleiding.bij], t.op[g.omleiding.bij] + 12) : 1;
      if (binnen(s)) uit.push(maak(`reis-${i}`, opLijn(w, w.lengte / 2), s, verloop(f, k.stap[i] + 14, k.stap[i] + 22) * weg * oud, {tekst: q.naam}, -46));
    });
    if (g.omleiding?.naam && k.omleiding) {
      const s = p(opLijn(k.omleiding, k.omleiding.lengte / 2));
      if (binnen(s)) uit.push(maak('omleiding', opLijn(k.omleiding, k.omleiding.lengte / 2), s, verloop(f, t.op[g.omleiding.bij] + 16, t.op[g.omleiding.bij] + 24) * weg, {tekst: g.omleiding.naam, nadruk: true}, -46));
    }
    if (g.dicht && !g.dicht.voorwerp) {
      const s = p(g.dicht.plaats);
      if (binnen(s)) uit.push(maak('dicht', g.dicht.plaats, s, verloop(f, t.op[g.dicht.bij] + 3, t.op[g.dicht.bij] + 9) * weg, {tekst: g.dicht.tekst, nadruk: true}, 72));
    }
  }
  if (g.soort === 'reconstructie' && f >= k.stap[0]) {
    const nr = stapOp(k.stap, f);
    const q = g.stappen[nr];
    const s = q.plaats && p(q.plaats);
    if (s && binnen(s)) uit.push(maak(`stap-${nr}`, q.plaats!, s, verloop(f, k.stap[nr] + 2, k.stap[nr] + 9) * weg, {tekst: q.tekst, klein: q.onzeker ? 'Unconfirmed' : undefined}, -74));
  }
  if (g.soort === 'straal' && g.naar) {
    const plek = tussen(g.plaats, g.naar, 0.5);
    const s = p(plek);
    if (binnen(s)) uit.push(maak('afstand', plek, s, verloop(f, t.van + 10, t.van + 18) * weg, {tekst: `About ${g.ringen[0].km.toLocaleString('en-US')} km`, klein: g.ringen[0].tekst}));
  } else if (g.soort === 'straal') g.ringen.forEach((r, i) => {
    const plek = cirkel(g.plaats, r.km, 4)[0];
    const s = p(plek);
    if (binnen(s)) uit.push(maak(`ring-${i}`, plek, s, verloop(f, t.van + i * 7 + 12, t.van + i * 7 + 20) * weg, {tekst: `${r.km.toLocaleString('en-US')} km`, klein: r.tekst}));
  });
  if (g.soort === 'vergelijk') {
    const plek = tussen(k.vormen[0].midden, g.naar, verloop(f, t.van + 8, t.van + 8 + g.duur * FPS));
    const s = p(plek);
    if (binnen(s)) uit.push(maak('vergelijk', plek, s, verloop(f, t.van + 4, t.van + 12) * weg, {tekst: g.naam, klein: 'true size'}));
  }
  if (g.soort === 'beving') {
    const s = p(g.plaats);
    if (binnen(s)) uit.push(maak('beving', g.plaats, s, verloop(f, t.van + 6, t.van + 14) * weg, {tekst: `Magnitude ${g.magnitude.toFixed(1)}`, klein: g.diepte !== undefined ? `${g.diepte} km deep` : undefined, nadruk: true}, -86));
  }
  if (g.soort === 'stormbaan') g.punten.forEach((q, i) => {
    // Alleen het begin, het laatste gemeten punt en het eind krijgen een tijd, anders wordt het een lijst.
    const eerste = g.punten.findIndex((x) => x.verwacht);
    const nu = eerste < 0 ? g.punten.length - 1 : eerste - 1;
    if (![0, nu, g.punten.length - 1].includes(i)) return;
    const s = p(q.plaats);
    const klaar = g.nuBij ? t.op[g.nuBij] : t.van + 4 + g.duur * FPS;
    const van = i === 0 ? t.van + 8 : q.verwacht ? klaar + 24 : klaar;
    if (binnen(s)) uit.push(maak(`storm-${i}`, q.plaats, s, verloop(f, van, van + 8) * weg, {tekst: q.tijd, klein: q.verwacht ? 'Forecast' : q.kracht, nadruk: i === nu}, i === nu ? 104 : 62));
  });
  if (g.soort === 'ontwikkeling') {
    const nr = stapOp(k.stap, f);
    const q = g.stappen[nr];
    const v = k.vormen[nr];
    const s = q.waarde && p(v.midden);
    if (s && binnen(s)) uit.push(maak(`stap-${nr}`, v.midden, s, verloop(f, k.stap[nr] + 4, k.stap[nr] + 11) * weg, {tekst: q.waarde!, nadruk: true}, onder(k.vormen, lens, s)));
  }
  // Met een vaste plaatsing heeft elk label in de film een eigen naam nodig.
  return uit.filter((q) => q.dekking > 0.01).map((q) => (precies ? {...q, id: `${t.van}-${g.soort}-${q.id}`} : q));
};

export type Strook = {id: string; titel: string; regel: string; tijd?: string; /** Meetmomenten, met welk er nu geldt. */ momenten?: {namen: string[]; nu: number}; klassen?: {grenzen: string[]; schaal: 'hoofd' | 'tweede' | 'uiteenlopend'; leeg: boolean; eenheid: string}; dekking: number; hoog: number; van: number; tot: number; bron: string};
/** De strook boven in beeld. Er is er altijd hooguit één, van het effect dat het laatst begon. */
export const strookVan = (rij: GeoGetimed[], f: number, vrijVan = 0): Strook | null => {
  const t = rij.filter((q) => q.g.legenda && f >= q.van && f < q.tot && f >= vrijVan).sort((a, b) => b.van - a.van)[0];
  if (!t) return null;
  const {g, d} = t;
  const titel = 'titel' in g ? g.titel : d!.titel;
  const h = 'herkomst' in g ? g.herkomst : d!.herkomst;
  const stap = 'stappen' in g ? g.stappen.map((s) => ({tijd: s.tijd, van: t.op[s.bij], aard: 'aard' in s ? s.aard : undefined})) : g.soort === 'satelliet' ? g.beelden.map((s) => ({tijd: s.tijd, van: t.op[s.bij], aard: undefined})) : null;
  const nr = stap ? stapOp(stap.map((s) => s.van), f) : 0;
  const zeker = stap?.[nr].aard ? AARD[stap[nr].aard!] : zekerheid(g, d);
  const partijen = g.soort === 'status' && g.partijen.length ? `${g.aard === 'betwist' ? 'Claimed by' : g.aard === 'controle' ? 'Held by' : 'Set by'} ${g.partijen.join(', ').replace(/, ([^,]*)$/, ' and $1')}` : '';
  const bron = h.aard === 'illustratief' && !h.url ? '' : `Source: ${h.bron}`;
  const regel = [partijen, zeker, d ? d.periode : stap ? '' : h.aard === 'illustratief' ? '' : h.peildatum].filter(Boolean).join(' · ');
  const klassen = g.soort === 'waarden' && g.vorm === 'vlak' ? {grenzen: g.grenzen!.map((x) => toon(x, d!.maat)), schaal: g.schaal, leeg: d!.waarden.some((w) => w.waarde === null), eenheid: d!.eenheid}
    : g.soort === 'dichtheid' ? {grenzen: g.grenzen.map(String), schaal: 'hoofd' as const, leeg: false, eenheid: `${g.eenheid} per ${g.km} km cell`} : undefined;
  const volgende = rij.filter((q) => q.g.legenda && q.van > t.van).reduce((m, q) => Math.min(m, q.van), t.tot);
  const dekking = Math.min(1, Math.max(0, (f - Math.max(t.van, vrijVan)) / 8), Math.max(0, (volgende - f) / 6));
  return {id: `${g.soort}-${t.van}`, titel, regel, bron, tijd: stap?.[nr].tijd, momenten: stap && stap.length > 1 ? {namen: stap.map((s) => s.tijd), nu: nr} : undefined, klassen, dekking, van: Math.max(t.van, vrijVan), tot: volgende,
    hoog: 26 + LETTER.titel * 1.2 + (regel ? LETTER.regel * 1.25 : 0) + (bron ? LETTER.regel * 1.25 : 0) + (stap ? LETTER.tijd * 1.2 + (stap.length > 1 ? 24 : 0) : 0) + (klassen ? 74 : 0)};
};
export const strookDoos = (s: Strook, boven: number, precies = false): Doos => {
  if (!precies) return geschatteStrook(s, boven);
  // De strook breekt een te lange regel af. Dan wordt hij hoger.
  const regels: [string | undefined, number, number, number][] = [[s.tijd, LETTER.tijd, ZET.kop, 1.15], [s.titel, LETTER.titel, ZET.kop, 1.2], [s.regel, LETTER.regel, ZET.sterk, 1.25], [s.bron, LETTER.regel, ZET.gewoon, 1.25]];
  const maten = regels.flatMap(([t, m, d, h]) => (t ? [{b: echtbreed(t, m, d), h: m * h}] : []));
  const binnen = STROOK.breed - 45;
  return [STROOK.links, boven, STROOK.links + Math.min(STROOK.breed, Math.max(...maten.map((m) => m.b), s.klassen ? 460 : 0, s.momenten ? 390 : 0) + 45),
    boven + 24 + maten.reduce((n, m) => n + m.h * Math.ceil(m.b / binnen), 0) + (s.momenten ? 23 : 0) + (s.klassen ? 64 : 0)];
};
const geschatteStrook = (s: Strook, boven: number): Doos => [STROOK.links, boven, STROOK.links + Math.min(STROOK.breed, Math.max(breedte(s.titel, LETTER.titel), breedte(s.regel, LETTER.regel), breedte(s.bron, LETTER.regel), s.klassen ? 500 : 0) + 44), boven + s.hoog];

/** Zo ver schuift een label hooguit weg van zijn plek voordat het beter even wegblijft. */
const OPZIJ = 150;
/**
 * Alle labels van alle effecten samen, zonder dat ze over elkaar of over de strook vallen. Het belangrijkste label houdt zijn
 * plek en de rest schuift omhoog of omlaag. De verschuiving groeit mee met de overlap, dus een label verspringt niet als de camera beweegt.
 */
export const alleLabels = (rij: GeoGetimed[], f: number, lens: Lens, atlas: Atlas, geo: Bestanden, strookOp: number, vrijVan = 0): Geolabel[] => {
  const s = strookVan(rij, f, vrijVan);
  const bezet: Doos[] = s ? [strookDoos(s, strookOp)] : [];
  const uit: Geolabel[] = [];
  for (const l of rij.flatMap((t) => labelsVan(t, f, lens, atlas, geo)).sort((a, b) => Number(b.nadruk) - Number(a.nadruk))) {
    let dy = 0;
    const doos = (): Doos => [l.doos[0], l.doos[1] + dy, l.doos[2], l.doos[3] + dy];
    // Een label kiest één kant en houdt die aan, anders duwen twee buren het heen en weer.
    let kant = 0;
    for (let ronde = 0; ronde < 4; ronde++) for (const b of bezet) {
      const d = doos();
      const naast = Math.min(d[2], b[2]) - Math.max(d[0], b[0]) + 6;
      if (naast <= 0 || Math.min(d[3], b[3]) - Math.max(d[1], b[1]) + 6 <= 0) continue;
      kant ||= (d[1] + d[3] >= b[1] + b[3] || (s && b === bezet[0])) ? 1 : -1;
      dy += (kant > 0 ? b[3] - d[1] + 6 : b[1] - d[3] - 6) * Math.min(1, naast / 24);
    }
    if (Math.abs(dy) > OPZIJ) continue;
    bezet.push(doos());
    uit.push({...l, y: l.y + dy, doos: doos()});
  }
  return uit;
};
