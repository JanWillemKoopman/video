import {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {BREED, FPS, HOOG, schaduw, veilig} from '../thema.ts';
import {pakPenseel, penseel, STANDAARD, type Penseel} from './penseel.ts';
import {isActie, tekenActie, type Actie} from './acties.ts';
import {isVerhaal, tekenVerhaal, type Verhaal} from './verhaal.ts';
import {klem, toeval, verloop, type Gebied, type Geo, type GeoVan} from './geo.ts';
import {bol, bolHoog, projecteer, type Lens} from './projectie.ts';
import {tekenSpoorbaan, type Voertuig} from './spoorbaan.ts';

type Punt = [number, number];
type Duur = {van: number; tot: number};
/** De objecten uit het afleveringsbestand, met frames in plaats van gesproken woorden. */
export type Getimed =
  | Actie
  | Verhaal
  | (Duur & {soort: 'netwerk'; geo: GeoVan<'gebieden'>; plaats: Punt; dooftVan: number; dooftTot: number})
  | (Duur & {soort: 'route'; geo: GeoVan<'route'>; duur: number; voertuig?: 'trein' | 'vliegtuig' | 'schip'; aantal: number; snelheid: number; stilVan: number; herstelVan: number; herstelAantal: number; stijl: 'lijn' | 'spoorbaan'; voertuigen: Voertuig[]; maat: number; remtijd: number; bijschrift?: string})
  | (Duur & {soort: 'gebied'; geo: GeoVan<'gebieden'>; namen?: string[]; label?: string; stijl: 'vlak' | 'lijn' | 'stippellijn'})
  | (Duur & {soort: 'rook'; plaats: Punt; straal: number})
  | (Duur & {soort: 'neerslag'; geo: GeoVan<'gebieden'>; vorm: 'sneeuw' | 'regen'; aard: string; hoogte: number})
  | (Duur & {soort: 'gebouwen'; geo: GeoVan<'gebouwen'>; label: string; onderregel?: string; omgevingVan: number})
  | (Duur & {soort: 'onthulling'; geo: GeoVan<'luchtfoto'>; duur: number; voor?: string; na?: string; credit?: string; heel?: boolean});

type Doek = CanvasRenderingContext2D;
type Teken = {x: Doek; lens: Lens; f: number};

const km = (a: Punt, b: Punt) => Math.hypot((a[0] - b[0]) * 111.2 * Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180), (a[1] - b[1]) * 111.2);
const lijn = (x: Doek, punten: ([number, number] | null)[]) => {
  x.beginPath();
  let open = false;
  for (const p of punten) {
    if (!p) open = false;
    else if (open) x.lineTo(...p);
    else {
      x.moveTo(...p);
      open = true;
    }
  }
};
const ringen = (x: Doek, lens: Lens, g: Gebied) => {
  x.beginPath();
  for (const ring of g.ringen) {
    ring.forEach((p, i) => {
      const s = projecteer(lens, bol(...p));
      if (s) i ? x.lineTo(...s) : x.moveTo(...s);
    });
    if (!g.open) x.closePath();
  }
};

/** Op welk moment elke lijn uitvalt. Regelmatig verdeeld, van dichtbij naar ver weg. */
const valVolgorde = (o: Extract<Getimed, {soort: 'netwerk'}>) => {
  const rij = o.geo.gebieden.map((g, i) => ({i, d: km(o.plaats, g.midden)})).sort((a, b) => a.d - b.d);
  const uit: number[] = [];
  rij.forEach(({i}, n) => (uit[i] = o.dooftVan + ((o.dooftTot - o.dooftVan) * (n + 1)) / rij.length));
  return uit;
};
/** Hoeveel lijnen er op dit moment zijn uitgevallen, zodat een getal precies mee kan tellen. */
export const gedoofd = (o: Extract<Getimed, {soort: 'netwerk'}>, f: number) => valVolgorde(o).filter((t) => f >= t).length;

const netwerk = ({x, lens, f}: Teken, o: Extract<Getimed, {soort: 'netwerk'}>) => {
  const val = valVolgorde(o);
  o.geo.gebieden.forEach((g, i) => {
    const uit = klem((f - val[i]) / 9);
    const flits = f >= val[i] ? Math.exp(-(f - val[i]) / 9) : 0;
    ringen(x, lens, g);
    x.fillStyle = uit > 0 ? `rgba(${penseel.rgb.accent},${0.42 * uit + 0.45 * flits})` : `rgba(${penseel.rgb.licht},.3)`;
    x.fill();
    x.strokeStyle = uit > 0 ? penseel.kleur.oranje : `rgba(${penseel.rgb.licht},.9)`;
    x.lineWidth = 2.5 + 4 * flits;
    x.stroke();
    const afstand = km(o.plaats, g.midden);
    const boog = (p: number): [number, number] | null =>
      projecteer(lens, bolHoog(o.plaats[0] + (g.midden[0] - o.plaats[0]) * p, o.plaats[1] + (g.midden[1] - o.plaats[1]) * p, Math.sin(p * Math.PI) * (6 + afstand * 0.2)));
    const N = 28;
    // De lijn dooft vanaf de bank. Het deel dat al donker is blijft als gestippeld spoor staan.
    lijn(x, Array.from({length: N + 1}, (_, k) => (k / N >= uit ? boog(k / N) : null)));
    x.strokeStyle = `rgba(${penseel.rgb.licht},.92)`;
    x.lineWidth = 5;
    x.shadowColor = `rgba(${penseel.rgb.licht},.8)`;
    x.shadowBlur = 14;
    x.stroke();
    x.shadowBlur = 0;
    if (uit > 0) {
      lijn(x, Array.from({length: N + 1}, (_, k) => (k / N <= uit ? boog(k / N) : null)));
      x.setLineDash([5, 13]);
      x.strokeStyle = `rgba(${penseel.rgb.dof},.95)`;
      x.lineWidth = 4;
      x.stroke();
      x.setLineDash([]);
    }
    // Zolang de lijn leeft lopen er betalingen overheen.
    if (uit < 1) for (let k = 0; k < 2; k++) {
      const p = (f / 30 + toeval(i) + k / 2) % 1;
      const s = p > uit ? boog(p) : null;
      if (!s) continue;
      x.fillStyle = penseel.kleur.oranje;
      x.beginPath();
      x.arc(...s, 8, 0, 7);
      x.fill();
    }
  });
  const bank = projecteer(lens, bol(...o.plaats));
  if (bank) {
    const aan = f < o.dooftVan;
    const golf = ((f - o.dooftVan) / 22) % 1;
    if (!aan) {
      x.strokeStyle = `rgba(${penseel.rgb.accent},${1 - golf})`;
      x.lineWidth = 7;
      x.beginPath();
      x.arc(...bank, 18 + 70 * golf, 0, 7);
      x.stroke();
    }
    x.fillStyle = aan ? penseel.kleur.creme : penseel.kleur.oranje;
    x.strokeStyle = penseel.kleur.inkt;
    x.lineWidth = 5;
    x.beginPath();
    x.arc(...bank, 19, 0, 7);
    x.fill();
    x.stroke();
  }
};

const route = ({x, lens, f}: Teken, o: Extract<Getimed, {soort: 'route'}>) => {
  const pts = o.geo.punten;
  const som = [0];
  for (let i = 1; i < pts.length; i++) som.push(som[i - 1] + km(pts[i - 1], pts[i]));
  const totaal = som[som.length - 1];
  const bij = (d: number): Punt => {
    const s = Math.min(totaal, Math.max(0, d));
    let i = 1;
    while (i < som.length - 1 && som[i] < s) i++;
    const p = (s - som[i - 1]) / Math.max(1e-9, som[i] - som[i - 1]);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * p, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * p];
  };
  const stuk = (a: number, b: number) => {
    const n = Math.max(2, Math.ceil(((b - a) / totaal) * 220));
    return Array.from({length: n + 1}, (_, k) => projecteer(lens, bol(...bij(a + ((b - a) * k) / n))));
  };
  const groei = verloop(f, o.van, o.van + o.duur * FPS);
  if (groei <= 0) return;
  const stil = verloop(f, o.stilVan, o.stilVan + 10);
  const terug = verloop(f, o.herstelVan, o.herstelVan + 26);
  const rail = stuk(0, totaal * groei);
  lijn(x, rail);
  x.strokeStyle = 'rgba(4,11,20,.75)';
  x.lineWidth = 17;
  x.stroke();
  x.strokeStyle = stil > 0.5 ? `rgb(${penseel.rgb.accent})` : `rgb(${penseel.rgb.licht})`;
  x.lineWidth = 8;
  if (stil > 0.5) x.setLineDash([3, 15]);
  x.stroke();
  x.setLineDash([]);
  if (terug > 0) {
    lijn(x, stuk(0, totaal * terug));
    x.strokeStyle = `rgb(${penseel.rgb.licht})`;
    x.lineWidth = 8;
    x.stroke();
  }
  const pxPerKm = BREED / lens.stand.breedte;
  const lengte = Math.min(totaal * 0.3, 74 / pxPerKm);
  const rijdt = Math.min(f, o.stilVan) - o.van;
  for (let k = 0; k < Math.max(o.aantal, o.herstelAantal); k++) {
    const nu = f >= o.herstelVan;
    const zicht = nu ? (k < o.herstelAantal ? terug : 0) : k < o.aantal ? groei * (1 - verloop(f, o.stilVan + 6, o.stilVan + 26)) : 0;
    if (zicht <= 0) continue;
    // De helft rijdt de andere kant op. Vlak voor de stilstand remmen ze af.
    const weg = ((k + 0.35) / Math.max(1, nu ? o.herstelAantal : o.aantal)) * totaal + (o.snelheid * (nu ? f - o.herstelVan : rijdt)) / FPS;
    const heen = k % 2 === 0;
    const m = ((weg % totaal) + totaal) % totaal;
    const kop = heen ? m : totaal - m;
    x.globalAlpha = zicht * klem(m / (lengte * 0.6)) * klem((totaal - m) / (lengte * 0.6));
    if (o.voertuig === 'trein') {
      const [a, b] = heen ? [kop - lengte, kop] : [kop, kop + lengte];
      const bak = stuk(Math.max(0, a), Math.min(totaal, b));
      for (const [dik, tint] of [[34, penseel.kleur.inkt], [25, '#FFC83A'], [9, '#1C3F94']] as const) {
        lijn(x, bak);
        x.strokeStyle = tint;
        x.lineWidth = dik;
        x.stroke();
      }
      const neus = projecteer(lens, bol(...bij(kop)));
      if (neus) {
        x.fillStyle = '#FFFFFF';
        x.beginPath();
        x.arc(...neus, 7, 0, 7);
        x.fill();
      }
    } else if (o.voertuig) {
      const hoogte = o.voertuig === 'vliegtuig' ? Math.sin((m / totaal) * Math.PI) * totaal * 0.06 : 0;
      const p = projecteer(lens, bolHoog(...bij(kop), hoogte));
      const q = projecteer(lens, bolHoog(...bij(kop + (heen ? 1 : -1) * totaal * 0.01), hoogte));
      if (p && q) {
        x.save();
        x.translate(...p);
        x.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
        x.fillStyle = penseel.kleur.creme;
        x.strokeStyle = penseel.kleur.inkt;
        x.lineWidth = 5;
        const vorm = new Path2D(o.voertuig === 'vliegtuig'
          ? 'M44 0 Q36 -7 20 -7 L6 -7 L-14 -42 L-24 -42 L-13 -7 L-32 -6 L-42 -19 L-49 -19 L-43 0 L-49 19 L-42 19 L-32 6 L-13 7 L-24 42 L-14 42 L6 7 L20 7 Q36 7 44 0Z'
          : 'M46 0 L26 -15 L-42 -15 L-42 15 L26 15Z');
        x.stroke(vorm);
        x.fill(vorm);
        x.restore();
      }
    }
    x.globalAlpha = 1;
  }
};

const gebied = ({x, lens, f}: Teken, o: Extract<Getimed, {soort: 'gebied'}>) => {
  const p = verloop(f, o.van, o.van + 16);
  const puls = Math.exp(-(((f - o.van) % 45) / 14));
  for (const g of o.geo.gebieden.filter((q) => !o.namen || o.namen.includes(q.naam))) {
    ringen(x, lens, g);
    if (o.stijl !== 'vlak') {
      // Alleen de rand, met een vaste donkere onderlijn. Oud is een lichte stippellijn, nieuw een oranje lijn.
      const oud = o.stijl === 'stippellijn';
      x.strokeStyle = `rgba(4,11,20,${0.6 * p})`;
      x.lineWidth = 15;
      x.stroke();
      if (oud) x.setLineDash([16, 18]);
      x.strokeStyle = `rgba(${oud ? penseel.rgb.licht : penseel.rgb.accent},${p})`;
      x.lineWidth = 8;
      x.stroke();
      x.setLineDash([]);
      continue;
    }
    x.fillStyle = `rgba(${penseel.rgb.accent},${(0.22 + 0.16 * puls) * p})`;
    x.fill();
    x.strokeStyle = `rgba(${penseel.rgb.accent},${p})`;
    x.lineWidth = 5;
    x.stroke();
  }
};

const rook = ({x, lens, f}: Teken, o: Extract<Getimed, {soort: 'rook'}>) => {
  const t = f - o.van;
  const basis = projecteer(lens, bol(...o.plaats));
  if (!basis) return;
  const kmPx = BREED / lens.stand.breedte;
  const aan = klem(t / 12);
  const gloed = (0.75 + 0.25 * Math.sin(f * 0.9) * Math.sin(f * 0.37)) * aan;
  const r0 = Math.max(26, o.straal * kmPx * 0.55);
  const vuur = x.createRadialGradient(...basis, 0, ...basis, r0 * 1.5);
  vuur.addColorStop(0, `rgba(255,214,120,${gloed})`);
  vuur.addColorStop(0.35, `rgba(${penseel.rgb.accent},${0.8 * gloed})`);
  vuur.addColorStop(1, `rgba(${penseel.rgb.accent},0)`);
  x.fillStyle = vuur;
  x.beginPath();
  x.arc(...basis, r0 * 1.5, 0, 7);
  x.fill();
  // Elke wolk heeft een plek in de wereld: de rook stijgt en drijft met de wind naar het oosten.
  for (let i = 0; i < 26; i++) {
    const leven = 66;
    const oud = (t + i * (leven / 26)) % leven;
    if (oud > t) continue;
    const p = oud / leven;
    const s = projecteer(lens, bolHoog(o.plaats[0] + ((0.2 + 1.5 * p * p + (toeval(i) - 0.5) * 0.5 * p) * o.straal) / 68, o.plaats[1] + ((toeval(i + 50) - 0.5) * 0.7 * p * o.straal) / 111, 2.6 * p * o.straal));
    if (!s) continue;
    const r = r0 * (0.35 + 1.25 * p);
    const wolk = x.createRadialGradient(...s, 0, ...s, r);
    const a = 0.62 * Math.sin(Math.min(1, p * 1.15) * Math.PI) * aan;
    const grijs = Math.round(46 + 70 * p);
    wolk.addColorStop(0, `rgba(${grijs},${grijs + 3},${grijs + 8},${a})`);
    wolk.addColorStop(1, `rgba(${grijs},${grijs + 3},${grijs + 8},0)`);
    x.fillStyle = wolk;
    x.beginPath();
    x.arc(...s, r, 0, 7);
    x.fill();
  }
};

const neerslag = ({x, lens, f}: Teken, o: Extract<Getimed, {soort: 'neerslag'}>) => {
  const p = verloop(f, o.van, o.van + 16);
  for (const g of o.geo.gebieden) {
    ringen(x, lens, g);
    x.fillStyle = `rgba(225,238,250,${0.16 * p})`;
    x.fill();
    x.strokeStyle = `rgba(225,238,250,${0.8 * p})`;
    x.lineWidth = 4;
    x.stroke();
    // Vlokken vallen boven het gebied zelf en blijven dus op hun plek als de camera beweegt.
    const ring = g.ringen.reduce((a, b) => (b.length > a.length ? b : a));
    const [w, o_, z, n] = ring.reduce(([a, b, c, d], [lon, lat]) => [Math.min(a, lon), Math.max(b, lon), Math.min(c, lat), Math.max(d, lat)], [180, -180, 90, -90]);
    const binnen = (q: Punt) => ring.reduce((in_, [x1, y1], i) => {
      const [x2, y2] = ring[(i + 1) % ring.length];
      return y1 > q[1] !== y2 > q[1] && q[0] < ((x2 - x1) * (q[1] - y1)) / (y2 - y1) + x1 ? !in_ : in_;
    }, false);
    for (let i = 0; i < 260; i++) {
      const q: Punt = [w + (o_ - w) * toeval(i), z + (n - z) * toeval(i + 999)];
      if (!binnen(q)) continue;
      const val = (toeval(i + 77) + (f / FPS) * (o.vorm === 'regen' ? 1.3 : 0.34)) % 1;
      const s = projecteer(lens, bolHoog(q[0] + Math.sin(f / 22 + i) * 0.006, q[1], o.hoogte * (1 - val)));
      if (!s) continue;
      x.globalAlpha = p * Math.min(1, val * 6, (1 - val) * 8);
      x.fillStyle = '#FFFFFF';
      if (o.vorm === 'regen') x.fillRect(s[0], s[1] - 26, 3, 26);
      else {
        x.beginPath();
        x.arc(...s, 3 + 4 * toeval(i + 5), 0, 7);
        x.fill();
      }
    }
    x.globalAlpha = 1;
  }
};

/** Onderste rand van het hoofdgebouw, voor de contour die vlak voor het opkomen verschijnt. */
const contouren = new WeakMap<object, Punt[][]>();
const contour = (geo: GeoVan<'gebouwen'>) => {
  const klaar = contouren.get(geo);
  if (klaar) return klaar;
  const {punten: p, driehoeken: d} = geo.panden.find((q) => q.hoofd)!;
  const hoogte = (i: number) => p[i * 3 + 2];
  const randen: Punt[][] = [];
  const gezien = new Set<string>();
  for (let i = 0; i < d.length; i += 3) for (const [a, b] of [[d[i], d[i + 1]], [d[i + 1], d[i + 2]], [d[i + 2], d[i]]]) {
    const s = `${Math.min(a, b)}-${Math.max(a, b)}`;
    if (hoogte(a) > 0.8 || hoogte(b) > 0.8 || gezien.has(s)) continue;
    gezien.add(s);
    randen.push([[p[a * 3], p[a * 3 + 1]], [p[b * 3], p[b * 3 + 1]]]);
  }
  contouren.set(geo, randen);
  return randen;
};
const gebouw = ({x, lens, f}: Teken, o: Extract<Getimed, {soort: 'gebouwen'}>) => {
  const teken = verloop(f, o.van - 16, o.van);
  const weg = 1 - verloop(f, o.van + 8, o.van + 22);
  if (teken * weg <= 0) return;
  x.strokeStyle = `rgba(${penseel.rgb.accent},${weg})`;
  x.lineWidth = 9;
  x.shadowColor = penseel.kleur.oranje;
  x.shadowBlur = 24;
  const randen = contour(o.geo);
  x.beginPath();
  randen.slice(0, Math.ceil(randen.length * teken)).forEach(([a, b]) => {
    const s = projecteer(lens, bol(...a));
    const t = projecteer(lens, bol(...b));
    if (s && t) {
      x.moveTo(...s);
      x.lineTo(...t);
    }
  });
  x.stroke();
  x.shadowBlur = 0;
};

const onthulling = ({x, lens, f}: Teken, o: Extract<Getimed, {soort: 'onthulling'}>) => {
  const p = verloop(f, o.van, o.van + o.duur * FPS);
  if (p <= 0 || p >= 1) return;
  const [w, z, oost, n] = o.geo.vak;
  const lon = w + (oost - w) * p;
  lijn(x, Array.from({length: 21}, (_, i) => projecteer(lens, bol(lon, z + ((n - z) * i) / 20))));
  x.strokeStyle = penseel.kleur.creme;
  x.lineWidth = 9;
  x.shadowColor = 'rgba(4,11,20,.9)';
  x.shadowBlur = 24;
  x.stroke();
  x.shadowBlur = 0;
};

/**
 * Alles wat aan de wereld vastzit. Elk punt gaat door dezelfde projectie als het satellietbeeld,
 * dus bij pannen, zoomen, kantelen en draaien blijft het op zijn plek.
 */
export const Kaartobjecten: React.FC<{lens: Lens; objecten: Getimed[]; stijl?: Penseel}> = ({lens, objecten, stijl = STANDAARD}) => {
  const f = useCurrentFrame();
  const doek = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    pakPenseel(stijl);
    const x = doek.current!.getContext('2d')!;
    x.clearRect(0, 0, BREED, HOOG);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    for (const o of objecten) {
      const begin = o.soort === 'gebouwen' ? o.van - 16 : o.van;
      if (f < begin || f >= o.tot) continue;
      x.save();
      const laag = {x, lens, f};
      if ('dooft' in o && o.dooft) x.globalAlpha = 1 - klem((f - o.tot + 10) / 10);
      const eigen = stijl.eigen[o.soort];
      if (eigen) eigen(laag, o as never);
      else if (isVerhaal(o)) tekenVerhaal(laag, o);
      else if (isActie(o)) tekenActie(laag, o);
      else if (o.soort === 'netwerk') netwerk(laag, o);
      else if (o.soort === 'route') o.stijl === 'spoorbaan' ? tekenSpoorbaan(x, lens, f, {...o, punten: o.geo.punten}) : route(laag, o);
      else if (o.soort === 'gebied') gebied(laag, o);
      else if (o.soort === 'rook') rook(laag, o);
      else if (o.soort === 'neerslag') neerslag(laag, o);
      else if (o.soort === 'gebouwen') gebouw(laag, o);
      else onthulling(laag, o);
      x.restore();
    }
  }, [f, lens, objecten, stijl]);
  return (
    <>
      <canvas ref={doek} width={BREED} height={HOOG} style={{position: 'absolute', inset: 0}} />
      {objecten.map((o, i) => <Kaartlabel key={i} lens={lens} o={o} f={f} stijl={stijl} />)}
    </>
  );
};

/** Labels volgen een plek op de kaart, maar houden een vaste leesbare grootte. */
const Kaartlabel: React.FC<{lens: Lens; o: Getimed; f: number; stijl: Penseel}> = ({lens, o, f, stijl}) => {
  pakPenseel(stijl);
  if (o.soort === 'onthulling') return <Voorna lens={lens} o={o} f={f} />;
  if ((o.soort === 'route' || o.soort === 'rit' || o.soort === 'front') && o.bijschrift) {
    return <div style={{position: 'absolute', left: veilig.links, top: 1232, opacity: verloop(f, o.van, o.van + 12) * (1 - verloop(f, o.tot - 8, o.tot)), fontFamily: penseel.letter.tekst, fontWeight: 600, fontSize: 30, color: penseel.kleur.creme, textShadow: schaduw, ...(o.soort === 'front' && {background: 'rgba(10,23,36,.85)', padding: '6px 18px 9px', borderRadius: 10})}}>{o.bijschrift}</div>;
  }
  if (o.soort !== 'gebouwen' && o.soort !== 'neerslag' && o.soort !== 'gebied') return null;
  const tekst = o.soort === 'neerslag' ? o.aard : o.label;
  const in_ = verloop(f, o.van + 8, o.van + 20) * (1 - verloop(f, o.tot - 8, o.tot));
  if (!tekst || in_ <= 0) return null;
  let anker: [number, number] | null;
  if (o.soort === 'gebouwen') {
    const p = o.geo.panden.find((q) => q.hoofd)!.punten;
    let [lon, lat, top] = [0, 0, 0];
    for (let i = 0; i < p.length; i += 3) [lon, lat, top] = [lon + p[i], lat + p[i + 1], Math.max(top, p[i + 2])];
    anker = projecteer(lens, bolHoog((lon * 3) / p.length, (lat * 3) / p.length, (top / 1000) * verloop(f, o.van, o.van + 34)));
  } else anker = projecteer(lens, bolHoog(...o.geo.gebieden[0].midden, o.soort === 'neerslag' ? o.hoogte * 1.6 : 0));
  if (!anker) return null;
  // Bij een gebouw staat het label ernaast, zodat het silhouet en de kop vrij blijven.
  if (o.soort === 'gebouwen') {
    return (
      <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${anker[0]}px, ${anker[1]}px)`, opacity: in_}}>
        <div style={{position: 'absolute', left: 0, top: 27, width: 215 * in_, height: 6, background: penseel.kleur.creme, boxShadow: '0 2px 10px rgba(3,9,16,.8)'}} />
        <div style={{position: 'absolute', left: -9, top: 21, width: 18, height: 18, borderRadius: '50%', background: penseel.kleur.oranje, border: `3px solid ${penseel.kleur.creme}`, boxSizing: 'border-box'}} />
        <div style={{position: 'absolute', left: 215, top: -30, background: penseel.kleur.creme, borderRadius: 14, padding: '8px 26px 14px', whiteSpace: 'nowrap', boxShadow: '0 10px 34px rgba(3,9,16,.5)'}}>
          <div style={{fontFamily: penseel.letter.kop, fontWeight: 800, fontSize: 76, lineHeight: 1, color: penseel.kleur.inkt}}>{tekst}</div>
          {o.onderregel && <div style={{fontFamily: penseel.letter.tekst, fontWeight: 600, fontSize: 38, lineHeight: 1.15, color: '#A34300'}}>{o.onderregel}</div>}
        </div>
      </div>
    );
  }
  const steel = 20;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${anker[0]}px, ${anker[1]}px)`, opacity: in_}}>
      <div style={{position: 'absolute', left: -3, top: -steel, width: 6, height: steel, background: penseel.kleur.creme}} />
      <div style={{position: 'absolute', bottom: steel - 2, left: 0, transform: `translateX(-50%) scale(${0.7 + 0.3 * in_})`, transformOrigin: '50% 100%', background: penseel.kleur.creme, borderRadius: 14, padding: '6px 26px 12px', whiteSpace: 'nowrap', textAlign: 'center', boxShadow: '0 10px 34px rgba(3,9,16,.5)'}}>
        <div style={{fontFamily: penseel.letter.kop, fontWeight: 800, fontSize: 74, lineHeight: 1, color: penseel.kleur.inkt}}>{tekst}</div>
      </div>
    </div>
  );
};

/** Namen links en rechts van de schuivende rand, op vaste hoogte in beeld. */
const Voorna: React.FC<{lens: Lens; o: Extract<Getimed, {soort: 'onthulling'}>; f: number}> = ({lens, o, f}) => {
  const [w, z, oost, n] = o.geo.vak;
  const p = verloop(f, o.van, o.van + o.duur * FPS);
  const rand = projecteer(lens, bol(w + (oost - w) * p, (z + n) / 2))?.[0] ?? (p > 0.5 ? BREED : 0);
  const op = verloop(f, o.van - 24, o.van - 14) * (1 - verloop(f, o.tot - 8, o.tot));
  if (op <= 0) return null;
  // Met `heel` staat er altijd een hele datum of geen. De oude maakt plaats voordat de rand hem raakt, de nieuwe komt als de rand voorbij is.
  const breed = (t: string) => t.length * 49 + 52;
  const klem = (n: number) => Math.min(1, Math.max(0, n));
  const zicht = (tekst: string, fel: boolean) => (!o.heel ? 1 : fel ? klem((rand - 72 - breed(tekst)) / 60) : klem((BREED - 150 - breed(tekst) - rand) / 60));
  const chip = (tekst: string | undefined, stijl: React.CSSProperties, fel: boolean) => tekst ? (
    <div style={{position: 'absolute', top: 1130, opacity: op * zicht(tekst, fel), fontFamily: penseel.letter.kop, fontWeight: 800, fontSize: 84, lineHeight: 1, padding: '6px 26px 14px', borderRadius: 14, whiteSpace: 'nowrap', color: fel ? penseel.kleur.opAccent : penseel.kleur.inkt, background: fel ? penseel.kleur.oranje : penseel.kleur.creme, boxShadow: '0 10px 34px rgba(3,9,16,.5)', ...stijl}}>{tekst}</div>
  ) : null;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${Math.max(0, rand)}px)`}}>{p < 1 && chip(o.voor, {right: 150}, false)}</div>
      <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 ${Math.max(0, BREED - rand)}px 0 0)`}}>{chip(o.na, {left: 72}, true)}</div>
      {o.credit && <div style={{position: 'absolute', left: 72, top: 1252, opacity: op, fontFamily: penseel.letter.tekst, fontWeight: 600, fontSize: 28, lineHeight: 1, padding: '7px 14px 9px', borderRadius: 6, whiteSpace: 'nowrap', color: penseel.kleur.inkt, background: penseel.kleur.creme}}>{o.credit}</div>}
    </>
  );
};

export type GeoBestanden = Record<string, Geo>;
