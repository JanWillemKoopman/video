import {Composition, staticFile, type CalculateMetadataFunction} from 'remotion';
import {afleveringSchema, type Tijdlijn} from './aflevering.ts';
import type {Jaarreeks} from './lagen/Infokaart.tsx';
import {BREED, FPS, HOOG} from './thema.ts';
import {Video, type VideoProps} from './Video.tsx';

const haal = async (pad: string) => {
  const antwoord = await fetch(staticFile(pad));
  if (!antwoord.ok) throw new Error(`${pad} ontbreekt. Draai eerst scripts/spraak.py voor deze aflevering.`);
  return antwoord.json();
};

const metadata: CalculateMetadataFunction<VideoProps> = async ({props}) => {
  const [ruw, tijdlijn] = await Promise.all([haal(`werk/${props.naam}/aflevering.json`), haal(`werk/${props.naam}/tijdlijn.json`) as Promise<Tijdlijn>]);
  const aflevering = afleveringSchema.parse(ruw);
  const bestanden = aflevering.scenes.flatMap((s) => s.kaartjes).flatMap((k) => (k.soort === 'klimaatstreepjes' ? [k.data] : []));
  const reeksen = Object.fromEntries(await Promise.all(bestanden.map(async (b) => [b, ((await haal(`data/${b}`)) as {jaren: Jaarreeks}).jaren])));
  return {durationInFrames: Math.ceil(tijdlijn.duur * FPS), props: {...props, aflevering, tijdlijn, reeksen}};
};

const vast = {component: Video, width: BREED, height: HOOG, fps: FPS, durationInFrames: 300, calculateMetadata: metadata};
const invoer = (naam: string): VideoProps => ({naam, aflevering: null, tijdlijn: null, reeksen: {}});

export const Root: React.FC = () => (
  <>
    <Composition id="ProefshotEindhoven" {...vast} defaultProps={invoer('proefshot-eindhoven')} />
    <Composition id="Nieuwsaflevering" {...vast} defaultProps={invoer('2026-12-29')} />
  </>
);
