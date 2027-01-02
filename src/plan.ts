import {volgMoment, zoekMoment, type Aflevering, type Beeld as Beeldbestand, type Inhoud, type Tijdlijn, type Venster} from './aflevering.ts';
import {planGeluid} from './geluid.ts';
import {geoOpKlok} from './geo/klok.ts';
import {isActie} from './kaart/acties.ts';
import {maakCamerapad} from './kaart/camera.ts';
import type {GeoBestanden, Getimed} from './kaart/Kaartobjecten.tsx';
import {gebieden} from './kaart/gebieden.ts';
import {horizon, maakLens} from './kaart/projectie.ts';
import {isVerhaal} from './kaart/verhaal.ts';
import {maakWoordgroepen} from './lagen/woordgroepen.ts';
import {isVervolg, vervolgVan} from './doorloop.ts';
import {FPS, type Plek} from './maten.ts';
import {maakOndertitels} from './ondertitels.ts';
import {eersteStart, VOOR_WISSEL} from './visuals/leesvenster.ts';
import {beeldenVan, momentenVan, type Visual} from './visuals/soorten.ts';
import {kopkaarten} from './wissel.ts';

/** Ruim voorbij het einde van elke aflevering. */
export const NOOIT = 1e6;
export const frame = (s: number) => Math.round(s * FPS);

/**
 * Zet de aflevering om in frames: wanneer elk object, venster, kaartje en label begint en eindigt.
 * Elk thema krijgt precies hetzelfde plan, dus timing, camera en inhoud kunnen per ontwerpstijl niet verschillen.
 */
export const maakPlan = (aflevering: Aflevering, tijdlijn: Tijdlijn, beelden: Record<string, Beeldbestand>, geo: GeoBestanden) => {
  const verhaal = aflevering.werkwijze === 3;
  const vervanger = (v: Venster): Inhoud => {
    if (aflevering.werkwijze >= 2 && v.gebruik !== 'alternatief') throw new Error(`Beeld "${v.beeld}" is niet voorbereid. Een alternatief komt er nooit vanzelf voor in de plaats. Start met scripts/render.ts.`);
    return v.alternatief!;
  };
  const camera = maakCamerapad(aflevering, tijdlijn);
  // Met visuals is een wissel van bericht vast geregeld: de camera vertrekt, alle oude kaartinformatie dooft, het nieuwe land kleurt en pas dan komt de eerste visual.
  // Eerdere afleveringen met vensters houden hun eigen overgang.
  const schoon = verhaal && aflevering.scenes.some((s) => s.visuals.length > 0);
  const scenes = aflevering.scenes.map((s, i) => {
    const tijd = tijdlijn.scenes[i];
    const eind = frame(tijd.eind);
    // Het laatste beeld blijft staan tot voorbij het laatste frame, net als de kaartjes.
    const eindVenster = verhaal && aflevering.volg && i === aflevering.scenes.length - 1 ? frame(volgMoment(aflevering, tijdlijn)) : aflevering.werkwijze === 2 && i === aflevering.scenes.length - 1 && !aflevering.slot ? frame(tijdlijn.duur) + 15 : eind;
    const op = (m: string) => frame(zoekMoment(tijd, m));
    // Zonder intro is het eerste bericht ook het eerste beeld en staat alles er al op het eerste frame.
    const opening = i === 0 && !aflevering.intro;
    // Laatste frame waarop iets op de kaart nog bij dit bericht mag horen.
    const laatste = i === aflevering.scenes.length - 1;
    const geoTot = schoon && !laatste ? eind - VOOR_WISSEL : eind + 6;
    const binnen = (tot: number) => (schoon && !laatste ? Math.min(tot, geoTot) : tot);
    /** Het einde van iets dat in een explainer doorloopt tot in een later hoofdstuk. */
    const later = (laag: 'uitlichten' | 'markeringen', o: {bij: string; tot?: string}): number | undefined => {
      const v = vervolgVan(aflevering.scenes, i, laag, o as never);
      if (v.i === i) return undefined;
      const t = tijdlijn.scenes[v.i];
      return v.o.tot ? frame(zoekMoment(t, v.o.tot)) : v.i === aflevering.scenes.length - 1 ? NOOIT : frame(t.eind) - VOOR_WISSEL;
    };
    // Een onderdeel mag iets eerder beginnen, zodat het op het woord zelf al leesbaar is.
    const start = (o: {bij: string; eerder: number}) => op(o.bij) - frame(o.eerder);
    // Opent de film met een beeld of grafiek, dan staat die er al op het eerste frame.
    const opent = (o: {bij: string; eerder: number}, vooraf: number) => (opening && aflevering.werkwijze >= 2 && o.bij === 'begin' ? -vooraf : start(o));
    for (const u of s.uitlichten) if (!gebieden.includes(u.gebied)) throw new Error(`Onbekend gebied "${u.gebied}". Kies nederland, een provincie of de Nederlandse naam van een land, bijvoorbeeld ${gebieden.filter((g) => g.toLowerCase().includes(u.gebied.toLowerCase()) || g[0] === u.gebied[0]).slice(0, 14).join(', ')}.`);
    return {
      ...s, eind, geoTot, kopVan: i === 0 && !aflevering.opening && s.kopBij === 'begin' ? -30 : op(s.kopBij),
      uitlichten: s.uitlichten.filter((u) => !isVervolg(aflevering.scenes, i, 'uitlichten', u)).map((u) => ({gebied: u.gebied, van: opening && u.bij === 'begin' ? -30 : op(u.bij), door: later('uitlichten', u), tot: u.tot ? op(u.tot) : schoon && !laatste ? geoTot : undefined})),
      // Kleine plaatsnamen verdwijnen zodra de camera vertrekt, anders schuiven ze door de kop.
      markeringen: s.markeringen.filter((m) => !isVervolg(aflevering.scenes, i, 'markeringen', m)).map((m, nr) => {
        const van = op(m.bij);
        const einde = i === aflevering.scenes.length - 1 && !aflevering.slot ? NOOIT : eind;
        const volgende = s.markeringen.slice(nr + 1).find((x) => x.reeks);
        return {...m, van, door: later('markeringen', m), rustVan: m.reeks && volgende ? op(volgende.bij) : undefined, tot: binnen(m.tot ? op(m.tot) : m.klein ? Math.min(einde, frame(camera.vertrekNa(van / FPS)) + 10) : einde), onderregelVan: op(m.onderregelBij ?? m.bij)};
      }),
      // Werkwijze 1: een venster zonder bruikbaar beeld wordt hier vervangen door het alternatief. Werkwijze 2: alleen als de aflevering daar zelf voor kiest.
      kaartjes: [
        ...s.kaartjes.map((k): {kaart: Inhoud | (typeof s.kaartjes)[number]; plek: Plek; van: number; tot: number} => ({kaart: k, plek: 'onder' as Plek, van: opent(k, 8), tot: k.tot ? op(k.tot) : eind})),
        ...s.vensters.filter((v) => !beelden[v.beeld]).map((v) => ({kaart: vervanger(v), plek: v.plek === 'vol' ? ('onder' as Plek) : v.plek, van: start(v), tot: v.tot ? op(v.tot) : eind})),
      ].map((k) => ({...k, jaren: k.kaart.soort === 'klimaatstreepjes' ? k.kaart.jaren.map((j) => ({...j, van: op(j.bij)})) : [], overzichtVan: k.kaart.soort === 'klimaatstreepjes' && k.kaart.overzichtBij ? op(k.kaart.overzichtBij) : undefined, punten: k.kaart.soort === 'grafiek' ? k.kaart.punten.map((p) => ({...p, van: p.bij ? op(p.bij) : undefined})) : []})),
      vensters: s.vensters.filter((v) => beelden[v.beeld]).map((v) => ({...v, bron: beelden[v.beeld], van: opent(v, 30), tot: v.tot ? op(v.tot) : eindVenster, naar: v.naar && {...v.naar, van: op(v.naar.bij), kring: beelden[v.beeld].versie && beelden[v.beeld].versie !== v.uitsnedeVoor ? undefined : v.naar.kring}})),
      visuals: s.visuals.map((v) => {
        const nodig = beeldenVan(v);
        // De kring om een detail hoort bij één bestand en verdwijnt zodra dat bestand anders is dan nagekeken.
        const nagekeken = nodig.every((b) => !beelden[b.beeld]?.versie || beelden[b.beeld].versie === b.uitsnedeVoor);
        const zonder = {...v, effecten: v.effecten.filter((e) => !('doel' in e && ('punt' in e.doel || 'vak' in e.doel)) || e.soort === 'duw')};
        const toon = (nagekeken ? v : (v.soort === 'foto' || v.soort === 'video') && v.naar ? {...zonder, naar: {...v.naar, kring: undefined}} : zonder) as Visual;
        return {v: toon, van: !i && aflevering.intro?.direct && !aflevering.intro.opening && v.bij === 'begin' ? -8 : Math.max(opent(v, 8), schoon && !opening ? eersteStart(tijdlijn, i) : -8), tot: v.tot ? op(v.tot) : eindVenster, op: Object.fromEntries(momentenVan(v).map((m) => [m, op(m)])), beelden: Object.fromEntries(nodig.flatMap((b) => (beelden[b.beeld] ? [[b.beeld, beelden[b.beeld]]] : [])))};
      }),
      effecten: s.effecten.map((e) => ({...e, van: Math.max(op(e.bij) - frame(e.eerder), eersteStart(tijdlijn, i)), tot: binnen(e.tot ? op(e.tot) : eindVenster)})),
      geo: geoOpKlok(aflevering, tijdlijn, i).filter((g) => !g.vervolg),
      // Een object uit een eerdere scène stopt op zijn eigen eind, een luchtfoto hoort bij de grond en blijft liggen.
      objecten: s.objecten.flatMap((o): Getimed[] => {
        const g = 'data' in o ? geo[o.data] : undefined;
        if (o.soort === 'luchtfoto') return o.onthulBij && g?.soort === 'luchtfoto' ? [{soort: 'onthulling', geo: g, van: op(o.onthulBij), tot: o.tot ? op(o.tot) : eind, duur: o.duur, voor: o.voor, na: o.na, credit: o.credit, heel: o.heel}] : [];
        // In het verhaaltemplate blijft de handeling doorlopen tot de camera echt vertrokken is.
        if (verhaal) {
          const van = opening && o.bij === 'begin' ? -30 : start(o);
          const deel = {van, tot: binnen(o.tot ? op(o.tot) : eindVenster + 16), dooft: true};
          if (o.soort === 'eenheden') return [{...o, ...deel, stopVan: o.stilBij ? op(o.stilBij) : NOOIT}];
          if (o.soort === 'aanval') return [{...o, ...deel, raakVan: op(o.raakBij)}];
          if (o.soort === 'boog') return [{...o, ...deel, breekVan: o.breekBij ? op(o.breekBij) : NOOIT}];
          if (o.soort === 'bouwsel') return [{...o, ...deel, brandVan: o.brandBij ? op(o.brandBij) : NOOIT, donkerVan: o.donkerBij ? op(o.donkerBij) : NOOIT}];
          if (o.soort === 'knal' || o.soort === 'zone' || o.soort === 'storm' || o.soort === 'meteoren' || o.soort === 'sterren' || o.soort === 'stempel') return [{...o, ...deel}];
          if (o.soort === 'vlag') return [{...o, ...deel, altijd: aflevering.vlaggen === true}];
          if (o.soort === 'front') return [{...o, ...deel}];
        }
        const duur = {van: opening && o.bij === 'begin' ? -30 : start(o), tot: o.tot ? op(o.tot) : eind};
        const na = (m?: string) => (m ? op(m) : NOOIT);
        if (o.soort === 'controle' || o.soort === 'rit') {
          if (g?.soort !== 'route') throw new Error(`Scène "${s.id}": ${o.soort} heeft een route nodig, ${o.data} is dat niet.`);
          return [o.soort === 'rit' ? {...o, ...duur, geo: g} : {...o, ...duur, geo: g, stopVan: op(o.stopBij), buitVan: na(o.buitBij)}];
        }
        if (o.soort === 'val') return [{...o, ...duur, dichtVan: op(o.dichtBij)}];
        if (o.soort === 'dartbord') return [{...o, ...duur, tot: o.tot ? op(o.tot) : eindVenster, pijlen: o.pijlen.map((p) => ({...p, raakVan: op(p.raakBij), valtVan: na(p.valtBij)}))}];
        // Vlag en front horen bij de conclusie en blijven in het laatste bericht staan tot het eind van de film.
        if (o.soort === 'vlag') return [{...o, ...duur, tot: o.tot ? op(o.tot) : eindVenster, altijd: aflevering.vlaggen === true}];
        if (o.soort === 'front') return [{...o, ...duur, tot: o.tot ? op(o.tot) : eindVenster}];
        if (isVerhaal(o)) throw new Error(`Scène "${s.id}": ${o.soort} hoort bij werkwijze 3.`);
        if (isActie(o)) return [{...o, ...duur}];
        if (o.soort === 'rook') return [{...o, ...duur}];
        if (o.soort === 'route' && g?.soort === 'route') return [{...o, ...duur, geo: g, stilVan: na(o.stilBij), herstelVan: na(o.herstelBij)}];
        if (o.soort === 'gebouwen' && g?.soort === 'gebouwen') return [{...o, ...duur, geo: g, omgevingVan: op(o.omgevingBij)}];
        if (g?.soort !== 'gebieden') throw new Error(`Scène "${s.id}": ${o.soort} kan niet overweg met het geobestand ${'data' in o ? o.data : ''}.`);
        if (o.soort === 'netwerk') return [{soort: 'netwerk', ...duur, geo: g, plaats: o.van, dooftVan: op(o.dooftBij), dooftTot: op(o.dooftTot)}];
        if (o.soort === 'gebied' || o.soort === 'neerslag') return [{...o, ...duur, geo: g}];
        return [];
      }),
    };
  });
  return {formaat: aflevering.formaat, camera, horizon: horizon(maakLens(camera.stand(1))), scenes, geluid: planGeluid(aflevering, tijdlijn, beelden), ondertitels: verhaal ? [] : maakOndertitels(tijdlijn), woorden: verhaal ? maakWoordgroepen(aflevering.scenes, tijdlijn) : [], volgVan: aflevering.volg ? frame(volgMoment(aflevering, tijdlijn)) : NOOIT,
    koppen: kopkaarten(aflevering, tijdlijn), introTot: aflevering.intro ? frame(tijdlijn.scenes[0].begin) : 0, knopVan: aflevering.outro ? frame(zoekMoment(tijdlijn.scenes.at(-1)!, aflevering.outro.knopBij)) : NOOIT,
    tekens: aflevering.scenes.flatMap((s, i) => s.tekens.map((t) => ({...t, van: frame(zoekMoment(tijdlijn.scenes[i], t.bij) - t.eerder), tot: frame(t.tot ? zoekMoment(tijdlijn.scenes[i], t.tot) : tijdlijn.scenes[i].eind) - (schoon && !t.tot && i < aflevering.scenes.length - 1 ? VOOR_WISSEL : 0)}))), openingTot: aflevering.opening ? frame(zoekMoment(tijdlijn.scenes[0], aflevering.opening.tot)) : 0};
};
export type Plan = ReturnType<typeof maakPlan>;
