import {DUUR as venezuela} from './venezuela-plan.ts';
import {Venezuela} from './venezuela.tsx';

/** Alle films van The World Explained, per naam. `scripts/explainer.ts` zet hier een nieuwe film bij. */
export const FILMS: {id: string; component: React.FC; duur: number}[] = [
  {id: 'explainer-venezuela', component: Venezuela, duur: venezuela},
];
