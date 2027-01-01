import tabel from '../config/audio-branding.json' with {type: 'json'};
import {zoekMoment, volgMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';
import {DRUK, formaatVan} from './format.ts';
import {FPS} from './maten.ts';

/**
 * De audio-identiteit van de serie, nu ORBIT. Alle instellingen staan in config/audio-branding.json, de uitleg in docs/audio-branding.md.
 * Een aflevering noemt in `audiobranding` haar versie. Zonder die regel verandert er niets aan het geluid, dus oude films blijven gelijk.
 * scripts/branding.py leest hetzelfde bestand voor de lengte van de film en voor de metingen.
 */
export type Identiteit = (typeof tabel.versies)['orbit-1'];
export type Deel = 'intro' | 'outro';
export const BRANDING: {actief: string; versies: Record<string, Identiteit>} = tabel;
/** Eén stuk merkgeluid in de film. `start` is in seconden en mag tussen twee frames vallen, want geluid zit niet aan frames vast. */
export type Merkklank = {deel: Deel; pad: string; sha256: string; start: number; eind: number; volume: number; fadeIn: number; fadeUit: number; rechtsOmkeren: boolean};

/** In de outro staat de titel achter de bol. Zo lang na het begin van het uitzoomen komt hij erboven vandaan, gemeten op de film van MVP 5.2. */
const TITEL_VRIJ = 0.6;

/** De beelden waar de muziek op aansluit, in seconden. Ze volgen uit de woordtijden en het format, nooit uit een vast tijdstip. */
export const merkmomenten = (a: Aflevering, t: Tijdlijn): Record<string, number> => {
  const opening = (formaatVan(a.formaat) as {openingen?: Record<string, {van: number}>} | undefined)?.openingen?.[a.intro?.opening ?? ''];
  const follow = Math.round(zoekMoment(t.scenes.at(-1)!, a.outro!.knopBij) * FPS) / FPS;
  const slot = Math.round(volgMoment(a, t) * FPS) / FPS;
  return {filmbegin: 0, titel: 0, vlucht: opening?.van ?? 0, stem: t.scenes[0].zinnen[0].begin, uitzoomen: slot, serietitel: slot + TITEL_VRIJ, follow, following: follow + DRUK / FPS};
};

export const planBranding = (a: Aflevering, t: Tijdlijn): Merkklank[] => {
  if (!a.audiobranding) return [];
  const b = BRANDING.versies[a.audiobranding];
  const op = merkmomenten(a, t);
  return (['intro', 'outro'] as const).map((deel): Merkklank => {
    const d = b[deel];
    const start = op[d.anker] - d.ankerIn;
    return {deel, pad: d.bestand, sha256: d.sha256, start, eind: start + d.duur, volume: 10 ** (d.volumeDb / 20), fadeIn: d.fadeIn, fadeUit: d.fadeUit, rechtsOmkeren: b.rechtsOmkeren};
  });
};

export type Merkmoment = {deel: Deel; klank: string; tijd: number; beeld: string; beeldTijd: number; naast: number; goed: boolean};
/** Zet elke belangrijke klank naast het beeld waar hij bij hoort. `naast` is positief als de klank later komt. */
export const meetBranding = (a: Aflevering, t: Tijdlijn): Merkmoment[] => {
  const op = a.audiobranding ? merkmomenten(a, t) : {};
  return planBranding(a, t).flatMap((k) => BRANDING.versies[a.audiobranding!][k.deel].momenten.map((m) => {
    const [tijd, beeldTijd] = [k.start + m.op, op[m.beeld]];
    const naast = tijd - beeldTijd;
    return {deel: k.deel, klank: m.klank, tijd, beeld: m.beeld, beeldTijd, naast, goed: naast >= m.speling[0] - 0.001 && naast <= m.speling[1] + 0.001};
  }));
};

/** Wat de render tegenhoudt: muziek die wordt afgekapt, door een uitspraak heen speelt of naast het beeld loopt. */
export const keurBranding = (a: Aflevering, t: Tijdlijn): string[] => {
  const plan = planBranding(a, t);
  const uit = meetBranding(a, t).filter((m) => !m.goed).map((m) => `Merkgeluid ${m.deel}: "${m.klank}" valt op ${m.tijd.toFixed(2)} s en "${m.beeld}" op ${m.beeldTijd.toFixed(2)} s. Dat is ${Math.abs(m.naast).toFixed(2)} s ${m.naast > 0 ? 'te laat' : 'te vroeg'}.`);
  for (const k of plan) {
    if (k.start < 0) uit.push(`Merkgeluid ${k.deel} zou voor het begin van de film starten.`);
    // Een halve frame speling, want de film eindigt op een heel frame.
    if (k.eind > t.duur + 0.5 / FPS) uit.push(`Merkgeluid ${k.deel} wordt ${(k.eind - t.duur).toFixed(2)} s voor zijn einde afgekapt. Maak de stem opnieuw met node scripts/stem.ts, die rekent de juiste lengte uit.`);
  }
  return uit;
};

/**
 * Hoe ver het merkgeluid op elk moment zakt voor de stem, als factor per blokje van 5 milliseconden. Alleen echt hoorbare spraak telt,
 * niet de stilte binnen een woordtijd. Vlak voor een woord zakt het weg, in een korte adem tussen twee woorden blijft het laag en daarna
 * komt het vloeiend terug. Zo is er geen pompen.
 */
export const demping = (stem: Float32Array, hz: number, c: Identiteit['onderStem']): {stap: number; factor: Float32Array} => {
  const stap = Math.round(hz / 200);
  const n = Math.ceil(stem.length / stap);
  const [vooraf, houd, terug] = [c.vooraf, c.vasthouden, c.terug].map((s) => Math.max(1, Math.round((s * hz) / stap)));
  const praat = Array.from({length: n}, (_, i) => {
    let som = 0;
    const tot = Math.min(stem.length, (i + 1) * stap);
    for (let k = i * stap; k < tot; k++) som += stem[k] ** 2;
    return 10 * Math.log10(som / Math.max(1, tot - i * stap) + 1e-12) > c.drempelDb;
  });
  const diep = new Float32Array(n);
  let sinds = Infinity;
  for (let i = 0; i < n; i++) { sinds = praat[i] ? 0 : sinds + 1; diep[i] = Math.max(0, Math.min(1, 1 - (sinds - houd) / terug)); }
  let tot = Infinity;
  for (let i = n - 1; i >= 0; i--) { tot = praat[i] ? 0 : tot + 1; diep[i] = Math.max(diep[i], Math.max(0, 1 - tot / vooraf)); }
  return {stap, factor: diep.map((d) => 10 ** ((-c.dempDb * d) / 20))};
};
