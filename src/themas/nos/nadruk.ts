import grenzen from '../../../public/kaart/grenzen.json' with {type: 'json'};
import type {Aflevering} from '../../aflevering.ts';
import {isUitleg} from '../../formaten.ts';
import {klem} from '../../kaart/geo.ts';
import type {Plan} from '../../plan.ts';
import {codeVan, landVan, stuk, type Atlas, type Lijnstuk} from '../../kaart/atlas.ts';
import type {Getoond} from '../../visuals/plan.ts';
import {beweging, type Rol} from './tokens.ts';

/** Een land dat kleur krijgt zolang het onderwerp is. */
export type Nadruk = {code: string; rol: Rol; van: number; tot: number; eigen?: Lijnstuk[]; /** Zet er vanzelf een naam bij als de aflevering dat niet doet. */ naam: boolean; vlag: boolean; /** Tijd waarin een grafiek een ander land de focus geeft. Dit land wordt dan rustiger. */ rustig?: [number, number][]};
export const EU = ['AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'CZE', 'DNK', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE'];
export const sterkte = (n: Pick<Nadruk, 'van' | 'tot' | 'rustig'>, f: number) => klem((f - n.van) / beweging.land) * klem((n.tot - f) / 10) * (1 - 0.62 * Math.min(1, (n.rustig ?? []).reduce((t, [a, b]) => t + klem((f - a) / 8) * klem((b - f) / 8), 0)));

const provincies = grenzen.provincies as Record<string, number[][][]>;
const provincie = (naam: string): Lijnstuk[] => provincies[naam].map((r) => {
  const p = r.map(([a, b]) => [Math.round(a * 1000), Math.round(b * 1000)]);
  return stuk(p.flatMap((q, i) => (i ? [q[0] - p[i - 1][0], q[1] - p[i - 1][1]] : q)), 1000);
});

/** In een explainer houdt een land de rol waarmee het begon en kleurt het over de grens van een hoofdstuk niet opnieuw op. */
const voegSamen = (rij: Nadruk[]) => {
  for (let i = 0; i < rij.length; i++) for (let j = rij.length - 1; j > i; j--) {
    const [a, b] = [rij[i], rij[j]];
    if (a.code !== b.code || a.rol === 'eu' || b.rol === 'eu' || b.van - a.tot > 20 || a.van - b.tot > 20) continue;
    Object.assign(a, {van: Math.min(a.van, b.van), tot: Math.max(a.tot, b.tot), naam: a.naam || b.naam, vlag: a.vlag || b.vlag, rustig: a.rustig || b.rustig ? [...(a.rustig ?? []), ...(b.rustig ?? [])] : undefined});
    rij.splice(j, 1);
  }
};

/**
 * Bepaalt uit de bestaande aflevering welke landen kleur krijgen. Daar is geen extra veld voor nodig:
 * - een land met een naam, vlag of `uitlichten` is onderwerp. Het eerste is rood, een tweede partij blauw;
 * - komen de Europese sterren in beeld, dan krijgt de Europese Unie een ingetogen blauw en zijn de genoemde landen gelijk;
 * - noemt het bericht geen land, dan telt het land van de eerste genoemde stad. Brussel in een bericht over Europa staat voor de Unie.
 */
export const maakNadruk = (aflevering: Aflevering, plan: Plan, atlas: Atlas, visuals: Getoond[] = []): Nadruk[] => {
  const uit: Nadruk[] = [];
  let begin = plan.introTot || -30;
  plan.scenes.forEach((s, i) => {
    const eind = Math.min(s.geoTot, plan.volgVan);
    const tekst = aflevering.scenes[i].zinnen.map((z) => z.tekst).join(' ');
    const rij: Nadruk[] = [];
    // In een explainer blijft een land gekleurd zolang het onderwerp is, ook in het volgende hoofdstuk. Zie src/doorloop.ts.
    const verder = new Map<string, number>();
    const voeg = (code: string | undefined, van: number, tot: number, extra: Partial<Nadruk> = {}, door?: number) => {
      if (!code || !(atlas.fijn.vlak[code] || extra.eigen) || tot <= van) return;
      // Naam en vlag van hetzelfde land lopen in elkaar over, dus de kleur knippert niet.
      const al = rij.find((n) => n.code === code && van <= n.tot + 14 && tot >= n.van - 14);
      if (al) Object.assign(al, {van: Math.min(al.van, van), tot: Math.max(al.tot, tot), naam: al.naam || !!extra.naam, vlag: al.vlag || !!extra.vlag});
      else rij.push({code, rol: 'hoofd', van, tot: Math.min(tot, eind), naam: false, vlag: false, ...extra});
      if (door) verder.set(code, Math.max(verder.get(code) ?? 0, Math.min(door, plan.volgVan)));
    };
    for (const u of s.uitlichten) voeg(u.gebied === 'nederland' ? 'NLD' : codeVan(atlas, u.gebied) ?? u.gebied, u.van, u.tot ?? eind, provincies[u.gebied] ? {eigen: provincie(u.gebied)} : {}, u.door);
    for (const m of s.markeringen) {
      const code = codeVan(atlas, m.naam);
      if (code || !m.klein) voeg(code ?? landVan(atlas, m.plaats), m.van, Math.min(m.tot, eind), {vlag: true}, m.door);
    }
    for (const o of s.objecten) if (o.soort === 'vlag') voeg(codeVan(atlas, o.land), o.van, Math.min(o.tot, eind), {naam: true, vlag: true});
    rij.sort((a, b) => a.van - b.van);

    const eerste = s.markeringen[0];
    const brussel = eerste?.naam === 'Brussels' && /\b(EU|Europe|European|Europa|Europese)\b/.test(tekst);
    const sterren = s.objecten.filter((o) => o.soort === 'sterren');
    // Een geo-effect wijst zelf al aan waar het om gaat. Dan hoeft niet ook nog het hele land rood te worden.
    if (!s.geo.length && !rij.some((n) => n.van <= begin + 45) && eerste?.klein && !brussel && !sterren.some((o) => o.van <= begin + 45)) {
      voeg(landVan(atlas, eerste.plaats), begin, eind, {naam: true, vlag: true});
      rij.sort((a, b) => a.van - b.van);
    }
    // Het hoofdland blijft het onderwerp tot het einde, tenzij er daarna een ander land genoemd wordt. Vanaf versie 3 van het
    // format mag een bericht zelf zeggen wanneer de kleur dooft, want ook dat kan iets vertellen.
    const hoofd = rij[0];
    const dooft = (aflevering.formaat ?? 0) >= 3 && aflevering.scenes[i].uitlichten.some((u) => u.tot && u.tot !== 'eind');
    if (hoofd && !dooft && !rij.some((n) => n.van >= hoofd.tot - 5)) hoofd.tot = eind;
    const codes = [...new Set(rij.map((n) => n.code))];
    for (const n of rij) n.rol = codes.indexOf(n.code) === 0 || sterren.length ? 'hoofd' : 'tweede';
    const unie = [...sterren.map((o) => [o.van, Math.min(o.tot, eind)]), ...(brussel ? [[begin, eind]] : [])];
    if (unie.length) {
      const [van, tot] = [Math.min(...unie.map((u) => u[0])), Math.max(...unie.map((u) => u[1]))];
      for (const code of EU) uit.push({code, rol: 'eu', van, tot, naam: false, vlag: false});
    }
    // Kaart en grafiek wijzen hetzelfde land aan. Heeft in een grafiek één land de focus, dan stappen de andere landen even terug.
    for (const h of visuals) if (h.scene === s.id) for (const e of h.v.effecten) if (e.soort === 'focus') {
      const code = codeVan(atlas, e.doel.deel);
      if (!code || !codes.includes(code)) continue;
      const deel: [number, number] = [(h.op[e.bij] ?? h.van) - Math.round(e.eerder * 30), Math.min(h.tot, e.tot ? h.op[e.tot] ?? h.tot : h.tot)];
      for (const n of rij) if (n.code !== code) n.rustig = [...(n.rustig ?? []), deel];
    }
    // Een land met een kleur uit een schaal krijgt geen tweede kleur. Rood zou dan iets anders betekenen dan de legenda zegt.
    const inSchaal = s.geo.filter((q) => q.g.soort === 'waarden' && q.g.vorm === 'vlak' && q.d);
    for (const n of rij) for (const q of inSchaal) if (q.d!.waarden.some((w) => w.gebied && codeVan(atlas, w.gebied) === n.code) && n.van < q.tot && n.tot > q.van) {
      if (n.van < q.van - 15) n.tot = q.van + 8;
      else n.tot = n.van;
    }
    for (const n of rij) if (verder.has(n.code)) n.tot = Math.max(n.tot, verder.get(n.code)!);
    uit.push(...rij.filter((n) => n.tot > n.van));
    // Wat bij het eerste woord van de film hoort, staat er al op het eerste frame.
    if (i === 0 && !plan.introTot) for (const n of rij) if (n.van <= 15) n.van = -30;
    begin = eind;
  });
  if (isUitleg(aflevering)) voegSamen(uit);
  // Eerst de Unie, dan de landen waar het om gaat, zodat die er bovenop liggen.
  return uit.sort((a, b) => Number(b.rol === 'eu') - Number(a.rol === 'eu'));
};
