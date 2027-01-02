import {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import type {Plek} from '../../geo/rekenen.ts';
import {kader, type Vlak} from '../../kaart/blok.ts';
import {pakPenseel} from '../../kaart/penseel.ts';
import {maakLens, projecteer, bol} from '../../kaart/projectie.ts';
import {gewoneMaat, schaalVan, type Schaalklasse} from '../../kaart/schaal.ts';
import type {Bouwsel, Vorm} from '../../kaart/verhaalsoorten.ts';
import {GEBOUWEN} from '../../kaart/verhaalsoorten.ts';
import {gebouwVlakken, schaduwvlek, teken3d, VLIEGT, vlakken, zachteSchaduw} from '../../kaart/vormen.ts';
import {BREED} from '../../maten.ts';
import {penseelFijn} from '../../themas/nos/objecten.ts';
import {tekenObjecten, type Kaartobject} from '../kaart.ts';
import {PALET} from '../materials/palet.ts';

/** Eén of meer kaartvoorwerpen los in een vak, met `zoom` scherp vergroot. Zoom 1 is precies de maat die het op de kaart heeft. */
const HART: Plek = [-30, 30];
type Oud = {vorm: Vorm | Bouwsel; klasse: Schaalklasse; koers?: number; kleur?: string};
export type BeeldjeProps = {breed: number; hoog: number; zoom?: number; kanteling?: number; nieuw?: Omit<Kaartobject, 'plaats'>; oud?: Oud; water?: boolean; dx?: number; dy?: number; stijl?: React.CSSProperties; dicht?: number; grond?: string};
export const Kaartbeeldje: React.FC<BeeldjeProps> = ({breed, hoog, zoom = 1, kanteling = 34, nieuw, oud, water = true, dx = 0, dy = 0, stijl, dicht = 1, grond}) => {
  const doek = useRef<HTMLCanvasElement>(null), f = useCurrentFrame();
  useLayoutEffect(() => {
    const x = doek.current!.getContext('2d')!, lens = maakLens({lon: HART[0], lat: HART[1], breedte: 900, kanteling, hoogte: 0.5, draaiing: 0});
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = grond ?? (water ? PALET.water : PALET.land); x.fillRect(0, 0, breed * dicht, hoog * dicht);
    const [cx, cy] = projecteer(lens, bol(...HART))!, z = zoom * dicht;
    x.setTransform(z, 0, 0, z, (breed / 2 + dx) * dicht - cx * z, (hoog / 2 + dy) * dicht - cy * z);
    pakPenseel({...penseelFijn, vormen: 2});
    if (nieuw) { const schaduw = x.shadowBlur; tekenObjecten(schaal(x, z), lens, [{...nieuw, plaats: HART} as Kaartobject]); x.shadowBlur = schaduw; }
    if (oud) tekenOud(schaal(x, z), lens, oud, f);
  });
  return <canvas ref={doek} width={breed * dicht} height={hoog * dicht} style={{display: 'block', width: breed, height: hoog, ...stijl}} />;
};
/** Schaduwen van een canvas schalen niet mee met een vergroting. Dit doek rekent hun vervaging en afstand om, zodat de vergroting eerlijk is. */
const schaal = (x: CanvasRenderingContext2D, z: number) => new Proxy(x, {
  get: (d, k) => { const v = Reflect.get(d, k, d); return typeof v === 'function' ? v.bind(d) : v; },
  set: (d, k, v) => { Reflect.set(d, k, k === 'shadowBlur' || k === 'shadowOffsetX' || k === 'shadowOffsetY' ? v * z : v, d); return true; },
});
/** Het bestaande voorwerp uit src/kaart/vormen.ts, getekend zoals de kaart dat nu doet. */
const tekenOud = (x: CanvasRenderingContext2D, lens: ReturnType<typeof maakLens>, {vorm, klasse, koers = 90, kleur}: Oud, f: number) => {
  const s = schaalVan(9)!, gewoon = gewoneMaat(vorm, 1, {klein: s[klasse], middel: s[klasse], groot: s[klasse]}), r = ((90 - koers) * Math.PI) / 180, maat = gewoon * lens.stand.breedte, px = gewoon * BREED;
  let rij: Vlak[];
  if ((GEBOUWEN as readonly string[]).includes(vorm)) { rij = gebouwVlakken(vorm as Bouwsel, kader(lens, HART, r, maat), 1); zachteSchaduw(x, rij, px, 'grond'); }
  else { const h = VLIEGT.includes(vorm as Vorm) ? 0.3 : 0; schaduwvlek(x, lens, HART, r, maat, vorm as Vorm, h); rij = vlakken(vorm as Vorm, kader(lens, HART, r, maat), h, f, 0, kleur); }
  teken3d(x, rij, px);
};
