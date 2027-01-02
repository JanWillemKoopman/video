import type {Aflevering, Tijdlijn} from '../../aflevering.ts';
import {ZICHT} from '../../geo/controle.ts';
import type {Bestanden} from '../../geo/plan.ts';
import type {Atlas} from '../../kaart/atlas.ts';
import {maakPlan} from '../../plan.ts';
import {maakVisuals} from '../../visuals/plan.ts';
import type {Beelden} from '../../visuals/kaartruimte.ts';
import {planLabels, samenGeplaatst, type Labelplan} from './labels.ts';
import {maakNadruk} from './nadruk.ts';

/**
 * Kijkt vóór de render of elke naam en elk getal een plek heeft gekregen. Dit is dezelfde plaatsing als in de film. Of het er op het
 * scherm ook echt zo uitziet, meet scripts/schermcontrole.py daarna los hiervan in de gerenderde film.
 */
export type Labeluitslag = {fouten: string[]; waarschuwingen: string[]; plan: Labelplan};
export const controleerLabels = (a: Aflevering, t: Tijdlijn, atlas: Atlas, geo: Bestanden, beelden: Beelden): Labeluitslag | null => {
  if (!samenGeplaatst(a)) return null;
  const tijdplan = maakPlan(a, t, beelden as Parameters<typeof maakPlan>[2], geo);
  const visuals = maakVisuals(tijdplan, true);
  const plan = planLabels(a, tijdplan, atlas, maakNadruk(a, tijdplan, atlas, visuals), visuals, geo);
  const uit: Labeluitslag = {fouten: [], waarschuwingen: [], plan};
  for (const p of plan.verslag) {
    // Een naam die grotendeels op de buren ligt, zegt iets verkeerds, hoe goed hij ook te lezen is.
    if (!p.lijn && (p.vreemd ?? 0) > 0.5) uit.waarschuwingen.push(`"${p.stuk.naam}" ligt vanaf ${(p.stuk.van / 30).toFixed(1)} s voor ${Math.round(100 * p.vreemd!)}% op een ander land, zonder lijn. Kijk of de kijker begrijpt bij welk land hij hoort`);
    if (p.stuk.rang > 1 || p.kon < 0.5) continue;
    const m = `"${p.stuk.naam}" had vanaf ${(p.stuk.van / 30).toFixed(1)} s ${p.kon.toFixed(1)} s kunnen staan en staat er ${p.staat.toFixed(1)} s, door ${p.door.slice(0, 3).join(' en ') || 'de rand'}`;
    // Wat de aflevering zelf noemt, moet te lezen zijn. Een paar tellen wijken voor iets belangrijkers mag.
    if (p.staat < Math.min(ZICHT.label, p.kon * 0.5)) uit.fouten.push(`${m}. Er is geen ruimte. Laat een label eerder ophouden met "tot", geef de visual een andere compositie of haal een naam weg`);
    else if (p.staat < p.kon * 0.6) uit.waarschuwingen.push(m);
  }
  return uit;
};
