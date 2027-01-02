import {formaatVan} from './format.ts';
import {zoekMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';

/**
 * De vaste regels voor uitspraken op de kaart, vanaf versie 9 van het format. Wat iemand zegt staat op een uitspraakkaart en nooit in
 * een stempel, er staat er één tegelijk en hij is weg zodra een betrokkene zelf te horen is. De uitleg staat onder Uitspraken in docs/visuals.md.
 */
export const keurUitspraken = (a: Aflevering, t: Tijdlijn): {fouten: string[]; vragen: string[]} => {
  const uit = {fouten: [] as string[], vragen: [] as string[]};
  if (!formaatVan(a.formaat)?.uitspraakkaart) return uit;
  a.scenes.forEach((s, i) => {
    const op = (m: string) => zoekMoment(t.scenes[i], m);
    for (const o of s.objecten) if (o.soort === 'stempel' && o.wie) uit.fouten.push(`${s.id}: stempel "${o.wie}: ${o.tekst}" zegt wat iemand vindt. Zet dat op een uitspraakkaart (visual "uitspraak"), of laat het aan de stem.`);
    const kaarten = s.visuals.flatMap((v) => (v.soort === 'uitspraak' ? [{v, van: op(v.bij), tot: op(v.tot ?? 'eind')}] : []));
    for (const {v, van, tot} of kaarten) {
      t.scenes[i].zinnen.forEach((z) => {
        if (z.origineel && van < z.eind && tot > z.begin) uit.fouten.push(`${s.id}: de uitspraakkaart van ${v.naam} staat er nog terwijl iemand zelf te horen is. Laat hem weggaan op een woord vóór ${z.begin.toFixed(1)} s.`);
      });
      if (v.vorm !== 'instantie' && !v.beeld) uit.vragen.push(`${s.id}: de uitspraakkaart van ${v.naam} heeft geen portret. Een stilstaand beeld uit een gebruikte clip is vaak genoeg.`);
      if (tot - van > 6) uit.vragen.push(`${s.id}: de uitspraakkaart van ${v.naam} staat er ${(tot - van).toFixed(1)} s. Haal hem weg zodra hij gelezen is.`);
    }
    const personen = new Set(kaarten.filter(({v}) => v.vorm === 'citaat').map(({v}) => v.naam));
    if (kaarten.length > 2) uit.vragen.push(`${s.id}: ${kaarten.length} uitspraakkaarten in één bericht. Kies de belangrijkste en laat de rest aan de stem.`);
    if (personen.size === 1 && kaarten.length === 1 && !s.visuals.some((v) => v.soort === 'video' && op(v.bij) > kaarten[0].tot)) uit.vragen.push(`${s.id}: alleen ${[...personen][0]} krijgt een uitspraakkaart. Ziet de kijker de andere kant ook ergens?`);
  });
  return uit;
};
