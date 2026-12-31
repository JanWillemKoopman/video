import {useEffect, useRef} from 'react';
import {useCurrentFrame, useDelayRender} from 'remotion';

/**
 * Meet na het tekenen waar elk label, elke visual en elke tekst echt op het scherm staat, en schrijft dat naar de console. Dit leest
 * alleen wat de browser heeft gemaakt en kent de plaatsing, de camera en de lettermaten niet. scripts/render.ts bewaart het en
 * scripts/schermcontrole.py oordeelt. In beeld verandert er niets.
 */
export const MEET = 'MEET ';
/** Soort, naam, links, boven, rechts, onder, dekking, en afgesneden als er tekst buiten zijn vlak loopt. */
export type Gemeten = [string, string, number, number, number, number, number, 1?];

const dekking = (e: Element | null, tot: Element | null): number => {
  let p = 1;
  for (let x = e; x && x !== tot; x = x.parentElement) p *= Number(getComputedStyle(x).opacity);
  return p;
};
/** Loopt er een letter buiten een vlak dat zijn inhoud afsnijdt? */
const afgesneden = (e: Element): boolean => {
  const loper = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n = loper.nextNode(); n; n = loper.nextNode()) {
    if (!n.textContent?.trim() || !n.parentElement || dekking(n.parentElement, e) < 0.5) continue;
    const bereik = document.createRange();
    bereik.selectNodeContents(n);
    const t = bereik.getBoundingClientRect();
    for (let x: Element | null = n.parentElement; x; x = x === e ? null : x.parentElement) {
      if (getComputedStyle(x).overflowX !== 'hidden') continue;
      const d = x.getBoundingClientRect();
      if (t.left < d.left - 3 || t.right > d.right + 3) return true;
    }
  }
  return false;
};

export const Meting: React.FC = () => {
  const f = useCurrentFrame();
  const ik = useRef<HTMLDivElement>(null);
  const {delayRender, continueRender} = useDelayRender();
  useEffect(() => {
    const wacht = delayRender('Het scherm nameten');
    let nr = 0;
    let keer = 0;
    const meet = () => {
      const vel = ik.current!.parentElement!;
      const nul = vel.getBoundingClientRect();
      // Heel soms heeft de pagina op dit moment nog geen breedte. Een meting is dan onzin, dus kijk een tel later opnieuw.
      if (nul.width < 100) {
        if (++keer < 120) nr = requestAnimationFrame(meet); else continueRender(wacht);
        return;
      }
      const k = 1080 / nul.width;
      const rij = [...vel.querySelectorAll<HTMLElement>('[data-meet], [data-visual]')].flatMap((e): Gemeten[] => {
        const [soort, naam] = e.dataset.meet?.split('|') ?? ['visual', e.dataset.visual!];
        // Het buitenste vlak van een visual heeft geen hoogte. Het vlak daarbinnen is wat de kijker ziet.
        const wat = soort === 'visual' ? e.firstElementChild! : e;
        const d = wat.getBoundingClientRect();
        const op = dekking(wat, vel);
        if (op < 0.03 || d.width < 1) return [];
        const maat = [d.left - nul.left, d.top - nul.top, d.right - nul.left, d.bottom - nul.top].map((v) => Math.round(v * k * 10) / 10) as [number, number, number, number];
        return [[soort, naam, ...maat, Math.round(op * 100) / 100, ...(afgesneden(wat) ? [1 as const] : [])] as Gemeten];
      });
      console.log(`${MEET}${JSON.stringify([f, rij])}`);
      continueRender(wacht);
    };
    nr = requestAnimationFrame(meet);
    return () => { cancelAnimationFrame(nr); continueRender(wacht); };
  }, [f, delayRender, continueRender]);
  return <div ref={ik} style={{position: 'absolute', width: 0, height: 0}} />;
};
