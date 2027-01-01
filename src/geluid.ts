import {volgMoment, zoekActie, zoekMoment, type Aflevering, type Beeld, type Tijdlijn} from './aflevering.ts';
import {planBranding, type Merkklank} from './branding.ts';
import {maakCamerapad} from './kaart/camera.ts';
import {FPS} from './maten.ts';
import {DOOR} from './opening.ts';
import {eersteStart} from './visuals/leesvenster.ts';
import {beeldenVan, IS_GETAL} from './visuals/soorten.ts';

/**
 * De vaste geluidseffecten. Zelf opgewekt met scripts/geluid.py en lokaal bewaard in public/geluid/, dus elke render heeft ze.
 * Het volume is zo gekozen dat de stem op dezelfde plek ruim harder blijft. Een accent kan er met `volume` van afwijken.
 */
export const EFFECTEN = {
  woosh: {pad: 'geluid/woosh.wav', volume: 0.2},
  veeg: {pad: 'geluid/veeg.wav', volume: 0.2},
  diep: {pad: 'geluid/diep.wav', volume: 0.24},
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
export const planGeluid = (a: Aflevering, tijdlijn: Tijdlijn, beelden: Record<string, Beeld> = {}): {accenten: Accent[]; bronnen: Bronklank[]; branding?: Merkklank[]} => {
  const frame = (s: number) => Math.round(s * FPS);
  const klanken = a.scenes.map((s) => s.geluiden.flatMap((g) => ('sterkte' in g ? [] : [g])));
  const pad = klanken.some((k) => k.some((g) => g.actie === 'camera')) ? maakCamerapad(a, tijdlijn) : undefined;
  // Bij een uitspraak van een betrokkene zwijgt de nieuwslezer, dus dan blijft de clip op volle sterkte.
  const praat = tijdlijn.scenes.flatMap((s) => s.zinnen.filter((z) => !z.origineel).map((z): [number, number] => [frame(z.begin), frame(z.eind)]));
  const bronnen = a.scenes.flatMap((s, i) => [...s.vensters, ...s.visuals.flatMap((v) => beeldenVan(v).map((b) => ({bij: v.bij, tot: v.tot, eerder: v.eerder, ...b, visual: true})))].flatMap((v): Bronklank[] => {
    const geluid = beelden[v.beeld]?.geluid;
    if (!v.bronGeluid || !geluid) return [];
    const van = Math.max(0, frame(zoekMoment(tijdlijn.scenes[i], v.bij)) - frame(v.eerder), 'visual' in v ? eersteStart(tijdlijn, i) : 0);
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
    // De automatische camera vertrekt vlak voor het woord. Zijn geluid valt dus samen met de stem en moet zachter.
    const zachter = g.actie === 'camera' && a.cameravoering ? 0.7 : 1;
    return {scene: s.id, soort: g.soort, bij: g.bij, actie: g.actie, frame: begin, volume: g.volume ?? EFFECTEN[g.soort].volume * zachter, pad: EFFECTEN[g.soort].pad};
  }));
  const branding = planBranding(a, tijdlijn);
  if (a.werkwijze === 3) accenten.push(...vanzelf(a, tijdlijn, accenten, bronnen, branding));
  return {accenten, bronnen, ...(branding.length ? {branding} : {})};
};

/** Zoveel seconden mag de ondertitel van een uitspraak naast het geluid lopen. */
const NAAST = 0.12;
/** Een uitspraak van een betrokkene klopt pas als zijn clip dan echt klinkt, op de plek waar de ondertitel hem verwacht. */
export const keurUitspraken = (a: Aflevering, t: Tijdlijn, bronnen: Bronklank[], beelden: Record<string, Pick<Beeld, 'soort' | 'geluid'>>): string[] => a.scenes.flatMap((s, i) => s.zinnen.flatMap((z, k) => {
  const o = z.origineel;
  if (!o || !beelden[o.beeld] || beelden[o.beeld].soort === 'proef') return [];
  const {begin, eind} = t.scenes[i].zinnen[k];
  const waar = `Uitspraak "${z.tekst}" in "${s.id}"`;
  const b = bronnen.find((x) => x.scene === s.id && x.beeld === o.beeld);
  if (!b) return [`${waar}: clip "${o.beeld}" heeft geen geluid of geen "bronGeluid", dus er valt een stilte.`];
  if (b.tot / FPS < eind - 0.05) return [`${waar}: clip "${o.beeld}" stopt ${(eind - b.tot / FPS).toFixed(1)} s te vroeg.`];
  const naast = begin - b.frame / FPS - o.van;
  return Math.abs(naast) > NAAST ? [`${waar}: de ondertitel loopt ${Math.abs(naast).toFixed(2)} s ${naast > 0 ? 'achter op' : 'voor op'} het geluid. De clip begint op ${(b.frame / FPS).toFixed(2)} s en de uitspraak ${o.van} s later. Pas "van" of de knip aan.`] : [];
}));

/** In het verhaaltemplate horen vluchten, nieuwe beelden en getallen vanzelf een zacht accent. Zelf gekozen accenten gaan voor. */
const vanzelf = (a: Aflevering, tijdlijn: Tijdlijn, gekozen: Accent[], clips: Bronklank[], merk: Merkklank[]): Accent[] => {
  const frame = (s: number) => Math.round(s * FPS);
  const rij: Accent[] = [];
  const zet = (scene: string, soort: keyof typeof EFFECTEN, bij: string, s: number) => rij.push({scene, soort, bij, frame: Math.max(0, frame(s)), volume: EFFECTEN[soort].volume * (['woosh', 'veeg', 'diep'].includes(soort) ? 0.55 : 0.8), pad: EFFECTEN[soort].pad});
  for (const v of maakCamerapad(a, tijdlijn).vertrek) if (a.scenes[v.scene].camera[0]?.op === v.op) {
    // Elke soort vlucht klinkt anders, en na een zwaar einde blijft het stil.
    const vlucht = a.scenes[v.scene].wissel?.soort;
    if (vlucht !== 'rustig' && vlucht !== DOOR) zet(a.scenes[v.scene].id, vlucht === 'streek' ? 'veeg' : vlucht === 'uit' ? 'diep' : 'woosh', v.op, v.van);
  }
  a.scenes.forEach((s, i) => {
    for (const k of s.kaartjes) zet(s.id, k.soort === 'headline' ? 'tik' : 'puls', k.bij, zoekMoment(tijdlijn.scenes[i], k.bij) - k.eerder);
    // De eerste visual van een bericht komt net na de camerawoosh en heeft geen eigen geluid nodig.
    for (const v of s.visuals) if (frame(zoekMoment(tijdlijn.scenes[i], v.bij) - v.eerder) >= eersteStart(tijdlijn, i)) zet(s.id, IS_GETAL(v.soort) ? 'puls' : 'tik', v.bij, zoekMoment(tijdlijn.scenes[i], v.bij) - v.eerder);
    for (const v of s.vensters) zet(s.id, 'tik', v.bij, zoekMoment(tijdlijn.scenes[i], v.bij) - v.eerder);
  });
  // De serietitel klinkt aan het begin en aan het eind hetzelfde. Dat zachte accent gaat voor het geluid van de vlucht.
  // Heeft de film een eigen audio-identiteit, dan klinkt die en vervallen deze tonen.
  if (a.intro && !merk.length) zet(a.scenes[0].id, 'puls', 'intro', 0);
  if (a.outro && !merk.length) zet(a.scenes.at(-1)!.id, 'puls', 'outro', volgMoment(a, tijdlijn) + Math.min(0.5, Math.max(0, a.volg!.eerder - 0.4)));
  // Nooit twee accenten binnen een halve seconde en nooit door het geluid van een clip heen.
  const vast = [...gekozen];
  return rij.toSorted((x, y) => x.frame - y.frame).filter((g) => {
    // Tijdens het merkgeluid geen tweede klank, dus ook niet de woosh van de openingsvlucht.
    if (merk.some((k) => g.frame / FPS >= k.start && g.frame / FPS < k.eind)) return false;
    const vrij = !vast.some((v) => Math.abs(v.frame - g.frame) < 15) && !clips.some((b) => g.frame >= b.frame - 6 && g.frame < b.tot);
    if (vrij) vast.push(g);
    return vrij;
  });
};

/** Volume van een clip op een frame. Tijdens de stem zakt hij weg, met een vloeiende overgang van acht frames. */
export const clipVolume = (b: Bronklank, f: number) => {
  const RAND = 8;
  const dicht = Math.max(0, ...b.stem.map(([van, tot]) => Math.min(1, Math.max(0, 1 - Math.max(van - f, f - tot) / RAND))));
  const rand = Math.min(1, Math.max(0, (f - b.frame) / 3), Math.max(0, (b.tot - f) / RAND));
  return (b.volume + (Math.min(b.volume, b.onderStem) - b.volume) * dicht) * rand;
};
