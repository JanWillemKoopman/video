import {interpolateZoom} from 'd3-interpolate';
import {Easing} from 'remotion';
import type {Aflevering, Standpunt, Tijdlijn} from '../aflevering.ts';
import {zoekMoment} from '../aflevering.ts';

export type Stand = {lon: number; lat: number; breedte: number; kanteling: number; hoogte: number};
const VAST: Record<'europa' | 'nederland', Stand> = {
  europa: {lon: 8, lat: 50.5, breedte: 3500, kanteling: 43, hoogte: 0.6},
  nederland: {lon: 5.3, lat: 52.15, breedte: 350, kanteling: 12, hoogte: 0.485},
};
const naarStand = (n: 'europa' | 'nederland' | Standpunt): Stand =>
  typeof n === 'string' ? VAST[n] : {lon: n.plaats[0], lat: n.plaats[1], breedte: n.breedte, kanteling: n.kanteling, hoogte: n.hoogte};

const KM = 111.2;
const rustig = Easing.bezier(0.44, 0, 0.36, 1);

/** Eén vloeiende beweging. Verplaatsen en zoomen gaan samen volgens Van Wijk en Nuij. */
const beweging = (a: Stand, b: Stand) => {
  const c = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  const pad = interpolateZoom([a.lon * c * KM, a.lat * KM, a.breedte], [b.lon * c * KM, b.lat * KM, b.breedte]);
  return (p: number): Stand => {
    const [x, y, breedte] = pad(p);
    return {
      lon: x / c / KM, lat: y / KM, breedte,
      kanteling: a.kanteling + (b.kanteling - a.kanteling) * p,
      hoogte: a.hoogte + (b.hoogte - a.hoogte) * p,
    };
  };
};

/** In rust schuift de camera nauwelijks merkbaar door, zodat het beeld niet bevriest. */
const rust = (s: Stand, t: number): Stand => ({...s, breedte: s.breedte * Math.exp(-0.007 * (t - 1.2 * (1 - Math.exp(-t / 1.2))))});

export type Camerapad = {stand: (t: number) => Stand; /** Moment waarop de camera na t weer vertrekt. */ vertrekNa: (t: number) => number};
export const maakCamerapad = (aflevering: Aflevering, tijdlijn: Tijdlijn): Camerapad => {
  const stappen = aflevering.scenes.flatMap((scene, i) =>
    scene.camera.map((c) => {
      const op = zoekMoment(tijdlijn.scenes[i], c.op);
      return {van: c.aankomst ? op - c.duur : op, tot: c.aankomst ? op : op + c.duur, naar: naarStand(c.naar)};
    }),
  );
  if (!stappen.length) throw new Error('De aflevering heeft geen camerastandpunten.');
  const [eerste, ...rest] = stappen;
  const delen: {van: number; tot: number; volg: (p: number) => Stand; eind: Stand}[] = [
    {van: 0, tot: 0, volg: () => eerste.naar, eind: eerste.naar},
  ];
  for (const stap of rest) {
    const vorig = delen[delen.length - 1];
    const van = Math.max(stap.van, vorig.tot);
    if (stap.tot - van < 0.8) throw new Error(`Te weinig tijd voor de camerabeweging rond ${stap.tot.toFixed(1)} s. Kort de vorige beweging in.`);
    delen.push({van, tot: stap.tot, volg: beweging(rust(vorig.eind, van - vorig.tot), stap.naar), eind: stap.naar});
  }
  return {
    stand: (t) => {
      const deel = delen.findLast((d) => t >= d.van) ?? delen[0];
      return t >= deel.tot ? rust(deel.eind, t - deel.tot) : deel.volg(rustig((t - deel.van) / (deel.tot - deel.van)));
    },
    vertrekNa: (t) => delen.find((d) => d.van > t)?.van ?? Infinity,
  };
};
