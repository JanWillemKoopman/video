import {useLayoutEffect, useRef, useState} from 'react';
import {cancelRender, continueRender, delayRender} from 'remotion';
import * as THREE from 'three';
import type {ModelId} from '../drie.ts';
import type {Bouwer, Toneel} from '../shared/b3/drie.tsx';
import {maakZaal, type Voorwerp3dProps} from '../shared/Voorwerp3d.tsx';

/**
 * Een los 3D-beeld binnen een blad met veel beelden. Alle tegels van dezelfde maat delen één studio en worden na elkaar getekend, want
 * een browser kan maar een handvol WebGL-doeken tegelijk aan.
 */
type Kamer = {r: THREE.WebGLRenderer; toneel: Toneel};
const kamers = new Map<string, Promise<Kamer>>(), zalen = new Map<string, ReturnType<typeof maakZaal>>();
const kamer = (s: string, bouw: Bouwer, b: number, h: number) => {
  let k = kamers.get(s);
  if (!k) kamers.set(s, (k = (async () => {
    const r = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, alpha: true});
    r.setPixelRatio(1); r.setSize(b, h, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    return {r, toneel: await bouw(r, b, h)};
  })()));
  return k;
};
/** Tekent een toneel op tijd `t` in een gewoon doek. `vooraf` zet vlak daarvoor de juiste inhoud klaar. */
export const Fototoneel: React.FC<{naam: string; bouw: Bouwer; t: number; breed: number; hoog: number; vooraf?: () => void; sleutel?: string}> = ({naam, bouw, t, breed, hoog, vooraf, sleutel}) => {
  const doek = useRef<HTMLCanvasElement>(null), [wacht] = useState(() => delayRender(`3D-beeld ${naam}`, {timeoutInMilliseconds: 110000}));
  useLayoutEffect(() => {
    kamer(`${naam}|${breed}x${hoog}`, bouw, breed, hoog).then((k) => { vooraf?.(); k.toneel.zet(t); k.toneel.teken!(); doek.current!.getContext('2d')!.drawImage(k.r.domElement, 0, 0); continueRender(wacht); }).catch((e) => cancelRender(e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleutel, t, breed, hoog, wacht]);
  return <canvas ref={doek} width={breed} height={hoog} style={{display: 'block', width: breed, height: hoog}} />;
};
export const Foto3d = <I extends ModelId>({breed, hoog, t = 0, ...p}: Voorwerp3dProps<I> & {breed: number; hoog: number; t?: number}) => {
  const s = `${breed}x${hoog}`; let z = zalen.get(s); if (!z) zalen.set(s, (z = maakZaal()));
  return <Fototoneel naam="voorwerp" bouw={z.bouw} t={t} breed={breed} hoog={hoog} sleutel={JSON.stringify(p)} vooraf={() => { z.nu = {...p, breed, hoog} as unknown as Voorwerp3dProps; }} />;
};
