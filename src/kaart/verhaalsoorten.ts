/** De namen voor het afleveringsbestand, zonder tekencode, zodat de scripts ze ook kunnen lezen. */
export const VERHAAL = ['eenheden', 'aanval', 'knal', 'boog', 'zone', 'storm', 'bouwsel', 'stempel', 'meteoren', 'sterren'] as const;
export const VORMEN = ['jet', 'vliegtuig', 'drone', 'helikopter', 'raket', 'schip', 'tanker', 'tank', 'vrachtwagen', 'bus', 'auto', 'politieauto', 'trein', 'doos', 'munt', 'chip', 'bal'] as const;
export const GEBOUWEN = ['fabriek', 'stad', 'stadion', 'parlement', 'datacentrum', 'ambassade', 'haven'] as const;
export type Vorm = (typeof VORMEN)[number];
export type Bouwsel = (typeof GEBOUWEN)[number];
