import {useLayoutEffect, useRef, useState} from 'react';
import {cancelRender, interpolateColors, useCurrentFrame, useDelayRender} from 'remotion';
import {maakGrond, type Grond, type GrondLaag} from '../../kaart/grond.ts';
import type {Lens} from '../../kaart/projectie.ts';
import {BREED, HOOG} from '../../maten.ts';
import type {Atlas} from '../../kaart/atlas.ts';
import {sterkte, type Nadruk} from './nadruk.ts';
import {maakPen} from '../../kaart/pen.ts';
import {kaart, kleuren} from './tokens.ts';

/** Loopt van 0 bij `ver` naar 1 bij `dicht`, op de schaal waarop zoomen gelijkmatig aanvoelt. */
const zoom = (breedte: number, ver: number, dicht: number) => Math.min(1, Math.max(0, Math.log(ver / breedte) / Math.log(ver / dicht)));

/**
 * De vectorkaart van het thema NOS. Elk frame opnieuw getekend uit polygonen en lijnen, dus de kust en de grenzen
 * blijven scherp op elke hoogte en houden een vaste dikte op het scherm.
 */
export const Kaart: React.FC<{lens: Lens; atlas: Atlas; nadruk: Nadruk[]; /** Vanaf dit frame lopen er rustige ringen weg van de bol, voor het slot. */ ringenVan: number; /** Naast de bol doorzichtig, zodat de serietitel erachter te zien is. */ open?: boolean}> = ({lens, atlas, nadruk, ringenVan, open = false}) => {
  const f = useCurrentFrame();
  const doek = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const x = doek.current!.getContext('2d')!;
    const pen = maakPen(lens);
    const b = lens.stand.breedte;
    const net = b > 5200 ? atlas.grof : atlas.fijn;
    const ruimte = Math.min(1, Math.max(0, Math.log2(b / 6000)));
    x.globalAlpha = 1;
    x.fillStyle = kleuren.achtergrond;
    if (open) x.clearRect(0, 0, BREED, HOOG);
    else x.fillRect(0, 0, BREED, HOOG);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    const lijn = (p: Path2D, tint: string, dik: number, dekking = 1) => {
      if (dekking <= 0) return;
      x.globalAlpha = dekking;
      x.strokeStyle = tint;
      x.lineWidth = dik;
      x.stroke(p);
      x.globalAlpha = 1;
    };
    const vlak = (p: Path2D, tint: string, dekking = 1) => {
      if (dekking <= 0) return;
      x.globalAlpha = dekking;
      x.fillStyle = tint;
      x.fill(p);
      x.globalAlpha = 1;
    };

    if (f >= ringenVan && ruimte > 0) {
      const straal = (BREED / b) * 6371;
      for (let i = 0; i < 4; i++) {
        const q = ((f - ringenVan) / 84 + i / 4) % 1;
        x.beginPath();
        x.arc(BREED / 2, lens.middenY, straal * (0.98 + 0.95 * q), 0, 7);
        x.strokeStyle = i % 2 ? kleuren.zachtrood : '#DCE5EC';
        x.globalAlpha = ruimte * Math.min(1, (f - ringenVan) / 10) * (1 - q) ** 0.6;
        x.lineWidth = 22;
        x.stroke();
        x.globalAlpha = 1;
      }
    }
    const aarde = new Path2D();
    pen.ring(aarde, pen.kim());
    x.save();
    x.shadowColor = `rgba(39,84,113,${0.34 * ruimte})`;
    x.shadowBlur = 90;
    x.shadowOffsetY = 44;
    vlak(aarde, kaart.water);
    x.restore();

    x.save();
    x.clip(aarde);
    const land = pen.vlakken(Object.values(net.vlak).flat());
    const kust = pen.lijnen(net.kust);
    // Een zachte rand in het water tilt het land iets op, zonder reliëf of schaduw.
    lijn(kust, kaart.diep, 14, 0.5);
    lijn(kust, kaart.diep, 6, 0.6);
    vlak(land, kaart.land);
    // De haarlijn tussen twee vlakken in dezelfde kleur dichtlopen laten.
    lijn(land, kaart.land, 1);
    vlak(pen.vlakken(atlas.stad), kaart.stad, zoom(b, 1500, 700));
    for (const n of nadruk) {
      const s = sterkte(n, f);
      const tint = interpolateColors(zoom(b, 1500, 650), [0, 1], [kaart[n.rol].vlak, kaart[n.rol].dicht]);
      if (s > 0) vlak(pen.vlakken(n.eigen ?? net.vlak[n.code]), tint, s);
    }
    lijn(pen.lijnen(atlas.wegen), kaart.weg, 2.4, zoom(b, 760, 380));
    lijn(pen.lijnen(atlas.regio), kaart.regio, 1.6, 0.9 * zoom(b, 1250, 650));
    vlak(pen.vlakken(atlas.meren), kaart.water, zoom(b, 9000, 5000));
    for (const [n, ver, dicht, dik] of [[0, 4200, 2400, 2.2], [1, 1700, 900, 2], [2, 620, 320, 1.6]] as const) {
      const z = zoom(b, ver, dicht);
      if (z > 0) lijn(pen.lijnen(atlas.rivieren.filter((r) => r.niveau === n)), kaart.rivier, dik + 1.4 * zoom(b, 900, 250), z);
    }
    lijn(kust, kaart.kust, kaart.lijn.kust, 0.9);
    lijn(pen.lijnen(net.grens), kaart.grens, kaart.lijn.ver + (kaart.lijn.dicht - kaart.lijn.ver) * zoom(b, 9000, 700), 0.35 + 0.65 * zoom(b, 16000, 6000));
    for (const n of [...nadruk].sort((p, q) => (p.rol === 'eu' ? 0 : p.rol === 'tweede' ? 1 : 2) - (q.rol === 'eu' ? 0 : q.rol === 'tweede' ? 1 : 2))) {
      const s = sterkte(n, f);
      if (s <= 0) continue;
      const omtrek = pen.vlakken(n.eigen ?? net.vlak[n.code]);
      lijn(omtrek, kaart[n.rol].grens, n.rol === 'eu' ? 2.2 : kaart.lijn.actief * (0.6 + 0.4 * zoom(b, 5000, 1500)), s);
    }
    x.restore();

    if (ruimte > 0) {
      // Zacht licht van linksboven, zodat de bol een bol blijft als hij helemaal in beeld is.
      const kim = pen.kim();
      const doos = new Path2D();
      pen.ring(doos, kim);
      const straal = (BREED / b) * 6371;
      const g = x.createRadialGradient(BREED / 2 - straal * 0.32, lens.middenY - straal * 0.38, straal * 0.2, BREED / 2, lens.middenY, straal * 1.12);
      g.addColorStop(0, 'rgba(255,255,255,.3)');
      g.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(39,72,102,.32)');
      x.globalAlpha = ruimte;
      x.fillStyle = g;
      x.fill(doos);
      x.globalAlpha = 1;
    }
    lijn(aarde, kaart.aardrand, 4, 0.9);
  }, [f, lens, atlas, nadruk, ringenVan, open]);
  return <canvas ref={doek} width={BREED} height={HOOG} style={{position: 'absolute', inset: 0}} />;
};

/** Luchtfoto's en 3D-gebouwen op straatniveau. Ze liggen boven de vectorkaart en lopen aan de rand zacht in haar over. */
export const Grondlaag: React.FC<{lens: Lens; lagen: GrondLaag[]; grond: Grond; /** Deel van een luchtfoto dat aan elke kant vervaagt. */ rand?: number}> = ({lens, lagen, grond, rand}) => {
  const doek = useRef<HTMLCanvasElement>(null);
  const [teken, zetTeken] = useState<{fn: () => (lens: Lens, grond: Grond) => void} | null>(null);
  const {delayRender, continueRender} = useDelayRender();
  const [wacht] = useState(() => delayRender('Luchtfoto en gebouwen laden', {timeoutInMilliseconds: 90000}));
  useLayoutEffect(() => {
    const gl = doek.current!.getContext('webgl2', {alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true, stencil: true, depth: true});
    if (!gl) return cancelRender(new Error('WebGL2 is niet beschikbaar. Render met --gl=swangle.'));
    maakGrond(gl, lagen, rand).then((t) => zetTeken({fn: () => (l, g) => {
      gl.viewport(0, 0, BREED, HOOG);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      t(l, g);
      gl.finish();
    }})).catch(cancelRender);
  }, [lagen, rand]);
  useLayoutEffect(() => {
    if (!teken) return;
    teken.fn()(lens, grond);
    continueRender(wacht);
  }, [teken, lens, grond, wacht, continueRender]);
  return <canvas ref={doek} width={BREED} height={HOOG} style={{position: 'absolute', inset: 0, filter: 'saturate(.86) brightness(1.3) contrast(1.02)'}} />;
};
