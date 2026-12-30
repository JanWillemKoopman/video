import {leestijd, momentenVan} from './visuals/soorten.ts';
import {ACTIES, objectMomenten, zoekMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';

/** Grenzen van het verhaaltemplate in seconden, afgeleid van de geanalyseerde voorbeelden. Zie docs/verhaal.md. */
export const RITME = {zonderTweedeBeeld: 1.6, zonderNieuws: 3.2, zonderHandeling: 1.2};

/** Hoe lang elke visual van een bericht echt te zien is, tot de volgende begint, en hoeveel leestijd hij vraagt. */
export const leesduur = (a: Aflevering, t: Tijdlijn, i: number) => {
  const tijd = t.scenes[i];
  const einde = a.volg && i === a.scenes.length - 1 ? zoekMoment(tijd, a.volg.bij) : tijd.eind;
  const rij = a.scenes[i].visuals.map((v) => ({v, van: Math.max(0, zoekMoment(tijd, v.bij) - v.eerder), tot: v.tot ? zoekMoment(tijd, v.tot) : einde})).sort((x, y) => x.van - y.van);
  return rij.map(({v, van, tot}, k) => ({soort: v.soort, van, nodig: leestijd(v), duur: Math.min(tot, (rij[k + 1]?.van ?? Infinity) - 0.13) - van}));
};

/**
 * Rekent vóór de render na of het beeld nergens stilvalt. Drie dingen tellen: er staat bijna altijd een tweede beeld,
 * er komt steeds iets nieuws bij en er loopt altijd minstens één animatie op de kaart.
 */
export const controleerRitme = (a: Aflevering, t: Tijdlijn): string[] => {
  const uit: string[] = [];
  const einde = a.volg ? zoekMoment(t.scenes.at(-1)!, a.volg.bij) : t.duur;
  const begin = a.opening ? zoekMoment(t.scenes[0], a.opening.tot) : 0;
  const tweede: [number, number][] = [];
  const handeling: [number, number][] = [];
  const nieuw: number[] = [begin, einde];
  a.scenes.forEach((s, i) => {
    const tijd = t.scenes[i];
    const op = (m: string) => zoekMoment(tijd, m);
    const duur = (o: {bij: string; eerder: number; tot?: string}): [number, number] => [op(o.bij) - o.eerder, o.tot ? op(o.tot) : tijd.eind];
    for (const o of [...s.vensters, ...s.kaartjes, ...s.visuals]) tweede.push(duur(o));
    for (const o of s.alleenKaart) tweede.push([op(o.bij), o.tot ? op(o.tot) : tijd.eind]);
    for (const {soort, nodig, duur: d} of leesduur(a, t, i)) if (d < 0.8 * nodig) uit.push(`${s.id}: visual "${soort}" staat ${d.toFixed(1)} s in beeld en heeft ongeveer ${nodig.toFixed(1)} s nodig om te lezen.`);
    for (const o of s.objecten) if ('bij' in o && (ACTIES.includes(o.soort) || o.soort === 'vlag')) handeling.push(duur(o));
    nieuw.push(...s.camera.map((c) => op(c.op)));
    for (const o of [...s.vensters, ...s.kaartjes, ...s.objecten, ...s.markeringen, ...s.tekens]) if ('bij' in o) nieuw.push(op(o.bij) - ('eerder' in o ? o.eerder : 0));
    nieuw.push(...s.visuals.map((v) => op(v.bij) - v.eerder), ...s.visuals.flatMap(momentenVan).map(op));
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
  gaten(handeling, RITME.zonderHandeling, 'loopt er geen animatie op de kaart');
  const rij = nieuw.filter((n) => n >= begin && n <= einde).toSorted((x, y) => x - y);
  rij.forEach((n, i) => { if (i && n - rij[i - 1] > RITME.zonderNieuws) uit.push(`${waar(rij[i - 1])}: van ${rij[i - 1].toFixed(1)} tot ${n.toFixed(1)} s komt er niets nieuws in beeld.`); });
  return uit;
};
