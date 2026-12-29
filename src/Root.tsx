import {Composition, staticFile, type CalculateMetadataFunction} from 'remotion';
import {afleveringSchema, type Beeld, type Tijdlijn} from './aflevering.ts';
import type {Geo} from './kaart/geo.ts';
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
  const kaarten = aflevering.scenes.flatMap((s) => [...s.kaartjes, ...s.vensters.flatMap((v) => v.alternatief ?? [])]);
  const bestanden = kaarten.flatMap((k) => (k.soort === 'klimaatstreepjes' ? [k.data] : []));
  const reeksen = Object.fromEntries(await Promise.all(bestanden.map(async (b) => [b, ((await haal(`data/${b}`)) as {jaren: Jaarreeks}).jaren])));
  const ids = [...new Set(aflevering.scenes.flatMap((s) => s.objecten.flatMap((o) => ('data' in o ? [o.data] : []))))];
  const geo = Object.fromEntries(await Promise.all(ids.map(async (id) => {
    const eigen = await haal(`geo/${props.naam}/${id}.json`).catch((e) => (aflevering.basis ? null : Promise.reject(e)));
    const geomap = eigen ? props.naam : aflevering.basis;
    const g = (eigen ?? (await haal(`geo/${geomap}/${id}.json`))) as Geo;
    return [id, g.soort === 'luchtfoto' ? {...g, pad: `geo/${geomap}/${g.bestand}`} : g];
  })));
  // Zonder voorbereide beelden, bijvoorbeeld in Studio, verschijnen de alternatieven.
  const beelden = (await haal(`werk/${props.naam}/beeld.json`).catch(() => ({}))) as Record<string, Beeld>;
  return {durationInFrames: Math.ceil(tijdlijn.duur * FPS), props: {...props, aflevering, tijdlijn, reeksen, beelden, geo}};
};

const vast = {component: Video, width: BREED, height: HOOG, fps: FPS, durationInFrames: 300, calculateMetadata: metadata};
const invoer = (naam: string): VideoProps => ({naam, aflevering: null, tijdlijn: null, reeksen: {}, beelden: {}, geo: {}});

export const Root: React.FC = () => (
  <>
    <Composition id="ProefshotEindhoven" {...vast} defaultProps={invoer('proefshot-eindhoven')} />
    <Composition id="Nieuwsaflevering" {...vast} defaultProps={invoer('2026-12-29')} />
  </>
);
