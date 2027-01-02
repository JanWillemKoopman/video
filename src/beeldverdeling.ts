import type {Aflevering, Tijdlijn} from './aflevering.ts';
import {formaatVan} from './format.ts';
import {isUitleg, uitlegformaat} from './formaten.ts';
import {FPS} from './maten.ts';
import {doosVan, standIn, standOp} from './visuals/composities.ts';
import {opKlok, type Beelden} from './visuals/kaartruimte.ts';
import {beeldenVan, KNIP_EERDER} from './visuals/soorten.ts';
import {zoekMoment} from './aflevering.ts';
import {VAKKEN} from './themas/vakken.ts';
import {filmdelen} from './wissel.ts';

/**
 * Meet waar de kijker naar kijkt, per frame en zonder dubbeltelling. VIDEO FIRST vraagt om echt bewegend nieuwsbeeld. Een
 * foto met een zoom, een kaart, een satellietbeeld en een bewegende grafiek tellen dus nooit als video.
 * De streefwaarden staan in config/format.json en blokkeren niets.
 */
export type Wat = 'video' | 'foto' | 'grafiek en tekst' | 'kaart' | 'titel';
/** Een visual telt als belangrijkste beeld vanaf dit deel van het scherm. De compacte vorm haalt het net. Geldt tot en met versie 2 van het format. */
export const DOMINANT = 0.13;
type Fragment = {beeld: string; van: number; tot: number; label?: string};
export type Verdeling = {
  duur: number; nieuws: number; seconden: Record<Wat, number>; /** Video die ergens staat, ook klein. */ videoZichtbaar: number; archief: number; /** Tijd dat een clip op zijn laatste frame stilstaat. */ stil: number;
  aandeelFilm: number; aandeelNieuws: number; eerste: number; langsteZonder: {duur: number; van: number}; fragmenten: Fragment[]; /** Wanneer elk beeld echt te zien is, in frames van de film. Ook foto's. */ beeldtijden: {scene: string; beeld: string; van: number; tot: number}[];
  berichten: {id: string; video: number; duur: number; fragmenten: string[]; /** Seconden na de eerste gesproken letter tot er video staat. */ na: number | undefined}[];
};

const soortVan = (soort: string): Wat => soort === 'video' ? 'video' : ['foto', 'portret', 'duo', 'object'].includes(soort) ? 'foto' : 'grafiek en tekst';

export const meetBeeld = (a: Aflevering, t: Tijdlijn, beelden: Beelden, lengtes: Record<string, number> = {}): Verdeling => {
  const vak = VAKKEN.NOS;
  const delen = filmdelen(a, t);
  const [eind, begin, slot] = [Math.round(t.duur * FPS), Math.round((delen.find((d) => d.soort === 'intro')?.tot ?? 0) * FPS), Math.round((delen.find((d) => d.soort === 'outro')?.van ?? t.duur) * FPS)];
  const rijen = a.scenes.map((_, i) => opKlok(a, t, i, beelden));
  const fragmenten = rijen.flatMap((rij, i) => rij.flatMap((r) => r.v.soort !== 'video' ? [] : beeldenVan(r.v).map((b, k): Fragment => ({
    beeld: b.beeld, label: b.label, van: k ? Math.round((zoekMoment(t.scenes[i], b.bij!) - KNIP_EERDER) * FPS) : r.van, tot: Math.min(r.tot, b.tot && k < beeldenVan(r.v).length - 1 ? Math.round((zoekMoment(t.scenes[i], b.tot) - KNIP_EERDER) * FPS) : r.tot),
  }))));
  const beeldtijden = rijen.flatMap((rij, i) => rij.flatMap((r) => beeldenVan(r.v).map(({beeld}) => {
    const {van, tot} = fragmenten.find((x) => x.beeld === beeld && x.van >= r.van && x.van < r.tot) ?? r;
    return {scene: a.scenes[i].id, beeld, van, tot};
  })));
  const per: Wat[] = [];
  const klein = (a.formaat ?? 0) >= 3;
  let zichtbaar = 0;
  for (let f = 0; f < eind; f++) {
    if (f < begin || f >= slot) { per.push('titel'); continue; }
    const nu = rijen.flat().filter((r) => f >= r.van && f < r.tot).map((r) => {
      const te = {v: r.v, beelden: r.beelden};
      const d = doosVan(r.baan ? standOp({...te, baan: r.baan}, f, vak) : standIn(te, {vorm: 'laag', spiegel: false}, 'hoofd', vak));
      return {wat: soortVan(r.v.soort), deel: (Math.max(0, Math.min(1080, d[2]) - Math.max(0, d[0])) * Math.max(0, Math.min(1920, d[3]) - Math.max(0, d[1]))) / (1080 * 1920)};
    }).sort((x, y) => y.deel - x.deel);
    if (nu.some((x) => x.wat === 'video')) zichtbaar++;
    // Vanaf versie 3 van het format staat video bewust ook klein. Dan telt hoe lang de kijker echt beeld ziet. Hoe groot het is,
    // meet src/regiemeting.ts apart.
    per.push(nu.length && (klein || nu[0].wat !== 'video' || nu[0].deel >= DOMINANT) ? nu[0].wat : 'kaart');
  }
  const tel = (wat: Wat, van = 0, tot = eind) => per.slice(van, tot).filter((x) => x === wat).length / FPS;
  let langste = {duur: 0, van: 0};
  for (let f = begin, start = begin; f <= slot; f++) if (f === slot || per[f] === 'video') { if (f - start > langste.duur * FPS) langste = {duur: (f - start) / FPS, van: start / FPS}; start = f + 1; }
  return {
    duur: eind / FPS, nieuws: (slot - begin) / FPS, videoZichtbaar: zichtbaar / FPS, fragmenten, beeldtijden, langsteZonder: langste,
    seconden: {video: tel('video'), foto: tel('foto'), 'grafiek en tekst': tel('grafiek en tekst'), kaart: tel('kaart'), titel: tel('titel')},
    archief: fragmenten.filter((x) => x.label === 'File').reduce((n, x) => n + (x.tot - x.van) / FPS, 0),
    stil: fragmenten.reduce((n, x) => n + Math.max(0, x.tot - x.van - (lengtes[x.beeld] ?? Infinity)) / FPS, 0),
    aandeelFilm: tel('video') / (eind / FPS), aandeelNieuws: tel('video') / ((slot - begin) / FPS), eerste: per.indexOf('video') / FPS,
    berichten: a.scenes.map((s, i) => {
      const [van, tot] = [Math.round(t.scenes[i].begin * FPS), Math.round(t.scenes[i].eind * FPS)];
      const k = per.slice(van, tot).indexOf('video');
      return {id: s.id, video: tel('video', van, tot), duur: (Math.min(tot, slot) - van) / FPS, fragmenten: [...new Set(fragmenten.filter((x) => x.van >= van - 8 && x.van < tot).map((x) => x.beeld))], na: k < 0 ? undefined : Math.max(0, (van + k) / FPS - t.scenes[i].zinnen[0].begin)};
    }),
  };
};

/** Een explainer heeft een eigen verwachting, want een natuurverschijnsel is anders te filmen dan een aanval. Zie Echte video in docs/explainer-regie.md. */
const uitlegvragen = (a: Aflevering, m: Verdeling): string[] => {
  const uit: string[] = [];
  const aard = a.uitleg?.aard ?? 'ontwikkeling';
  const [laag, hoog] = uitlegformaat(a.formaat)!.beeld.perAard[aard];
  const deel = `${Math.round(100 * m.aandeelNieuws)}% van de film is echt bewegend beeld. Bij een ${aard} is ${Math.round(100 * laag)} tot ${Math.round(100 * hoog)}% gewoon`;
  if (m.aandeelNieuws < laag) uit.push(`${deel}. Voelt het nog als een documentaire, of als een presentatie? Zoek mensen, plekken en gevolgen. Zwakke video toevoegen helpt niet.`);
  if (m.aandeelNieuws > hoog + 0.05) uit.push(`${deel}. Wordt er nog genoeg uitgelegd, of is het een nieuwsbericht?`);
  if (m.langsteZonder.duur > 22) uit.push(`Vanaf ${m.langsteZonder.van.toFixed(1)} s is er ${m.langsteZonder.duur.toFixed(1)} s geen echt beeld. Past daar een mens, een plek of een archiefbeeld?`);
  if (m.stil > 0.1) uit.push(`Een clip staat samen ${m.stil.toFixed(1)} s stil op zijn laatste beeld. Kies een langer stuk of knip eerder.`);
  return uit;
};

/** Wat onder de streefwaarden blijft. Nooit een blokkade, want het belangrijkste nieuws heeft soms geen goed beeld. */
export const beeldvragen = (a: Aflevering, m: Verdeling): string[] => {
  const doel = formaatVan(a.formaat)?.beeld;
  if (!doel) return [];
  if (isUitleg(a)) return uitlegvragen(a, m);
  const uit: string[] = [];
  const met = m.berichten.filter((b) => b.video > 0).length;
  if (m.aandeelNieuws < doel.videoAandeel[0]) uit.push(`Echt nieuwsbeeld is ${Math.round(100 * m.aandeelNieuws)}% van het nieuws. Het streven is ${Math.round(100 * doel.videoAandeel[0])} tot ${Math.round(100 * doel.videoAandeel[1])}%. Minder mag als de kaart, een satellietvergelijking of een grafiek het verhaal beter vertelt. Is er anders per bericht in de lokale taal gezocht?`);
  if (m.aandeelNieuws > doel.videoAandeel[1] + 0.05) uit.push(`Echt nieuwsbeeld is ${Math.round(100 * m.aandeelNieuws)}% van het nieuws. Legt de kaart nog genoeg uit?`);
  if (met < doel.berichtenMetVideo) uit.push(`Maar ${met} van de ${m.berichten.length} berichten hebben echt nieuwsbeeld. Het streven is ${doel.berichtenMetVideo}.`);
  for (const b of m.berichten) {
    if (b.na === undefined) uit.push(`"${b.id}" heeft geen echt nieuwsbeeld. Leg in de redactie vast waar er is gezocht.`);
    else {
      if (b.na > doel.eersteBeeld) uit.push(`"${b.id}" toont pas na ${b.na.toFixed(1)} s echt nieuwsbeeld. Het streven is binnen ${doel.eersteBeeld} s.`);
      if (b.fragmenten.length < doel.fragmenten) uit.push(`"${b.id}" gebruikt één fragment. Is er een tweede dat iets anders laat zien?`);
    }
  }
  if (m.stil > 0.1) uit.push(`Een clip staat samen ${m.stil.toFixed(1)} s stil op zijn laatste beeld. Kies een langer stuk of knip eerder.`);
  return uit;
};
