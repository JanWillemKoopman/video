import type {Aflevering} from '../../aflevering.ts';
import {bol, grondpunt, maakLens, projecteer, type Lens} from '../../kaart/projectie.ts';
import {tussenpunt} from '../../kaart/verhaal.ts';
import {stempelHoogte, sterplekken, WIE} from './objecten.ts';
import {vlagVan} from './vlag.ts';
import type {Getoond} from '../../visuals/plan.ts';
import {FPS} from '../../maten.ts';
import {tekstbreed} from '../../tekstmaat.ts';
import type {Plan} from '../../plan.ts';
import {bezetTot} from '../../wissel.ts';
import {VAKKEN} from '../vakken.ts';
import {alleKanten, alleLabels, labelsVan, lijnkanten, naamkanten as kanten, strookDoos, strookVan, type Geolabel} from '../../geo/labels.ts';
import {getalkanten, LUCHT, plaats, zetGetal, type Geoplan, type Geplaatst, type Rang, type Stuk} from '../../geo/plaatsing.ts';
import {landOp, maakKlaar, type Bestanden} from '../../geo/plan.ts';
import {codeVan, type Atlas} from '../../kaart/atlas.ts';
import {kaartmaten} from '../../objectcontrole.ts';
import type {Nadruk} from './nadruk.ts';
import {doosVan as vlakVan, standOp} from '../../visuals/composities.ts';
import {letter, maten, raster, visualstijl, zone} from './tokens.ts';

/**
 * Plaatst alle namen op de kaart, één keer vooraf voor de hele film. Een naam krijgt één vaste kant en vaste momenten
 * waarop hij te zien is, dus hij springt en knippert nooit. Het onderwerp gaat voor, daarna de buurlanden, dan steden.
 */
type Punt = [number, number];
type Doos = [number, number, number, number];
export type Label = {
  id: string; soort: 'land' | 'stad' | 'context' | 'contextstad'; naam: string; plaats: Punt; vlag?: string; hoofdstad?: boolean;
  /** Een land dat kleiner is dan zijn naam. */ klein?: boolean;
  onderregel?: string; onderregelVan?: number; /** Dan gaat alleen het bijschrift weg en blijft de naam staan. */ onderregelTot?: number; breed: number; hoog: number;
  /** Midden van de naam, gerekend vanaf de plek op de kaart. */ dx: number; dy: number; beurten: [number, number][];
  /** Laagste plek voor een naam in deze film. */ onder: number;
  /** Staat verderop, met een dunne lijn naar zijn plek. */ lijn?: boolean;
  /** Ligt de hele tijd op zijn eigen land. Dan is een lijn naar het midden overbodig. */ eigen?: boolean;
  /** Hoogte zonder de onderregel. Die komt vaak pas later op. */ kaal?: number;
};
const STAP = 3;
/** Hoe hoog een visual boven de gewone kaarten uitkomt, in pixels vanaf zijn onderkant. */
const hoogteVan = ({v}: Getoond) => (v.effecten.some((e) => e.soort === 'citaat') || ['portret', 'duo', 'quote', 'object'].includes(v.soort) ? raster.hoogst : v.soort === 'video' || v.soort === 'foto' ? (v.groot ? 640 : 'bijschrift' in v && v.bijschrift ? 600 : 575) : 0);
/**
 * Met de vaste plek onderin blijft de onderste helft vrij van namen. Kiest een film composities, dan mag een naam overal staan
 * waar op dat moment geen visual is, tot vlak boven de ondertitel.
 */
const onderkant = (visuals: Getoond[]) => (visuals.some((h) => h.baan) ? raster.visual - 20 : raster.namen);
/** Waar de vaste regel met Illustration of Schematic staat. Een strook van een geo-effect zegt hetzelfde en gaat dus voor. */
export const BIJSCHRIFT: Doos = [VAKKEN.NOS.links, VAKKEN.NOS.strook, VAKKEN.NOS.links + 620, VAKKEN.NOS.strook + 56];
export const bijschriftOp = (rij: object[], f: number): {tekst: string; dekking: number} | null => {
  const nu = (rij as {bijschrift?: string; van: number; tot: number}[]).filter((o) => o.bijschrift && f >= o.van && f < o.tot).sort((a, b) => b.van - a.van)[0];
  return nu ? {tekst: nu.bijschrift!, dekking: Math.min(1, (f - nu.van + 1) / 8, (nu.tot - f) / 8)} : null;
};
/** Onderkant van de openingskop. */
export const OPENING = 420;
const raakt = (a: Doos, b: Doos, lucht = 8) => a[0] - lucht < b[2] && b[0] - lucht < a[2] && a[1] - lucht < b[3] && b[1] - lucht < a[3];
const overlap = (a: Doos, b: Doos) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** Waar een naam op dit moment staat. Landnamen schuiven aan de rand een stukje mee, zodat ze leesbaar blijven. */
export const plekVan = (l: Pick<Label, 'plaats' | 'dx' | 'dy' | 'breed' | 'hoog' | 'soort' | 'onder'>, lens: Lens): {punt: Punt; midden: Punt} | null => {
  const p = projecteer(lens, bol(...l.plaats));
  if (!p) return null;
  const vrij: Punt = [p[0] + l.dx, p[1] + l.dy];
  if (l.soort !== 'land') return {punt: p, midden: vrij};
  const [w, h] = [l.breed / 2, l.hoog / 2];
  return {punt: p, midden: [Math.min(1080 - 48 - w, Math.max(48 + w, vrij[0])), Math.min(l.onder - h, Math.max(zone.boven + h, vrij[1]))]};
};
const doosVan = (l: Label, lens: Lens, f = Infinity): Doos | null => {
  const q = plekVan(l, lens);
  if (!q) return null;
  const [w, h] = [l.breed / 2, l.hoog / 2];
  const [x, y] = q.midden;
  // Een stip achter het beeld onderin of buiten beeld heeft geen naam nodig. Een land mag iets buiten beeld liggen.
  const ruim = l.soort === 'land' ? 130 : 0;
  if (q.punt[0] < 24 - ruim || q.punt[0] > 1056 + ruim || q.punt[1] < zone.boven - 20 - ruim || q.punt[1] > l.onder + ruim) return null;
  if (l.soort !== 'land' && (x - w < 24 || x + w > 1056 || y - h < zone.boven - 20 || y + h > l.onder)) return null;
  // De stip links van een plaatsnaam hoort bij de ruimte die hij inneemt.
  return [x - w - (l.soort === 'contextstad' ? 24 : 0), y - h, x + w, l.kaal && (f < l.onderregelVan! || f >= (l.onderregelTot ?? Infinity)) ? y - h + l.kaal : y + h];
};

/** Plaats van de voorwerpen op de kaart, zodat een naam er niet onder of overheen komt. */
const voorwerpen = (plan: Plan, f: number, lens: Lens, heel = false): Doos[] => plan.scenes.flatMap((s) => s.objecten).flatMap((o): Doos[] => {
  if (f < o.van || f > o.tot || o.soort === 'vlag' || !('plaats' in o)) return [];
  const rond = (plaats: Punt, r: number): Doos[] => {
    const s = projecteer(lens, bol(...plaats));
    return s ? [[s[0] - r, s[1] - r, s[0] + r, s[1] + r]] : [];
  };
  if (o.soort === 'sterren') return sterplekken(o, f).flatMap((s) => rond(s, 26));
  // Langs een stroom, een baan of een boog blijft de hele weg vrij.
  if (o.soort === 'eenheden' && o.beweging === 'stroom') return Array.from({length: 13}, (_, i) => rond(tussenpunt(o.vanaf!, o.plaats, i / 12), o.maat * 560)).flat();
  if (o.soort === 'boog') return Array.from({length: 13}, (_, i) => rond(tussenpunt(o.vanaf, o.plaats, i / 12), 12)).flat();
  if (o.soort === 'eenheden' && o.beweging === 'cirkel') return rond(o.plaats, o.maat * 1080 * (o.spreiding + 0.6));
  const p = projecteer(lens, bol(...(o.plaats as Punt)));
  if (!p) return [];
  if (o.soort === 'stempel') {
    const y = stempelHoogte(p[1] + o.dy);
    const b = Math.max(o.tekst.length * 18, (o.wie?.length ?? 0) * 9 + 20);
    return [[p[0] - b, y - 42 - (o.wie ? WIE : 0), p[0] + b, y + 42]];
  }
  const r = 'maat' in o && typeof o.maat === 'number' && o.maat < 1 ? o.maat * 1080 * 0.62 : 60;
  return [[p[0] - r, p[1] - r, p[0] + r, p[1] + r * (heel && o.soort === 'bouwsel' ? 1 : 0.6)]];
});

/** Ligt dit punt van het scherm op het land met deze code? */
const opLand = (atlas: Atlas, code: string, lens: Lens, [x, y]: Punt): boolean => {
  let binnen = false;
  for (const {ll} of atlas.grof.vlak[code] ?? []) {
    const rij = Array.from({length: ll.length / 2}, (_, i) => projecteer(lens, bol(ll[2 * i], ll[2 * i + 1]))).filter((p) => !!p);
    rij.forEach((p, i) => { const q = rij.at(i - 1)!; if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) binnen = !binnen; });
  }
  return binnen;
};
const VLAG_BREED = 62;
/** Zoveel hoger wordt een naam met een onderregel. */
const ONDERREGEL = maten.context * 1.1 + 10;
/** Een lange lijn op de kaart als een rij kleine vakken, zodat een label hem liever niet bedekt. */
const lijnvakken = (punten: Punt[], lens: Lens): Doos[] => Array.from({length: 17}, (_, i) => projecteer(lens, bol(...punten[Math.round((i / 16) * (punten.length - 1))]))).flatMap((p) => (p ? [[p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9] as Doos] : []));
export type Labelplan = {labels: Label[]; /** Alleen vanaf versie 2 van de automatische camera: getallen en namen zijn samen geplaatst. */ geoplan?: Geoplan; verslag: Geplaatst[]};
export const planLabels = (aflevering: Aflevering, plan: Plan, atlas: Atlas, nadruk: Nadruk[], visuals: Getoond[], geo: Bestanden = {}): Labelplan => {
  const samen = samenGeplaatst(aflevering);
  const thuis = samen && !!kaartmaten(aflevering.formaat)?.naamplek;
  /** Op welk land een label ligt, gemeten op negen plekken in het label. Bij een stad weegt dat minder, want die heeft een stip. */
  const grondVan = (code: string | null | undefined, stad?: Punt, weegt = 1) => (d: Doos, i: number) => {
    const rij = [0.02, 0.5, 0.98].flatMap((k) => [0, 0.5, 1].map((h) => grondpunt(beeld[i].lens, [d[0] + (d[2] - d[0]) * k, d[1] + (d[3] - d[1]) * h]))).map((p) => p && landOp(atlas, p));
    const p = stad && projecteer(beeld[i].lens, bol(...stad));
    return {vreemd: (weegt * rij.filter((c) => c && c !== code).length) / 9, zee: stad ? 0 : rij.filter((c) => !c).length / 9, los: p && naast(p, d) > LOS ? 1 : 0};
  };
  const effecten = plan.scenes.flatMap((s) => s.geo);
  const x = samen ? undefined : document.createElement('canvas').getContext('2d')!;
  const meet = (tekst: string, maat: number, dikte: number, spatie = 0) => {
    if (!x) return tekstbreed(tekst, maat, dikte, spatie || (dikte === letter.kop ? parseFloat(letter.spatie) : 0));
    x.font = `${dikte} ${maat}px ${letter.familie}`;
    return x.measureText(tekst).width + spatie * maat * tekst.length;
  };
  const taal = aflevering.taal;
  const eind = plan.volgVan;
  const ONDER = onderkant(visuals);
  const beeld = Array.from({length: Math.ceil(eind / STAP)}, (_, i) => {
    const f = i * STAP;
    const lens = maakLens(plan.camera.stand(f / FPS));
    const vast: Doos[] = [];
    const dicht: Doos[] = [];
    const vrijVan = bezetTot(plan.koppen, plan.openingTot, f);
    // Een kop van meer dan twintig tekens breekt af in twee regels.
    const kop = plan.koppen.findLast((k) => f >= k.begin);
    if (f < vrijVan) vast.push([0, 0, 1000, samen && kop?.hoog ? kop.hoog + 14 : samen && kop && kop.kop.length > 20 ? 610 : OPENING]);
    if (plan.tekens.some((t) => f >= t.van && f < t.tot)) vast.push([40, 140, 250, 350]);
    // Getallen en de strook van een geo-effect gaan voor. Een naam wijkt daarvoor.
    if (!samen) for (const l of alleLabels(effecten, f, lens, atlas, geo, VAKKEN.NOS.strook, vrijVan)) vast.push(l.doos);
    const strook = strookVan(effecten, f, vrijVan);
    if (strook) vast.push(strookDoos(strook, VAKKEN.NOS.strook, samen));
    else if (bijschriftOp(plan.scenes.flatMap((s) => s.objecten), f)) vast.push(BIJSCHRIFT);
    for (const h of visuals) if (f >= h.van - 6 && f < h.tot) {
      // De lijn van een visual naar zijn plek op de kaart.
      const p = h.anker && projecteer(lens, bol(...h.anker));
      if (p) vast.push([p[0] - 5, p[1] + 14, p[0] + 5, ONDER]);
      // Een persoon of staande foto komt hoger dan de gewone kaarten.
      if (h.baan) {
        const d = vlakVan(standOp({...h, baan: h.baan}, Math.max(f, h.van), visualstijl.vak));
        // Vanaf versie 5 telt ook het label boven het venster mee, want een plaatsnaam die daar half achter staat leest als een fout.
        const strook = (aflevering.formaat ?? 0) >= 5 && (h.v.steun || h.v.aard) ? 90 : 10;
        dicht.push([d[0] - 6, d[1] - strook, d[2] + 6, d[3] + 6]);
        continue;
      }
      const hoogte = hoogteVan(h);
      if (raster.visual - hoogte < ONDER) dicht.push([raster.links, raster.visual - hoogte, raster.links + raster.breed, 1920]);
    }
    const banen = samen ? effecten.flatMap((t) => (t.g.soort === 'reis' && f >= t.van && f < t.tot ? maakKlaar(t, atlas, geo) : null) ?? []).flatMap((k) => [...k.lijnen, ...(k.omleiding ? [k.omleiding] : [])]).map((l) => l.punten as Punt[]) : [];
    const lijnen = banen.flatMap((l) => lijnvakken(l, lens));
    const einden = banen.flatMap((l) => [l[0], l.at(-1)!]).flatMap((q) => { const s = projecteer(lens, bol(...q)); return s ? [[s[0], s[1]] as Punt] : []; });
    return {einden, f, lens, vast: [...vast, ...dicht], dicht, zacht: [...voorwerpen(plan, f, lens, thuis), ...lijnen]};
  });
  const klaar: {label: Label; dozen: (Doos | null)[]}[] = [];
  const stukken: Stuk[] = [];
  const bijStuk = new Map<string, Label>();
  const hoofd = new Set(nadruk.filter((n) => n.rol === 'hoofd').map((n) => n.code));

  /** Kiest de kant met de minste overlap over de hele tijd dat de naam er staat. */
  const onderwerp = (l: Omit<Label, 'dx' | 'dy' | 'beurten' | 'onder'>, van: number, tot: number, rang: Rang = 1) => {
    if (samen) {
      const hoog = l.soort === 'land' ? 62 : maten.stad * 1.08 + 11;
      const label: Label = {...l, dx: 0, dy: 0, beurten: [], onder: ONDER, hoog: hoog + (l.onderregel ? ONDERREGEL : 0), kaal: l.onderregel ? hoog : undefined};
      bijStuk.set(l.id, label);
      const land = l.soort === 'land' ? codeVan(atlas, l.naam) : undefined;
      const los = l.soort === 'land' && !land;
      stukken.push({id: l.id, naam: l.naam, rang, van: Math.max(0, van), tot, klein: l.klein, kanten: thuis && los ? stadkanten(label.breed, label.hoog) : [...alleKanten(l.soort === 'land' ? 'land' : 'stad', label.breed, label.hoog), ...(thuis && l.klein ? lijnkanten(label.breed, label.hoog) : [])],
        ...(!thuis ? {} : land ? {grond: grondVan(land)} : {grond: grondVan(landOp(atlas, l.plaats), l.soort === 'land' ? l.plaats : undefined, 0.3)}),
        doos: (i, kant) => doosVan({...label, dx: kant.d[0], dy: kant.d[1]}, beeld[i].lens, beeld[i].f),
        punt: l.soort === 'stad' ? (i) => projecteer(beeld[i].lens, bol(...l.plaats)) : undefined});
      return;
    }
    let beste: {label: Label; dozen: (Doos | null)[]} | null = null;
    let score = Infinity;
    kanten(l.soort, l.breed, l.hoog).forEach(([dx, dy], nr) => {
      const label: Label = {...l, dx, dy, beurten: [], onder: ONDER};
      let som = nr * 0.02;
      let telt = 0;
      const dozen = beeld.map((b, i) => {
        if (b.f < van || b.f >= tot) return null;
        const d = doosVan(label, b.lens);
        telt++;
        // Een naam half achter een visual is erger dan even geen naam.
        if (!d || b.dicht.some((v) => raakt(d, v, 0))) {
          som += 0.8;
          return null;
        }
        const vlak = (d[2] - d[0]) * (d[3] - d[1]);
        // Een klein land mag niet achter zijn eigen naam verdwijnen.
        if (l.klein && Math.abs(dx) < d[2] - d[0] && Math.abs(dy) < 60) som += 0.7;
        for (const v of b.vast) som += (4 * overlap(d, v)) / vlak;
        for (const v of b.zacht) som += (1.1 * overlap(d, v)) / vlak;
        for (const k of klaar) {
          const e = k.dozen[i];
          if (e && raakt(d, e)) som += 1 + (3 * overlap(d, e)) / vlak;
          // Ook de stip van een andere stad moet vrij blijven.
          const q = e && k.label.soort === 'stad' && plekVan(k.label, b.lens)?.punt;
          if (q && raakt(d, [q[0] - 12, q[1] - 12, q[0] + 12, q[1] + 12], 4)) som += 2;
        }
        return d;
      });
      som /= Math.max(1, telt);
      if (som < score) {
        score = som;
        label.beurten = beurten(dozen.map(Boolean), 5, van, tot);
        beste = {label, dozen};
      }
    });
    if (beste) klaar.push(beste);
  };

  // Dezelfde plaats die meteen doorloopt, bijvoorbeeld met een ander bijschrift, blijft één label. Anders verdwijnt hij even.
  const scenes = thuis ? plan.scenes.map((s) => ({...s, markeringen: aaneen(s.markeringen)})) : plan.scenes;
  for (const s of scenes) {
    const grens = Math.min(s.geoTot, eind);
    const tot = (m: {tot: number; door?: number}) => (m.door ? Math.min(m.door, eind) : Math.min(m.tot, grens));
    for (const m of s.markeringen.filter((q) => !codeVan(atlas, q.naam) && q.klein)) onderwerp({
      id: `${s.id}-${m.naam}-${m.van}`, soort: 'stad', naam: m.naam, plaats: m.plaats, onderregel: m.onderregel, onderregelVan: m.onderregelVan, onderregelTot: (m as Mark).onderregelTot,
      hoofdstad: atlas.plaatsen.some((p) => p.hoofdstad && (p.en === m.naam || p.nl === m.naam)),
      breed: Math.max(meet(m.naam, maten.stad, letter.kop), m.onderregel ? meet(m.onderregel, maten.context, letter.gewoon) : 0) + 26, hoog: m.onderregel ? 82 : 48,
    }, m.van, tot(m));
    for (const m of s.markeringen.filter((q) => codeVan(atlas, q.naam) || !q.klein)) {
      const code = codeVan(atlas, m.naam);
      onderwerp({
        id: `${s.id}-${m.naam}-${m.van}`, soort: 'land', naam: m.naam, plaats: m.plaats, klein: !!code && atlas.landen[code].maat < 6, vlag: code && vlagVan(atlas, code), onderregel: m.onderregel, onderregelVan: m.onderregelVan, onderregelTot: (m as Mark).onderregelTot,
        breed: Math.max(meet(m.naam, maten.land, letter.kop) + 40 + (code && vlagVan(atlas, code) ? VLAG_BREED : 0), samen && m.onderregel ? meet(m.onderregel, maten.context, letter.gewoon) + 26 : 0), hoog: 62,
      }, m.van, tot(m), code && hoofd.has(code) ? 0 : 1);
    }
  }
  // Dezelfde schrijfwijze als de aflevering zelf gebruikt, bijvoorbeeld Türkiye.
  const namen = new Map(plan.scenes.flatMap((s) => s.markeringen.flatMap((m): [string, string][] => {
    const code = codeVan(atlas, m.naam);
    return code ? [[code, m.naam]] : [];
  })));
  // Een land dat kleur krijgt zonder dat de aflevering er een naam bij zet, krijgt die vanzelf voor de tijd dat hij ontbreekt.
  for (const n of nadruk) {
    if (n.rol === 'eu') continue;
    const land = atlas.landen[n.code];
    if (!land) continue;
    const al = plan.scenes.flatMap((s) => s.markeringen.filter((m) => codeVan(atlas, m.naam) === n.code).map((m): [number, number] => [m.van, m.door ?? Math.min(m.tot, s.geoTot)]));
    const tot = Math.min(n.tot, eind);
    let van = Math.max(0, n.van);
    for (const [a, b] of [...al.sort((p, q) => p[0] - q[0]), [tot, tot] as [number, number]]) {
      if (n.naam && Math.min(a, tot) - van > 40) onderwerp({
        id: `auto-${n.code}-${van}`, soort: 'land', naam: namen.get(n.code) ?? land[taal], plaats: land.plek, klein: land.maat < 6, vlag: vlagVan(atlas, n.code),
        breed: meet(namen.get(n.code) ?? land[taal], maten.land, letter.kop) + 40 + VLAG_BREED, hoog: 62,
      }, van, Math.min(a, tot), 2);
      van = Math.max(van, b);
    }
  }

  const verslag: Geplaatst[] = [];
  const geoplan: Geoplan | undefined = samen ? new Map() : undefined;
  if (geoplan) {
    // De getallen van de geo-effecten doen gewoon mee, elk op zijn eigen momenten.
    const getallen = new Map<string, (Geolabel | undefined)[]>();
    for (const t of effecten) beeld.forEach((b, i) => {
      if (b.f < t.van || b.f >= t.tot) return;
      for (const l of labelsVan(t, b.f, b.lens, atlas, geo, true, thuis)) {
        if (l.dekking < 0.05) continue;
        if (!getallen.has(l.id)) getallen.set(l.id, []);
        getallen.get(l.id)![i] = l;
      }
    });
    const landnaam = (id: string) => { const l = bijStuk.get(id); return l ? l.soort === 'land' && !!codeVan(atlas, l.naam) : getallen.get(id)!.some((q) => q?.land); };
    for (const [id, rij] of getallen) {
      const [eerste, laatste] = [rij.findIndex(Boolean), rij.length - 1];
      const l = rij[eerste]!;
      stukken.push({id, naam: l.boven ? `${l.boven} ${l.tekst}` : l.tekst, rang: rij.some((q) => q?.nadruk) ? 0 : 1, van: eerste * STAP, tot: (laatste + 1) * STAP, kanten: [...getalkanten(l), ...(l.land && (atlas.landen[l.land]?.maat ?? 9) < 9 ? lijnkanten(l.doos[2] - l.doos[0], l.doos[3] - l.doos[1]) : [])],
        ...(l.land ? {grond: grondVan(l.land)} : {}), hoort: (i) => (rij[i]?.dekking ?? 0) >= 0.5,
        doos: (i, kant, nr) => {
          const d = rij[i] && zetGetal(rij[i]!, kant, nr).doos;
          return d && d[1] > zone.boven - 20 && d[3] < Math.max(ONDER, raster.visual - 20) ? d : null;
        }});
    }
    for (const p of plaats(stukken, beeld.map((b) => ({f: b.f, hard: b.vast, zacht: b.zacht, einden: b.einden})))) {
      verslag.push(p);
      p.lijn = p.kant.lijn;
      if (thuis && landnaam(p.stuk.id)) {
        const rij = p.dozen.flatMap((d, i) => (d && i % 5 === 0 ? [p.stuk.grond!(d, i).vreemd] : []));
        p.vreemd = rij.reduce((n, v) => n + v, 0) / Math.max(1, rij.length);
      }
      const label = bijStuk.get(p.stuk.id);
      const code = label?.soort === 'land' && codeVan(atlas, label.naam);
      const gezien = p.dozen.flatMap((d, i) => (d ? [{d, lens: beeld[i].lens}] : []));
      const eigen = thuis ? !!code && gezien.length > 0 && gezien.filter(({d, lens}) => { const p = grondpunt(lens, [(d[0] + d[2]) / 2, (d[1] + d[3]) / 2]); return !!p && landOp(atlas, p) === code; }).length >= gezien.length * 0.75 : !!code && [0, 0.5, 1].every((k) => { const g = gezien[Math.round((gezien.length - 1) * k)]; return !!g && opLand(atlas, code, g.lens, [(g.d[0] + g.d[2]) / 2, (g.d[1] + g.d[3]) / 2]); });
      if (label) klaar.push({label: {...label, dx: p.kant.d[0], dy: p.kant.d[1], lijn: p.lijn = p.kant.lijn || (thuis && label.soort === 'land' && (code ? !eigen && Math.hypot(...p.kant.d) > 60 : gezien.some(({d, lens}) => naast(projecteer(lens, bol(...label.plaats))!, d) > LOS))) || undefined, eigen, beurten: p.beurten}, dozen: p.dozen});
      else {
        geoplan.set(p.stuk.id, p);
        klaar.push({label: {beurten: []} as unknown as Label, dozen: p.dozen});
      }
    }
  }

  /** Een naam uit de omgeving komt alleen op als hij lang genoeg vrij staat, en gaat weg voordat hij iets raakt. */
  const omgeving = (label: Label, mag: (b: (typeof beeld)[number]) => boolean) => {
    const dozen = beeld.map((b, i) => {
      if (!mag(b)) return null;
      const d = doosVan(label, b.lens);
      if (!d || b.vast.some((v) => raakt(d, v)) || b.zacht.some((v) => raakt(d, v, 0)) || klaar.some((k) => k.dozen[i] && raakt(d, k.dozen[i]!, LUCHT))) return null;
      return d;
    });
    const rij = beurten(dozen.map(Boolean), 13, 0, eind);
    if (!rij.length) return;
    label.beurten = rij;
    klaar.push({label, dozen: dozen.map((d, i) => (rij.some(([a, b]) => i * STAP >= a && i * STAP < b) ? d : null))});
  };
  // Een land dat al een getal met zijn naam heeft, krijgt die naam niet nog een keer.
  // In een kleurschaal staan alleen de namen die er met hun getal bij horen. Losse grijze namen zijn op die kleuren niet te lezen.
  const inKleur = effecten.filter((q) => q.g.soort === 'waarden' && q.g.vorm === 'vlak');
  const metGetal = effecten.filter((q) => q.d).flatMap((q) => maakKlaar(q, atlas, geo).posten.map((p) => ({code: p.code, van: q.van, tot: q.tot})));
  for (const [code, l] of Object.entries(atlas.landen).sort(([, a], [, b]) => b.maat - a.maat)) {
    const naam = l[taal];
    const breed = meet(naam, maten.context, letter.gewoon, 0.16);
    omgeving({id: `context-${code}`, soort: 'context', naam, plaats: l.plek, breed, hoog: 34, dx: 0, dy: 0, beurten: [], onder: ONDER},
      (b) => b.lens.stand.breedte < 9000 && !inKleur.some((q) => b.f >= q.van - 6 && b.f < q.tot) && l.maat * 111 * (1080 / b.lens.stand.breedte) > Math.min(190, breed * 0.95) && !metGetal.some((q) => q.code === code && b.f >= q.van - 6 && b.f < q.tot) && !nadruk.some((n) => n.rol !== 'eu' && n.code === code && b.f >= n.van - 10 && b.f < n.tot));
  }
  const steden = atlas.plaatsen.filter((p) => (p.hoofdstad || p.vanaf < 6.7) && (atlas.landen[p.land]?.maat ?? 0) > 1.4);
  const bekend = new Set(plan.scenes.flatMap((s) => s.markeringen.map((m) => m.naam)));
  for (const p of steden) {
    if (bekend.has(p.en) || bekend.has(p.nl)) continue;
    if (!beeld.some((b) => b.lens.stand.breedte < 2600 && Math.abs(b.lens.stand.lat - p.plek[1]) * 111 < b.lens.stand.breedte && Math.abs(b.lens.stand.lon - p.plek[0]) * 80 < b.lens.stand.breedte)) continue;
    const naam = p[taal];
    const breed = meet(naam, maten.context, letter.gewoon) + 8;
    omgeving({id: `stad-${p.en}-${p.plek[0]}`, soort: 'contextstad', naam, plaats: p.plek, hoofdstad: p.hoofdstad, breed, hoog: 36, dx: breed / 2 + 14, dy: 0, beurten: [], onder: ONDER},
      (b) => !inKleur.some((q) => b.f >= q.van - 6 && b.f < q.tot) && b.lens.stand.breedte < (p.hoofdstad ? 2400 : p.vanaf < 4 ? 1300 : p.vanaf < 5.7 ? 800 : 420));
  }
  return {labels: klaar.map((k) => k.label).filter((l) => l.beurten.length), geoplan, verslag};
};
/** Hoe ver een label van zijn plek af staat, van rand tot punt. Verder dan LOS hoort er een lijn bij. */
const naast = ([x, y]: Punt, d: Doos) => Math.hypot(Math.max(d[0] - x, 0, x - d[2]), Math.max(d[1] - y, 0, y - d[3]));
const LOS = 45;
/** Een grote plaatsnaam zonder eigen stip: op de plek zelf, er vlak naast, of verderop met een lijn. */
const stadkanten = (b: number, h: number) => [{d: [0, 0] as Punt}, ...alleKanten('stad', b, h), ...alleKanten('land', b, h).filter((k) => !k.lijn && k.d.some(Boolean))];
type Mark = Plan['scenes'][number]['markeringen'][number] & {onderregelTot?: number};
const aaneen = (rij: Mark[]): Mark[] => [...rij].sort((a, b) => a.van - b.van).reduce<Mark[]>((uit, m) => {
  const v = uit.findLast((q) => q.naam === m.naam);
  const zelfde = v && !!v.klein === !!m.klein && Math.hypot(v.plaats[0] - m.plaats[0], v.plaats[1] - m.plaats[1]) < 0.05 && m.van - v.tot <= 15;
  // Een tweede bijschrift na een eerste kan niet in hetzelfde label. Dan blijven het er twee.
  if (!zelfde || (v.onderregel && m.onderregel && m.onderregel !== v.onderregel)) return [...uit, m];
  return uit.map((q) => (q === v ? {...v, tot: Math.max(v.tot, m.tot), onderregel: v.onderregel ?? m.onderregel, onderregelVan: v.onderregel ? v.onderregelVan : Math.max(m.van, m.onderregelVan), ...(v.onderregel && !m.onderregel ? {onderregelTot: v.onderregelTot ?? m.van} : {})} : q));
}, []);
/** Films met versie 2 of later van de automatische camera plaatsen namen en getallen samen. Eerdere films houden precies hun eigen beeld. */
export const samenGeplaatst = (a: Aflevering) => (a.cameravoering?.versie ?? 0) >= 2;
/** Aaneengesloten stukken van minstens `min` stappen, in frames. */
const beurten = (zicht: boolean[], min: number, van: number, tot: number): [number, number][] => {
  const uit: [number, number][] = [];
  let begin = -1;
  for (let i = 0; i <= zicht.length; i++) {
    if (zicht[i] && begin < 0) begin = i;
    else if (!zicht[i] && begin >= 0) {
      // Een heel kort gat is geen reden om een naam te laten knipperen.
      if (i < zicht.length - 3 && (zicht[i + 1] || zicht[i + 2])) continue;
      if (i - begin >= min) uit.push([Math.max(van, begin * STAP), Math.min(tot, i * STAP)]);
      begin = -1;
    }
  }
  return uit;
};
