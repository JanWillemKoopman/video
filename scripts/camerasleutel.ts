import {createHash} from 'node:crypto';
import type {Aflevering, Tijdlijn} from '../src/aflevering.ts';
import type {Bestanden} from '../src/geo/plan.ts';
import type {Beelden} from '../src/visuals/kaartruimte.ts';
import {leesBeelden} from './voorbereiden.ts';

/** De maten van elk beeld, zoals ze in beeld.json staan. Meer heeft de camera niet nodig. */
export const maatVan = (naam: string, a: Aflevering): Beelden => Object.fromEntries(Object.entries(leesBeelden(naam, a.basis)).map(([id, b]) => [id, {breedte: b.breedte, hoogte: b.hoogte, vrij: b.vrijstaand && {pad: b.vrijstaand.bestand, vak: b.vrijstaand.vak}}]));

/**
 * Een vingerafdruk van alles wat de camera raakt: het bericht, de woordtijden, de kaartvormen, de beeldmaten en de uitkomst zelf.
 * Verandert er iets, dan past de vastgelegde camera misschien niet meer bij wat er te zien is en vraagt de render om een nieuwe berekening.
 */
export const sleutelVan = (a: Aflevering, t: Tijdlijn, beelden: Beelden, geo: Bestanden): string => {
  const gebruikt = new Set(JSON.stringify(a.scenes).match(/[\w-]+/g));
  const deel = [
    // Het regieplan is een afspraak op papier. Het verandert niets aan wat er te zien is.
    a.scenes.map(({regieplan: _, ...s}) => s), a.volg, a.intro?.camera, a.formaat,
    t.scenes.map((s) => [s.begin, s.eind, s.zinnen.map((z) => z.woorden.map((w) => [w.begin, w.eind]))]),
    Object.entries(beelden).filter(([id]) => gebruikt.has(id)).map(([id, b]) => [id, b.breedte, b.hoogte, !!b.vrij]).sort(),
    // Het ruimere satellietbeeld ligt alleen onder de vlucht en verandert niets aan wat de camera kiest.
    Object.entries(geo).sort(([x], [y]) => (x < y ? -1 : 1)).map(([id, g]) => [id, 'ruim' in g ? {...g, ruim: undefined} : g]),
  ];
  return createHash('sha256').update(JSON.stringify(deel)).digest('hex').slice(0, 16);
};
