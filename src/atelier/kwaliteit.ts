import {getInputProps} from 'remotion';

/**
 * Hoe zwaar een render rekent. Zonder opgave is alles vol, zoals bij Explainer 1.2. `scripts/atelier.ts` geeft deze waarden door.
 * `schaal` verkleint het 3D-beeld zelf, voor een snelle preview. `schaduw` verkleint alleen de schaduwkaart, met evenveel zachtheid.
 */
const p = (() => { try { return getInputProps() as {schaal3d?: number; schaduw?: number; publicatie?: boolean}; } catch { return {}; } })();
export const KWALITEIT = {schaal: p.schaal3d ?? 1, schaduw: p.schaduw ?? 1};
/** Elk nieuwsbeeld draagt het merk CONCEPT, behalve in een publicatierender. Die start alleen als de publicatiekeuring slaagt. */
export const CONCEPT = p.publicatie !== true;
