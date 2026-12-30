import {interpolateZoom} from 'd3-interpolate';
import {Easing} from 'remotion';
import type {Aflevering, Standpunt, Tijdlijn} from '../aflevering.ts';
import {volgMoment, zoekMoment} from '../aflevering.ts';

export type Stand = {lon: number; lat: number; breedte: number; kanteling: number; hoogte: number; draaiing: number};
const VAST: Record<'europa' | 'nederland', Stand> = {
  europa: {lon: 8, lat: 50.5, breedte: 3500, kanteling: 43, hoogte: 0.6, draaiing: 0},
  nederland: {lon: 5.3, lat: 52.15, breedte: 350, kanteling: 12, hoogte: 0.485, draaiing: 0},
};
const naarStand = (n: 'europa' | 'nederland' | Standpunt, hoogte: number): Stand =>
  typeof n === 'string' ? VAST[n] : {lon: n.plaats[0], lat: n.plaats[1], breedte: n.breedte, kanteling: n.kanteling, hoogte: n.hoogte ?? hoogte, draaiing: n.draaiing};

const KM = 111.2;
const rustig = Easing.bezier(0.44, 0, 0.36, 1);

/** Eén vloeiende beweging. Verplaatsen en zoomen gaan samen volgens Van Wijk en Nuij. */
const beweging = (a: Stand, doel: Stand) => {
  // Altijd de kortste kant op, dus ook over de datumgrens in de Stille Oceaan.
  const b = {...doel, lon: a.lon + ((((doel.lon - a.lon + 180) % 360) + 360) % 360) - 180};
  const c = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  const pad = interpolateZoom([a.lon * c * KM, a.lat * KM, a.breedte], [b.lon * c * KM, b.lat * KM, b.breedte]);
  return (p: number): Stand => {
    const [x, y, breedte] = pad(p);
    return {
      lon: x / c / KM, lat: y / KM, breedte,
      kanteling: a.kanteling + (b.kanteling - a.kanteling) * p,
      hoogte: a.hoogte + (b.hoogte - a.hoogte) * p,
      draaiing: a.draaiing + (b.draaiing - a.draaiing) * p,
    };
  };
};

/** De bol draait en komt gelijkmatig dichterbij, zonder tussendoor uit te zoomen. Alleen voor de intro. */
const draai = (a: Stand, b: Stand) => (p: number): Stand => Object.fromEntries((Object.keys(a) as (keyof Stand)[]).map((k) => [k, a[k] + (b[k] - a[k]) * p])) as Stand;
/** Zo breed is het beeld als de hele aardbol erin past, met wat lucht eromheen. */
const HELE_BOL = 14200;
/** De vlucht tussen twee berichten gaat altijd via de hele aardbol, ook als de plekken dicht bij elkaar liggen. Zo voelt elke wissel hetzelfde. */
const overDeBol = (a: Stand, b: Stand) => {
  const recht = beweging(a, b);
  const hoogst = Math.max(...Array.from({length: 41}, (_, i) => recht(i / 40).breedte * Math.sin((Math.PI * i) / 40) ** 2));
  return (p: number): Stand => {
    const s = recht(p);
    const boven = Math.sin(Math.PI * p) ** 2;
    return {...s, breedte: s.breedte * (HELE_BOL / hoogst) ** boven, hoogte: s.hoogte + (0.54 - s.hoogte) * boven, kanteling: s.kanteling * (1 - boven)};
  };
};

type Zweef = {zoom: number; draai: number};
const RUSTIG: Zweef = {zoom: 0.007, draai: 0};
/** Het verhaaltemplate staat nooit stil: na aankomst duwt en draait de camera zichtbaar door. */
const LEVENDIG: Zweef = {zoom: 0.024, draai: 0.9};
/**
 * In rust blijft de camera heel licht bewegen, zodat het beeld niet bevriest.
 * `zoom` is het deel van de breedte per seconde, `draai` het aantal graden per seconde.
 */
const rust = (s: Stand, t: number, z: Zweef): Stand => {
  const weg = t - 1.2 * (1 - Math.exp(-t / 1.2));
  return {...s, breedte: s.breedte * Math.exp(-z.zoom * weg), draaiing: s.draaiing + z.draai * weg};
};

export type Camerapad = {stand: (t: number) => Stand; /** Moment waarop de camera na t weer vertrekt. */ vertrekNa: (t: number) => number;
  /** Vertrek van elke beweging, per scène en woord. Het eerste standpunt is geen beweging. */ vertrek: {scene: number; op: string; van: number}[]};
export const maakCamerapad = (aflevering: Aflevering, tijdlijn: Tijdlijn): Camerapad => {
  const verhaal = aflevering.werkwijze === 3;
  const stappen = aflevering.scenes.flatMap((scene, i) =>
    scene.camera.map((c) => {
      // In het verhaaltemplate vertrekt de vlucht naar het volgende bericht al in de laatste lettergreep van het vorige.
      // Met een wissel blijft het beeld juist staan tot het bericht af is.
      const op = zoekMoment(tijdlijn.scenes[i], c.op) - (verhaal && i > 0 && c.op === 'begin' && !c.aankomst && !scene.wissel ? 0.4 : 0);
      // In het vaste format duurt de vlucht precies tot de stem begint, dus de camera kan niet te vroeg of te laat zijn.
      const vlucht = aflevering.formaat !== undefined && scene.wissel && c.op === 'begin';
      if (vlucht) c = {...c, aankomst: false, duur: tijdlijn.scenes[i].zinnen[0].begin - tijdlijn.scenes[i].begin + 0.15};
      return {scene: i, op: c.op, van: c.aankomst ? op - c.duur : op, tot: c.aankomst ? op : op + c.duur, naar: naarStand(c.naar, verhaal ? 0.36 : 0.44), zweef: c.zweef ?? (verhaal ? LEVENDIG : RUSTIG), bol: i > 0 && !!scene.wissel && c.op === 'begin'};
    }),
  );
  if (!stappen.length) throw new Error('De aflevering heeft geen camerastandpunten.');
  // De outro gaat terug naar de stand van de intro, dus de film eindigt met hetzelfde beeld als waarmee hij begon.
  if (aflevering.outro) {
    const van = volgMoment(aflevering, tijdlijn);
    stappen.push({scene: aflevering.scenes.length - 1, op: aflevering.volg!.bij, van, tot: van + 1.6, naar: naarStand(aflevering.outro.camera ?? aflevering.intro!.camera, 0.6), zweef: LEVENDIG, bol: false});
  }
  // Met een intro is de vlucht naar het eerste bericht een gewone beweging. Daarvoor draait de bol rustig uit onder de serietitel.
  const {intro} = aflevering;
  const [eerste, ...rest] = intro ? [{...stappen[0], naar: naarStand(intro.camera, 0.6), zweef: RUSTIG}, ...stappen] : stappen;
  const vertrek: Camerapad['vertrek'] = [];
  const delen: {van: number; tot: number; volg: (p: number) => Stand; eind: Stand; zweef: Zweef; tempo?: (p: number) => number}[] = [
    intro ? {van: 0, tot: tijdlijn.scenes[0].begin, volg: draai(naarStand(intro.van, 0.6), eerste.naar), eind: eerste.naar, zweef: eerste.zweef, tempo: Easing.out(Easing.cubic)}
      : {van: 0, tot: 0, volg: () => eerste.naar, eind: eerste.naar, zweef: eerste.zweef},
  ];
  for (const stap of rest) {
    const vorig = delen[delen.length - 1];
    const van = Math.max(stap.van, vorig.tot);
    if (stap.tot - van < 0.8) throw new Error(`Te weinig tijd voor de camerabeweging rond ${stap.tot.toFixed(1)} s. Kort de vorige beweging in.`);
    vertrek.push({scene: stap.scene, op: stap.op, van});
    delen.push({van, tot: stap.tot, volg: (stap.bol ? overDeBol : beweging)(rust(vorig.eind, van - vorig.tot, vorig.zweef), stap.naar), eind: stap.naar, zweef: stap.zweef});
  }
  return {
    vertrek,
    stand: (t) => {
      const deel = delen.findLast((d) => t >= d.van) ?? delen[0];
      return t >= deel.tot ? rust(deel.eind, t - deel.tot, deel.zweef) : deel.volg((deel.tempo ?? rustig)((t - deel.van) / (deel.tot - deel.van)));
    },
    vertrekNa: (t) => delen.find((d) => d.van > t)?.van ?? Infinity,
  };
};
