import type {Aflevering, Beeld, Tijdlijn} from '../aflevering.ts';
import {volgMoment, zoekMoment} from '../aflevering.ts';
import {maakCamerapad} from '../kaart/camera.ts';
import {bol, maakLens, projecteer} from '../kaart/projectie.ts';
import {tussenpunt} from '../kaart/verhaal.ts';
import {FPS} from '../maten.ts';
import {eersteStart, RUST} from './leesvenster.ts';
import {KNIP_EERDER} from './soorten.ts';
import {vensterregels} from '../vensters.ts';
import {COMPOSITIES, doosVan, maakBanen, passend, standIn, standOp, VERPLAATS, zetOpRij, type Baan, type Doos, type Vorm} from './composities.ts';
import type {Visual} from './soorten.ts';
import type {Vak} from './stijl.ts';

/**
 * Houdt de visuals weg van wat er op de kaart telt. De plekken komen uit de aflevering zelf en worden met de echte camera
 * geprojecteerd, over de hele tijd dat iets te zien is. Zo valt ook op dat een visual pas halverwege, na een camerabeweging,
 * iets bedekt. Dit rekent alleen na en kiest nooit een andere plek.
 */
export type Beelden = Record<string, Pick<Beeld, 'breedte' | 'hoogte' | 'vrij'>>;
type Punt = {naam: string; plaats: [number, number]; van: number; tot: number};
/** Zo lang moet een plek op de kaart minstens vrij te zien zijn, of de helft van zijn tijd als die korter is. */
export const VRIJ = 1;
/** Zo lang mag een plek hooguit achter een visual zitten voordat hij voor het eerst te zien is. */
export const LAAT = 1;
const LUCHT = 14;

/** Alle plekken in een bericht waar de kijker iets moet kunnen zien. */
const punten = (a: Aflevering, t: Tijdlijn, i: number, camera: ReturnType<typeof maakCamerapad>): Punt[] => {
  const s = a.scenes[i];
  const tijd = t.scenes[i];
  const op = (m: string) => zoekMoment(tijd, m) * FPS;
  const einde = (a.volg && i === a.scenes.length - 1 ? volgMoment(a, t) : tijd.eind) * FPS;
  const uit: Punt[] = s.markeringen.map((m) => ({naam: m.naam, plaats: m.plaats, van: op(m.bij), tot: m.tot ? op(m.tot) : m.klein ? Math.min(einde, Math.round(camera.vertrekNa(zoekMoment(tijd, m.bij)) * FPS)) : einde}));
  for (const e of s.effecten) uit.push({naam: 'tekst' in e && e.tekst ? e.tekst : e.soort, plaats: e.doel.plaats, van: op(e.bij), tot: e.tot ? op(e.tot) : einde});
  for (const o of s.objecten) {
    if (!('bij' in o) || !('plaats' in o) || !['boog', 'eenheden', 'bouwsel', 'aanval', 'stempel', 'knal', 'storm', 'zone', 'rook'].includes(o.soort)) continue;
    const deel = {van: op(o.bij), tot: 'tot' in o && o.tot ? op(o.tot) : einde};
    const vanaf = 'vanaf' in o ? o.vanaf : undefined;
    const naam = 'vorm' in o ? `${o.soort} ${o.vorm}` : o.soort;
    // Van een lijn telt het midden. De twee uiteinden zijn meestal al een plek met een naam.
    uit.push({naam, plaats: vanaf ? tussenpunt(vanaf as [number, number], o.plaats as [number, number], 0.5) as [number, number] : o.plaats as [number, number], ...deel});
  }
  return uit;
};

export type Rij = {v: Visual; van: number; tot: number; gast?: number; baan?: Baan; beelden: Beelden};
/** De visuals van een bericht op de klok van de film, met hun weg. Dezelfde regels als in plan.ts. */
export const opKlok = (a: Aflevering, t: Tijdlijn, i: number, beelden: Beelden, anders?: Map<Visual, Vorm>): Rij[] => {
  const tijd = t.scenes[i];
  const op = (m: string) => Math.round(zoekMoment(tijd, m) * FPS);
  const einde = a.volg && i === a.scenes.length - 1 ? Math.round(volgMoment(a, t) * FPS) : Math.round(tijd.eind * FPS);
  const rij = zetOpRij(a.scenes[i].visuals.map((v): Rij => ({v, van: Math.max(eersteStart(t, i), op(v.bij) - Math.round(v.eerder * FPS)), tot: v.tot ? op(v.tot) : einde, beelden})).sort((x, y) => x.van - y.van), (x) => x.v.samen, RUST);
  // De proefplek vervangt de eigen compositie, alleen voor het lijstje met mogelijkheden.
  return maakBanen(rij.map((r) => (anders?.has(r.v) ? {...r, v: {...r.v, compositie: {vorm: anders.get(r.v)!, spiegel: false, waarom: '', dan: [], magBedekken: []}}} : r)), (_, m) => op(m), a.formaat);
};

/** Wat er met het venster van de clips gebeurt. Een `snede` en `verschijnt` zijn rustig, `maat` en `plek` bewegen het venster zelf. */
export type Vensterstap = {soort: 'verschijnt' | 'verdwijnt' | 'snede' | 'maat' | 'plek' | 'opnieuw' | 'sprong'; op: number; beeld: string; /** Alleen bij een sprong: de clips hebben een andere beeldverhouding. */ vorm?: boolean; uitzondering?: string};
/** Zo lang mag de kaart hooguit vrij zijn tussen twee clips om ze als één doorlopende reeks te zien. */
const REEKS = 0.6;
const verschil = (a: Doos, b: Doos, x: number, y: number) => Math.min(Math.abs(a[x] - b[x]), Math.abs(a[y] - b[y]), Math.abs(a[x] + a[y] - b[x] - b[y]) / 2);
/** De weg van het venster door een bericht, in de volgorde van de film. Werkt op elke aflevering, dus ook om films te vergelijken. */
export const vensterloop = (a: Aflevering, t: Tijdlijn, i: number, beelden: Beelden, vak: Vak): Vensterstap[] => {
  const uit: Vensterstap[] = [];
  const clips = opKlok(a, t, i, beelden).filter((r) => r.v.soort === 'video' && r.tot > r.van);
  const stand = (r: Rij, k: number) => (r.baan ? standIn({v: r.v, beelden: r.beelden}, r.baan.stappen.at(k)!, r.baan.rol, vak) : standIn({v: r.v, beelden: r.beelden}, {vorm: 'laag', spiegel: false}, 'hoofd', vak));
  const anders = (d: Doos, e: Doos) => ({maat: Math.abs((e[2] - e[0]) / (d[2] - d[0]) - 1) > 0.03, plek: verschil(d, e, 0, 2) > 20 || verschil(d, e, 1, 3) > 20});
  clips.forEach((r, k) => {
    if (r.v.soort !== 'video') return;
    const [beeld, vorig, uitzondering] = [r.v.beeld, clips[k - 1], r.v.compositie?.uitzondering];
    const aan = vorig && (r.van - vorig.tot) / FPS < REEKS;
    if (!aan) uit.push({soort: 'verschijnt', op: r.van / FPS, beeld});
    else {
      const w = anders(doosVan(stand(vorig, -1)), doosVan(stand(r, 0)));
      // De vorm van het venster telt, zonder titelbalk. Een staande clip mag na een liggende een eigen venster krijgen.
      const ratio = (x: Rij, k: number) => { const q = stand(x, k); return q.w / (q.h - q.balk); };
      uit.push(w.maat || w.plek ? {soort: 'sprong', op: r.van / FPS, beeld, vorm: Math.max(ratio(vorig, -1) / ratio(r, 0), ratio(r, 0) / ratio(vorig, -1)) > 1.3, uitzondering} : {soort: 'opnieuw', op: r.van / FPS, beeld, uitzondering});
    }
    r.baan?.stappen.slice(1).forEach((s, n) => {
      if (s.van >= r.tot) return;
      const w = anders(doosVan(stand(r, n)), doosVan(stand(r, n + 1)));
      for (const soort of ['maat', 'plek'] as const) if (w[soort]) uit.push({soort, op: s.van / FPS, beeld, uitzondering});
    });
    for (const n of r.v.knippen ?? []) { const op = zoekMoment(t.scenes[i], n.bij) - KNIP_EERDER; if (op * FPS < r.tot) uit.push({soort: 'snede', op, beeld: n.beeld}); }
    const volgend = clips[k + 1];
    if (!volgend || (volgend.van - r.tot) / FPS >= REEKS) uit.push({soort: 'verdwijnt', op: r.tot / FPS, beeld});
  });
  return uit.sort((x, y) => x.op - y.op);
};
/** De inhoud van het venster mag regelmatig veranderen, het venster zelf blijft zoveel mogelijk op zijn plaats. */
const vensterrust = (a: Aflevering, t: Tijdlijn, i: number, beelden: Beelden, vak: Vak): string[] => {
  const grens = a.formaat === undefined ? undefined : vensterregels(a.formaat).perBericht;
  if (!grens) return [];
  const loop = vensterloop(a, t, i, beelden, vak).filter((x) => !x.uitzondering);
  const uit: string[] = [];
  for (const soort of ['maat', 'plek'] as const) {
    const n = loop.filter((x) => x.soort === soort);
    if (n.length > grens[soort]) uit.push(`het videovenster verandert ${n.length} keer bewegend van ${soort}, op ${n.map((x) => x.op.toFixed(1)).join(', ')} s. Hooguit ${grens[soort]} per bericht. Houd het venster op zijn plaats, of leg in de compositie met "uitzondering" vast wat de kijker eraan heeft`);
  }
  for (const x of loop) {
    if (x.soort === 'opnieuw') uit.push(`clip "${x.beeld}" opent op ${x.op.toFixed(1)} s hetzelfde venster opnieuw. Zet hem als montagesnede in "knippen" van de clip ervoor`);
    if (x.soort === 'sprong' && !x.vorm) uit.push(`clip "${x.beeld}" staat op ${x.op.toFixed(1)} s in een ander venster dan de clip er direct voor. Houd één venster per reeks, met "knippen"`);
  }
  return uit.map((m) => `${a.scenes[i].id}: ${m}.`);
};

export type Bedekt = {naam: string; /** Seconden dat de plek in beeld is. */ zicht: number; /** Seconden dat hij vrij te zien is. */ vrij: number; /** Seconden tussen verschijnen en voor het eerst vrij te zien zijn. */ laat: number; door: string};
const binnen = ([x, y]: [number, number], d: Doos) => x > d[0] - LUCHT && x < d[2] + LUCHT && y > d[1] - LUCHT && y < d[3] + LUCHT;
const bedekking = (a: Aflevering, t: Tijdlijn, i: number, rij: Rij[], vak: Vak): Bedekt[] => {
  const camera = maakCamerapad(a, t);
  const STAP = 3;
  return punten(a, t, i, camera).flatMap((p) => {
    let [zicht, vrij, laat] = [0, 0, 0];
    const door = new Set<string>();
    for (let f = p.van; f < p.tot; f += STAP) {
      const q = projecteer(maakLens(camera.stand(f / FPS)), bol(...p.plaats));
      if (!q || q[0] < 20 || q[0] > 1060 || q[1] < 150 || q[1] > vak.onder) continue;
      zicht += STAP / FPS;
      const boven = rij.filter((r) => r.baan && f >= r.van && f < r.tot && !r.v.compositie?.magBedekken.includes(p.naam) && !(r.v.samen && rij[r.gast ?? -1]?.v.compositie?.magBedekken.includes(p.naam)) && binnen(q, doosVan(standOp({v: r.v, beelden: r.beelden, baan: r.baan}, f, vak))));
      if (boven.length) boven.forEach((r) => door.add(r.v.soort));
      else {
        if (!vrij) laat = zicht - STAP / FPS;
        vrij += STAP / FPS;
      }
    }
    return door.size && (vrij < Math.min(VRIJ, zicht / 2) || laat > LAAT) ? [{naam: p.naam, zicht, vrij, laat, door: [...door].join(' en ')}] : [];
  });
};

/** Wat een visual op een frame bedekt, met de plekken die hij bewust mag bedekken. Voor de controle van lijnen, vlakken en labels in src/geo/controle.ts. */
export const bezetting = (a: Aflevering, t: Tijdlijn, i: number, vak: Vak, beelden: Beelden) => {
  const rij = opKlok(a, t, i, beelden);
  return (f: number): {door: string; doos: Doos; mag: string[]}[] => rij.filter((r) => r.baan && f >= r.van && f < r.tot).map((r) => ({
    door: r.v.soort, doos: doosVan(standOp({v: r.v, beelden: r.beelden, baan: r.baan!}, f, vak)), mag: [...(r.v.compositie?.magBedekken ?? []), ...(r.v.samen ? rij[r.gast ?? -1]?.v.compositie?.magBedekken ?? [] : [])]}));
};

/** Meldingen over de composities van een bericht. Leeg betekent dat alles past. */
export const controleerCompositie = (a: Aflevering, t: Tijdlijn, vak: Vak, beelden: Beelden): string[] => a.scenes.flatMap((s, i) => {
  if (!s.visuals.some((v) => v.compositie)) return [];
  const uit: string[] = [];
  const rij = opKlok(a, t, i, beelden);
  for (const r of rij) {
    const naam = `${s.id}: visual "${r.v.soort}"`;
    for (const x of r.baan?.stappen ?? []) if (r.v.samen && !passend(r.v.soort, 'tweede').includes(x.vorm)) uit.push(`${naam} past niet als tweede in ${x.vorm}. Laat hem stoppen voordat de hoofdvisual daarheen gaat.`);
    if (r.v.samen) continue;
    // Een plek die maar even duurt, leest als onrust.
    r.baan?.stappen.forEach((x, k, alle) => {
      const tot = alle[k + 1]?.van ?? r.tot;
      if (alle.length > 1 && (tot - x.van - (k ? VERPLAATS : 0)) / FPS < 0.6) uit.push(`${naam} staat maar ${((tot - x.van - (k ? VERPLAATS : 0)) / FPS).toFixed(1)} s stil in ${x.vorm}. Geef hem daar minstens 0,6 s of sla die plek over.`);
      if (x.vorm === 'held' && r.v.soort === 'portret' && r.beelden[r.v.beeld] && !r.beelden[r.v.beeld].vrij) uit.push(`${naam}: ${r.v.beeld} is niet uitgeknipt. Knip hem uit met scripts/beeld.py vrijstaand, of kies ${COMPOSITIES.held.terugval}.`);
    });
  }
  uit.push(...vensterrust(a, t, i, beelden, vak));
  for (const b of bedekking(a, t, i, rij, vak)) uit.push(`${s.id}: "${b.naam}" op de kaart is ${b.zicht.toFixed(1)} s in beeld ${b.laat > LAAT && b.vrij >= VRIJ ? `maar komt pas na ${b.laat.toFixed(1)} s` : `maar komt maar ${b.vrij.toFixed(1)} s`} achter ${b.door} vandaan. Kies een andere compositie, verplaats de camera of zet de naam in magBedekken als dat bewust is.`);
  return uit;
});

/** Hulp bij het kiezen: per hoofdvisual de composities waarin hij kan, met wat die op de kaart zouden bedekken. */
export const mogelijkheden = (a: Aflevering, t: Tijdlijn, i: number, vak: Vak, beelden: Beelden): {v: Visual; vormen: {vorm: Vorm; bedekt: string[]}[]}[] => a.scenes[i].visuals.filter((v) => !v.samen).map((v) => ({
  v, vormen: passend(v.soort).map((vorm) => {
    const kaal = {...v, compositie: undefined};
    const b = {...a, scenes: a.scenes.map((s, k) => (k === i ? {...s, visuals: s.visuals.filter((x) => !x.samen).map((x) => (x === v ? kaal : {...x, compositie: undefined}))} : s))};
    return {vorm, bedekt: bedekking(b, t, i, opKlok(b, t, i, beelden, new Map([[kaal, vorm]])), vak).map((x) => x.naam)};
  }),
}));

/** Een venster in een andere maat of op een andere plek is een ander beeld voor de kijker. */
const naamVan = (c: {vorm: Vorm; maat?: string; plek?: string}) => (c.vorm === 'venster' ? `venster ${c.maat ?? 'standaard'} ${c.plek ?? 'standaard'}` : c.vorm);
/** Vragen over herhaling. Een venster dat op zijn plaats blijft is juist de bedoeling en telt vanaf versie 4 van het format niet mee. Een passende herhaling mag, dus dit stopt nooit een render. */
export const herhaling = (a: Pick<Aflevering, 'scenes' | 'formaat'>): string[] => {
  const vast = a.formaat !== undefined && !!vensterregels(a.formaat).perBericht;
  const rij = a.scenes.flatMap((s, i) => s.visuals.flatMap((v) => (v.compositie ? [v.compositie, ...v.compositie.dan].map(naamVan) : [])).map((vorm) => ({i, vorm})))
    .filter((r) => !(vast && r.vorm.startsWith('venster')));
  const uit: string[] = [];
  let reeks = 1;
  rij.forEach((r, k) => {
    reeks = k && rij[k - 1].vorm === r.vorm ? reeks + 1 : 1;
    if (reeks === 3) uit.push(`Drie keer achter elkaar compositie ${r.vorm}, tot en met bericht ${r.i + 1}. Vraagt de inhoud daar om, of is het gewoonte?`);
  });
  const telling = new Map<string, number>();
  for (const r of rij) telling.set(r.vorm, (telling.get(r.vorm) ?? 0) + 1);
  for (const [vorm, n] of telling) if (rij.length >= 5 && n > rij.length / 2) uit.push(`${n} van de ${rij.length} plekken zijn compositie ${vorm}. Vertelt een andere plek een van die momenten beter?`);
  return uit;
};
