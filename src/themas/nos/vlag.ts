import codes from '../../../public/vlag/landen.json' with {type: 'json'};
import type {Atlas} from '../../kaart/atlas.ts';

/** Bestandsnaam van de vlag bij een landcode, of undefined als er geen vlag is. */
export const vlagVan = (atlas: Atlas, code: string): string | undefined => {
  const iso = (codes as Record<string, string>)[atlas.landen[code]?.nl];
  return iso ? `vlag/${iso}.svg` : undefined;
};
