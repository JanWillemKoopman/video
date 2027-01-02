import {zoekMoment, type Aflevering, type Tijdlijn} from '../aflevering.ts';
import {bezetTot, kopkaarten} from '../wissel.ts';
import type {Atlas} from '../kaart/atlas.ts';
import {codeVan} from '../kaart/atlas.ts';
import {maakCamerapad} from '../kaart/camera.ts';
import {bol, maakLens, projecteer} from '../kaart/projectie.ts';
import type {Vorm as Voertuig} from '../kaart/verhaalsoorten.ts';
import {FPS} from '../maten.ts';
import {bezetting, type Beelden} from '../visuals/kaartruimte.ts';
import type {Vak} from '../visuals/stijl.ts';
import {geoOpKlok} from './klok.ts';
import {alleLabels, strookDoos, strookVan, type Doos} from './labels.ts';
import {inFocus, landVorm, maakKlaar, type Bestanden, type GeoGetimed} from './plan.ts';
import {afstand, ligtIn, maakLijn, oppervlakte, opLijn, vulpunten, type Lijn, type Plek} from './rekenen.ts';
import type {GeoVan} from './soorten.ts';

/**
 * Controleert een geo-effect tegen de echte kaart: vaart een schip over water, klopt een genoemde oppervlakte met het vlak, en
 * is de lijn of het gebied waar de stem het over heeft ook echt te zien. Een fout stopt de film, een vraag niet. Dit kiest nooit iets.
 */
export type Uitslag = {fouten: string[]; vragen: string[]};
/** Deel van een lijn, vlak of puntenwolk dat de kijker minstens een seconde achter elkaar moet kunnen zien. */
export const ZICHT = {lijn: 0.6, vlak: 0.5, punten: 0.6, seconden: 1, label: 0.8};
/** Kanalen die op de kaart over land lopen maar water zijn. Kilometers land die daar mogen. */
const KANALEN: {plaats: Plek; km: number}[] = [{plaats: [32.4, 30.6], km: 190}, {plaats: [-79.7, 9.15], km: 110}, {plaats: [9.7, 54.2], km: 120}];
const WATER = 30;
const BRUG = 60;
const PAST: Record<GeoVan<'reis'>['wijze'], Voertuig[]> = {
  vlucht: ['jet', 'vliegtuig', 'drone', 'vleugeldrone', 'helikopter', 'raket', 'doos', 'munt'], zee: ['schip', 'tanker', 'doos', 'munt'],
  land: ['tank', 'vrachtwagen', 'bus', 'touringcar', 'auto', 'politieauto', 'trein', 'doos', 'munt'], verbinding: [],
};

/** Zoekt het land onder een plek. Alleen landen waarvan het vak klopt worden echt nagerekend. */
const landzoeker = (atlas: Atlas) => {
  const rij = Object.keys(atlas.fijn.vlak).flatMap((code) => (landVorm(atlas, code)?.ringen ?? []).map((r) => {
    const [x, y] = [r.map((p) => p[0]), r.map((p) => p[1])];
    return {r, vak: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]};
  }));
  return (p: Plek) => rij.some(({r, vak}) => p[0] >= vak[0] && p[0] <= vak[2] && p[1] >= vak[1] && p[1] <= vak[3] && ligtIn(p, [r]));
};
/** Het langste stuk van een route dat door het verkeerde element gaat, met het midden van dat stuk. */
export const langsteFout = (l: Lijn, fout: (p: Plek) => boolean, stap = 10) => {
  let beste = {km: 0, plaats: l.punten[0]};
  let van = -1;
  for (let km = 0; km <= l.lengte + stap; km += stap) {
    const mis = km <= l.lengte && fout(opLijn(l, km));
    if (mis && van < 0) van = km;
    if (!mis && van >= 0) {
      if (km - van > beste.km) beste = {km: km - van, plaats: opLijn(l, (van + km) / 2)};
      van = -1;
    }
  }
  return beste;
};
const plek = (p: Plek) => `${p[0].toFixed(1)}, ${p[1].toFixed(1)}`;

/** Regels die de vormen zelf nodig hebben. */
export const keurVorm = (t: GeoGetimed, atlas: Atlas, geo: Bestanden, opLand = landzoeker(atlas)): Uitslag => {
  const uit: Uitslag = {fouten: [], vragen: []};
  const {g} = t;
  const k = maakKlaar(t, atlas, geo);
  if (g.soort === 'reis') {
    if (g.voertuig && !PAST[g.wijze].includes(g.voertuig)) uit.fouten.push(`een ${g.voertuig} hoort niet bij wijze ${g.wijze}`);
    for (const l of [...k.lijnen, ...(k.omleiding ? [k.omleiding] : [])]) {
      if (g.wijze === 'zee') {
        const mis = langsteFout(l, opLand);
        const mag = KANALEN.find((q) => afstand(q.plaats, mis.plaats) < 130)?.km ?? WATER;
        if (mis.km > mag) uit.fouten.push(`de zeeroute gaat ${Math.round(mis.km)} km over land bij ${plek(mis.plaats)}. Maak hem met scripts/geodata.py zeeroute`);
      }
      if (g.wijze === 'land') {
        const mis = langsteFout(l, (p) => !opLand(p));
        if (mis.km > BRUG) uit.fouten.push(`de landroute gaat ${Math.round(mis.km)} km over zee bij ${plek(mis.plaats)}`);
      }
    }
    if (g.dicht && !k.lijnen.some((l) => l.punten.some((p) => afstand(p, g.dicht!.plaats) < Math.max(80, l.lengte * 0.03)))) uit.fouten.push(`"${g.dicht.tekst}" ligt niet op de route`);
  }
  if (g.soort === 'ontwikkeling' && g.vorm === 'gebied') g.stappen.forEach((s, i) => {
    const m = s.waarde?.replace(/,/g, '').match(/([\d.]+)\s*km²/);
    if (!m || k.vormen[i].open) return;
    const [zegt, is] = [Number(m[1]), oppervlakte(k.vormen[i].ringen)];
    if (Math.abs(zegt - is) > Math.max(0.15, is * 0.2)) uit.vragen.push(`bij ${s.tijd} staat ${s.waarde}, het vlak op de kaart is ${is < 10 ? is.toFixed(1) : Math.round(is)} km². Komt het getal uit een andere bron, zet die dan bij herkomst`);
  });
  if (g.soort === 'satelliet') {
    const vakken = g.beelden.map((b) => geo[b.data]).flatMap((b) => (b.soort === 'luchtfoto' ? [b.vak] : []));
    if (vakken.length < g.beelden.length) uit.fouten.push('een satellietreeks heeft alleen luchtfoto\'s nodig');
    const breed = vakken[0] && vakken[0][2] - vakken[0][0];
    if (vakken.some((v) => v.some((x, i) => Math.abs(x - vakken[0][i]) > breed * 0.02))) uit.vragen.push('de satellietbeelden hebben niet hetzelfde vak, dus de plek verspringt');
  }
  return uit;
};

type Monster = {naam: string; soort: 'lijn' | 'vlak' | 'punten'; punten: Plek[]; van: number; tot: number};
/** Punten die samen de vorm voorstellen, met de tijd waarin de kijker hem moet kunnen zien. */
const monsters = (t: GeoGetimed, atlas: Atlas, geo: Bestanden): Monster[] => {
  const {g} = t;
  const k = maakKlaar(t, atlas, geo);
  const titel = 'titel' in g ? g.titel : t.d!.titel;
  const lijn = (l: Lijn): Plek[] => Array.from({length: 25}, (_, i) => opLijn(l, (l.lengte * i) / 24));
  const duur = {van: t.van, tot: t.tot};
  const uit: Monster[] = [];
  if (g.soort === 'waarden') uit.push({naam: titel, soort: 'punten', punten: k.posten.filter((p) => !g.toon || g.toon.includes(p.w.naam)).map((p) => p.plaats), ...duur});
  if (g.soort === 'stromen') uit.push({naam: titel, soort: 'lijn', punten: k.posten.flatMap((p) => lijn(maakLijn([g.midden, p.plaats]))), ...duur});
  if (g.soort === 'reis') {
    // Na een omleiding gaat het om de nieuwe weg.
    const om = g.omleiding ? t.op[g.omleiding.bij] : t.tot;
    uit.push({naam: titel, soort: 'lijn', punten: k.lijnen.flatMap(lijn), van: t.van, tot: om});
    if (k.omleiding) uit.push({naam: `omleiding van ${titel}`, soort: 'lijn', punten: lijn(k.omleiding), van: om, tot: t.tot});
  }
  if (g.soort === 'ontwikkeling') k.vormen.forEach((v, i) => uit.push({naam: `${titel}, ${g.stappen[i].tijd}`, soort: v.open ? 'lijn' : 'vlak', punten: v.open ? lijn(maakLijn(v.ringen[0])) : vulpunten(v.ringen), van: k.stap[i], tot: k.stap[i + 1] ?? t.tot}));
  if (g.soort === 'status' || g.soort === 'vergelijk') uit.push({naam: titel, soort: 'vlak', punten: vulpunten(g.soort === 'status' ? k.vormen[0].ringen : k.vormen[0].ringen), ...duur});
  if (g.soort === 'stormbaan') uit.push({naam: titel, soort: 'punten', punten: g.punten.map((p) => p.plaats), ...duur});
  if (g.soort === 'weerfront') uit.push({naam: titel, soort: 'lijn', punten: lijn(k.lijnen[0]), ...duur});
  if (g.soort === 'straal' && g.naar) uit.push({naam: titel, soort: 'lijn', punten: lijn(maakLijn([g.plaats, g.naar])), ...duur});
  else if (g.soort === 'straal' || g.soort === 'vulkaan' || g.soort === 'beving') uit.push({naam: titel, soort: 'punten', punten: [g.plaats], ...duur});
  if (g.soort === 'reconstructie') g.stappen.forEach((s, i) => s.plaats && uit.push({naam: `${titel}, ${s.tijd}`, soort: 'punten', punten: [s.plaats], van: k.stap[i], tot: k.stap[i + 1] ?? t.tot}));
  // Een vergelijking schuift naar haar plek toe, dus daar telt het vlak op de eindplek.
  if (g.soort === 'vergelijk') uit[uit.length - 1] = {...uit[uit.length - 1], soort: 'punten', punten: [g.naar]};
  return uit.filter((m) => m.punten.length && m.tot > m.van);
};

const raakt = (a: Doos, b: Doos, lucht = 0) => a[0] < b[2] + lucht && a[2] > b[0] - lucht && a[1] < b[3] + lucht && a[3] > b[1] - lucht;
const STAP = 5;

/** Alles bij elkaar, voor de hele film. Draait vóór de render en in het overzicht. */
export const controleerGeo = (a: Aflevering, t: Tijdlijn, atlas: Atlas, geo: Bestanden, vak: Vak, beelden: Beelden): Uitslag => {
  const samen = (a.cameravoering?.versie ?? 0) >= 2;
  const uit: Uitslag = {fouten: [], vragen: []};
  const rijen = a.scenes.map((_, i) => geoOpKlok(a, t, i));
  const alle = rijen.flat();
  const koppen = kopkaarten(a, t);
  const openingTot = (f: number) => bezetTot(koppen, a.opening ? Math.round(zoekMoment(t.scenes[0], a.opening.tot) * FPS) : 0, f);
  const camera = maakCamerapad(a, t);
  const opLand = alle.length ? landzoeker(atlas) : () => false;
  a.scenes.forEach((s, i) => {
    const rij = rijen[i];
    if (!rij.length) return;
    const bezet = bezetting(a, t, i, vak, beelden);
    /** Deel van de punten dat in beeld is en nergens achter zit, en wat ervoor staat. */
    const zicht = (punten: Plek[], naam: string, f: number) => {
      const lens = maakLens(camera.stand(f / FPS));
      const voor = bezet(f).filter((b) => !b.mag.includes(naam));
      const door = new Set<string>();
      let [vrij, beeld] = [0, 0];
      for (const p of punten) {
        const q = projecteer(lens, bol(...p));
        if (!q || q[0] < 0 || q[0] > 1080 || q[1] < 60 || q[1] > 1500) continue;
        beeld++;
        const b = voor.find((v) => q[0] > v.doos[0] && q[0] < v.doos[2] && q[1] > v.doos[1] && q[1] < v.doos[3]);
        if (b) door.add(b.door);
        else vrij++;
      }
      return {vrij: vrij / punten.length, beeld: beeld / punten.length, door};
    };
    for (const q of rij) {
      const naam = `${s.id}: geo-effect "${q.g.soort}"`;
      const vorm = keurVorm(q, atlas, geo, opLand);
      uit.fouten.push(...vorm.fouten.map((m) => `${naam}: ${m}.`));
      uit.vragen.push(...vorm.vragen.map((m) => `${naam}: ${m}.`));
      for (const m of monsters(q, atlas, geo)) {
        const eis = ZICHT[m.soort];
        const nodig = Math.min(ZICHT.seconden, ((m.tot - m.van) / FPS) * 0.5);
        let [reeks, langst, best, bestBeeld] = [0, 0, 0, 0];
        const door = new Set<string>();
        for (let f = m.van; f < m.tot; f += STAP) {
          const z = zicht(m.punten, m.naam, f);
          z.door.forEach((d) => door.add(d));
          best = Math.max(best, z.vrij);
          bestBeeld = Math.max(bestBeeld, z.beeld);
          reeks = z.vrij >= eis ? reeks + STAP / FPS : 0;
          langst = Math.max(langst, reeks);
        }
        if (langst >= nodig) continue;
        const wat = {lijn: 'van de lijn', vlak: 'van het gebied', punten: 'van de plekken'}[m.soort];
        uit.fouten.push(bestBeeld < eis ? `${naam}: van "${m.naam}" komt hooguit ${Math.round(bestBeeld * 100)}% ${wat} in beeld. Zet de camera ruimer of anders.`
          : `${naam}: van "${m.naam}" is hooguit ${Math.round(best * 100)}% ${wat} vrij, en maar ${langst.toFixed(1)} s genoeg. ${door.size ? `${[...door].join(' en ')} staat ervoor. Kies een andere compositie, verplaats de camera of zet "${m.naam}" in magBedekken met een reden.` : 'De rest valt buiten beeld. Laat de camera langer staan of zet hem ruimer.'}`);
      }
    }
    // Labels: elk getal moet lang genoeg vrij en leesbaar zijn. Vanaf versie 2 plaatst de film namen en getallen samen en keurt
    // src/themas/nos/labelcontrole.ts die plaatsing. De strook wordt hier in beide gevallen nagekeken.
    const tijd = new Map<string, {tekst: string; aan: number; vrij: number; door: Set<string>}>();
    const [van, tot] = [Math.min(...rij.map((q) => q.van)), Math.max(...rij.map((q) => q.tot))];
    for (let f = van; f < tot; f += STAP) {
      const lens = maakLens(camera.stand(f / FPS));
      const voor = bezet(f);
      const strook = strookVan(rij, f, openingTot(f));
      if (strook) for (const b of voor) if (raakt(strookDoos(strook, vak.strook, samen), b.doos) && !b.mag.includes('strook')) {
        const q = tijd.get('strook') ?? {tekst: 'de strook met bron en titel', aan: 0, vrij: 0, door: new Set()};
        q.aan += STAP / FPS;
        q.door.add(b.door);
        tijd.set('strook', q);
      }
      if (!samen) for (const l of alleLabels(rij, f, lens, atlas, geo, vak.strook, openingTot(f))) {
        if (l.dekking < 0.5) continue;
        const q = tijd.get(l.id) ?? {tekst: l.boven ? `${l.boven} ${l.tekst}` : l.tekst, aan: 0, vrij: 0, door: new Set<string>()};
        const b = voor.find((v) => raakt(l.doos, v.doos) && !v.mag.includes(l.boven ?? l.tekst));
        q.aan += STAP / FPS;
        if (b) q.door.add(b.door);
        else q.vrij += STAP / FPS;
        tijd.set(l.id, q);
      }
    }
    for (const q of tijd.values()) if (q.door.size && q.vrij < Math.min(ZICHT.label, q.aan / 2)) uit.fouten.push(`${s.id}: "${q.tekst}" is ${q.aan.toFixed(1)} s te zien en ${q.vrij.toFixed(1)} s vrij. ${[...q.door].join(' en ')} staat ervoor.`);
    if (!samen) for (const q of rij) for (const n of q.focus) if (Array.from({length: Math.ceil((n.tot - n.van) / STAP)}, (_, j) => n.van + j * STAP).every((f) => {
      const l = alleLabels(rij, f, maakLens(camera.stand(f / FPS)), atlas, geo, vak.strook, openingTot(f)).find((x) => x.boven === n.deel);
      return !l || bezet(f).some((v) => raakt(l.doos, v.doos));
    }) && inFocus(q, n.deel, n.van)) uit.vragen.push(`${s.id}: "${n.deel}" krijgt de aandacht, maar zijn getal is dan niet op de kaart te zien.`);
    if (s.visuals.some((v) => !v.compositie && !v.samen)) uit.fouten.push(`${s.id}: geef elke visual een compositie. Zonder vaste plek is niet na te gaan of het geo-effect vrij blijft.`);
  });
  // De bestaande lijnen en rood gekleurde landen krijgen dezelfde blik, als vraag. Oudere afleveringen veranderen daar niet door.
  a.scenes.forEach((s, i) => {
    if (!s.visuals.some((v) => v.compositie)) return;
    const bezet = bezetting(a, t, i, vak, beelden);
    const kijk = (naam: string, punten: Plek[], van: number, tot: number, eis: number, wat: string) => {
      let [best, som, n] = [0, 0, 0];
      for (let f = van; f < tot; f += STAP) {
        const lens = maakLens(camera.stand(f / FPS));
        const in_ = punten.flatMap((p) => { const q = projecteer(lens, bol(...p)); return q && q[0] > 0 && q[0] < 1080 && q[1] > 60 && q[1] < 1500 ? [q] : []; });
        if (in_.length < punten.length * 0.2) continue;
        const voor = bezet(f).filter((b) => !b.mag.includes(naam));
        const vrij = in_.filter((q) => !voor.some((v) => q[0] > v.doos[0] && q[0] < v.doos[2] && q[1] > v.doos[1] && q[1] < v.doos[3])).length / in_.length;
        best = Math.max(best, vrij); som += vrij; n++;
      }
      if (n && best < eis) uit.vragen.push(`${s.id}: ${wat} "${naam}" is hooguit ${Math.round(best * 100)}% vrij van visuals, gemiddeld ${Math.round((som / n) * 100)}%.`);
    };
    const op = (m: string) => Math.round(zoekMoment(t.scenes[i], m) * FPS);
    s.uitlichten.forEach((u) => {
      const code = codeVan(atlas, u.gebied);
      const v = code && landVorm(atlas, code);
      if (v) kijk(u.gebied, vulpunten(v.ringen), op(u.bij), u.tot ? op(u.tot) : Math.round(t.scenes[i].eind * FPS), ZICHT.vlak, 'het land');
    });
  });
  return uit;
};
