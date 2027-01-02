import {AbsoluteFill} from 'remotion';
import {kleuren} from '../../themas/nos/tokens.ts';
import {MAKERS, Voorwerp3d, type Kijk, type ModelId} from '../drie.ts';
import {useT} from './huis.tsx';

/** Werkbladen om een model tijdens het bouwen van alle kanten te bekijken: één stand per seconde. */
export const WERKBLADEN = Object.keys(MAKERS) as ModelId[];
const STANDEN: Kijk[] = [{draai: 32, op: 24}, {draai: 215, op: 20}, {draai: 90, op: 3}, {draai: 0, op: 6}, {draai: 50, op: 62}, {draai: 140, op: 14}];
export const Werkblad3d: React.FC<{id: ModelId}> = ({id}) => <AbsoluteFill style={{background: kleuren.achtergrond}}><Voorwerp3d id={id} kijk={STANDEN[Math.min(5, Math.floor(useT()))]} /></AbsoluteFill>;
