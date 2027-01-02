import {interpolateZoom} from 'd3-interpolate';
import {Easing} from 'remotion';
import type {Aflevering, Standpunt, Tijdlijn} from '../aflevering.ts';
import {volgMoment, zoekMoment} from '../aflevering.ts';
import {afstand, tussen} from '../geo/rekenen.ts';
import {DOOR, openingStanden, openingVan, type Vlucht} from '../opening.ts';
import {DIRECT} from '../wissel.ts';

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

/** Dezelfde weg, maar over de bol zelf in plaats van over een platte kaart. Zo klopt hij ook bij de polen en over een halve aarde. */
const overDeAarde = (a: Stand, b: Stand) => {
  const [p, q]: [number, number][] = [[a.lon, a.lat], [b.lon, b.lat]];
  const ver = afstand(p, q);
  const pad = interpolateZoom([0, 0, a.breedte], [ver, 0, b.breedte]);
  return (deel: number): Stand => {
    const [x, , breedte] = pad(deel);
    const [lon, lat] = ver < 1e-6 ? q : tussen(p, q, x / ver);
    return {lon, lat, breedte, kanteling: a.kanteling + (b.kanteling - a.kanteling) * deel, hoogte: a.hoogte + (b.hoogte - a.hoogte) * deel, draaiing: a.draaiing + (b.draaiing - a.draaiing) * deel};
  };
};
/** Lengte van een beweging zoals een kijker die ervaart: verplaatsen en zoomen samen, los van de schaal (Van Wijk en Nuij). */
export const weglengte = (a: Stand, b: Stand) => interpolateZoom([0, 0, a.breedte], [afstand([a.lon, a.lat], [b.lon, b.lat]), 0, b.breedte]).duration / 1000;

/** De bol draait en komt gelijkmatig dichterbij, zonder tussendoor uit te zoomen. Alleen voor de intro. */
const draai = (a: Stand, b: Stand) => (p: number): Stand => Object.fromEntries((Object.keys(a) as (keyof Stand)[]).map((k) => [k, a[k] + (b[k] - a[k]) * p])) as Stand;
/** Zo breed is het beeld als de hele aardbol erin past, met wat lucht eromheen. */
const HELE_BOL = 14200;
/** De vlucht tussen twee berichten gaat altijd via de hele aardbol, ook als de plekken dicht bij elkaar liggen. Zo voelt elke wissel hetzelfde. */
const overDeBol = (a: Stand, b: Stand, weg = beweging, top = HELE_BOL) => {
  const recht = weg(a, b);
  const hoogst = Math.max(...Array.from({length: 41}, (_, i) => recht(i / 40).breedte * Math.sin((Math.PI * i) / 40) ** 2));
  return (p: number): Stand => {
    const s = recht(p);
    const boven = Math.sin(Math.PI * p) ** 2;
    return {...s, breedte: s.breedte * (top / hoogst) ** boven, hoogte: s.hoogte + (0.54 - s.hoogte) * boven, kanteling: s.kanteling * (1 - boven)};
  };
};

/** De lage vlucht naar een plek in de buurt volgt gewoon de kortste weg. De andere zoomen uit, tot de hele bol of net genoeg voor twee plekken. */
const vluchtweg = (soort: Vlucht, weg: typeof beweging) => (a: Stand, b: Stand) => {
  const ver = afstand([a.lon, a.lat], [b.lon, b.lat]);
  if (soort === 'bol') return overDeBol(a, b, weg);
  if (soort === 'streek') return weg(a, b);
  return overDeBol(a, b, weg, Math.min(HELE_BOL * 0.78, Math.max(1.3 * ver, 1.5 * a.breedte, 1.5 * b.breedte)));
};

/** De bol draait tijdens het eerste deel van de vlucht nog door. Zo zit er geen hapering tussen draaien en vertrekken. */
const draaitUit = (volg: (p: number) => Stand, oost: number, duur: number) => (p: number): Stand => {
  const s = volg(p);
  return {...s, lon: s.lon + oost * 0.5 * (1 - Math.exp((-p * duur) / 0.5)) * (1 - p) ** 3};
};

type Zweef = {zoom: number; draai: number; /** Graden per seconde naar het oosten. */ oost?: number};
const RUSTIG: Zweef = {zoom: 0.007, draai: 0};
/** Het verhaaltemplate staat nooit stil: na aankomst duwt en draait de camera zichtbaar door. */
const LEVENDIG: Zweef = {zoom: 0.024, draai: 0.9};
/** Zoveel seconden vóór het vertrek komt de camera tot stilstand, alleen bij de automatische camera. */
const REM = 0.7;
/**
 * In rust blijft de camera heel licht bewegen, zodat het beeld niet bevriest.
 * `zoom` is het deel van de breedte per seconde, `draai` het aantal graden per seconde.
 */
const rust = (s: Stand, t: number, z: Zweef, tot = Infinity): Stand => {
  // Met een bekend vertrek remt hij eerst af. De volgende beweging begint vanuit stilstand, dus anders hapert het beeld daar.
  const rem = Math.max(0, tot - REM);
  const na = Math.min(REM, t - rem);
  const afgelegd = (aanloop: number) => {
    const loop = (q: number) => q - aanloop * (1 - Math.exp(-q / aanloop));
    return t <= rem ? loop(t) : loop(rem) + (1 - Math.exp(-rem / aanloop)) * (na - na ** 2 / (2 * REM));
  };
  const weg = afgelegd(1.2);
  return {...s, ...(z.oost ? {lon: s.lon + z.oost * afgelegd(0.4)} : {}), breedte: s.breedte * Math.exp(-z.zoom * weg), draaiing: s.draaiing + z.draai * weg};
};

export type Camerapad = {stand: (t: number) => Stand; /** Moment waarop de camera na t weer vertrekt. */ vertrekNa: (t: number) => number;
  /** Vertrek van elke beweging, per scène en woord. Het eerste standpunt is geen beweging. */ vertrek: {scene: number; op: string; van: number}[];
  /** Elke beweging met haar begin en aankomst, ook de intro en de outro. */ delen: {van: number; tot: number}[]};
export const maakCamerapad = (aflevering: Aflevering, tijdlijn: Tijdlijn): Camerapad => {
  const verhaal = aflevering.werkwijze === 3;
  const zelf = !!aflevering.cameravoering;
  const weg = zelf ? overDeAarde : beweging;
  const stappen = aflevering.scenes.flatMap((scene, i) =>
    scene.camera.map((c) => {
      // In het verhaaltemplate vertrekt de vlucht naar het volgende bericht al in de laatste lettergreep van het vorige.
      // Met een wissel blijft het beeld juist staan tot het bericht af is.
      if (!c.naar) throw new Error(`De camera op "${c.op}" in "${scene.id}" is nog niet berekend. Draai node scripts/camera.ts.`);
      const op = zoekMoment(tijdlijn.scenes[i], c.op) - c.eerder - (verhaal && i > 0 && c.op === 'begin' && !c.aankomst && !scene.wissel ? 0.4 : 0);
      // In het vaste format duurt de vlucht precies tot de stem begint, dus de camera kan niet te vroeg of te laat zijn.
      // Tussen twee hoofdstukken van een explainer is er geen vlucht. De camera beweegt dan gewoon verder, zo lang als scripts/camera.ts uitrekende.
      const door = i > 0 && scene.wissel?.soort === DOOR;
      const vlucht = aflevering.formaat !== undefined && scene.wissel && c.op === 'begin' && !door;
      const start = vlucht && !i ? openingVan(aflevering) : undefined;
      if (start) return {scene: i, op: c.op, van: start.van, tot: start.tot, naar: naarStand(c.naar!, 0.36), zweef: c.zweef ?? LEVENDIG, bol: undefined};
      if (vlucht) c = {...c, aankomst: false, duur: !i && aflevering.intro?.direct ? DIRECT.vlucht : tijdlijn.scenes[i].zinnen[0].begin - tijdlijn.scenes[i].begin + 0.15};
      return {scene: i, op: c.op, van: c.aankomst ? op - c.duur : op, tot: c.aankomst ? op : op + c.duur, naar: naarStand(c.naar!, verhaal ? 0.36 : 0.44), zweef: c.zweef ?? (verhaal ? LEVENDIG : RUSTIG), bol: i > 0 && scene.wissel && scene.wissel.soort !== DOOR && c.op === 'begin' ? (scene.wissel.soort ?? 'bol') : undefined};
    }),
  );
  if (zelf) for (const [i, s] of aflevering.scenes.entries()) if (!s.camera.length) throw new Error(`Bericht ${i + 1} heeft nog geen camera. Draai node scripts/camera.ts.`);
  if (!stappen.length) throw new Error('De aflevering heeft geen camerastandpunten.');
  // De outro gaat terug naar de stand van de intro, dus de film eindigt met hetzelfde beeld als waarmee hij begon.
  if (aflevering.outro) {
    const van = volgMoment(aflevering, tijdlijn);
    stappen.push({scene: aflevering.scenes.length - 1, op: aflevering.volg!.bij, van, tot: van + 1.6, naar: naarStand(aflevering.outro.camera ?? aflevering.intro!.camera, 0.6), zweef: LEVENDIG, bol: undefined});
  }
  // Met een intro is de vlucht naar het eerste bericht een gewone beweging. Daarvoor draait de bol rustig uit onder de serietitel.
  const {intro} = aflevering;
  const opening = openingVan(aflevering);
  const [bolVan, bolTot] = opening ? openingStanden(aflevering) : [intro && naarStand(intro.van, 0.6), intro && naarStand(intro.camera, 0.6)];
  const [eerste, ...rest] = intro ? [{...stappen[0], naar: bolTot!, zweef: RUSTIG}, ...stappen] : stappen;
  const vertrek: Camerapad['vertrek'] = [];
  const delen: {van: number; tot: number; volg: (p: number) => Stand; eind: Stand; zweef: Zweef; tempo?: (p: number) => number}[] = [
    opening ? {van: 0, tot: opening.van, volg: draai(bolVan!, eerste.naar), eind: eerste.naar, zweef: RUSTIG, tempo: (p: number) => p}
      : intro ? {van: 0, tot: tijdlijn.scenes[0].begin, volg: draai(bolVan!, eerste.naar), eind: eerste.naar, zweef: eerste.zweef, tempo: Easing.out(Easing.cubic)}
      : {van: 0, tot: 0, volg: () => eerste.naar, eind: eerste.naar, zweef: eerste.zweef},
  ];
  for (const stap of rest) {
    const vorig = delen[delen.length - 1];
    const van = Math.max(stap.van, vorig.tot);
    if (stap.tot - van < 0.8) throw new Error(`Te weinig tijd voor de camerabeweging rond ${stap.tot.toFixed(1)} s. Kort de vorige beweging in.`);
    vertrek.push({scene: stap.scene, op: stap.op, van});
    const pad = (stap.bol ? vluchtweg(stap.bol, weg) : weg)(rust(vorig.eind, van - vorig.tot, vorig.zweef, zelf ? van - vorig.tot : undefined), stap.naar);
    const oost = opening && vertrek.length === 1 && opening.van > 0 ? (bolTot!.lon - bolVan!.lon) / opening.van : 0;
    delen.push({van, tot: stap.tot, volg: oost ? draaitUit(pad, oost, stap.tot - van) : pad, eind: stap.naar, zweef: stap.zweef});
  }
  return {
    vertrek, delen: delen.map(({van, tot}) => ({van, tot})),
    stand: (t) => {
      const nr = Math.max(0, delen.findLastIndex((d) => t >= d.van));
      const deel = delen[nr];
      return t >= deel.tot ? rust(deel.eind, t - deel.tot, deel.zweef, zelf ? (delen[nr + 1]?.van ?? Infinity) - deel.tot : undefined) : deel.volg((deel.tempo ?? rustig)((t - deel.van) / (deel.tot - deel.van)));
    },
    vertrekNa: (t) => delen.find((d) => d.van > t)?.van ?? Infinity,
  };
};
