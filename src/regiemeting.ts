import {VAKKEN} from './themas/vakken.ts';
import {zoekMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';
import {FPS} from './maten.ts';
import type {Kaartrol} from './opening.ts';
import {vensterregels, type Venstermaat} from './vensters.ts';
import {doosVan, standIn, standOp} from './visuals/composities.ts';
import {opKlok, vensterloop, type Beelden, type Vensterstap} from './visuals/kaartruimte.ts';
import {filmdelen} from './wissel.ts';

/**
 * Meet de regie van een film: hoe groot de video staat, wat de kaart zelf vertelt en hoe afwisselend het is. Werkt ook op oude
 * afleveringen, zodat je twee films met dezelfde maat vergelijkt. Meer is niet vanzelf beter, zie docs/visual-direction.md.
 */
export type Kaartmoment = {bericht: string; van: number; tot: number; soort: string; aantal: number};
export type Regiemeting = {
  nieuws: number; /** Gemiddelde breedte van de video als deel van het scherm, over de tijd dat er video staat. */ breedte: number;
  /** Hetzelfde, maar alleen voor liggende vensters, met de smalste daarvan. */ liggend: number; smalst: number;
  /** Gemiddeld deel van het scherm dat video bedekt, over dezelfde tijd. */ vlak: number; /** Hetzelfde, over de hele nieuwstijd. */ vlakNieuws: number;
  maten: Record<Venstermaat, number>; loop: (Vensterstap & {bericht: string})[]; alleenKaart: number; rollen: Partial<Record<Kaartrol, number>>;
  kaartmomenten: Kaartmoment[]; kaartsoorten: string[]; visuals: string[]; composities: string[]; plekken: string[];
  origineel: number; uitspraken: number; stilsteKaart: {duur: number; van: number};
};

/** Films worden altijd met de maten van nu vergeleken. De grens tussen twee maten ligt er midden tussenin. Bij een liggende clip telt de breedte. Een staande of vierkante clip telt als de maat waarmee vensterIn in src/visuals/composities.ts hetzelfde oppervlak geeft. */
export const maatVanVlak = (breedte: number, hoogte: number, formaat?: number): Venstermaat => {
  const b = (breedte / hoogte >= 1.3 ? breedte : Math.sqrt(breedte * hoogte * 1.6)) / 1080;
  const [c, s, l, h] = Object.values(vensterregels(formaat).breedte);
  return b < (c + s) / 2 ? 'compact' : b < (s + l) / 2 ? 'standard' : b < (l + h) / 2 ? 'large' : 'hero';
};

/** Een naam, stempel, cirkel, gekleurd land of stilstaand voorwerp is geen uitleg en telt dus niet mee. */
const TELT = new Set(['eenheden', 'aanval', 'knal', 'boog', 'storm', 'bouwsel']);
const SAMEN = 4;

export const meetRegie = (a: Aflevering, t: Tijdlijn, beelden: Beelden): Regiemeting => {
  const vak = VAKKEN.NOS;
  const delen = filmdelen(a, t);
  const begin = Math.round((delen.find((d) => d.soort === 'intro')?.tot ?? 0) * FPS);
  const slot = Math.round((delen.find((d) => d.soort === 'outro')?.van ?? t.duur) * FPS);
  const rijen = a.scenes.flatMap((_, i) => opKlok(a, t, i, beelden));
  const maten: Record<Venstermaat, number> = {compact: 0, standard: 0, large: 0, hero: 0};
  let [met, breed, vlak, leeg, lig, ligBreed, smalst] = [0, 0, 0, 0, 0, 0, 1];
  for (let f = begin; f < slot; f++) {
    const nu = rijen.filter((r) => f >= r.van && f < r.tot);
    if (!nu.length) leeg++;
    const video = nu.filter((r) => r.v.soort === 'video').map((r) => {
      const te = {v: r.v, beelden: r.beelden};
      const q = r.baan ? standOp({...te, baan: r.baan}, f, vak) : standIn(te, {vorm: 'laag', spiegel: false}, 'hoofd', vak);
      const d = doosVan(q);
      // De titelbalk hoort bij het venster, maar is geen beeld.
      const [b, h] = [Math.min(1080, d[2]) - Math.max(0, d[0]), Math.min(1920, d[3]) - Math.max(0, d[1]) - q.balk * q.k];
      return {b, px: b * h};
    }).sort((x, y) => y.px - x.px)[0];
    if (!video) continue;
    met++;
    breed += video.b / 1080;
    if (video.b / (video.px / video.b) >= 1.3) { lig++; ligBreed += video.b / 1080; smalst = Math.min(smalst, video.b / 1080); }
    vlak += video.px / (1080 * 1920);
    maten[maatVanVlak(video.b, video.px / video.b)]++;
  }

  const kaartmomenten: Kaartmoment[] = [];
  const nieuw: number[] = [begin / FPS, slot / FPS];
  const rollen: Partial<Record<Kaartrol, number>> = {};
  a.scenes.forEach((s, i) => {
    const op = (m: string) => zoekMoment(t.scenes[i], m);
    const eind = Math.min(t.scenes[i].eind, slot / FPS);
    const per: Kaartmoment[] = [];
    const voeg = (soort: string, bij: string, tot?: string) => {
      const [v, w] = [op(bij), tot ? op(tot) : eind];
      nieuw.push(v);
      const al = per.find((x) => x.soort === soort && Math.abs(x.van - v) < SAMEN);
      if (al) Object.assign(al, {aantal: al.aantal + 1, van: Math.min(al.van, v), tot: Math.max(al.tot, w)});
      else per.push({bericht: s.id, van: v, tot: w, soort, aantal: 1});
    };
    for (const o of s.objecten) {
      if (!('bij' in o) || !o.bij) continue;
      nieuw.push(op(o.bij));
      if (!TELT.has(o.soort) || (o.soort === 'eenheden' && o.beweging === 'opstelling')) continue;
      voeg(o.soort === 'eenheden' || o.soort === 'aanval' ? `${o.soort} ${'vorm' in o ? o.vorm : ''}`.trim() : o.soort, o.bij, 'tot' in o ? o.tot : undefined);
      if ('breekBij' in o && o.breekBij) nieuw.push(op(o.breekBij));
    }
    for (const g of s.geo) {
      voeg(g.soort, g.bij, g.tot);
      if ('beelden' in g) for (const b of g.beelden as {bij: string}[]) nieuw.push(op(b.bij));
    }
    nieuw.push(...s.markeringen.flatMap((m) => [op(m.bij), ...(m.onderregelBij ? [op(m.onderregelBij)] : [])]), ...s.uitlichten.map((u) => op(u.bij)), t.scenes[i].begin, t.scenes[i].zinnen[0].begin);
    nieuw.push(...s.camera.map((c) => op(c.op)));
    kaartmomenten.push(...per);
    s.regieplan.forEach((p, k) => {
      const [v, w] = [k ? op(p.bij) : t.scenes[i].begin, s.regieplan[k + 1] ? op(s.regieplan[k + 1].bij) : eind];
      rollen[p.kaartrol] = (rollen[p.kaartrol] ?? 0) + Math.max(0, w - v);
    });
  });
  const op = nieuw.filter((x) => x >= begin / FPS && x <= slot / FPS).sort((x, y) => x - y);
  let stilsteKaart = {duur: 0, van: 0};
  op.forEach((x, i) => { if (i && x - op[i - 1] > stilsteKaart.duur) stilsteKaart = {duur: x - op[i - 1], van: op[i - 1]}; });

  const vs = a.scenes.flatMap((s) => s.visuals);
  const stappen = vs.flatMap((v) => (v.compositie ? [v.compositie, ...v.compositie.dan] : []));
  const bron = a.scenes.flatMap((s, i) => s.zinnen.flatMap((z, k) => (z.origineel ? [t.scenes[i].zinnen[k]] : [])));
  return {
    nieuws: (slot - begin) / FPS, breedte: met ? breed / met : 0, liggend: lig ? ligBreed / lig : 0, smalst,
    loop: a.scenes.flatMap((s, i) => vensterloop(a, t, i, beelden, vak).map((x) => ({...x, bericht: s.id}))), vlak: met ? vlak / met : 0, vlakNieuws: vlak / (slot - begin),
    maten: Object.fromEntries(Object.entries(maten).map(([k, n]) => [k, n / FPS])) as Record<Venstermaat, number>, alleenKaart: leeg / FPS, rollen,
    kaartmomenten: kaartmomenten.sort((x, y) => x.van - y.van), kaartsoorten: [...new Set(kaartmomenten.map((x) => x.soort))],
    visuals: [...new Set(vs.map((v) => v.soort))], composities: [...new Set(stappen.map((c) => c.vorm))], plekken: [...new Set(stappen.map((c) => [c.vorm, c.maat, c.plek].filter(Boolean).join(' ')))],
    origineel: bron.reduce((n, z) => n + z.eind - z.begin, 0), uitspraken: bron.length, stilsteKaart,
  };
};
