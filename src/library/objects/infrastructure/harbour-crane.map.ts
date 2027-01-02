import {CONTAINERS, PALET as K} from '../../materials/palet.ts';
import {balk3, doos3, type Deel, type Kaartmodel, type V3} from '../../geography/lichaam.ts';

/**
 * De havenkraan op de kaart. Vooruit is het water: de arm wijst die kant op. `slag` loopt van 0 (boven de kade) naar 1 (boven het schip),
 * `hijs` van 0 (boven) naar 1 (beneden). Met `kade` staat hij op een smalle strook met rails, zodat duidelijk is waar het land ophoudt.
 */
export const maakKaart = ({slag = 0.8, hijs = 0.35, last = true, kade = true}: {slag?: number; hijs?: number; last?: boolean; kade?: boolean} = {}): Kaartmodel => {
  const V = 0.02, A = -0.28, B = 0.13, H = 0.46, D = 0.06; // voorste en achterste poten, halve breedte, hoogte van de arm, dikte van de kade
  const verf = K.blauw3, naam = 'draagconstructie';
  const kar = -0.13 + 0.62 * slag, haak = H - 0.075 - (H - 0.185) * hijs;
  const punt: V3 = [V - 0.03, 0, 0.76];
  const delen: Deel[] = [
    ...(kade ? [doos3(-0.17, 0, 0, 0.52, 0.84, D, K.beton, {naam: 'kade'}), ...[V, A].map((v) => doos3(v, 0, D, 0.012, 0.82, 0.003, K.blauw2, {naam: 'kade', vanaf: 130})),
      // Stapels naast de kraan, zodat er ook op de kade iets te lossen valt.
      ...[[-0.19, 0.3, 0], [-0.13, 0.3, 2], [-0.07, 0.3, 3], [-0.19, 0.3, 5, 1], [-0.13, 0.3, 4, 1], [-0.13, -0.3, 1], [-0.07, -0.3, 6]].map(([v, r, c, laag = 0]) => doos3(v, r, D + 0.002 + laag * 0.055, 0.055, 0.17, 0.052, CONTAINERS[c], {naam: 'containers'}))] : []),
    ...[V, A].flatMap((v) => [-1, 1].map((z) => doos3(v, z * B, D, 0.052, 0.1, 0.028, K.blauw4, {naam: 'onderstel'}))),
    ...[V, A].flatMap((v) => [-1, 1].map((z) => doos3(v, z * B, D + 0.028, 0.036, 0.032, H - D - 0.028, verf, {naam}))),
    // Het portaal op een derde van de hoogte en bovenaan. Schoren laten we weg: van boven lopen ze dicht.
    ...[-1, 1].map((z) => doos3((V + A) / 2, z * B, 0.21, V - A - 0.036, 0.022, 0.03, verf, {naam})),
    ...[V, A].map((v) => doos3(v, 0, H, 0.036, 2 * B + 0.032, 0.03, verf, {naam})),
    // De arm loopt van ver boven de kade tot ver boven het schip.
    doos3(0.12, 0, H + 0.03, 1, 0.062, 0.04, verf, {top: '#6E8799', naam: 'arm'}),
    // Mast met trekstangen.
    ...[-1, 1].map((z) => balk3([V, z * B, H + 0.03], [punt[0], z * 0.02, punt[2]], 0.026, verf, {naam})),
    balk3([A + 0.06, 0, H + 0.07], punt, 0.016, verf, {naam}),
    balk3(punt, [0.5, 0, H + 0.07], 0.013, K.blauw4, {naam: 'arm'}),
    doos3(-0.27, 0, H + 0.07, 0.17, 0.14, 0.085, K.wit, {naam: 'machinehuis'}),
    // Kar, kabels, grijper en container.
    doos3(kar, 0, H - 0.004, 0.075, 0.1, 0.032, K.wit, {naam: 'kraanwagen'}),
    ...[-1, 1].map((z) => balk3([kar, z * 0.06, haak + 0.02], [kar, z * 0.04, H - 0.006], 0.007, K.blauw4, {naam: 'kabels'})),
    doos3(kar, 0, haak, 0.042, 0.19, 0.016, K.oker, {naam: 'grijper'}),
    ...(last ? [doos3(kar, 0, haak - 0.066, 0.062, 0.2, 0.064, CONTAINERS[1], {naam: 'last'})] : []),
  ];
  return {delen, omvang: [1.03, 0.66], hoogte: 0.78, waar: 'grond'};
};
