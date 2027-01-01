import {volgMoment, zoekMoment, type Aflevering, type Tijdlijn} from '../aflevering.ts';
import {isVervolg, vervolgVan} from '../doorloop.ts';
import {FPS} from '../maten.ts';
import {VOOR_WISSEL} from '../visuals/leesvenster.ts';
import type {GeoGetimed} from './plan.ts';
import {heeftGegevens, woordenVan} from './soorten.ts';

/** De geo-effecten van één bericht op de klok van de film. Het tijdplan en de controle vóór de render lezen allebei dit. */
export const geoOpKlok = (a: Aflevering, t: Tijdlijn, i: number): GeoGetimed[] => {
  const [s, tijd] = [a.scenes[i], t.scenes[i]];
  const frame = (sec: number) => Math.round(sec * FPS);
  const op = (m: string) => frame(zoekMoment(tijd, m));
  const laatste = i === a.scenes.length - 1;
  const eind = frame(tijd.eind);
  // Met visuals dooft alle oude kaartinformatie net voor de wissel van bericht. Dezelfde regel als in plan.ts.
  const schoon = a.scenes.some((x) => x.visuals.length > 0) && !laatste;
  const eindVenster = laatste && a.volg ? frame(volgMoment(a, t)) : eind;
  return s.geo.map((g) => {
    const d = heeftGegevens(g) ? s.gegevens.find((x) => x.id === g.gegevens) : undefined;
    // In de outro staat er geen kaartinformatie meer, ook als `tot` een woord uit de slotzin is.
    const verder = vervolgVan(a.scenes, i, 'geo', g);
    const einde = verder.i > i ? geoOpKlok(a, t, verder.i)[a.scenes[verder.i].geo.indexOf(verder.o)].tot : Math.min(g.tot ? op(g.tot) : eindVenster + (laatste ? 0 : 16), laatste && a.outro ? eindVenster : Infinity);
    // Heeft een grafiek met dezelfde cijfers een focus, dan licht de kaart op hetzelfde moment hetzelfde land uit.
    const mee = d ? s.visuals.filter((v) => v.gegevens === d.id).flatMap((v) => v.effecten.flatMap((e) => (e.soort === 'focus' ? [{deel: e.doel.deel, van: op(e.bij) - frame(e.eerder), tot: e.tot ? op(e.tot) : v.tot ? op(v.tot) : einde}] : []))) : [];
    const eigen = heeftGegevens(g) ? g.focus.map((q) => ({deel: q.deel, van: op(q.bij), tot: q.tot ? op(q.tot) : einde})) : [];
    return {g, d, van: i === 0 && !a.intro && g.bij === 'begin' ? -30 : op(g.bij) - frame(g.eerder), tot: schoon && verder.i === i ? Math.min(einde, eind - VOOR_WISSEL) : einde, ...(isVervolg(a.scenes, i, 'geo', g) ? {vervolg: true} : {}),
      op: Object.fromEntries([...woordenVan(g), ...(d?.waarden.flatMap((w) => w.bij ?? []) ?? [])].map((m) => [m, op(m)])), focus: [...eigen, ...mee]};
  });
};
