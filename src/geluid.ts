import {zoekActie, zoekMoment, type Aflevering, type Beeld, type Tijdlijn} from './aflevering.ts';
import {maakCamerapad} from './kaart/camera.ts';
import {FPS} from './maten.ts';

/**
 * De vaste geluidseffecten. Zelf opgewekt met scripts/geluid.py en lokaal bewaard in public/geluid/, dus elke render heeft ze.
 * Het volume is zo gekozen dat de stem op dezelfde plek ruim harder blijft. Een accent kan er met `volume` van afwijken.
 */
export const EFFECTEN = {
  woosh: {pad: 'geluid/woosh.wav', volume: 0.2},
  tik: {pad: 'geluid/tik.wav', volume: 0.3},
  puls: {pad: 'geluid/puls.wav', volume: 0.14},
} as const;

export type Accent = {scene: string; soort: keyof typeof EFFECTEN; bij: string; actie?: string; frame: number; volume: number; pad: string};
/** Origineel geluid van een clip. `stem` zijn de stukken waarin de nieuwslezer praat, in frames. */
export type Bronklank = {scene: string; beeld: string; frame: number; tot: number; pad: string; volume: number; onderStem: number; stem: [number, number][]};

/**
 * Rekent uit op welk frame elk geluid begint. De woordtijden komen uit de stem zelf, dus bij een ander tempo schuift alles mee.
 * De film en de voorvertoning in de Studio gebruiken allebei deze lijst.
 */
export const planGeluid = (a: Aflevering, tijdlijn: Tijdlijn, beelden: Record<string, Beeld> = {}): {accenten: Accent[]; bronnen: Bronklank[]} => {
  const frame = (s: number) => Math.round(s * FPS);
  const klanken = a.scenes.map((s) => s.geluiden.flatMap((g) => ('sterkte' in g ? [] : [g])));
  const pad = klanken.some((k) => k.some((g) => g.actie === 'camera')) ? maakCamerapad(a, tijdlijn) : undefined;
  const praat = tijdlijn.scenes.flatMap((s) => s.zinnen.map((z): [number, number] => [frame(z.begin), frame(z.eind)]));
  const bronnen = a.scenes.flatMap((s, i) => s.vensters.flatMap((v): Bronklank[] => {
    const geluid = beelden[v.beeld]?.geluid;
    if (!v.bronGeluid || !geluid) return [];
    const van = Math.max(0, frame(zoekMoment(tijdlijn.scenes[i], v.bij)) - frame(v.eerder));
    const tot = frame(v.tot ? zoekMoment(tijdlijn.scenes[i], v.tot) : tijdlijn.scenes[i].eind);
    return [{scene: s.id, beeld: v.beeld, frame: van, tot, pad: geluid, ...v.bronGeluid, stem: praat.filter(([b, e]) => e > van && b < tot)}];
  }));
  const accenten = a.scenes.flatMap((s, i) => klanken[i].map((g): Accent => {
    let begin = frame(zoekMoment(tijdlijn.scenes[i], g.bij));
    if (g.actie === 'camera') {
      const vlucht = pad!.vertrek.find((v) => v.scene === i && v.op === g.bij);
      if (!vlucht) throw new Error(`Geluid "${g.soort}" in "${s.id}": op "${g.bij}" staat de camera al klaar, dus er is geen vlucht te horen.`);
      begin = frame(vlucht.van);
    } else if (g.actie) {
      const w = zoekActie(s, g.actie, g.bij)!;
      begin += frame(w.later) - frame(w.eerder);
    }
    begin = Math.max(0, begin);
    const clip = bronnen.find((b) => begin >= b.frame - 6 && begin < b.tot);
    if (clip) throw new Error(`Geluid "${g.soort}" in "${s.id}" valt in het originele geluid van "${clip.beeld}". Laat dat accent weg.`);
    return {scene: s.id, soort: g.soort, bij: g.bij, actie: g.actie, frame: begin, volume: g.volume ?? EFFECTEN[g.soort].volume, pad: EFFECTEN[g.soort].pad};
  }));
  return {accenten, bronnen};
};

/** Volume van een clip op een frame. Tijdens de stem zakt hij weg, met een vloeiende overgang van acht frames. */
export const clipVolume = (b: Bronklank, f: number) => {
  const RAND = 8;
  const dicht = Math.max(0, ...b.stem.map(([van, tot]) => Math.min(1, Math.max(0, 1 - Math.max(van - f, f - tot) / RAND))));
  const rand = Math.min(1, Math.max(0, (f - b.frame) / 3), Math.max(0, (b.tot - f) / RAND));
  return (b.volume + (Math.min(b.volume, b.onderStem) - b.volume) * dicht) * rand;
};
