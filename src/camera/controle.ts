import {volgMoment, zoekMoment} from '../aflevering.ts';
import {maakCamerapad, weglengte} from '../kaart/camera.ts';
import {maakLens} from '../kaart/projectie.ts';
import {FPS} from '../maten.ts';
import {maakBezet, meet, randTeZien, zetHaalbaar, type Meting} from './kader.ts';
import {inhoud, type Onderwerp} from './onderwerpen.ts';
import {geldend, metToon, type Invoer} from './plan.ts';
import {GRENS} from './soorten.ts';

/**
 * Meet de camera na op de hele film, elke drie frames, dus ook tijdens bewegingen en terwijl een visual verschuift. Een plek die
 * later wel te zien is, maakt een gat eerder in het bericht niet goed: elk aaneengesloten stuk telt apart.
 *
 *   fout          stopt de render
 *   waarschuwing  vraagt om zelf te kijken
 *   suggestie     mag blijven liggen
 */
export type Camerauitslag = {fouten: string[]; waarschuwingen: string[]; suggesties: string[]};
export type Camerameting = {/** Deel van de rusttijd waarin elke kern vrij en groot genoeg is. */ goed: number; /** Langste gat in seconden. */ dip: number; bewegingen: number; /** Seconden dat de camera tussen de berichten in beweegt. */ onderweg: number; kleinste: number};
/** Een kern waarvan minder dan dit te zien is, is voor de kijker weg. */
const WEG = 0.35;
const STAP = 3;

/** De onderwerpen die op een frame gelden, met de opdracht van het shot waar dat frame in valt. */
export const maakOnderwerpen = (inv: Invoer, i: number) => {
  const {a, t, atlas, geo} = inv;
  const [s, tijd] = [a.scenes[i], t.scenes[i]];
  const einde = a.volg && i === a.scenes.length - 1 ? Math.round(volgMoment(a, t) * FPS) : Math.round(tijd.eind * FPS);
  const alle = zetHaalbaar(inhoud(a, t, i, atlas, geo));
  const shots = s.camera.map((c) => ({van: Math.round((zoekMoment(tijd, c.op) - c.eerder) * FPS), c})).sort((x, y) => x.van - y.van).map((x, k, rij) => {
    const tot = rij[k + 1]?.van ?? einde;
    return {...x, tot, alle: x.c.toon ? metToon(alle, x.c.toon, inv, i, x.van, tot) : alle};
  });
  return {einde, shots, op: (n: number) => shots.findLast((x) => n >= x.van) ?? shots[0]};
};

export const controleerCamera = (inv: Invoer): {uitslag: Camerauitslag; meting: Camerameting} => {
  const {a, t} = inv;
  const pad = maakCamerapad(a, t);
  const uitslag: Camerauitslag = {fouten: [], waarschuwingen: [], suggesties: []};
  let [goed, telt, dip, kleinste] = [0, 0, 0, Infinity];
  const sec = (n: number) => (n / FPS).toFixed(1);
  a.scenes.forEach((s, i) => {
    const bezet = maakBezet(a, t, i, inv.vak, inv.beelden);
    const {einde, shots, op} = maakOnderwerpen(inv, i);
    const stem = Math.round(t.scenes[i].zinnen[0].begin * FPS);
    const beweegt = (n: number) => pad.delen.some((d) => n / FPS > d.van && n / FPS < d.tot);
    type Gat = {van: number; frames: number; rust: number; door: Set<string>};
    const gaten = new Map<Onderwerp, Gat & {weg: Gat}>();
    const groot = new Map<Onderwerp, {som: number; keer: number}>();
    const half = new Map<string, [number, number]>();
    const nieuw = (n: number): Gat => ({van: n, frames: 0, rust: 0, door: new Set()});
    const sluit = (o: Onderwerp, g: Gat, zwaar: boolean) => {
      // Tijdens een beweging mag iets even buiten beeld zijn. Daarna is er nog maar kort geduld.
      const [max, metVlucht] = zwaar ? [1, 1.9] : [GRENS.dip, 1.6];
      if (!zwaar) dip = Math.max(dip, g.rust / FPS);
      if (g.rust <= max * FPS && g.frames <= metVlucht * FPS) return;
      const m = `${s.id}: "${o.naam}" is vanaf ${sec(g.van)} s ${sec(g.frames)} s ${zwaar ? 'niet' : 'maar deels'} te zien, door ${[...g.door].join(' en ')}`;
      (zwaar ? uitslag.fouten : uitslag.waarschuwingen).push(m);
    };
    for (let n = stem; n < einde; n += STAP) {
      const stand = pad.stand(n / FPS);
      const lens = maakLens(stand);
      const [voor, rustig, shot] = [bezet(n), !beweegt(n), op(n)];
      const kern: Meting[] = [];
      const nu = new Map(geldend(shot.alle, n).map((r) => [r.o, r.prio]));
      for (const o of shot.alle) {
        const prio = nu.get(o) ?? 4;
        const actief = n >= o.van + 4 && n < o.tot - 2 && o.soort !== 'foto';
        if (!actief || prio > 2) { const g = gaten.get(o); if (g) { sluit(o, g.weg, true); if (g.weg.frames <= 1.9 * FPS && g.weg.rust <= FPS) sluit(o, g, false); gaten.delete(o); } continue; }
        const m = meet(o, prio, stand, voor, lens);
        if (prio === 2) { const h = half.get(o.naam) ?? [0, 0]; half.set(o.naam, [h[0] + Number(m.zicht < GRENS.zicht[2]), h[1] + 1]); }
        if (prio === 1) {
          kern.push(m);
          if (rustig && (o.soort !== 'punt' || o.maat)) { const q = groot.get(o) ?? {som: 0, keer: 0}; groot.set(o, {som: q.som + m.maat, keer: q.keer + 1}); }
        }
        const g = gaten.get(o) ?? {...nieuw(n), weg: nieuw(n)};
        const mis = prio === 1 && m.zicht < GRENS.zicht[1];
        if (mis) { if (!g.frames) g.van = n; g.frames += STAP; g.rust += rustig ? STAP : 0; m.door.forEach((d) => g.door.add(d)); }
        else if (g.frames) { sluit(o, g, false); Object.assign(g, nieuw(n)); }
        if (mis && m.zicht < WEG) { const w = g.weg; if (!w.frames) w.van = n; w.frames += STAP; w.rust += rustig ? STAP : 0; m.door.forEach((d) => w.door.add(d)); }
        else if (g.weg.frames) { sluit(o, g.weg, true); g.weg = nieuw(n); }
        gaten.set(o, g);
      }
      if (rustig && kern.length) {
        telt++;
        const vormen = kern.filter((m) => m.maat > 0);
        const maat = vormen.length ? Math.max(...vormen.map((m) => m.maat)) : GRENS.goed;
        if (kern.every((m) => m.zicht >= GRENS.zicht[1]) && maat >= GRENS.klein) goed++;
      }
      // Een satellietbeeld waarvan je de rand ziet, is een plakker op de kaart. Van veraf is dat gewoon een klein vak, en tijdens de vlucht mag het.
      if (rustig) for (const o of shot.alle) if (o.vak && n >= o.van && n < o.tot && stand.breedte < (o.vak[2] - o.vak[0]) * 111 * 1.6 && randTeZien(stand, o.vak)) {
        const m = `${s.id}: de rand van satellietbeeld "${o.naam}" is te zien. Kom dichterbij of leg een groter beeld vast`;
        if (!uitslag.fouten.includes(m)) uitslag.fouten.push(m);
      }
    }
    for (const [o, g] of gaten) { sluit(o, g.weg, true); if (g.weg.frames <= 1.9 * FPS && g.weg.rust <= FPS) sluit(o, g, false); }
    const maten = [...groot].map(([o, q]) => ({naam: o.naam, maat: q.som / q.keer}));
    if (maten.length) {
      const top = maten.reduce((x, y) => (y.maat > x.maat ? y : x));
      kleinste = Math.min(kleinste, top.maat);
      if (top.maat < GRENS.klein) uitslag.fouten.push(`${s.id}: niets van de kern is groter dan ${Math.round(top.maat / 3)} pixels op een telefoon. Kies een kleinere kern of verdeel hem over twee shots`);
      for (const m of maten) if (m !== top && m.maat < GRENS.klein) uitslag.suggesties.push(`${s.id}: "${m.naam}" is op een telefoon maar ${Math.round(m.maat / 3)} pixels groot. Een label of marker is dan genoeg, een gekleurd vlak zegt weinig`);
    }
    for (const [naam, [mis, keer]] of half) if (keer > 8 && mis > keer / 2) uitslag.suggesties.push(`${s.id}: "${naam}" staat ${Math.round((100 * mis) / keer)}% van zijn tijd als achtergrond niet of half in beeld`);
    for (const o of new Set(shots.flatMap((x) => x.alle))) for (const w of o.wissels ?? []) {
      if (w >= einde || w <= stem) continue;
      const [x, y] = [pad.stand(Math.max(stem, w - GRENS.vergelijk * FPS) / FPS), pad.stand(Math.min(einde - 1, o.tot - 1, w + GRENS.vergelijk * FPS) / FPS)];
      if (Object.keys(x).some((k) => Math.abs(x[k as keyof typeof x] - y[k as keyof typeof y]) > 1e-6)) {
        const m = `${s.id}: de camera beweegt rond de wissel van satellietbeeld "${o.naam}" op ${sec(w)} s. Dan lijkt het gebied zelf te groeien of te krimpen. Laat hem vaststaan`;
        if (!uitslag.fouten.includes(m)) uitslag.fouten.push(m);
      }
    }
    shots.forEach((x, k) => {
      const eind = pad.delen.find((d) => Math.abs(d.van * FPS - x.van) < 2)?.tot;
      if (eind !== undefined && x.tot / FPS - eind < GRENS.stil - 0.01) uitslag.waarschuwingen.push(`${s.id}: de camera staat na "${x.c.op}" maar ${(x.tot / FPS - eind).toFixed(1)} s stil`);
      if (k && eind !== undefined) {
        const snelheid = weglengte(pad.stand(x.van / FPS), pad.stand(eind)) / (eind - x.van / FPS);
        if (snelheid > GRENS.pad * 1.02) uitslag.waarschuwingen.push(`${s.id}: de beweging op "${x.c.op}" is te snel om te volgen`);
      }
    });
  });
  // Elk frame moet aansluiten op het vorige. De snelheid mag oplopen, maar nooit springen.
  let vorige = 0;
  for (let n = 1; n < Math.round(t.duur * FPS); n++) {
    const v = weglengte(pad.stand((n - 1) / FPS), pad.stand(n / FPS)) * FPS;
    if (Math.abs(v - vorige) > 2.6 || v > 14) uitslag.fouten.push(`de camera springt op ${sec(n)} s`);
    vorige = v;
  }
  // Een langere film heeft vanzelf meer bewegingen. Het gaat om de bewegingen binnen een bericht.
  const binnen = pad.delen.filter((d) => t.scenes.some((x) => d.van > x.zinnen[0].begin && d.van < x.eind));
  return {uitslag, meting: {goed: telt ? goed / telt : 1, dip, bewegingen: binnen.length, onderweg: binnen.reduce((x, d) => x + d.tot - d.van, 0), kleinste}};
};
