import type {Vak} from '../visuals/stijl.ts';
import type {Themanaam} from './namen.ts';

/** Het vaste vak van de visuals per thema, in beeldpixels. Los van de rest van een thema, zodat een controle zonder browser ermee kan rekenen. */
export const VAKKEN: Record<Themanaam, Vak> = {
  default: {links: 100, breed: 850, onder: 1492, hoogst: 640, strook: 352},
  NOS: {links: 64, breed: 880, onder: 1450, hoogst: 640, strook: 158},
};
