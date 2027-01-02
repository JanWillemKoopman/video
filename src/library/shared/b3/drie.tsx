// Overgenomen van claude/explainer-1-0, commit 7b9abd4, src/atelier/drie.tsx. Zie docs/library/integration.md: na het samenvoegen van die branch wijst dit bestand terug naar het origineel.
import {useLayoutEffect, useRef, useState} from 'react';
import {cancelRender, continueRender, delayRender} from 'remotion';
import * as THREE from 'three';

/**
 * Een driedimensionaal toneel binnen Remotion. Elk beeld volgt alleen uit de tijd t, dus een render is altijd gelijk.
 * Het toneel wordt één keer per tabblad gebouwd en daarna per frame getekend.
 */
export type Toneel = {scene: THREE.Scene; camera: THREE.Camera; /** Zet alles op zijn plek voor tijd t in seconden. */ zet: (t: number) => void; /** Een eigen manier van tekenen, bijvoorbeeld met contactschaduwen. */ teken?: () => void};
export type Bouwer = (r: THREE.WebGLRenderer, breed: number, hoog: number) => Promise<Toneel> | Toneel;
type Klaar = {r: THREE.WebGLRenderer; toneel: Toneel};
const klaar = new Map<Bouwer, Promise<Klaar>>();
const zaal = (bouw: Bouwer, breed: number, hoog: number) => {
  let p = klaar.get(bouw);
  if (!p) {
    p = (async () => {
      const r = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, alpha: true});
      r.setPixelRatio(1);
      r.setSize(breed, hoog, false);
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
      r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      return {r, toneel: await bouw(r, breed, hoog)};
    })();
    klaar.set(bouw, p);
  }
  return p;
};

export const Drie: React.FC<{bouw: Bouwer; t: number; breed?: number; hoog?: number}> = ({bouw, t, breed = 1080, hoog = 1920}) => {
  const houder = useRef<HTMLDivElement>(null);
  const [k, zetK] = useState<Klaar | null>(null);
  const [wacht] = useState(() => delayRender('3D-toneel bouwen', {timeoutInMilliseconds: 85000}));
  useLayoutEffect(() => {
    zaal(bouw, breed, hoog).then((x) => { houder.current?.appendChild(x.r.domElement); zetK(x); }).catch((e) => cancelRender(e));
  }, [bouw, breed, hoog]);
  useLayoutEffect(() => {
    if (!k) return;
    k.toneel.zet(t);
    if (k.toneel.teken) k.toneel.teken(); else k.r.render(k.toneel.scene, k.toneel.camera);
    continueRender(wacht);
  }, [k, t, wacht]);
  return <div ref={houder} style={{position: 'absolute', inset: 0}} />;
};
