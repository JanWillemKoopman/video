import {FPS} from './maten.ts';
import {openingVan} from './opening.ts';
import {KOP_NA, kopkaarten} from './wissel.ts';
import {isUitleg} from './formaten.ts';
import {botsingen, EFFECTEN, type Aandacht, type Effect, type KaartEffect} from './visuals/effecten.ts';
import {eersteStart, leesvenster, RUST} from './visuals/leesvenster.ts';
import {aardVan, COMPOSITIES, VERPLAATS, WACHT, zetOpRij} from './visuals/composities.ts';
import {momentenVan} from './visuals/soorten.ts';
import {woordenVan} from './geo/soorten.ts';
import {ACTIES, objectMomenten, volgMoment, zoekMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';

/** Grenzen van het verhaaltemplate in seconden, afgeleid van de geanalyseerde voorbeelden. Zie docs/verhaal.md. */
export const RITME = {zonderTweedeBeeld: 1.6, zonderNieuws: 3.2, zonderHandeling: 1.2, rustpunt: 3,
  /** Zo lang mag één echte clip doorlopen zonder snede of iets nieuws op de kaart. Een lopende clip beweegt zelf, een foto niet. */ clip: 5,
  /** Een clip met `mens` is het gekozen menselijke moment. Dat duurt vier tot zes seconden en mag uit één beeld bestaan, zie docs/video-first.md. */ mens: 6.5};

/**
 * Hoe lang elke visual van een bericht echt te lezen is, op de klok van de film. Een visual stopt als de volgende begint
 * en de eerste van een bericht wacht tot de kaartinformatie van het vorige bericht weg is, net als in src/plan.ts.
 */
export const leesduur = (a: Aflevering, t: Tijdlijn, i: number) => {
  const tijd = t.scenes[i];
  const op = (m: string) => zoekMoment(tijd, m);
  const einde = a.volg && i === a.scenes.length - 1 ? volgMoment(a, t) : tijd.eind;
  const rij = a.scenes[i].visuals.map((v) => ({v, van: Math.max(eersteStart(t, i) / FPS, op(v.bij) - v.eerder), tot: v.tot ? op(v.tot) : einde})).sort((x, y) => x.van - y.van);
  const klaar = zetOpRij(rij, (x) => x.v.samen, RUST / FPS);
  return klaar.map(({v, van: begin, tot, gast}) => {
    // Maakt de hoofdvisual op dit woord eerst plaats, dan komt de tweede visual iets later, net als in maakBanen.
    const plaats = v.samen ? klaar[gast ?? -1]?.v.compositie?.dan.filter((d) => op(d.bij) - 5 / FPS <= begin + 8 / FPS).at(-1) : undefined;
    const van = plaats && COMPOSITIES[plaats.vorm].wacht ? Math.max(begin, op(plaats.bij) + (WACHT - 5) / FPS) : begin;
    // Verplaatsingen tijdens het lezen. Een tweede visual beweegt mee met zijn hoofdvisual, een foto blijft ook dan te zien.
    const stappen = (v.samen ? klaar[gast ?? -1]?.v : v)?.compositie?.dan.filter((d) => op(d.bij) > van + 0.4 && op(d.bij) < tot) ?? [];
    const onrust = ['tekst', 'grafiek'].includes(aardVan(v.soort)) ? (stappen.length * VERPLAATS) / FPS : 0;
    return {v, soort: v.soort, van, tot, ...leesvenster(v, van, tot, op, onrust)};
  });
};
const doelNaam = (d: object) => JSON.stringify(Object.values(d)[0]);
/** Wat in een bericht op welk moment zelf de blik vraagt: effecten op een visual en op de kaart. */
export const aandacht = (a: Aflevering, t: Tijdlijn, i: number): Aandacht[] => {
  const op = (m: string) => zoekMoment(t.scenes[i], m);
  const uit = (e: Effect | KaartEffect, tot: number): Aandacht[] => (EFFECTEN[e.soort].aandacht ? [{naam: EFFECTEN[e.soort].naam, doel: 'doel' in e ? doelNaam(e.doel) : e.soort, van: op(e.bij) - e.eerder, tot: e.tot ? op(e.tot) : tot}] : []);
  return [...leesduur(a, t, i).flatMap(({v, tot}) => v.effecten.flatMap((e) => uit(e, tot))), ...a.scenes[i].effecten.flatMap((e) => uit(e, t.scenes[i].eind))];
};

/**
 * Rekent vóór de render na of het beeld nergens stilvalt. Drie dingen tellen: er staat bijna altijd een tweede beeld,
 * er komt steeds iets nieuws bij en er loopt altijd minstens één animatie op de kaart.
 */
export const controleerRitme = (a: Aflevering, t: Tijdlijn): string[] => {
  const uit: string[] = [];
  const einde = a.volg ? volgMoment(a, t) : t.duur;
  const begin = a.opening ? zoekMoment(t.scenes[0], a.opening.tot) : a.intro ? t.scenes[0].begin : 0;
  const tweede: [number, number][] = [];
  const handeling: [number, number][] = [];
  const clips: [number, number, boolean][] = [];
  const nieuw: number[] = [begin, einde];
  // In de eerste tellen vertelt de bol zelf. Een venster mag daar nog niet staan, zie src/opening.ts.
  const opening = openingVan(a);
  if (opening) { for (const r of [tweede, handeling]) r.push([0, opening.venster + 0.3]); nieuw.push(opening.van, opening.kop, opening.venster); }
  a.scenes.forEach((s, i) => {
    const tijd = t.scenes[i];
    const op = (m: string) => zoekMoment(tijd, m);
    const duur = (o: {bij: string; eerder: number; tot?: string}): [number, number] => [op(o.bij) - o.eerder, o.tot ? op(o.tot) : tijd.eind];
    // Tijdens een wissel vliegt de camera en staat de kop er. Dat is bewust het enige wat er gebeurt.
    if (s.wissel) for (const rij of [tweede, handeling]) rij.push([tijd.begin, isUitleg(a) ? kopkaarten(a, t)[i].tot / FPS : tijd.zinnen[0].begin + KOP_NA]);
    if (s.wissel) nieuw.push(tijd.begin, tijd.zinnen[0].begin);
    for (const o of [...s.vensters, ...s.kaartjes, ...s.visuals]) tweede.push(duur(o));
    // In een explainer legt een grafiek, tijdlijn of document zelf uit, en dan mag de kaart rusten. Dat er steeds iets
    // bijkomt, blijft de eis: een grafiek die stilstaat valt hieronder alsnog op bij "niets nieuws in beeld".
    if (isUitleg(a)) for (const v of s.visuals) if (v.soort !== 'foto') handeling.push(duur(v));
    const slot = i === a.scenes.length - 1 ? a.uitleg?.slotkaart : undefined;
    if (slot) { for (const rij of [tweede, handeling]) rij.push([op(slot.bij), slot.tot ? op(slot.tot) : tijd.eind]); nieuw.push(op(slot.bij), ...slot.regels.map((g) => op(g.bij))); }
    // Lopend nieuwsbeeld is zelf de handeling. Een foto, artikel of grafiek telt hier nooit mee.
    for (const v of s.visuals) if (v.soort === 'video') clips.push([...duur(v), !!v.mens]);
    for (const o of s.alleenKaart) tweede.push([op(o.bij), o.tot ? op(o.tot) : tijd.eind]);
    // Een rustpunt is gekozen stilte: het beeld zelf is dan de handeling. Langer dan RITME.rustpunt valt het alsnog stil.
    for (const o of s.rustpunten) {
      const [van, tot] = [op(o.bij), op(o.tot)];
      if (tot - van > RITME.rustpunt) uit.push(`${s.id}: het rustpunt vanaf "${o.bij}" duurt ${(tot - van).toFixed(1)} s, hooguit ${RITME.rustpunt}.`);
      if (!s.visuals.some((v) => op(v.bij) - v.eerder <= van + 0.1 && (v.tot ? op(v.tot) : tijd.eind) >= tot - 0.1)) uit.push(`${s.id}: bij het rustpunt vanaf "${o.bij}" staat geen beeld dat de tijd vult.`);
      handeling.push([van, Math.min(tot, van + RITME.rustpunt)]);
    }
    for (const {soort, tekort} of leesduur(a, t, i)) for (const m of tekort) uit.push(`${s.id}: visual "${soort}" ${m}.`);
    for (const [x, y] of botsingen(aandacht(a, t, i))) uit.push(`${s.id}: ${x.naam} en ${y.naam} vragen rond ${Math.max(x.van, y.van).toFixed(1)} s tegelijk de aandacht voor iets anders. Laat het ene eindigen waar het andere begint.`);
    for (const o of s.objecten) if ('bij' in o && (ACTIES.includes(o.soort) || o.soort === 'vlag')) handeling.push(duur(o));
    // Een nieuwer luchtbeeld dat over het oude schuift, is ook een handeling op de kaart.
    for (const o of s.objecten) if (o.soort === 'luchtfoto' && o.onthulBij) handeling.push([op(o.onthulBij), o.tot ? op(o.tot) : tijd.eind]);
    // Een geo-effect is altijd een handeling op de kaart, en elk woord waarop het iets doet is nieuw.
    for (const g of s.geo) {
      handeling.push(duur(g));
      nieuw.push(...woordenVan(g).map(op));
    }
    nieuw.push(...s.camera.map((c) => op(c.op)));
    // Een betrokkene die zelf begint te praten is een nieuwe stem. Dan mag het beeld stilstaan, want de kijker moet luisteren.
    s.zinnen.forEach((z, k) => { if (z.origineel) nieuw.push(tijd.zinnen[k].begin); });
    for (const o of [...s.vensters, ...s.kaartjes, ...s.objecten, ...s.markeringen, ...s.tekens]) if ('bij' in o) nieuw.push(op(o.bij) - ('eerder' in o ? o.eerder : 0));
    nieuw.push(...s.markeringen.flatMap((m) => (m.onderregelBij ? [op(m.onderregelBij)] : [])));
    nieuw.push(...s.effecten.map((e) => op(e.bij)), ...s.visuals.map((v) => op(v.bij) - v.eerder), ...s.visuals.flatMap(momentenVan).map(op));
    nieuw.push(...s.objecten.flatMap(objectMomenten).map(op));
  });
  const waar = (s: number) => a.scenes[Math.max(0, t.scenes.findLastIndex((x) => x.begin <= s))].id;
  const gaten = (stukken: [number, number][], grens: number, tekst: string) => {
    let tot = begin;
    for (const [b, e] of [...stukken.toSorted((x, y) => x[0] - y[0]), [einde, einde] as [number, number]]) {
      if (b - tot > grens) uit.push(`${waar(tot)}: van ${tot.toFixed(1)} tot ${b.toFixed(1)} s ${tekst}.`);
      tot = Math.max(tot, Math.min(e, einde));
    }
  };
  gaten(tweede, RITME.zonderTweedeBeeld, 'staat er geen tweede beeld naast de kaart');
  gaten([...handeling, ...clips.map(([b, e]): [number, number] => [b, e])], RITME.zonderHandeling, 'loopt er geen animatie op de kaart');
  const rij = nieuw.filter((n) => n >= begin && n <= einde).toSorted((x, y) => x - y);
  const grens = (van: number, tot: number) => {
    const loopt = clips.filter(([b, e]) => b <= van + 0.1 && e >= tot - 0.1);
    return loopt.some((c) => c[2]) ? RITME.mens : loopt.length ? RITME.clip : RITME.zonderNieuws;
  };
  rij.forEach((n, i) => { if (i && n - rij[i - 1] > grens(rij[i - 1], n)) uit.push(`${waar(rij[i - 1])}: van ${rij[i - 1].toFixed(1)} tot ${n.toFixed(1)} s komt er niets nieuws in beeld.`); });
  return uit;
};
