import {volgMoment, zoekMoment, type Aflevering, type Tijdlijn} from '../aflevering.ts';
import {isUitleg} from '../formaten.ts';
import type {Bestanden} from '../geo/plan.ts';
import type {Atlas} from '../kaart/atlas.ts';
import {weglengte, type Stand} from '../kaart/camera.ts';
import {bol, maakLens, projecteer} from '../kaart/projectie.ts';
import {FPS} from '../maten.ts';
import {passend, type Vorm} from '../visuals/composities.ts';
import type {Beelden} from '../visuals/kaartruimte.ts';
import type {Vak} from '../visuals/stijl.ts';
import {inhoud, zoekOnderwerp, type Onderwerp} from './onderwerpen.ts';
import {kandidaten, legeVakken, maakBezet, meet, oordeel, puntband, zetHaalbaar, type Bezet, type Gekozen} from './kader.ts';
import {DOOR, openingStanden, openingVan} from '../opening.ts';
import {DIRECT} from '../wissel.ts';
import {CAMERAVERSIE, GRENS, type Berekend, type Doos, type Nabij, type Prioriteit, type Toon} from './soorten.ts';

/**
 * Het shotplan: hoeveel shots een bericht krijgt, op welk woord ze beginnen en hoe lang de beweging duurt. Alles wordt over
 * het hele bericht tegelijk afgewogen. Een beweging kost iets, dus de camera vertrekt alleen als de kijker er iets voor terugkrijgt.
 */
export type Invoer = {a: Aflevering; t: Tijdlijn; atlas: Atlas; geo: Bestanden; vak: Vak; beelden: Beelden};
type Rij = {o: Onderwerp; prio: Prioriteit}[];
type Camerastap = Aflevering['scenes'][number]['camera'][number];

/** Frames tussen twee metingen. */
const STAP = 6;
/** Wat een extra beweging mag kosten, in seconden waarin niets te zien is. */
const BEWEEG = 0.75;
/** Midden in een zin vertrekken leidt af van wat er gezegd wordt. */
const MIDDEN_IN = 0.25;
/** Tijdens de vlucht is de kaart maar half te volgen. */
const VLUCHT = 34;
const f = (s: number) => Math.round(s * FPS);

/**
 * Wat er op een moment telt, met zijn belang. Wat net genoemd is, is de kern. Komt er daarna iets nieuws op de kaart of neemt een
 * foto het over, dan blijft het oude belangrijk om het te begrijpen, maar hoeft de camera er niet meer omheen te passen. Is er op
 * een moment geen kern, dan schuift het eerstvolgende belang op: er is altijd iets waar de camera naar kijkt.
 */
export const geldend = (alle: Onderwerp[], n: number): Rij => {
  const nu = alle.filter((o) => n >= o.van && n < o.tot);
  const rij = nu.map((o) => {
    const oud = o.prio === 1 && ((o.zakt !== undefined && n >= o.zakt) || (n - o.van >= 75 && nu.some((x) => x !== o && x.prio === 1 && x.van > o.van + 30)));
    // Op een satellietbeeld is een heel land niet te zien, dus het telt daar niet mee.
    return {o, prio: (o.soort === 'land' && o.prio > 1 && nu.some((x) => x.soort === 'foto') ? 4 : oud ? 2 : o.prio) as Prioriteit};
  });
  const vormen = rij.filter((r) => r.o.soort !== 'foto');
  const hoogst = Math.min(...vormen.map((r) => r.prio));
  // Vertelt een foto of clip verder, dan is de kaart echt achtergrond en hoeft er niets op te schuiven.
  return hoogst === 1 || hoogst > 3 || vormen.some((r) => r.o.zakt !== undefined && n >= r.o.zakt) ? rij : rij.map((r) => (r.o.soort !== 'foto' && r.prio === hoogst ? {...r, prio: 1 as const} : r));
};
const NABIJ_KM: Record<Nabij, [number, number]> = {bol: [GRENS.bol * 0.94, GRENS.bol], werelddeel: [4500, 8500], land: [900, 4000], regio: [260, 1100], stad: [120, 420], plek: [4, 40]};
/** De onderwerpen van een shot met een eigen opdracht. Wat er verder gebeurt telt nog wel mee, maar nooit zwaarder dan wat de aflevering vraagt. */
export const metToon = (alle: Onderwerp[], toon: Toon, inv: Invoer, i: number, van: number, tot: number): Onderwerp[] => {
  const s = inv.a.scenes[i];
  const vraag = ([[toon.kern, 1], [toon.erbij, 2], [toon.steun, 3]] as const).flatMap(([rij, prio]) => rij.map((n): Onderwerp => ({...zoekOnderwerp(n, s, inv.atlas, inv.geo), prio, van, tot})));
  const namen = new Set(vraag.map((o) => o.naam));
  return [...vraag, ...alle.filter((o) => !namen.has(o.naam)).map((o) => (o.prio === 1 ? {...o, prio: 3 as const} : o.soort === 'foto' ? o : {...o, prio: Math.max(3, o.prio) as Prioriteit}))];
};

type Shot = {van: number; tot: number; op: string; eerder: number; alle: Onderwerp[]; toon?: Toon};
/** Zoekt de beste uitsnede voor een stuk tijd en meet hem op elk moment daarvan. */
const losOp = (shot: Shot, bezet: (n: number) => Bezet[], rustVan: number, hooguit?: number): Gekozen => {
  const tijden: number[] = [];
  for (let n = rustVan; n < shot.tot; n += STAP) tijden.push(n);
  if (!tijden.length) tijden.push(shot.tot - 1);
  const op = tijden.map((n) => ({n, rij: geldend(shot.alle, n), voor: bezet(n)}));
  // Wat maar even in beeld is, telt mee in het oordeel maar niet in de passing.
  const telt = new Map<Onderwerp, {prio: Prioriteit; keer: number}>();
  for (const m of op) for (const {o, prio} of m.rij) { const q = telt.get(o); telt.set(o, {prio: Math.min(prio, q?.prio ?? 4) as Prioriteit, keer: (q?.keer ?? 0) + 1}); }
  const lang = [...telt].filter(([o, q]) => q.keer * STAP >= Math.min(20, (o.tot - o.van) * 0.3));
  const rij: Rij = (lang.some(([o]) => o.soort !== 'foto') ? lang : [...telt]).map(([o, q]) => ({o, prio: q.prio}));
  // De verschillende momenten van bezetting: het begin, het midden en het eind, en alles wat er samen lang staat.
  const deur = new Map<string, {doos: Doos; keer: number}>();
  for (const m of op) for (const b of m.voor) { const k = `${b.door}${b.doos.map((v) => Math.round(v / 40)).join()}`; deur.set(k, {doos: b.doos, keer: (deur.get(k)?.keer ?? 0) + 1}); }
  const blijft = [...deur.values()].filter((d) => d.keer >= op.length * 0.3).map((d) => d.doos);
  const momenten = [blijft, ...[0.15, 0.5, 0.85].map((p) => op[Math.floor(p * (op.length - 1))].voor.map((b) => b.doos))];
  const gezien = new Set<string>();
  const bezetting = momenten.filter((m) => { const k = JSON.stringify(m.map((d) => d.map(Math.round))); return !gezien.has(k) && gezien.add(k); });
  const driedee = rij.some((r) => r.o.voorwerp && r.prio < 3) && !rij.some((r) => r.o.soort === 'foto');
  let beste: Gekozen | undefined;
  for (const k of kandidaten(rij, bezetting, {nabij: shot.toon?.nabij ? NABIJ_KM[shot.toon.nabij] : hooguit ? [GRENS.dichtst, Math.max(GRENS.dichtst, hooguit)] : undefined, driedee, kantel: shot.toon?.kantel})) {
    let [som, laagst] = [0, 1];
    for (const m of op) { const q = oordeel(m.rij, k.stand, m.voor); som += q; laagst = Math.min(laagst, q); }
    // Bij gelijke kwaliteit wint de grootste kern, en daarna de stand waarin het meeste meedoet.
    const kern = rij.filter((r) => r.prio === 1 && (r.o.soort !== 'punt' || r.o.maat));
    const groot = kern.length ? Math.max(...kern.map((r) => meet(r.o, 1, k.stand, []).maat)) : 0;
    const score = som / op.length + 0.12 * Math.max(0, laagst) + 0.07 * Math.min(1, Math.max(0, Math.log(Math.max(1, groot) / GRENS.goed))) - 0.004 * k.trap;
    if (!beste || score > beste.score) beste = {...k, score};
  }
  return {...beste!, score: op.reduce((n, m) => n + oordeel(m.rij, beste!.stand, m.voor), 0) / op.length};
};

/** Seconden voor een beweging: langer als de weg langer is, maar nooit zo lang dat het shot zelf wegvalt. */
export const vluchtduur = (weg: number, shot: number) => {
  const wens = Math.max(0.9, Math.min(2.2, 0.75 + 0.3 * weg));
  // Een verre reis in een kort shot gaat sneller, tot de grens waarop de kijker de weg kwijtraakt.
  return Math.round(Math.max(0.9, weg / GRENS.pad, Math.min(wens, shot * 0.45)) * 100) / 100;
};

/** De momenten waarop een shot mag beginnen: waar iets op de kaart of erboven begint of ophoudt. */
const breekpunten = ({a, t}: Invoer, i: number, alle: Onderwerp[], einde: number): {n: number; op: string; eerder: number; zin: boolean}[] => {
  const [s, tijd] = [a.scenes[i], t.scenes[i]];
  const woorden = new Map<string, number>();
  const zet = (...m: (string | undefined)[]) => { for (const w of m) if (w && w !== 'begin' && w !== 'eind') woorden.set(w, zoekMoment(tijd, w)); };
  for (const m of [...s.markeringen, ...s.objecten, ...s.geo, ...s.uitlichten, ...s.effecten, ...s.visuals, ...s.alleenKaart]) zet('bij' in m ? m.bij : undefined, m.tot);
  for (const g of s.geo) if ('stappen' in g) zet(...g.stappen.map((x) => x.bij)); else if (g.soort === 'reis') zet(...g.trajecten.map((x) => x.bij), g.omleiding?.bij);
  for (const v of s.visuals) zet(...(v.compositie?.dan ?? []).map((d) => d.bij));
  const begin = tijd.zinnen.map((z) => z.woorden[0]?.begin ?? z.begin);
  const rij = [...woorden].map(([op, sec]) => {
    const nr = begin.findIndex((b) => Math.abs(b - sec) < 0.02);
    // In de stilte voor een zin mag de camera al vertrekken. Dan is hij er als het onderwerp genoemd wordt.
    const stilte = nr > 0 ? sec - (tijd.zinnen[nr - 1].woorden.at(-1)?.eind ?? tijd.zinnen[nr - 1].eind) : 0;
    const eerder = Math.round(Math.max(0, Math.min(0.35, stilte - 0.15)) * 100) / 100;
    return {n: f(sec - eerder), op, eerder, zin: nr >= 0};
  }).sort((x, y) => x.n - y.n || Number(y.zin) - Number(x.zin));
  const stil = s.rustpunten.map((r) => [f(zoekMoment(tijd, r.bij)), f(zoekMoment(tijd, r.tot))]);
  const wissels = alle.flatMap((o) => (o.soort === 'foto' ? (o.wissels ?? []).map((w) => [w - FPS * (GRENS.vergelijk + 0.9), Math.min(o.tot - 1, w + FPS * (GRENS.vergelijk + 0.8))]) : []));
  return rij.filter((x, k) => (!k || x.n - rij[k - 1].n > 4) && x.n < einde - FPS * 1.6 && !stil.some(([v, z]) => x.n > v + 3 && x.n < z - 14) && !wissels.some(([v, z]) => x.n > v && x.n < z));
};

type Uitkomst = {shot: Shot; gekozen: Gekozen; duur: number};
/** Verdeelt een bericht in shots. Elk stuk tussen twee momenten wordt opgelost en de goedkoopste rij wint. */
const verdeel = (inv: Invoer, i: number, alle: Onderwerp[], bezet: (n: number) => Bezet[], begin: number, stem: number, einde: number): Uitkomst[] => {
  const punten = [{n: begin, op: 'begin', eerder: 0, zin: true}, ...breekpunten(inv, i, alle, einde).filter((p) => p.n > stem + FPS * GRENS.shot * 0.8)];
  const eind = [...punten.map((p) => p.n).slice(1), einde];
  const deel = new Map<string, Gekozen>();
  const los = (x: number, y: number) => {
    const k = `${x}-${y}`;
    if (!deel.has(k)) deel.set(k, losOp({...punten[x], van: punten[x].n, tot: eind[y], alle}, bezet, x ? punten[x].n + VLUCHT : stem + 4));
    return deel.get(k)!;
  };
  // Van achter naar voren: wat kost de beste rij shots die op dit moment begint?
  const beste: {kosten: number; tot: number}[] = [];
  for (let x = punten.length - 1; x >= 0; x--) {
    let b = {kosten: Infinity, tot: eind.length - 1};
    for (let y = x; y < eind.length; y++) {
      const [rust, slot] = [x ? punten[x].n + VLUCHT : stem + 4, eind[y]];
      if (slot - punten[x].n < FPS * GRENS.shot && !(x === 0 && y === eind.length - 1)) continue;
      const na = y === eind.length - 1 ? 0 : beste[y + 1]?.kosten ?? Infinity;
      if (na === Infinity) continue;
      const g = los(x, y);
      const kosten = ((slot - rust) / FPS) * (1 - g.score) + 0.24 * Math.max(0, (slot - rust) / FPS - GRENS.vers) + (x ? BEWEEG + (punten[x].zin ? 0 : MIDDEN_IN) + (VLUCHT / FPS) * 0.35 : 0) + na;
      if (kosten < b.kosten) b = {kosten, tot: y};
    }
    beste[x] = b;
  }
  const uit: Uitkomst[] = [];
  for (let x = 0; x < punten.length; x = beste[x].tot + 1) uit.push({shot: {...punten[x], van: punten[x].n, tot: eind[beste[x].tot], alle}, gekozen: los(x, beste[x].tot), duur: 0});
  return uit;
};

const soortVan = (rij: Rij, s: Stand, shot: Shot, bezet: Bezet[][], vorig?: {rij: Rij; stand: Stand; bezet: Bezet[]}): string[] => {
  const kern = rij.filter((r) => r.prio === 1).map((r) => r.o);
  const foto = rij.find((r) => r.o.soort === 'foto')?.o;
  const uit = new Set<string>();
  if (s.breedte > 8500) uit.add('CAM01');
  const landen = kern.filter((o) => o.soort === 'land');
  if (landen.length) uit.add(shot.toon?.kern.some((k) => typeof k === 'object' && 'werelddeel' in k) || s.breedte > 5200 && landen.length === 1 && landen[0].rand.length > 100 ? 'CAM02' : landen.length > 1 ? 'CAM04' : 'CAM03');
  if (kern.some((o) => o.route)) uit.add('CAM10');
  if (kern.some((o) => o.soort === 'lijn' && !o.route)) uit.add('CAM09');
  if (kern.some((o) => o.soort === 'vlak')) uit.add('CAM08');
  if (kern.some((o) => o.maat && !foto)) uit.add('CAM05');
  if (kern.some((o) => o.dwerg)) uit.add('CAM03');
  if (kern.some((o) => o.soort === 'punt' && !o.dwerg)) uit.add(foto ? 'CAM07' : kern.filter((o) => o.soort === 'punt' && !o.voorwerp && !o.dwerg).length > 2 ? 'CAM05' : 'CAM06');
  if (rij.some((r) => r.o.voorwerp && r.prio < 3)) uit.add('CAM11');
  if (bezet.some((b) => b.some((x) => !['kop', 'strook'].includes(x.door)))) uit.add('CAM12');
  if (shot.toon?.vergelijk || foto?.wissels?.some((w) => w > shot.van && w < shot.tot)) uit.add('CAM13');
  if (vorig) {
    const maat = vorig.stand.breedte / s.breedte;
    if (maat > 2) uit.add('CAM14');
    if (maat < 0.5) uit.add('CAM15');
    const namen = (r: Rij) => r.filter((x) => x.prio === 1).map((x) => x.o.naam);
    if (JSON.stringify(vorig.bezet.map((b) => b.door)) !== JSON.stringify(bezet[0]?.map((b) => b.door)) && namen(vorig.rij).some((n) => namen(rij).includes(n))) uit.add('CAM16');
  }
  return [...uit].sort();
};

const rond = (v: number, n: number) => Number(v.toFixed(n));
/** Een stand in het afleveringsbestand is leesbaar en geeft bij elke render exact hetzelfde beeld. */
const afgerond = (s: Stand) => ({plaats: [rond(s.lon, s.breedte < 100 ? 5 : 3), rond(s.lat, s.breedte < 100 ? 5 : 3)] as [number, number], breedte: s.breedte < 100 ? rond(s.breedte, 2) : Math.round(s.breedte), kanteling: s.kanteling, draaiing: 0, hoogte: rond(s.hoogte, 4)});
export const alsStand = (n: NonNullable<Exclude<Camerastap['naar'], string>>): Stand => ({lon: n.plaats[0], lat: n.plaats[1], breedte: n.breedte, kanteling: n.kanteling, hoogte: n.hoogte ?? 0.36, draaiing: n.draaiing});

/** Welke andere compositie zou de kern wel vrij laten? Rekent dezelfde shot na met de visual op een andere plek. */
const andereCompositie = (inv: Invoer, i: number, shot: Shot, rustVan: number, nu: number): string | undefined => {
  let beste: {naam: string; score: number} | undefined;
  for (const [k, v] of inv.a.scenes[i].visuals.entries()) {
    if (v.samen || !v.compositie) continue;
    for (const vorm of passend(v.soort) as Vorm[]) {
      if (vorm === v.compositie.vorm || (vorm === 'held' && v.soort === 'portret')) continue;
      const a = {...inv.a, scenes: inv.a.scenes.map((s, n) => (n === i ? {...s, visuals: s.visuals.map((x, m) => (m === k ? {...x, compositie: {...x.compositie!, vorm, dan: []}} : x))} : s))} as Aflevering;
      try {
        const g = losOp(shot, maakBezet(a, inv.t, i, inv.vak, inv.beelden), rustVan);
        if (g.score > nu + 0.08 && g.score > (beste?.score ?? 0)) beste = {naam: `${v.soort} in ${vorm}`, score: g.score};
      } catch { /* deze visual kan daar niet staan */ }
    }
  }
  return beste && `${beste.naam} geeft de kern meer ruimte (${Math.round(nu * 100)} naar ${Math.round(beste.score * 100)} van 100)`;
};

/** Rekent alle camerastappen van een film uit. Handmatige stappen blijven precies staan zoals ze zijn. */
export const berekenCamera = (inv: Invoer): Aflevering['scenes'][number]['camera'][] => {
  const {a, t} = inv;
  let vorige: Stand | undefined = a.intro?.opening ? openingStanden(a)[1] : a.intro ? alsStand(a.intro.camera) : undefined;
  return a.scenes.map((s, i) => {
    const tijd = t.scenes[i];
    const door = i > 0 && s.wissel?.soort === DOOR;
    const [begin, stem] = [f(tijd.begin), door ? f(tijd.begin) + VLUCHT : !i && a.intro?.opening ? f(openingVan(a)!.tot) : !i && a.intro?.direct ? f(DIRECT.vlucht) : f(tijd.zinnen[0].begin)];
    const einde = a.volg && i === a.scenes.length - 1 ? f(volgMoment(a, t)) : f(tijd.eind);
    const alle = zetHaalbaar(inhoud(a, t, i, inv.atlas, inv.geo));
    const bezet = maakBezet(a, t, i, inv.vak, inv.beelden);
    // Stappen die het systeem zelf bedacht, worden opnieuw bedacht. Wat de redactie schreef, blijft het uitgangspunt.
    const eigen = s.camera.filter((c) => !c.berekend?.zelf);
    let rij: (Uitkomst & {vast?: Camerastap})[];
    if (!eigen.length) rij = verdeel(inv, i, alle, bezet, begin, stem, einde);
    else {
      const punten = eigen.map((c) => ({c, n: f(zoekMoment(tijd, c.op) - c.eerder)})).sort((x, y) => x.n - y.n);
      if (punten[0].c.op !== 'begin') throw new Error(`Bericht "${s.id}": de eerste camerastap begint op "begin".`);
      let vorig: Shot | undefined;
      let breed = 0;
      rij = punten.map(({c, n}, k) => {
        const tot = punten[k + 1]?.n ?? einde;
        const shot: Shot = {van: n, tot, op: c.op, eerder: c.eerder, toon: c.toon, alle: c.toon ? metToon(alle, c.toon, inv, i, n, tot) : alle};
        // Van een land naar een stad daarin: de kijker moet echt dichterbij komen.
        const soorten = (x?: Shot) => (x?.toon?.kern ?? []).map((q) => zoekOnderwerp(q, s, inv.atlas, inv.geo).soort);
        const dieper = vorig?.toon && c.toon && soorten(vorig).some((q) => q === 'land') && soorten(shot).every((q) => q === 'punt');
        const uitkomst = c.handmatig ? undefined : losOp(shot, bezet, k ? n + VLUCHT : stem + 4, dieper ? breed / GRENS.stap : undefined);
        vorig = shot;
        breed = uitkomst?.stand.breedte ?? breed;
        return {shot, duur: c.duur, vast: c.handmatig ? c : undefined, gekozen: c.handmatig ? {stand: typeof c.naar === 'object' ? alsStand(c.naar) : vorige!, kader: GRENS.veld, trap: 0, score: 0}  : uitkomst!};
      });
    }
    let voor: {rij: Rij; stand: Stand; bezet: Bezet[]} | undefined;
    return rij.map(({shot, gekozen, vast}, k): Camerastap => {
      if (vast) { voor = undefined; vorige = gekozen.stand; return vast; }
      const {stand} = gekozen;
      const weg = vorige ? weglengte(vorige, stand) : 2;
      // Bij een vergelijking staat de camera al stil ruim voordat het eerste beeld wisselt.
      const eersteWissel = Math.min(...shot.alle.flatMap((o) => (o.wissels ?? []).filter((w) => w > shot.van && w < shot.tot))) / FPS - GRENS.vergelijk - shot.van / FPS;
      const duur = k || door ? Math.min(vluchtduur(weg, (shot.tot - shot.van) / FPS), Math.max(0.9, rond(eersteWissel - 0.04, 2))) : Math.max(0.9, rond((stem - begin) / FPS, 2));
      const rustVan = k || door ? shot.van + Math.round(duur * FPS) : stem + 4;
      const tijden = Array.from({length: Math.max(1, Math.ceil((shot.tot - rustVan) / STAP))}, (_, n) => rustVan + n * STAP);
      const perTijd = tijden.map((n) => geldend(shot.alle, n));
      const prioVan = (o: Onderwerp, z: number) => perTijd[z].find((r) => r.o === o)?.prio;
      const nu: Rij = shot.alle.filter((o) => o.van < shot.tot - 6 && o.tot > rustVan).map((o) => ({o, prio: Math.min(4, ...tijden.map((_, z) => prioVan(o, z) ?? 4)) as Prioriteit}));
      const staat = tijden.map(bezet);
      const kern = [...new Set(nu.filter((r) => r.prio === 1).map((r) => r.o.naam))];
      const erbij = [...new Set(nu.filter((r) => r.prio === 2 && r.o.soort !== 'foto').map((r) => r.o.naam))].filter((n) => !kern.includes(n));
      const vergelijk = shot.toon?.vergelijk || nu.some((r) => r.o.soort === 'foto' && r.o.wissels?.some((w) => w > shot.van - FPS && w < shot.tot + FPS));
      const rustig = (shot.tot - rustVan) / FPS;
      // Een hele bol die stilhangt, ziet er bevroren uit. Hij draait door in de richting waarin de camera aankwam, half voor en half na de gekozen stand.
      const heen = vorige ? Math.sign(((stand.lon - vorige.lon + 540) % 360) - 180) || 1 : 1;
      const oost = !vergelijk && stand.breedte > GRENS.bol * 0.7 ? rond(heen * Math.min(GRENS.draai[0], GRENS.draai[1] / Math.max(1, rustig)), 2) : 0;
      const gezet = oost ? {...stand, lon: stand.lon - (oost * Math.max(0, rustig - 1.5)) / 2} : stand;
      const foto = nu.some((r) => r.o.soort === 'foto');
      const visuals = [...new Set(staat.flat().map((b) => b.door))].filter((d) => !['kop', 'strook'].includes(d));
      // Wat er misgaat, met wat er aan te doen is.
      const meldingen: string[] = [];
      for (const {o, prio} of nu) if (prio === 1) {
        const slecht = tijden.filter((n, z) => n >= o.van + 4 && prioVan(o, z) === 1 && meet(o, 1, stand, staat[z]).zicht < GRENS.zicht[1]);
        if (slecht.length * STAP > GRENS.dip * FPS) meldingen.push(`"${o.naam}" is ${((slecht.length * STAP) / FPS).toFixed(1)} s niet genoeg te zien door ${[...new Set(slecht.flatMap((n) => meet(o, 1, stand, bezet(n)).door))].join(' en ')}`);
      }
      if (meldingen.length || gekozen.score < 0.6) { const c = andereCompositie(inv, i, shot, rustVan, gekozen.score); if (c) meldingen.push(c); }
      if (gekozen.trap >= 3 && erbij.length) meldingen.push(`er was geen ruimte voor alles, dus ${erbij.slice(0, 3).join(', ')} telt niet mee in de uitsnede`);
      const [dicht] = puntband(stand.lon, stand.lat);
      // Alleen voor de uitleg en de diagnose: de grootste vrije ruimte waar de kern in staat, halverwege de shot.
      const lens = maakLens(stand);
      const plekken = nu.filter((r) => r.prio === 1 && r.o.soort !== 'lijn').map((r) => projecteer(lens, bol(...r.o.midden))).filter((q) => !!q);
      const vlakte = (d: Doos) => (d[2] - d[0]) * (d[3] - d[1]);
      const kader = legeVakken((staat[staat.length >> 1] ?? []).map((b) => b.doos)).filter((v) => plekken.every((q) => q[0] >= v[0] && q[0] <= v[2] && q[1] >= v[1] && q[1] <= v[3])).sort((x, y) => vlakte(y) - vlakte(x))[0] ?? gekozen.kader;
      const berekend: Berekend = {
        versie: a.cameravoering?.versie ?? CAMERAVERSIE, zelf: !shot.toon && !eigen.length, cam: soortVan(nu, stand, shot, staat, voor), kern, erbij: erbij.slice(0, 6), kader: kader.map(Math.round) as Doos, oordeel: rond(gekozen.score, 2),
        reden: `${[...kern, ...(kern.length ? [] : erbij)].slice(0, 4).join(', ') || 'De omgeving'} in de vrije ruimte${visuals.length ? ` naast ${visuals.join(' en ')}` : ''}, ${stand.breedte < 100 ? rond(stand.breedte, 1) : Math.round(stand.breedte / 10) * 10} kilometer breed${foto ? ', binnen het satellietbeeld' : stand.breedte < dicht * 0.6 ? ', dichter dan gewoon' : ''}${vergelijk ? '. Staat vast tijdens de vergelijking' : ''}`,
        meldingen,
      };
      voor = {rij: nu, stand, bezet: staat.at(-1) ?? []};
      vorige = gezet;
      return {
        op: shot.op, ...(shot.toon ? {toon: shot.toon} : {}), naar: afgerond(gezet), duur, eerder: shot.eerder,
        // Een vergelijking staat muurvast. Verder duwt de camera in een heel shot hooguit vijf procent door, en in een explainer met zijn lange shots veertien, zodat de kern binnen beeld blijft.
        zweef: vergelijk ? {zoom: 0, draai: 0} : {zoom: rond(Math.min(0.012, (isUitleg(a) ? 0.14 : 0.05) / Math.max(1, rustig)), 4), draai: 0, ...(oost ? {oost} : {})}, aankomst: false, berekend,
      };
    });
  });
};

/** Een woosh hoort bij een beweging. Kiest het systeem een ander woord, dan verhuist het geluid mee naar de dichtstbijzijnde. */
export const verhuisGeluid = <T extends {soort: string; bij: string; actie?: string}>(geluiden: T[], camera: Camerastap[], tijd: Tijdlijn['scenes'][number]): T[] => geluiden.flatMap((g) => {
  if (g.actie !== 'camera' || camera.some((c) => c.op === g.bij)) return [g];
  const rij = camera.slice(1).map((c) => ({c, ver: Math.abs(zoekMoment(tijd, c.op) - zoekMoment(tijd, g.bij))})).sort((x, y) => x.ver - y.ver);
  return rij.length && !geluiden.some((x) => x !== g && x.actie === 'camera' && x.bij === rij[0].c.op) ? [{...g, bij: rij[0].c.op}] : [];
});
