import {useLayoutEffect, useMemo, useRef} from 'react';
import grenzen from '../../public/kaart/grenzen.json';
import {BREED, HOOG, kleur} from '../thema.ts';
import {bol, projecteer, type Lens, type V3} from './projectie.ts';

type Lijn = V3[];
const naarBol = (l: number[][]): Lijn => l.map(([lon, lat]) => bol(lon, lat));
const nederland = (grenzen.nederland as number[][][]).map(naarBol);
const buitenland = (grenzen.buitenland as number[][][]).map(naarBol);
const provincies = Object.fromEntries(Object.entries(grenzen.provincies as Record<string, number[][][]>).map(([n, r]) => [n, r.map(naarBol)]));
export const gebieden = ['nederland', ...Object.keys(provincies)];

const tussen = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));

/** Grenzen en uitgelichte gebieden, getekend met exact dezelfde camera als het satellietbeeld. */
export const Grenzen: React.FC<{lens: Lens; uitgelicht: {gebied: string; sterkte: number}[]}> = ({lens, uitgelicht}) => {
  const doek = useRef<HTMLCanvasElement>(null);
  const sleutel = JSON.stringify(uitgelicht);
  const lijst = useMemo(() => JSON.parse(sleutel) as typeof uitgelicht, [sleutel]);
  useLayoutEffect(() => {
    const x = doek.current!.getContext('2d')!;
    x.clearRect(0, 0, BREED, HOOG);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    const pad = (lijnen: Lijn[]) => {
      x.beginPath();
      for (const lijn of lijnen) {
        let open = false;
        for (const p of lijn) {
          const s = projecteer(lens, p);
          if (!s) open = false;
          else if (open) x.lineTo(s[0], s[1]);
          else {
            x.moveTo(s[0], s[1]);
            open = true;
          }
        }
      }
    };
    const breedte = lens.stand.breedte;
    // De grens is vereenvoudigd. Vlak boven de grond klopt die niet meer op de meter en verdwijnt hij.
    const nl = (lijst.find((u) => u.gebied === 'nederland')?.sterkte ?? 0) * tussen(breedte, 12, 24);
    if (nl > 0) {
      // Omliggend gebied iets terug, zodat Nederland naar voren komt.
      pad(nederland);
      x.rect(-10, -10, BREED + 20, HOOG + 20);
      x.fillStyle = `rgba(4,12,22,${0.42 * nl})`;
      x.fill('evenodd');
    }
    pad(buitenland);
    x.strokeStyle = `rgba(255,243,223,${0.34 * tussen(breedte, 6500, 3000)})`;
    x.lineWidth = 1.5 + 1.2 * tussen(breedte, 2500, 300);
    x.stroke();
    const prov = tussen(breedte, 900, 380) * nl;
    if (prov > 0) {
      pad(Object.values(provincies).flat());
      x.strokeStyle = `rgba(255,243,223,${0.3 * prov})`;
      x.lineWidth = 1.8;
      x.stroke();
    }
    for (const {gebied, sterkte} of lijst) {
      if (gebied === 'nederland' || sterkte <= 0) continue;
      pad(provincies[gebied]);
      x.globalAlpha = sterkte;
      x.fillStyle = 'rgba(255,122,31,.2)';
      x.fill();
      x.strokeStyle = kleur.oranje;
      x.lineWidth = 4;
      x.stroke();
      x.globalAlpha = 1;
    }
    if (nl > 0) {
      pad(nederland);
      x.globalAlpha = nl;
      const dik = 2 + 2 * tussen(breedte, 3000, 400);
      x.strokeStyle = 'rgba(255,122,31,.28)';
      x.lineWidth = dik * 3.6;
      x.stroke();
      x.strokeStyle = kleur.creme;
      x.lineWidth = dik;
      x.stroke();
      x.globalAlpha = 1;
    }
  }, [lens, lijst]);
  return <canvas ref={doek} width={BREED} height={HOOG} style={{position: 'absolute', inset: 0}} />;
};
