import type {Scene, Tijdlijn} from '../aflevering.ts';
import {FPS} from '../maten.ts';

const kaal = (s: string) => s.toLowerCase().replace(/^[^\p{L}\p{N}$£€]+|[^\p{L}\p{N}%]+$/gu, '').replace(/['’]s$/, '');
export type Woordgroep = {van: number; tot: number; woorden: {tekst: string; van: number; accent: boolean}[]};
/** Hooguit drie woorden tegelijk. Een groep breekt op een leesteken en is weg zodra de volgende begint. */
export const maakWoordgroepen = (scenes: Pick<Scene, 'accent'>[], tijdlijn: Tijdlijn): Woordgroep[] => {
  const uit: Woordgroep[] = [];
  tijdlijn.scenes.forEach((s, i) => {
    const fel = new Set(scenes[i].accent.flatMap((a) => a.split(/\s+/)).map(kaal));
    for (const z of s.zinnen) {
      let nu: Woordgroep | undefined;
      for (const w of z.woorden) {
        const lang = nu ? nu.woorden.reduce((n, x) => n + x.tekst.length + 1, 0) + w.woord.length : 0;
        if (!nu || nu.woorden.length === 3 || lang > 21 || /[,.;:?!]$/.test(nu.woorden.at(-1)!.tekst)) uit.push((nu = {van: Math.round(w.begin * FPS), tot: 0, woorden: []}));
        nu.woorden.push({tekst: w.woord, van: Math.round(w.begin * FPS), accent: fel.has(kaal(w.woord))});
        nu.tot = Math.round((w.eind + 0.3) * FPS);
      }
    }
  });
  uit.forEach((g, i) => (g.tot = uit[i + 1] ? Math.min(g.tot, uit[i + 1].van) : g.tot));
  return uit;
};
