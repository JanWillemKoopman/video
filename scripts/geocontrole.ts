import {existsSync, readFileSync} from 'node:fs';
import {geobestanden, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {controleerGeo, type Uitslag} from '../src/geo/controle.ts';
import {landVorm, type Bestanden} from '../src/geo/plan.ts';
import {maakAtlas, type Atlas} from '../src/kaart/atlas.ts';
import {keurVoorwerpen} from '../src/objectcontrole.ts';
import {keurUitspraken} from '../src/uitspraken.ts';
import type {Beelden} from '../src/visuals/kaartruimte.ts';
import type {Vak} from '../src/visuals/stijl.ts';

let atlas: Atlas | undefined;
export const leesAtlas = () => (atlas ??= maakAtlas(JSON.parse(readFileSync('public/kaart/atlas.json', 'utf8'))));
/** De geobestanden van een aflevering, uit haar eigen map of uit die van `basis`. */
export const leesGeo = (naam: string, a: Aflevering): Bestanden => Object.fromEntries([...new Set(a.scenes.flatMap(geobestanden))].map((id) => {
  const pad = [naam, a.basis].filter(Boolean).map((m) => `public/geo/${m}/${id}.json`).find((p) => existsSync(p));
  if (!pad) throw new Error(`Geobestand "${id}" ontbreekt in public/geo/${naam}/. Maak het met scripts/geodata.py.`);
  return [id, JSON.parse(readFileSync(pad, 'utf8'))];
}));
/** Controleert alles wat er op de kaart gebeurt met de echte vormen, camera en woordtijden. */
export const keurKaart = (naam: string, a: Aflevering, t: Tijdlijn, vak: Vak, beelden: Beelden): Uitslag => {
  const uit = controleerGeo(a, t, leesAtlas(), leesGeo(naam, a), vak, beelden);
  const atlas = leesAtlas();
  const schepen = a.scenes.some((s) => s.objecten.some((o) => 'vorm' in o && (o.vorm === 'schip' || o.vorm === 'tanker')));
  const los = keurVoorwerpen(a, t, vak, beelden, schepen ? Object.keys(atlas.fijn.vlak).flatMap((c) => landVorm(atlas, c)?.ringen ?? []) : []);
  const zegt = keurUitspraken(a, t);
  return {fouten: [...uit.fouten, ...los.fouten, ...zegt.fouten], vragen: [...uit.vragen, ...los.vragen, ...zegt.vragen]};
};
