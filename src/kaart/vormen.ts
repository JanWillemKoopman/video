import {blok, kader, pad, rechthoek, type Doek, type Kader, type Plat, type Scherm, type Vlak} from './blok.ts';
import {BREED} from '../maten.ts';
import {penseel} from './penseel.ts';
import type {Lens} from './projectie.ts';
import type {Bouwsel, Vorm} from './verhaalsoorten.ts';

/**
 * De voorraad kleine 3D-voorwerpen voor op de kaart. Elk voorwerp is één eenheid lang, kijkt langs de eerste as
 * en bestaat uit platte blokken. Voeg een nieuw voorwerp hier toe zodra het nieuws erom vraagt.
 */
export type {Bouwsel, Vorm};
/** Voorwerpen die vliegen. Ze krijgen een schaduw op de grond en een spoor. */
export const VLIEGT: readonly Vorm[] = ['jet', 'vliegtuig', 'drone', 'vleugeldrone', 'helikopter', 'raket'];
export const VAART: readonly Vorm[] = ['schip', 'tanker'];

type Tint = {boven: string; zij: string; voor?: string};
const t = (boven: string, zij: string, voor?: string): Tint => ({boven, zij, voor});
const GRIJS = t('#C9D2D9', '#7F8C97', '#95A2AC');
const DONKER = t('#5E6B76', '#39434C', '#46525C');
const WIT = t('#F6F8F9', '#B4C0C8', '#CBD5DB');
/** Rustige autokleuren zonder rood, want rood is op deze kaart het accent. */
const LAK = [t('#F3F5F6', '#A9B4BC', '#C3CCD2'), t('#8FA0AE', '#566571', '#687885'), t('#5B6F82', '#374654', '#455767'), t('#CBD2D6', '#8A959D', '#A0ABB2')];
const LEGER = t('#7B8652', '#4A5230', '#5B653C');
const spiegel = (p: Plat[]): Plat[] => [...p, ...p.toReversed().map(([a, b]): Plat => [a, -b])];
/** Eén kleur, lichter boven en donkerder opzij. */
const verf = (hex: string): Tint => {
  const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const maal = (f: number) => `rgb(${n.map((v) => Math.min(255, Math.round(v * f))).join(',')})`;
  return t(maal(1.08), maal(0.58), maal(0.74));
};
const verschuif = (p: Plat[], v: number, r: number): Plat[] => p.map(([a, b]) => [a + v, b + r]);
const rond = (straal: number, n = 14, plat = 1): Plat[] => Array.from({length: n}, (_, i) => [Math.cos((i / n) * 2 * Math.PI) * straal, Math.sin((i / n) * 2 * Math.PI) * straal * plat]);

/** De vlakken van één voorwerp, van onder naar boven. `h` is de hoogte boven de grond, `i` geeft elk voorwerp zijn eigen slag. */
export const vlakken = (vorm: Vorm, k: Kader, h: number, f: number, i = 0, kleur?: string): Vlak[] => {
  const b = (onder: Plat[], z0: number, z1: number, tint: Tint, boven?: Plat[]) => blok(k, onder, h + z0, h + z1, tint, boven);
  if (vorm === 'jet') {
    const verfje = kleur ? verf(kleur) : GRIJS;
    return [
      ...b(spiegel([[0.1, 0.05], [-0.22, 0.4], [-0.34, 0.4], [-0.3, 0.05]]), 0, 0.03, verfje),
      ...b(spiegel([[-0.34, 0.05], [-0.47, 0.2], [-0.53, 0.2], [-0.5, 0.05]]), 0, 0.03, verfje),
      ...b(spiegel([[0.5, 0.008], [0.28, 0.055], [-0.5, 0.065]]), 0, 0.09, verfje, spiegel([[0.46, 0.005], [0.26, 0.032], [-0.48, 0.04]])),
      ...b(spiegel([[0.26, 0.012], [0.17, 0.03], [0.06, 0.018]]), 0.09, 0.13, t('#1E3346', '#12202D')),
      ...[-1, 1].flatMap((z) => b(verschuif([[-0.28, -0.012], [-0.28, 0.012], [-0.5, 0.012], [-0.5, -0.012]], 0, z * 0.075), 0.06, 0.2, DONKER, verschuif([[-0.43, -0.006], [-0.43, 0.006], [-0.53, 0.006], [-0.53, -0.006]], 0, z * 0.1))),
    ];
  }
  if (vorm === 'vliegtuig') {
    const verfje = kleur ? verf(kleur) : WIT;
    return [
      ...b(spiegel([[0.12, 0.05], [-0.16, 0.5], [-0.25, 0.5], [-0.1, 0.05]]), 0.02, 0.05, verfje),
      ...[-0.28, 0.28, -0.16, 0.16].flatMap((z) => b(rechthoek(-0.05, 0.08, 0.045, z), -0.02, 0.025, DONKER)),
      ...b(spiegel([[-0.36, 0.03], [-0.48, 0.19], [-0.54, 0.19], [-0.47, 0.03]]), 0.05, 0.075, verfje),
      ...b(spiegel([[0.5, 0.012], [0.42, 0.05], [-0.3, 0.055], [-0.5, 0.015]]), 0, 0.11, verfje, spiegel([[0.47, 0.008], [0.4, 0.03], [-0.3, 0.034], [-0.5, 0.01]])),
      ...b([[-0.32, -0.01], [-0.32, 0.01], [-0.5, 0.01], [-0.5, -0.01]], 0.09, 0.26, DONKER, [[-0.45, -0.006], [-0.45, 0.006], [-0.55, 0.006], [-0.55, -0.006]]),
    ];
  }
  if (vorm === 'drone') return [
    ...b(spiegel([[0.42, 0.02], [-0.32, 0.46], [-0.42, 0.46], [-0.34, 0.08]]), 0, 0.05, kleur ? verf(kleur) : t('#A9B0A8', '#5D655D')),
    ...b(spiegel([[0.5, 0.01], [0.3, 0.06], [-0.4, 0.06]]), 0, 0.13, kleur ? verf(kleur) : t('#8F978E', '#4C544C')),
    ...b(rechthoek(-0.44, -0.4, 0.26 * Math.abs(Math.cos(f * 1.9 + i)) + 0.03), 0.04, 0.08, DONKER),
  ];
  // Een vliegende vleugel met opstaande punten en een propeller achterop, naar de drone die Cuba op 1 januari 2027 liet zien.
  if (vorm === 'vleugeldrone') {
    const verfje = verf(kleur ?? '#F0641E');
    return [
      ...b(rechthoek(-0.34, -0.31, 0.3 * Math.abs(Math.cos(f * 1.9 + i)) + 0.05), 0.03, 0.09, DONKER),
      ...[-1, 1].flatMap((z) => b([[0.22, z * 0.06], [-0.2, z * 0.62], [-0.34, z * 0.62], [-0.24, z * 0.06]] as Plat[], 0.02, 0.07, verfje)),
      ...[-1, 1].flatMap((z) => b([[-0.13, z * 0.4], [-0.17, z * 0.47], [-0.31, z * 0.47], [-0.28, z * 0.4]] as Plat[], 0.07, 0.075, WIT)),
      ...[-1, 1].flatMap((z) => b([[-0.16, z * 0.6], [-0.16, z * 0.64], [-0.4, z * 0.64], [-0.4, z * 0.6]] as Plat[], 0.02, 0.2, verfje)),
      ...b(spiegel([[0.34, 0.05], [0.1, 0.11], [-0.3, 0.07]]), 0, 0.14, verfje, spiegel([[0.3, 0.035], [0.1, 0.07], [-0.29, 0.045]])),
      ...b(spiegel([[0.46, 0.02], [0.4, 0.06], [0.24, 0.075]]), 0, 0.13, DONKER, spiegel([[0.42, 0.015], [0.37, 0.04], [0.24, 0.05]])),
      ...b(rechthoek(-0.2, 0.16, 0.06), 0.14, 0.15, WIT),
    ];
  }
  // Een wegversperring: rood-witte balk op twee poten, dwars op de rijrichting.
  if (vorm === 'versperring') {
    const balk = (z0: number, z1: number) => Array.from({length: 7}, (_, n) => n).flatMap((n) => b([[0.05, -0.56 + n * 0.16], [0.05, -0.4 + n * 0.16], [-0.05, -0.4 + n * 0.16], [-0.05, -0.56 + n * 0.16]], z0, z1, n % 2 ? WIT : t('#E4342B', '#B0211A', '#C92B23')));
    return [
      ...[-0.42, 0.42].flatMap((r) => b(rechthoek(-0.2, 0.2, 0.07, r), 0, 0.07, DONKER)),
      ...[-0.42, 0.42].flatMap((r) => b(rechthoek(-0.03, 0.03, 0.06, r), 0.07, 0.62, DONKER)),
      ...balk(0.2, 0.36), ...balk(0.46, 0.62),
    ];
  }
  if (vorm === 'helikopter') {
    const draai = f * 0.85 + i;
    const wiek = (a: number): Plat[] => ([[0, -0.018], [0.52, -0.026], [0.52, 0.026], [0, 0.018]] as Plat[]).map(([v, r]) => [v * Math.cos(a) - r * Math.sin(a) + 0.1, v * Math.sin(a) + r * Math.cos(a)]);
    return [
      ...b(rechthoek(-0.6, -0.08, 0.05), 0.12, 0.19, LEGER),
      ...b(rechthoek(-0.62, -0.52, 0.03), 0.14, 0.34, LEGER),
      ...b(spiegel([[0.36, 0.05], [0.22, 0.12], [-0.12, 0.11]]), 0.04, 0.26, kleur ? verf(kleur) : LEGER, spiegel([[0.24, 0.04], [0.16, 0.08], [-0.1, 0.07]])),
      ...b(rechthoek(0.08, 0.12, 0.04), 0.26, 0.33, DONKER),
      ...[0, 1, 2, 3].flatMap((n) => b(wiek(draai + (n * Math.PI) / 2), 0.33, 0.345, t('#2A333B', '#161C21'))),
    ];
  }
  if (vorm === 'raket') return [
    ...b(spiegel([[-0.3, 0.03], [-0.42, 0.15], [-0.5, 0.15], [-0.48, 0.03]]), 0.03, 0.06, DONKER),
    ...b(spiegel([[0.5, 0.005], [0.3, 0.05], [-0.48, 0.05]]), 0, 0.1, kleur ? verf(kleur) : WIT, spiegel([[0.48, 0.003], [0.3, 0.03], [-0.48, 0.03]])),
    ...b(spiegel([[0.5, 0.005], [0.3, 0.052], [0.24, 0.052]]), 0, 0.105, t('#E4342B', '#8E1D17')),
  ];
  if (vorm === 'schip') return [
    ...b(spiegel([[0.5, 0.01], [0.26, 0.085], [-0.48, 0.08]]), 0, 0.07, kleur ? verf(kleur) : GRIJS, spiegel([[0.53, 0.01], [0.27, 0.095], [-0.49, 0.09]])),
    ...b(rechthoek(0.2, 0.3, 0.05), 0.07, 0.11, DONKER),
    ...b(rechthoek(-0.22, 0.12, 0.11), 0.07, 0.15, WIT),
    ...b(rechthoek(-0.1, 0.08, 0.08), 0.15, 0.22, GRIJS),
    ...b(rechthoek(-0.02, 0.02, 0.02), 0.22, 0.36, DONKER),
    ...b(rechthoek(-0.18, -0.12, 0.05), 0.15, 0.24, DONKER),
  ];
  if (vorm === 'tanker') return [
    ...b(spiegel([[0.5, 0.012], [0.36, 0.08], [-0.48, 0.08]]), 0, 0.07, kleur ? verf(kleur) : t('#C8463A', '#7E231B', '#932C22'), spiegel([[0.51, 0.012], [0.37, 0.088], [-0.49, 0.088]])),
    ...[-0.16, 0, 0.16, 0.3].flatMap((v) => b(rechthoek(v - 0.06, v + 0.05, 0.11), 0.07, 0.095, t('#E9D9C2', '#A99478'))),
    ...b(rechthoek(-0.46, -0.32, 0.13), 0.07, 0.21, WIT),
    ...b(rechthoek(-0.46, -0.42, 0.05), 0.21, 0.28, t('#E4342B', '#8E1D17')),
  ];
  if (vorm === 'tank') return [
    ...[-1, 1].flatMap((z) => b(rechthoek(-0.45, 0.42, 0.11, z * 0.19), 0, 0.14, DONKER)),
    ...b(rechthoek(-0.46, 0.44, 0.34), 0.08, 0.2, kleur ? verf(kleur) : LEGER, rechthoek(-0.42, 0.34, 0.32)),
    ...b(rechthoek(0.1, 0.62, 0.04), 0.25, 0.29, DONKER),
    ...b(rechthoek(-0.24, 0.16, 0.26), 0.2, 0.33, kleur ? verf(kleur) : LEGER, rechthoek(-0.2, 0.1, 0.2)),
  ];
  if (vorm === 'vrachtwagen') return [
    ...b(rechthoek(-0.5, 0.5, 0.24), 0.04, 0.1, DONKER),
    ...b(rechthoek(-0.5, 0.22, 0.27), 0.1, 0.4, kleur ? verf(kleur) : verf(i % 2 ? '#2C6FB7' : '#E0762E')),
    ...b(rechthoek(0.26, 0.5, 0.25), 0.1, 0.34, WIT, rechthoek(0.26, 0.44, 0.23)),
  ];
  if (vorm === 'bus') return [
    ...b(rechthoek(-0.5, 0.5, 0.25), 0.04, 0.17, kleur ? verf(kleur) : t('#F2F4F5', '#A9B4BC')),
    ...b(rechthoek(-0.49, 0.49, 0.245), 0.17, 0.29, DONKER),
    ...b(rechthoek(-0.5, 0.48, 0.25), 0.29, 0.34, kleur ? verf(kleur) : WIT, rechthoek(-0.47, 0.44, 0.22)),
  ];
  // De uitgewerkte bus voor een ruil, evacuatie of reis: wielen, losse zijramen, een voorruit en een licht dak. Zo blijft hij ook klein een bus.
  if (vorm === 'touringcar') {
    const lak = kleur ? verf(kleur) : t('#F2F4F5', '#A9B4BC');
    return [
      ...[-0.32, 0.3].flatMap((v) => [-1, 1].flatMap((z) => b(rechthoek(v - 0.06, v + 0.06, 0.05, z * 0.135), 0, 0.1, DONKER))),
      ...b(rechthoek(-0.5, 0.5, 0.3), 0.05, 0.2, lak),
      ...b(rechthoek(-0.49, 0.5, 0.29), 0.2, 0.34, DONKER, rechthoek(-0.49, 0.47, 0.28)),
      ...[-0.49, -0.29, -0.09, 0.11, 0.31].flatMap((v) => b(rechthoek(v, v + 0.035, 0.302), 0.2, 0.34, lak, rechthoek(v, v + 0.035, 0.292))),
      ...b(rechthoek(-0.5, 0.47, 0.3), 0.34, 0.4, lak, rechthoek(-0.48, 0.44, 0.26)),
      ...b(rechthoek(-0.3, 0.1, 0.13), 0.4, 0.43, t('#FFFFFF', '#AEB8C0')),
    ];
  }
  // Een auto met een motorkap, een schuine voorruit, een dak en een kofferbak. Het glas loopt rondom, dus van voren en van achteren zie je het verschil.
  if (vorm === 'auto' && penseel.vormen === 2) {
    const lak = kleur ? verf(kleur) : LAK[i % LAK.length];
    const glas = t('#3A4854', '#2A3641', '#33414D');
    const kap = (v0: number, v1: number, breed: number): Plat[] => [[v0, -breed / 2], [v1, -breed / 2], [v1, breed / 2], [v0, breed / 2]];
    return [
      ...[-0.3, 0.31].flatMap((v) => [-1, 1].flatMap((z) => b(rechthoek(v - 0.085, v + 0.085, 0.06, z * 0.2), 0, 0.15, t('#2F363C', '#22282D')))),
      // De carrosserie heeft afgeronde hoeken en is voor smaller dan in het midden.
      ...b(spiegel([[0.5, 0.11], [0.45, 0.19], [0.2, 0.22], [-0.42, 0.22], [-0.49, 0.18]]), 0.06, 0.21, lak, spiegel([[0.485, 0.1], [0.44, 0.175], [0.2, 0.205], [-0.41, 0.205], [-0.475, 0.17]])),
      ...[-1, 1].flatMap((z) => b(rechthoek(0.452, 0.487, 0.07, z * 0.125), 0.15, 0.214, t('#FFF6D8', '#E8DCB0'))),
      ...[-1, 1].flatMap((z) => b(rechthoek(-0.487, -0.462, 0.07, z * 0.13), 0.15, 0.214, t('#C4463C', '#A2352C'))),
      // Het glas loopt naar boven smaller toe. De voorruit ligt schuin over de motorkap, de achterruit staat steiler.
      ...b(kap(-0.35, 0.2, 0.4), 0.21, 0.36, glas, kap(-0.25, 0.05, 0.33)),
      ...b(kap(-0.25, 0.05, 0.33), 0.36, 0.385, lak, kap(-0.235, 0.035, 0.31)),
    ];
  }
  if (vorm === 'auto' || vorm === 'politieauto') return [
    ...b(rechthoek(-0.5, 0.5, 0.44), 0.05, 0.24, vorm === 'politieauto' ? WIT : kleur ? verf(kleur) : verf(['#C9D2D9', '#D8483E', '#3E7CB1', '#F0F2F3'][i % 4])),
    ...b(rechthoek(-0.34, 0.22, 0.4), 0.24, 0.42, t(vorm === 'politieauto' ? '#F6F8F9' : '#DDE4E8', '#1E2C38', '#24323F'), rechthoek(-0.26, 0.1, 0.34)),
    ...(vorm === 'politieauto' ? [-1, 1].flatMap((z) => b(rechthoek(-0.12, 0, 0.13, z * 0.08), 0.42, 0.5, Math.floor(f / 4) % 2 === (z > 0 ? 0 : 1) ? t('#5B9BFF', '#2D6BE0') : t('#E4342B', '#9A1D17'))) : []),
  ];
  if (vorm === 'trein') return [-0.36, 0, 0.36].flatMap((v) => [
    ...b(rechthoek(v - 0.16, v + 0.16, 0.13), 0.02, 0.17, kleur ? verf(kleur) : t('#FFD04A', '#C08A10', '#1C3F94'), rechthoek(v - 0.16, v + 0.15, 0.11)),
  ]);
  if (vorm === 'doos') return [
    ...b(rechthoek(-0.45, 0.45, 0.9), 0, 0.62, kleur ? verf(kleur) : t('#D9A566', '#8C5F2E', '#A87641')),
    ...b(rechthoek(-0.45, 0.45, 0.14), 0.62, 0.64, t('#F2DFC2', '#C6AE88')),
  ];
  if (vorm === 'munt') return [...b(rond(0.45), 0, 0.12, t('#FFD35A', '#B97B12')), ...b(rond(0.3), 0.12, 0.14, t('#F0B62E', '#B97B12'))];
  if (vorm === 'chip') return [
    ...[-1, 1].flatMap((z) => [-0.3, -0.1, 0.1, 0.3].flatMap((v) => [...b(rechthoek(v - 0.035, v + 0.035, 0.12, z * 0.46), 0, 0.04, t('#F0C75A', '#A97E1D')), ...b(rechthoek(z * 0.46 - 0.06, z * 0.46 + 0.06, 0.07, v), 0, 0.04, t('#F0C75A', '#A97E1D'))])),
    ...b(rechthoek(-0.42, 0.42, 0.84), 0.02, 0.14, t('#1F7A4D', '#0F4A2D')),
    ...b(rechthoek(-0.22, 0.22, 0.44), 0.14, 0.22, t('#BFE3F5', '#5D8CA3')),
  ];
  // Een bal: gestapelde schijven die samen rond lijken.
  return Array.from({length: 7}, (_, n) => n).flatMap((n) => {
    const [a, c] = [n / 7, (n + 1) / 7].map((q) => Math.max(0.05, Math.sqrt(Math.max(0, 0.25 - (q - 0.5) ** 2))));
    return b(rond(a, 12), n / 7, (n + 1) / 7, n === 3 ? DONKER : kleur ? verf(kleur) : WIT, rond(c, 12));
  });
};

/** Een gebouw of plek van ongeveer één eenheid breed. `op` loopt van 0 naar 1 terwijl het omhoogkomt. */
export const gebouwVlakken = (soort: Bouwsel, k: Kader, op: number): Vlak[] => {
  const b = (onder: Plat[], z0: number, z1: number, tint: Tint, boven?: Plat[]) => blok(k, onder, z0 * op, z1 * op, tint, boven);
  const blokje = (v: number, r: number, l: number, br: number, h: number, tint: Tint, z = 0) => b(rechthoek(v - l / 2, v + l / 2, br, r), z, z + h, tint);
  if (soort === 'fabriek') return [
    ...blokje(0, 0, 1.1, 0.8, 0.03, t('#6C7780', '#3F4950')),
    ...[0.24, 0, -0.24].flatMap((v) => b(rechthoek(v - 0.12, v + 0.12, 0.5, -0.05), 0.03, 0.34, t('#8B99A5', '#4B5862', '#5E6C77'), rechthoek(v - 0.12, v - 0.02, 0.5, -0.05))),
    ...[-0.2, 0.05].flatMap((v) => b(verschuif(rond(0.055, 8), v, 0.3), 0.03, 0.72, t('#E8653A', '#9C4223'), verschuif(rond(0.04, 8), v, 0.3))),
  ];
  if (soort === 'stad') return [[0.34, -0.3, 0.3], [0.32, 0.05, 0.46], [0.3, 0.34, 0.26], [0, -0.32, 0.42], [0, 0, 0.78], [0.02, 0.32, 0.52], [-0.32, -0.3, 0.28], [-0.32, 0.03, 0.5], [-0.32, 0.34, 0.36]].flatMap(([v, r, h], i) =>
    blokje(v, r, 0.2, 0.2, h, i % 3 === 0 ? t('#D7DEE3', '#7C8A96', '#98A6B1') : i % 3 === 1 ? t('#B9CBD8', '#4F6779', '#69839A') : t('#E9DDCB', '#94826A', '#B09C80')));
  if (soort === 'stadion') return [
    ...b(rond(0.6, 24, 0.78), 0, 0.26, t('#DDE4E8', '#7E8C97', '#98A6B1'), rond(0.62, 24, 0.8)),
    ...b(rond(0.5, 24, 0.64), 0.26, 0.262, t('#E8653A', '#B4481F')),
    ...b(rond(0.37, 24, 0.46), 0.262, 0.264, t('#3FA34D', '#2A7034')),
  ];
  if (soort === 'parlement') return [
    ...blokje(0, 0, 0.5, 1.3, 0.05, t('#E4E8EA', '#A7B2BA')),
    ...blokje(0, 0, 0.34, 1.2, 0.24, t('#FAFBFB', '#B4C0C8', '#CFD8DD'), 0.05),
    ...blokje(0, 0, 0.4, 0.42, 0.32, t('#FAFBFB', '#B4C0C8', '#CFD8DD'), 0.05),
    ...b(rond(0.15, 12), 0.37, 0.5, WIT),
    ...b(rond(0.16, 12), 0.5, 0.68, WIT, rond(0.05, 12)),
    ...b(rond(0.02, 6), 0.68, 0.84, DONKER),
  ];
  if (soort === 'datacentrum') return [
    ...blokje(0, 0, 0.9, 1.05, 0.05, t('#59656F', '#343D45')),
    ...[-0.27, 0, 0.27].flatMap((v) => [-0.26, 0.26].flatMap((r) => [...blokje(v, r, 0.2, 0.44, 0.2, t('#DCE3E8', '#80909C', '#9BAAB5'), 0.05), ...blokje(v, r, 0.05, 0.36, 0.05, t('#6FD3FF', '#2A7FA8'), 0.25)])),
  ];
  // De werf zonder grondplaat: een steiger met een havenkraan, een lage loods en een schip aan de kade. De kaart blijft eronder zichtbaar.
  if (soort === 'werf' && penseel.vormen === 2) {
    const staal = t('#E3A13E', '#9A6A22', '#BC8430');
    const poot = (v: number, r: number) => blokje(v, r, 0.05, 0.05, 0.4, staal, 0.05);
    return [
      ...b(rechthoek(-0.56, 0.5, 0.2, -0.06), 0, 0.05, t('#C3CBD1', '#8A959E', '#9BA6AE')),
      ...b(rechthoek(-0.5, 0.02, 0.24, -0.33), 0, 0.17, t('#AEBBC5', '#6C7B88', '#8493A0'), rechthoek(-0.5, 0.02, 0.05, -0.33)),
      // De romp ligt langs de kade, met een opbouw achterop.
      ...b(spiegel([[0.5, 0.01], [0.34, 0.095], [-0.44, 0.095], [-0.48, 0.07]]).map(([v, r]): Plat => [v + 0.02, r + 0.2]), 0, 0.13, t('#8C98A3', '#4D5964', '#606D79'), spiegel([[0.53, 0.01], [0.35, 0.105], [-0.44, 0.1], [-0.48, 0.075]]).map(([v, r]): Plat => [v + 0.02, r + 0.2])),
      ...blokje(-0.28, 0.2, 0.18, 0.13, 0.12, WIT, 0.13),
      ...blokje(-0.32, 0.2, 0.05, 0.05, 0.1, DONKER, 0.25),
      // De kraan: vier poten op de kade, een draaihuis en een giek die over het schip hangt.
      ...[0.1, 0.26].flatMap((v) => [-0.13, 0.01].flatMap((r) => poot(v, r))),
      ...b(rechthoek(0.06, 0.3, 0.2, -0.06), 0.45, 0.5, staal),
      ...blokje(0.18, -0.06, 0.13, 0.13, 0.13, t('#F4F6F7', '#9BA7B0', '#B9C3CA'), 0.5),
      ...b([[0.155, -0.2], [0.205, -0.2], [0.205, 0.42], [0.155, 0.42]], 0.63, 0.67, staal),
      ...blokje(0.18, -0.06, 0.04, 0.04, 0.16, staal, 0.67),
      ...blokje(0.18, 0.36, 0.014, 0.014, 0.28, DONKER, 0.35),
    ];
  }
  // Een scheepswerf: een droogdok met een romp erin, loodsen ernaast en een portaalkraan eroverheen.
  if (soort === 'werf') return [
    ...blokje(0, 0, 1.3, 1.05, 0.05, t('#9AA4AC', '#56616A')),
    ...[0.38, 0].flatMap((v) => b(rechthoek(v - 0.17, v + 0.17, 0.3, -0.34), 0.05, 0.3, t('#8FA3B2', '#4A5C69', '#647887'), rechthoek(v - 0.06, v + 0.06, 0.3, -0.34))),
    ...b(rechthoek(-0.6, 0.56, 0.44, 0.2), 0.05, 0.055, t('#4C7F9E', '#31586F')),
    ...b([[0.5, 0.2], [0.3, 0.33], [-0.42, 0.33], [-0.42, 0.07], [0.3, 0.07]], 0.055, 0.2, t('#C4CCD2', '#5D6A75', '#76848F')),
    ...blokje(-0.2, 0.2, 0.26, 0.17, 0.14, WIT, 0.2),
    ...blokje(-0.24, 0.2, 0.05, 0.05, 0.16, DONKER, 0.34),
    ...[-0.04, 0.47].flatMap((r) => blokje(0.14, r, 0.07, 0.05, 0.62, t('#F2A52C', '#9A5E10', '#BE7A1A'), 0.05)),
    ...b(rechthoek(0.09, 0.19, 0.72, 0.2), 0.67, 0.75, t('#F2A52C', '#9A5E10', '#BE7A1A')),
    ...blokje(0.14, 0.2, 0.12, 0.1, 0.1, DONKER, 0.57),
  ];
  // De Azaditoren van Teheran, versimpeld: vier voeten die naar een smalle taille lopen, met een breder wordend bovendeel.
  if (soort === 'azadi') {
    const steen = t('#FBF8F0', '#B7AD98', '#D8D0BE');
    const plak = (v: number, r: number): Plat[] => [[v, r], [v, -r], [-v, -r], [-v, r]];
    return [
      ...blokje(0, 0, 0.9, 1.25, 0.04, t('#DDE3DA', '#9CA79B')),
      ...[-1, 1].flatMap((z) => [[0.04, 0.16, 0.56, 0.4, 0.43, 0.27], [0.16, 0.3, 0.43, 0.27, 0.34, 0.16], [0.3, 0.44, 0.34, 0.16, 0.285, 0.06]].flatMap(([z0, z1, u0, n0, u1, n1]) =>
        b([[0.19, z * u0], [0.19, z * n0], [-0.19, z * n0], [-0.19, z * u0]], z0, z1, steen, [[0.17, z * u1], [0.17, z * n1], [-0.17, z * n1], [-0.17, z * u1]]))),
      ...b(plak(0.17, 0.285), 0.44, 0.62, steen, plak(0.15, 0.225)),
      ...b(plak(0.15, 0.225), 0.62, 0.9, steen, plak(0.145, 0.215)),
      ...b(plak(0.151, 0.035), 0.5, 0.88, t('#3F8FAE', '#2C6178', '#3F8FAE'), plak(0.151, 0.03)),
      ...b(plak(0.145, 0.215), 0.9, 1.22, steen, plak(0.155, 0.245)),
      ...[-0.17, -0.057, 0.057, 0.17].flatMap((r) => b([[0.15, r + 0.032], [0.15, r - 0.032], [-0.15, r - 0.032], [-0.15, r + 0.032]], 1.22, 1.31, steen)),
    ];
  }
  if (soort === 'ambassade') return [
    ...b(rechthoek(-0.5, 0.5, 1), 0, 0.05, t('#C9D2CF', '#7C8A86')),
    ...b(rechthoek(-0.26, 0.26, 0.6), 0.05, 0.4, t('#F4F1EA', '#AFA795', '#CBC3B0')),
    ...blokje(0.38, 0, 0.02, 0.02, 0.62, DONKER, 0.05),
  ];
  return [
    ...blokje(0, 0, 0.7, 1.2, 0.05, t('#8A949C', '#4E5962')),
    ...[-0.4, -0.13, 0.14, 0.41].flatMap((r, i) => blokje(-0.12, r, 0.34, 0.2, 0.14 + 0.09 * (i % 2), verf(['#D8483E', '#2C6FB7', '#E0A02E', '#3BA55C'][i]), 0.05)),
    ...[-0.3, 0.3].flatMap((r) => [...blokje(0.26, r, 0.05, 0.05, 0.62, t('#F0A030', '#9A5E10'), 0.05), ...blokje(0.36, r, 0.5, 0.05, 0.05, t('#F0A030', '#9A5E10'), 0.62)]),
  ];
};

/** Zachte slagschaduw op de grond, zodat een voorwerp los van de kaart staat. */
export const schaduwvlek = (x: Doek, lens: Lens, plaats: Plat, richting: number, maat: number, vorm: Vorm, hoogte: number) => {
  if (penseel.fijn) return zachteSchaduw(x, vlakken(vorm, kader(lens, plaats, richting, maat), VLIEGT.includes(vorm) ? hoogte : 0, 0), (maat / lens.stand.breedte) * BREED, VLIEGT.includes(vorm) ? 'lucht' : VAART.includes(vorm) ? 'water' : 'grond');
  const k = kader(lens, [plaats[0] + (hoogte * maat * 0.35) / 111, plaats[1] - (hoogte * maat * 0.35) / 111], richting, maat);
  const omtrek: Plat[] = ['vliegtuig', 'jet', 'drone', 'vleugeldrone'].includes(vorm) ? spiegel([[0.48, 0.02], [0.1, 0.06], [-0.2, 0.42], [-0.32, 0.42], [-0.28, 0.06], [-0.5, 0.16]]) : VAART.includes(vorm) ? spiegel([[0.52, 0.02], [0.3, 0.12], [-0.5, 0.12]]) : rechthoek(-0.45, 0.45, 0.4);
  const p = omtrek.map(([a, c]) => k(a, c, 0));
  if (p.some((q) => !q)) return;
  pad(x, p as Scherm[]);
  x.fillStyle = `rgba(${penseel.rgb.schaduw},${penseel.schaduw})`;
  x.fill();
};

/** Een vlak met een vaste draairichting. Zo telt elk vlak van een voorwerp mee in één silhouet, zonder gaten. */
const rechtsom = (p: Scherm[]) => (p.reduce((som, [a, b], i) => som + a * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * b, 0) < 0 ? [...p].reverse() : p);
const silhouet = (x: Doek, rij: Vlak[]) => {
  x.beginPath();
  for (const v of rij) {
    rechtsom(v.punten).forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
    x.closePath();
  }
};
/** Het licht komt altijd van linksboven. Hoe hoger iets boven de kaart hangt, hoe verder en zachter zijn schaduw. */
const SCHADUW = {lucht: {ver: 0.085, zacht: 0.085, dek: 0.3}, water: {ver: 0.02, zacht: 0.04, dek: 0.34}, grond: {ver: 0.028, zacht: 0.035, dek: 0.42}} as const;
/** De schaduw is het silhouet van het voorwerp zelf, vervaagd en een klein stukje verschoven op het scherm. Draait de camera, dan blijft het licht staan. */
export const zachteSchaduw = (x: Doek, rij: Vlak[], px: number, waar: keyof typeof SCHADUW) => {
  const s = SCHADUW[waar];
  // Het silhouet zelf valt buiten beeld, alleen de vervaagde schaduw komt op de kaart.
  const weg = 4000;
  x.save();
  x.shadowColor = `rgba(${penseel.rgb.schaduw},${s.dek})`;
  x.shadowBlur = Math.max(3, px * s.zacht) * 1.6;
  x.shadowOffsetX = weg + px * s.ver * 0.7;
  x.shadowOffsetY = px * s.ver;
  x.translate(-weg, 0);
  silhouet(x, rij);
  x.fillStyle = '#000';
  x.fill();
  x.restore();
};

/** Tekent de vlakken met een dunne donkere rand, zodat kleine voorwerpen op een telefoon scherp blijven. */
export const teken3d = (x: Doek, rij: Vlak[], px: number) => {
  // Fijn heeft één dikte voor elk voorwerp, zodat een groot gebouw geen dikkere rand krijgt dan een auto.
  const rand = penseel.fijn ? 1 : Math.min(5, Math.max(1.6, px / 34));
  x.lineJoin = 'round';
  x.beginPath();
  for (const v of rij) {
    v.punten.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
    x.closePath();
  }
  for (const [breed, tint] of penseel.rand) {
    x.strokeStyle = tint;
    x.lineWidth = rand * breed;
    x.stroke();
  }
  for (const v of rij) {
    pad(x, v.punten);
    const vlakkleur = penseel.materiaal(v.kleur);
    x.fillStyle = vlakkleur;
    x.fill();
    x.strokeStyle = vlakkleur;
    x.lineWidth = 0.8;
    x.stroke();
  }
};
