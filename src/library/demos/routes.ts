import type {Plek} from '../../geo/rekenen.ts';

/** De schematische routes en plekken van demonstratie B. Ze horen niet bij een echte reis. */
export const ROUTES: Record<'golf' | 'maas' | 'atlantisch' | 'noordzee' | 'kust' | 'engels' | 'noord', Plek[]> = {
  golf: [[51.2, 27.4], [53.6, 26.2], [55.3, 26.05], [56.35, 26.62], [56.85, 26.1], [57.6, 25.2], [59.6, 24.2]],
  maas: [[1.9, 52.35], [2.7, 52.18], [3.35, 52.06], [3.86, 52.0]],
  atlantisch: [[4.76, 52.31], [-8, 56.2], [-28, 57.2], [-50, 51.5], [-73.78, 40.64]],
  kust: [[3.4, 54.2], [2.9, 53.4], [3.1, 52.7], [3.6, 52.25]],
  engels: [[1.9, 51.4], [2.4, 52.2], [2.2, 53.4], [1.2, 54.3]],
  noord: [[5.9, 52.6], [5.4, 54.2], [5.9, 56.0], [7.4, 57.8]],
  noordzee: [[-0.6, 54.9], [1.2, 55.3], [3.2, 55.0], [4.6, 54.4]],
};
/** De kade staat op de Tweede Maasvlakte en wijst naar het water. */
export const KADE: Plek = [4.055, 51.958];
/** Zomaar plekken op de Noordzee. Hier staan geen echte platforms bij bedoeld. */
export const PLATFORMS: Plek[] = [[2.2, 56.4], [3.6, 55.5], [1.6, 57.3], [3.6, 56.6]];
