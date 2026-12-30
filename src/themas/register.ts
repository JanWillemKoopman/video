import {standaard} from './default/index.tsx';
import type {Themanaam} from './namen.ts';
import {nos} from './nos/index.tsx';
import type {Thema} from './types.ts';

/** Alle ontwerpstijlen. Een nieuw thema komt in een eigen map, in deze lijst en in namen.ts. Zie docs/themas.md. */
export const THEMAS: Record<Themanaam, Thema> = {default: standaard, NOS: nos};
