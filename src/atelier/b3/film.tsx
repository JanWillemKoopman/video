import {AbsoluteFill} from 'remotion';
import {UITLEG} from '../../format.ts';
import {Outro} from '../../themas/nos/Lagen.tsx';
import {kleuren, letter} from '../../themas/nos/tokens.ts';
import {Drie, type Bouwer} from '../drie.tsx';
import {loop} from '../gereedschap.ts';
import type {Clip} from '../plan.ts';
import {useT} from '../tekst.tsx';
import {B3} from './licht.ts';
import {Venster} from './scene-a.tsx';
import {Cijfer, Vraagkop} from './tekst.tsx';

/** De vaste onderdelen van een film van The World Explained. Ze weten niets van een onderwerp, zie docs/explainer-technieken.md. */

/** Een 3D-toneel dat alleen bestaat zolang het in beeld is, met een korte overvloeiing als `zacht` is gezet. `spiegelbeeld` draait de tekening om, zodat ze op een echt beeld past. Spiegel nooit het nieuwsbeeld. */
export const Scene: React.FC<{bouw: Bouwer; van: number; tot: number; zacht?: number; spiegelbeeld?: boolean}> = ({bouw, van, tot, zacht, spiegelbeeld}) => {
  const t = useT(); if (t < van - 1e-6 || t >= tot - 1e-6) return null;
  return <AbsoluteFill style={{background: B3.studio, opacity: zacht ? loop(t, van, van + zacht) : 1, transform: spiegelbeeld ? 'scaleX(-1)' : undefined}}><Drie bouw={bouw} t={t} /></AbsoluteFill>;
};

/** Een uitspraak in een vast venster, voor een bron die niet schermvullend kan. Zodra de kern klinkt, maakt de kop plaats voor de eigen woorden: [moment, groot, de rest van het citaat]. */
export const Uitspraak: React.FC<{clip: Clip; bron: [number, number]; uit: [number, number, number, number]; datum: string; regels: string[]; kern: [number, string, string][]; sub: string}> = ({clip: k, bron, uit, datum, regels, kern, sub}) => {
  const t = useT(); if (t < k.op - 1e-6 || t >= k.tot - 1e-6) return null;
  return <AbsoluteFill style={{background: B3.studio}}>
    <Vraagkop serie={datum} regels={regels} maat={150} op={k.op - 0.1} tot={kern[0]?.[0] ?? k.tot + 1} />
    {kern.map(([bij, groot, rest], i) => <Cijfer key={groot} kop="In their own words" cijfer={groot} onder={rest} y={200} op={bij - 0.02} tot={kern[i + 1]?.[0] ?? k.tot + 1} maat={Math.min(160, 1500 / groot.length)} kopMaat={50} />)}
    <Venster clip={k} bron={bron} uit={uit} y={596} breed={952} />
    <div style={{position: 'absolute', left: 64, top: 1390, fontFamily: letter.familie, fontSize: 30, color: kleuren.tekst2, fontWeight: letter.sterk}}>{sub}</div>
  </AbsoluteFill>;
};

/** De afsluiting: de serietitel, waar de bronnen staan en de volgknop. De namen komen uit config/explainer.json. */
export const Afsluiting: React.FC<{merk: number; volgknop: number}> = ({merk, volgknop}) => {
  const f = UITLEG as unknown as {serie: string[]; onderregel: string; bronregel: string};
  return <><Vraagkop serie={f.onderregel} regels={f.serie} maat={172} op={merk} tot={99999} /><Outro van={Math.round(merk * 30)} knopVan={Math.round(volgknop * 30)} regel={f.bronregel} /></>;
};
