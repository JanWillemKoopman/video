import {Easing} from 'remotion';
import {z} from 'zod';
import type {Beeld} from '../aflevering.ts';
import type {Soort, Visual} from './soorten.ts';
import {KAART, type Vak} from './stijl.ts';
import {MAATNAMEN, PLEKNAMEN, vensterregels, type Venstermaat, type Vensterplek} from '../vensters.ts';

/**
 * Het compositiesysteem van fase 2A.5. Een visual bepaalt wat je ziet, een effect waar je naar kijkt en een compositie waar
 * en hoe groot alles staat. Alle plekken staan in deze ene tabel, de visuals zelf weten er niets van. De hoofdvisual kiest
 * de compositie. Een visual met `samen` schuift aan in het tweede vak van diezelfde compositie.
 * Wanneer welke compositie past, staat in docs/compositions.md.
 */
export const VORMNAMEN = ['laag', 'groot', 'midden', 'links', 'rechts', 'held', 'portretcitaat', 'tweetal', 'detail', 'stapel', 'voorwerp', 'compact', 'staand', 'venster', 'kaartje'] as const;
export type Vorm = (typeof VORMNAMEN)[number];
const venstervelden = {
  maat: z.enum(MAATNAMEN).optional().describe('alleen bij venster: hoe groot. De maten en de gewone keuze staan in config/format.json. Gaat over schermruimte en niet over hoe lang de video te zien is'),
  plek: z.enum(PLEKNAMEN).optional().describe('bij venster en kaartje: waar. Zonder waarde de vaste plek uit config/format.json'),
};
const moment = z.string().min(1).describe('gesproken woord of woordgroep');
const spiegel = z.boolean().default(false).describe('links en rechts omgedraaid, bijvoorbeeld als het onderwerp op de kaart aan de andere kant ligt');
export const compositieSchema = z.object({
  vorm: z.enum(VORMNAMEN), spiegel, ...venstervelden,
  waarom: z.string().min(20).describe('waarom deze plek en maat bij dit moment past, ook ten opzichte van wat er op de kaart te zien is'),
  dan: z.array(z.object({bij: moment, vorm: z.enum(VORMNAMEN), spiegel, ...venstervelden, waarom: z.string().min(15)}).strict()).max(4).default([]).describe('naar een andere plek of maat, op een woord. Het blijft dezelfde visual en niets begint opnieuw'),
  uitzondering: z.string().min(20).optional().describe('alleen als het videovenster vaker van maat of plek verandert dan het format toestaat, of naast een ander venster verschijnt: wat de kijker daaraan heeft'),
  magBedekken: z.array(z.string()).default([]).describe('namen op de kaart die hier bewust achter de visual verdwijnen'),
}).strict();
export type Compositie = z.infer<typeof compositieSchema>;

/** Hoe een soort zich gedraagt als hij een andere maat krijgt. */
type Aard = 'beeld' | 'mens' | 'tekst' | 'grafiek' | 'voorwerp';
export const aardVan = (s: Soort): Aard => s === 'foto' || s === 'video' ? 'beeld' : s === 'portret' || s === 'duo' ? 'mens' : s === 'object' ? 'voorwerp' : ['quote', 'post', 'artikel', 'document', 'kerncijfer', 'kop', 'uitspraak'].includes(s) ? 'tekst' : 'grafiek';

/** Een plek in beeldpixels. `ax` en `ay` zeggen welk punt van de visual op x en y ligt, van 0 (links of boven) naar 1. */
type Plek = {x: number; ax: number; y: number; ay: number; breed: number; hoog: number; /** De titel van een foto staat bovenin, omdat onderin iets anders komt. */ boven?: boolean};
type Regel = {nr: string; naam: string; gebruik: string; mijd: string; /** Welke aard hier past, eerst als hoofdvisual, dan als tweede. */ hoofd: Aard[]; tweede: Aard[]; terugval: Vorm; plek: (v: Vak, a: Aard) => Plek; bij?: (v: Vak, a: Aard) => Plek; /** De tweede visual komt pas als de hoofdvisual opzij is, omdat hij op diens oude plek staat. */ wacht?: boolean};
const rechts = (v: Vak) => v.links + v.breed;
/** Beeld mag iets verder naar de rand dan tekst. Tekst blijft weg van de knoppen van de apps. */
const RAND = 56;
/** Een stapel wordt samen hooguit zo hoog, zodat de bovenste helft van de kaart vrij blijft. De twee delen lopen iets over elkaar. */
const STAPEL = 920;
const OVERLAP = 56;
export const COMPOSITIES: Record<Vorm, Regel> = {
  laag: {nr: 'C02', naam: 'Compact lower', gebruik: 'de kaart en de visual zijn even belangrijk', mijd: 'het beeld de meeste aandacht verdient', hoofd: ['beeld', 'mens', 'tekst', 'grafiek', 'voorwerp'], tweede: [], terugval: 'laag',
    plek: (v, a) => (a === 'mens' ? {x: rechts(v), ax: 1, y: v.onder, ay: 1, breed: 262 * (v.breed / KAART), hoog: 312 * (v.breed / KAART)} : {x: v.links, ax: 0, y: v.onder, ay: 1, breed: v.breed, hoog: 286 * (v.breed / KAART)})},
  groot: {nr: 'C03', naam: 'Large lower', gebruik: 'beeld van de gebeurtenis zelf, met veel te zien', mijd: 'de handeling op de kaart in de onderste helft valt', hoofd: ['beeld'], tweede: [], terugval: 'laag',
    plek: (v) => ({x: 540, ax: 0.5, y: v.onder, ay: 1, breed: 1000, hoog: 800})},
  midden: {nr: 'C04', naam: 'Center focus', gebruik: 'één ding verdient even alle aandacht', mijd: 'de kaart op dat moment iets laat gebeuren', hoofd: ['beeld', 'tekst', 'grafiek', 'voorwerp'], tweede: [], terugval: 'laag',
    plek: (v) => ({x: v.links, ax: 0, y: v.onder - 540, ay: 0.5, breed: v.breed, hoog: 700})},
  links: {nr: 'C05', naam: 'Floating left', gebruik: 'het onderwerp op de kaart ligt rechts', mijd: 'de tekst lang is of de grafiek veel delen heeft', hoofd: ['beeld', 'mens', 'tekst'], tweede: [], terugval: 'laag',
    plek: (v, a) => ({x: v.links - (a === 'tekst' ? 0 : 24), ax: 0, y: v.onder - (a === 'mens' ? 0 : 90), ay: 1, breed: 520, hoog: 640})},
  rechts: {nr: 'C06', naam: 'Floating right', gebruik: 'het onderwerp op de kaart ligt links', mijd: 'de tekst lang is of de grafiek veel delen heeft', hoofd: ['beeld', 'mens', 'tekst'], tweede: [], terugval: 'laag',
    plek: (v, a) => ({x: rechts(v) + (a === 'tekst' ? 0 : RAND), ax: 1, y: v.onder - (a === 'mens' ? 0 : 90), ay: 1, breed: 520, hoog: 640})},
  held: {nr: 'C07', naam: 'Hero portrait', gebruik: 'deze persoon is de hoofdpersoon van het bericht', mijd: 'de persoon alleen iets over het nieuws zegt', hoofd: ['mens'], tweede: [], terugval: 'rechts',
    plek: (v) => ({x: 540, ax: 0.5, y: v.onder, ay: 1, breed: 1060, hoog: 1100})},
  portretcitaat: {nr: 'C08', naam: 'Portrait and quote', gebruik: 'iemand en zijn eigen woorden', mijd: 'de woorden van iemand anders zijn', hoofd: ['mens'], tweede: ['tekst'], terugval: 'rechts',
    // Een brede schouder mag buiten beeld vallen. Het gezicht staat rechts van het midden en daar blijft de kaart met tekst weg.
    plek: (v) => ({x: v.links + 700, ax: 0.5, y: v.onder, ay: 1, breed: 900, hoog: 860}), bij: (v) => ({x: v.links - 24, ax: 0, y: v.onder - 190, ay: 1, breed: 530, hoog: 620}), wacht: true},
  tweetal: {nr: 'C09', naam: 'Dual subject', gebruik: 'twee partijen die echt tegenover elkaar staan', mijd: 'de een veel belangrijker is dan de ander', hoofd: ['mens', 'beeld', 'tekst'], tweede: ['mens', 'beeld', 'tekst'], terugval: 'laag',
    plek: (v, a) => ({x: v.links - (a === 'tekst' ? 0 : 24), ax: 0, y: v.onder, ay: 1, breed: a === 'tekst' ? 428 : 464, hoog: 660}), bij: (v, a) => ({x: rechts(v) + (a === 'tekst' ? 0 : 24), ax: 1, y: v.onder, ay: 1, breed: a === 'tekst' ? 428 : 464, hoog: 660})},
  detail: {nr: 'C10', naam: 'Media and detail', gebruik: 'beeld met één kort gegeven erbij', mijd: 'het gegeven over iets anders gaat dan het beeld', hoofd: ['beeld'], tweede: ['tekst', 'beeld'], terugval: 'groot',
    plek: (v) => ({x: 540, ax: 0.5, y: v.onder - 200, ay: 1, breed: 1000, hoog: 600, boven: true}), bij: (v) => ({x: rechts(v), ax: 1, y: v.onder, ay: 1, breed: 560, hoog: 380})},
  stapel: {nr: 'C11', naam: 'Stacked information', gebruik: 'een bron of beeld en wat je daaruit moet onthouden', mijd: 'de kaart op dat moment het verhaal vertelt', hoofd: ['beeld', 'tekst', 'grafiek'], tweede: ['tekst', 'grafiek'], terugval: 'laag',
    plek: (v) => ({x: v.links, ax: 0, y: v.onder, ay: 1, breed: v.breed, hoog: STAPEL, boven: true}), bij: (v) => ({x: v.links, ax: 0, y: v.onder, ay: 1, breed: v.breed, hoog: 480})},
  voorwerp: {nr: 'C12', naam: 'Hero object', gebruik: 'een voorwerp of toestel waar het nieuws om draait', mijd: 'het voorwerp op de kaart al hetzelfde vertelt', hoofd: ['voorwerp'], tweede: [], terugval: 'laag',
    plek: (v) => ({x: 540, ax: 0.5, y: v.onder - 70, ay: 1, breed: 1000, hoog: 800})},
  compact: {nr: 'C13', naam: 'Compact video', gebruik: 'de kaart vertelt nu het verhaal en het nieuwsbeeld loopt door', mijd: 'het beeld zelf het nieuws is', hoofd: ['beeld'], tweede: [], terugval: 'laag',
    plek: (v) => ({x: rechts(v) + RAND, ax: 1, y: v.onder, ay: 1, breed: 660, hoog: 560})},
  staand: {nr: 'C14', naam: 'Vertical video', gebruik: 'telefoonbeeld of een ander staand beeld van de gebeurtenis', mijd: 'het beeld liggend is, want dan verlies je de zijkanten', hoofd: ['beeld'], tweede: [], terugval: 'groot',
    plek: (v) => ({x: 540, ax: 0.5, y: v.onder, ay: 1, breed: 740, hoog: 1000})},
  // De maat en de plek komen uit de stap zelf, zie vensterIn.
  venster: {nr: 'C15', naam: 'News window', gebruik: 'nieuwsbeeld naast een kaart die meevertelt, in vier maten en op vijf plekken', mijd: 'er geen echt beeld in staat', hoofd: ['beeld'], tweede: [], terugval: 'laag',
    plek: (v) => ({x: 540, ax: 0.5, y: v.onder, ay: 1, breed: 702, hoog: 394})},
  // Smal genoeg om de kaart ernaast te laten doorvertellen. De plek komt uit de stap zelf.
  kaartje: {nr: 'C16', naam: 'Side card', gebruik: 'wat iemand zegt of één verhouding, terwijl de kaart ernaast doorvertelt', mijd: 'de spreker zelf in beeld is', hoofd: ['tekst', 'grafiek'], tweede: [], terugval: 'laag',
    plek: (v) => ({x: 540, ax: 0.5, y: v.onder, ay: 1, breed: KAARTJE, hoog: 420})},
};
/** Breedte van een uitspraakkaart in beeldpixels, ruim de helft van het scherm. */
const KAARTJE = 590;
/** Zoveel pixels blijven er vrij naast een venster dat tegen de rand staat. Rechts iets meer, want daar staan de knoppen van de apps. */
const ZIJ = {links: 40, rechts: 1000};
/** Zoveel hoger hangt een venster naast de kaart. */
const HOGER = 230;
/**
 * Plek en maat van een nieuwsvenster in beeldpixels. Liggend beeld krijgt de breedte van zijn maat. Staand en vierkant beeld
 * krijgt ongeveer hetzelfde oppervlak en een grens aan de hoogte, zodat een telefoonfilmpje niet alsnog het hele scherm vult.
 * `h` is het beeld met de titelbalk erboven, `balk` alleen die balk.
 */
export const vensterIn = (vak: Vak, r: number, maat?: Venstermaat, plek0?: Vensterplek, formaat?: number) => {
  const regels = vensterregels(formaat);
  const plek = plek0 ?? regels.plek ?? 'middenonder';
  const W = regels.breedte[maat ?? regels.maat ?? 'standard'] * 1080;
  let [b, h] = [W, W / Math.min(1.78, Math.max(1.5, r))];
  if (r < 1.3) { const q = Math.max(0.68, r); b = Math.sqrt((W * W * q) / 1.6); h = b / q; if (regels.hoogte && h > regels.hoogte * 1920) { h = regels.hoogte * 1920; b = h * q; } }
  const balk = ((regels.titelbalk ?? 0) * vak.breed) / KAART;
  const ax = plek.startsWith('links') ? 0 : plek.startsWith('rechts') ? 1 : 0.5;
  return {x: [ZIJ.links, 540, ZIJ.rechts][ax * 2], ax, y: vak.onder - (plek === 'links' || plek === 'rechts' ? HOGER : 0), ay: 1, b, h: h + balk, balk};
};
/** Alle namen met C01, waarin er geen visual is. Die passage staat in de aflevering als `alleenKaart`. */
export const LIJST = [{vorm: 'kaart' as const, nr: 'C01', naam: 'Map only', gebruik: 'de kaart vertelt de zin helemaal zelf'}, ...VORMNAMEN.map((vorm) => ({vorm, ...COMPOSITIES[vorm]}))].sort((a, b) => a.nr.localeCompare(b.nr));

/** Een vak om verhoudingen mee te rekenen, waar het thema er niet toe doet. */
const PROEF: Vak = {links: 64, breed: 880, onder: 1450, hoogst: 640, strook: 158};

export type Stap = {van: number; vorm: Vorm; spiegel: boolean; maat?: Venstermaat; plek?: Vensterplek; /** Versie van het format, voor de maten van een venster. */ formaat?: number; /** Geschatte hoogte van de tweede visual, in ontwerpmaat. De hoofdvisual in een stapel maakt precies die ruimte. */ onder?: number};
/** De weg die een visual tijdens zijn leven aflegt. */
export type Baan = {rol: 'hoofd' | 'tweede'; stappen: Stap[]};
/** Frames voor een verplaatsing. Rustig genoeg om te volgen, kort genoeg om de zin niet op te houden. */
export const VERPLAATS = 17;
/** Zo lang wacht een tweede visual als de hoofdvisual eerst plaats voor hem maakt. Anders schuift er een gezicht achter een citaat langs. */
export const WACHT = 11;
const wissel = Easing.bezier(0.45, 0, 0.15, 1);

type Te = {v: Visual; beelden: Record<string, Pick<Beeld, 'breedte' | 'hoogte' | 'vrij'>>};
const beeldVan = ({v, beelden}: Te) => beelden['beeld' in v && v.beeld ? v.beeld : v.soort === 'duo' ? v.links.beeld : ''];
/** Het beeld dat de vorm van een venster bepaalt. In een reeks sneden is dat de eerste liggende clip, want het venster verandert niet per fragment. */
const vormbeeld = (t: Te) => {
  const eerste = beeldVan(t);
  const rij = t.v.soort === 'video' ? [eerste, ...(t.v.knippen ?? []).map((k) => t.beelden[k.beeld])] : [eerste];
  return rij.find((b) => b && b.breedte / b.hoogte >= 1.3) ?? eerste;
};
/** Plek en maat, waarbij `w` en `h` in ontwerpmaat zijn en `k` die naar pixels omzet. Zonder `h` volgt de hoogte uit de inhoud. */
export type Stand = {x: number; ax: number; y: number; ay: number; w: number; h: number; k: number; label: number; /** Linkerkant van de naam onder een persoon, in beeldpixels. */ naam: number; /** Hoogte van de titelbalk boven het beeld, in ontwerpmaat. */ balk: number};
/** Foto's en portretten groeien, tekst houdt haar lettergrootte en krijgt alleen een andere breedte. Zo wordt klein nooit onleesbaar. */
export const standIn = (t: Te, {vorm, spiegel: omgedraaid, onder = 230, maat, plek, formaat}: Omit<Stap, 'van'>, rol: Baan['rol'], vak: Vak): Stand => {
  const aard = aardVan(t.v.soort);
  const regel = COMPOSITIES[vorm];
  const p = (rol === 'tweede' ? regel.bij! : regel.plek)(vak, aard);
  const k0 = vak.breed / KAART;
  const b = beeldVan(t);
  if (vorm === 'venster') {
    const w = vensterregels(formaat).titelbalk ? vormbeeld(t) : b;
    const q = vensterIn(vak, w ? w.breedte / w.hoogte : 1.6, maat, plek, formaat);
    return {x: q.x, ax: q.ax, y: q.y, ay: q.ay, w: q.b / k0, h: q.h / k0, k: k0, label: 0, naam: vak.links, balk: q.balk / k0};
  }
  if (vorm === 'kaartje') {
    const hier = plek ?? 'middenonder';
    const ax = hier.startsWith('links') ? 0 : hier.startsWith('rechts') ? 1 : 0.5;
    const w = p.breed / k0;
    return {x: [vak.links, 540, rechts(vak)][ax * 2], ax, y: vak.onder - (hier === 'links' || hier === 'rechts' ? HOGER : 0), ay: 1, w, h: schatHoog(t.v, w), k: k0, label: 0, naam: vak.links, balk: 0};
  }
  let [w, h, k] = [p.breed / k0, p.hoog / k0, k0];
  // Een foto mag onder de kaart doorlopen, tekst niet. Die krijgt een smalle strook lucht.
  const ruimte = vorm === 'stapel' && rol === 'hoofd' ? onder * k0 + (aard === 'beeld' ? -OVERLAP : 24) : 0;
  if (aard === 'beeld') {
    const r = b ? b.breedte / b.hoogte : 1.6;
    // Een smal vak krijgt een bijna vierkante uitsnede, anders wordt een liggende foto een strookje.
    if (vorm === 'laag') h = Math.min(h, w / Math.max(1.5, Math.min(1.78, r)));
    else if (vorm === 'stapel') h = Math.min(w / Math.min(1.78, r), Math.max(300, STAPEL - ruimte) / k0);
    else if (vorm === 'compact' || vorm === 'staand') h = Math.min(h, w / Math.min(1.3, r));
    else if (vorm === 'groot') { if (r < 0.9) w = h * Math.max(r, 0.68); else h = Math.min(h, w / Math.min(1.3, r)); }
    else if (r < 0.9 && p.breed > 600) w = h * Math.max(r, 0.68);
    else h = Math.min(h, Math.max(p.breed > 600 ? 0 : 0.94 * w, w / Math.max(0.7, Math.min(1.78, r))));
  } else if (t.v.soort === 'duo') w = (vorm === 'laag' ? vak.breed : vak.breed + 96) / k0;
  else if (aard === 'mens') {
    const u = b?.vrij?.vak;
    const r = b?.vrij ? (u ? ((u[2] - u[0]) * b.breedte) / ((u[3] - u[1]) * b.hoogte) : b.breedte / b.hoogte) : 0.76;
    if (vorm !== 'laag') { w = Math.min(w, h * r); h = w / r; }
  } else if (aard === 'tekst') { w = Math.min(KAART, w); h = schatHoog(t.v, w); }
  else { w = KAART; k = Math.min(1.15, Math.max(0.94, p.breed / vak.breed)) * k0; h = schatHoog(t.v, w); }
  // Wat midden in beeld staat, blijft daar ook gespiegeld staan.
  const x = omgedraaid && p.x !== 540 ? 2 * (vak.links + vak.breed / 2) - p.x : p.x;
  const ax = omgedraaid ? 1 - p.ax : p.ax;
  // De naam blijft binnen de veilige rand. Naast een citaat staat hij daar recht onder.
  const naam = vorm === 'portretcitaat' && !omgedraaid ? vak.links : Math.max(vorm === 'laag' ? 0 : vak.links, x - ax * w * k + 8 * k);
  return {x: t.v.soort === 'duo' ? vak.links - (vorm === 'laag' ? 0 : 24) : x, ax: t.v.soort === 'duo' ? 0 : ax, y: p.y - ruimte, ay: p.ay, w, h, k, label: p.boven ? 1 : 0, naam, balk: 0};
};
/** Waar een visual op dit frame staat. Tussen twee composities loopt hij in één beweging door. */
export const standOp = (t: Te & {baan: Baan}, f: number, vak: Vak): Stand & {/** Van 0 naar 1 tijdens een verplaatsing, anders 1. */ rust: number} => {
  const {rol, stappen} = t.baan;
  let nu = standIn(t, stappen[0], rol, vak);
  let rust = 1;
  for (const s of stappen.slice(1)) {
    if (f <= s.van) break;
    const doel = standIn(t, s, rol, vak);
    const q = Math.min(1, (f - s.van) / VERPLAATS);
    const p = wissel(q);
    nu = Object.fromEntries(Object.entries(nu).map(([n, a]) => [n, a + (doel[n as keyof Stand] - a) * p])) as Stand;
    if (q < 1) rust = q;
  }
  return {...nu, rust};
};
export type Doos = [number, number, number, number];
/** Het vlak dat een visual inneemt, in beeldpixels. De hoogte van een tekst of grafiek is een schatting. */
export const doosVan = (s: Stand): Doos => {
  const [b, h] = [s.w * s.k, s.h * s.k];
  return [s.x - s.ax * b, s.y - s.ay * h, s.x + (1 - s.ax) * b, s.y + (1 - s.ay) * h];
};

const HOOG: Partial<Record<Soort, number>> = {bronnen: 215, tijdlijn: 265, groei: 235, trend: 290, versus: 230, ranglijst: 270, aandeel: 235, reisroute: 225, omleiding: 240, bereik: 230, netwerk: 270, geldstromen: 285, schaal: 285, ring: 290, raming: 225, intensiteit: 290, waterval: 275, positie: 300, spreiding: 235, deadline: 215, mijlpaal: 235, audio: 250, score: 210, feitencheck: 280, scenario: 260, object: 324, kop: 150};
/** Ruwe hoogte in ontwerpmaat, om namen op de kaart en de tweede visual ruimte te geven. De render meet daarna de echte. */
export const schatHoog = (v: Visual, w: number): number => {
  const regels = (t: string, maat: number) => Math.ceil((t.length * maat * 0.53) / (w - 38)) * maat * 1.18;
  if (v.soort === 'quote') return 130 + regels(v.citaat, v.citaat.length > 90 ? 24 : 28);
  if (v.soort === 'uitspraak') return v.portret === 'vrijstaand' && v.beeld ? 190 : 118 + regels(v.tekst, 24) + (v.via ? 20 : 0) + (v.vorm === 'standpunt' ? 22 : 0);
  if (v.soort === 'post') return 128 + regels(v.bericht, v.bericht.length > 90 ? 19 : 22);
  if (v.soort === 'artikel') return 88 + regels(v.kop, v.kop.length > 95 ? 24 : 28);
  if (v.soort === 'document') return 150 + regels(v.passage, 22);
  if (v.soort === 'kerncijfer') return 128 + (v.boven ? regels(v.boven, 21) : 0) + regels(v.eenheid, 21) + (v.effecten.some((e) => e.soort === 'verandering') ? 28 : 0) + (v.effecten.some((e) => e.soort === 'deelgeheel') ? 52 : 0) + (v.aard ? 36 : 0);
  return HOOG[v.soort] ?? 250;
};

/** De composities waarin een soort kan staan, voor de controle en als hulp bij het kiezen. */
export const passend = (s: Soort, rol: Baan['rol'] = 'hoofd'): Vorm[] => VORMNAMEN.filter((n) => COMPOSITIES[n][rol].includes(aardVan(s)) && (s === 'uitspraak' ? n === 'kaartje' : n !== 'kaartje' || s === 'aandeel') && !(s === 'duo' && (rol === 'tweede' || !['laag', 'tweetal'].includes(n))));
/** Klopt de compositie van deze visual met wat hij is? */
export const keurCompositie = (v: Visual): string[] => {
  const c = v.compositie;
  if (!c) return [];
  const uit: string[] = [];
  if (v.samen) uit.push('een visual met samen volgt de compositie van de hoofdvisual en heeft er zelf geen');
  if (('groot' in v && v.groot) || ('bijschrift' in v && v.bijschrift)) uit.push('groot en bijschrift horen bij de oude vaste plek. Kies een compositie, en zet uitleg in een tweede visual');
  if (v.soort === 'quote' && v.beeld) uit.push('zet bij een compositie het portret en het citaat als twee visuals neer, met samen op het citaat');
  for (const x of [c, ...c.dan]) if (x.vorm === 'venster' ? x.spiegel : x.maat || (x.plek && x.vorm !== 'kaartje') || (x.vorm === 'kaartje' && x.spiegel)) uit.push('compositie venster en kaartje hebben nooit spiegel. Alleen venster heeft een maat, en alleen die twee hebben een plek');
  const vormen = [c.vorm, ...c.dan.map((d) => d.vorm)];
  for (const n of new Set(vormen)) if (!passend(v.soort).includes(n)) uit.push(`${v.soort} kan niet in compositie ${n}. Kies uit ${passend(v.soort).join(', ')}`);
  if (!uit.length && aardVan(v.soort) === 'tekst') {
    // Bij een andere breedte breken de regels anders af en springt de tekst terwijl je leest.
    if (new Set(vormen.map((n) => Math.round(standIn({v, beelden: {}}, {vorm: n, spiegel: false}, 'hoofd', PROEF).w))).size > 1) uit.push('tekst mag tijdens het lezen niet van breedte veranderen. Kies composities met dezelfde breedte');
  }
  return uit;
};
/** Heeft elke tweede visual een hoofdvisual waar hij bij past? */
export const keurSamen = (rij: Visual[]): string[] => rij.flatMap((v, i) => {
  if (!v.samen) return [];
  const gast = rij.slice(0, i).findLast((x) => !x.samen);
  if (!gast?.compositie) return [`${v.soort} met samen heeft een hoofdvisual met een compositie ervoor nodig`];
  const vormen = [gast.compositie.vorm, ...gast.compositie.dan.map((d) => d.vorm)];
  return vormen.some((n) => passend(v.soort, 'tweede').includes(n)) ? [] : [`${v.soort} past niet naast ${gast.soort} in ${vormen.join(', ')}. Een tweede ${v.soort} kan in ${passend(v.soort, 'tweede').join(', ') || 'geen enkele compositie'}`];
});

/**
 * Zet visuals achter elkaar. Een hoofdvisual stopt als de volgende hoofdvisual begint. Een tweede visual hoort bij de
 * hoofdvisual die er dan staat, gaat uiterlijk samen met hem weg en wijkt voor de volgende tweede.
 */
export const zetOpRij = <T extends {van: number; tot: number}>(rij: T[], samen: (x: T) => boolean, rust: number): (T & {gast?: number})[] => {
  const uit: (T & {gast?: number})[] = rij.map((x) => ({...x}));
  uit.forEach((x, i) => {
    const volgende = uit.slice(i + 1).find((y) => samen(y) === samen(x) || !samen(y));
    x.tot = Math.min(x.tot, (volgende?.van ?? Infinity) - rust);
    if (!samen(x)) return;
    x.gast = uit.slice(0, i).findLastIndex((y) => !samen(y));
    if (x.gast >= 0) x.tot = Math.min(x.tot, uit[x.gast].tot);
  });
  return uit;
};

/**
 * Geeft elke visual zijn weg. De film en de controle vooraf rekenen allebei hiermee, zodat ze altijd dezelfde plek bedoelen.
 * Zonder uitgeknipt portret is er geen vrijstaande hoofdpersoon en geldt de terugval van die compositie.
 */
export const maakBanen = <T extends Te & {van: number; tot: number; gast?: number}>(rij: T[], op: (h: T, moment: string) => number, formaat?: number): (T & {baan?: Baan})[] => {
  const uit: (T & {baan?: Baan})[] = rij.map((h, i) => {
    const c = h.v.compositie;
    if (!c) return h;
    const los = h.v.soort !== 'portret' || !!h.beelden[h.v.beeld]?.vrij;
    const stappen = [{van: h.van, vorm: c.vorm, spiegel: c.spiegel, maat: c.maat, plek: c.plek}, ...c.dan.map((d) => ({van: op(h, d.bij) - 5, vorm: d.vorm, spiegel: d.spiegel, maat: d.maat, plek: d.plek}))].map((s, k, alle): Stap => {
      const eind = alle[k + 1]?.van ?? h.tot;
      const naast = rij.filter((x) => x.gast === i && x.van + 8 < eind && x.tot > s.van);
      return {...s, ...(formaat === undefined ? {} : {formaat}), vorm: s.vorm === 'held' && !los ? COMPOSITIES.held.terugval : s.vorm, onder: naast.length ? Math.max(...naast.map((x) => (COMPOSITIES[s.vorm].bij ? standIn(x, s, 'tweede', PROEF).h : 0))) : undefined};
    });
    return {...h, baan: {rol: 'hoofd', stappen}};
  });
  return uit.map((h) => {
    if (!h.v.samen) return h;
    const gast = uit[h.gast ?? -1]?.baan?.stappen;
    if (!gast) throw new Error(`Visual "${h.v.soort}" heeft samen, maar er staat dan geen hoofdvisual met een compositie.`);
    // Hij begint in de compositie waar de hoofdvisual dan heen gaat en beweegt daarna met hem mee.
    let stappen = gast.slice(Math.max(0, gast.findLastIndex((s) => s.van <= h.van + 8))).filter((s, k) => !k || s.van < h.tot);
    let tot = h.tot;
    // Stopt hij op hetzelfde woord waarop de hoofdvisual vertrekt, dan verdwijnt hij aan het begin van die beweging.
    const laatste = stappen.at(-1)!;
    if (stappen.length > 1 && !COMPOSITIES[laatste.vorm].bij && laatste.van >= h.tot - 6) [stappen, tot] = [stappen.slice(0, -1), Math.min(tot, laatste.van + 3)];
    for (const s of stappen) if (!COMPOSITIES[s.vorm].bij) throw new Error(`Visual "${h.v.soort}" staat samen met "${uit[h.gast!].v.soort}", maar compositie ${s.vorm} heeft geen tweede vak. Laat hem eerder stoppen of later beginnen.`);
    const van = COMPOSITIES[stappen[0].vorm].wacht && stappen[0].van > uit[h.gast!].van ? Math.max(h.van, stappen[0].van + WACHT) : h.van;
    return {...h, van, tot, baan: {rol: 'tweede', stappen}};
  });
};
