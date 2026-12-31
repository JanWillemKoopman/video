/**
 * Zet de geluidsaccenten en het originele clipgeluid onder de stem, op dezelfde frames als in de film.
 * De render doet dit zelf. Los draaien geeft binnen een paar tellen een luisterversie zonder beeld:
 *
 *   node scripts/geluid.ts <naam>      (schrijft public/werk/<naam>/montage.wav)
 */
import {existsSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {afleveringSchema, type Aflevering, type Beeld, type Tijdlijn} from '../src/aflevering.ts';
import {clipVolume, keurUitspraken, planGeluid} from '../src/geluid.ts';
import {FPS} from '../src/maten.ts';

const HZ = 48000;
const PER_FRAME = HZ / FPS;

/** Leest een WAV van 16 bits, mono en 48 kHz. Dat is het vaste formaat van de stem, de effecten en het clipgeluid. */
export const leesWav = (pad: string): Float32Array => {
  const b = readFileSync(pad);
  for (let p = 12; p + 8 <= b.length; ) {
    const [id, maat] = [b.toString('latin1', p, p + 4), b.readUInt32LE(p + 4)];
    if (id === 'fmt ' && (b.readUInt16LE(p + 10) !== 1 || b.readUInt32LE(p + 12) !== HZ || b.readUInt16LE(p + 22) !== 16)) throw new Error(`${pad} is geen WAV van 16 bits, mono en 48 kHz.`);
    if (id === 'data') return Float32Array.from({length: Math.min(maat, b.length - p - 8) >> 1}, (_, i) => b.readInt16LE(p + 8 + i * 2) / 32768);
    p += 8 + maat + (maat % 2);
  }
  throw new Error(`${pad} bevat geen geluid.`);
};
export const schrijfWav = (pad: string, x: Float32Array) => {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0, 'latin1');
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write('WAVEfmt ', 8, 'latin1');
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(HZ, 24);
  b.writeUInt32LE(HZ * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36, 'latin1');
  b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  writeFileSync(pad, b);
};

/** Een uitspraak van een betrokkene krijgt dit niveau in dB, net onder de nieuwslezer. */
const UITSPRAAK = -15;
/**
 * Brengt een uitspraak op het niveau van de stem. Alleen de uitspraak zelf, met een aanloop van een kwart seconde,
 * want anders wordt een knal in dezelfde clip ook harder. Pieken worden zacht afgevlakt en er wordt niets toegevoegd.
 */
export const opStem = (x: Float32Array, van: number, duur: number): Float32Array => {
  const [a, b, rand] = [Math.round(van * HZ), Math.min(x.length, Math.round((van + duur) * HZ)), HZ / 4];
  let som = 0;
  for (let i = a; i < b; i++) som += x[i] ** 2;
  if (b <= a || !som) return x;
  const factor = Math.min(4, 10 ** (UITSPRAAK / 20) / Math.sqrt(som / (b - a)));
  return x.map((v, i) => {
    const y = v * (1 + (factor - 1) * Math.max(0, Math.min(1, 1 - (a - i) / rand, 1 - (i - b) / rand)));
    const hard = Math.abs(y);
    return hard <= 0.6 ? y : Math.sign(y) * (0.6 + 0.25 * Math.tanh((hard - 0.6) / 0.25));
  });
};

/** Geeft het geluidsspoor voor de film, als pad binnen public/. Zonder accenten blijft dat het spoor van scripts/spraak.py. */
export const mengGeluid = (naam: string, a: Aflevering, tijdlijn: Tijdlijn, beelden: Record<string, Beeld> = {}): string => {
  const [plan, wav, lijst] = [planGeluid(a, tijdlijn, beelden), `werk/${naam}/montage.wav`, `public/werk/${naam}/geluid.json`];
  const los = keurUitspraken(a, tijdlijn, plan.bronnen, beelden);
  if (los.length) throw new Error(los.join('\n'));
  const basis = tijdlijn.mix ?? tijdlijn.audio;
  rmSync(lijst, {force: true});
  rmSync(`public/${wav}`, {force: true});
  if (!plan.accenten.length && !plan.bronnen.length) return basis;
  const x = leesWav(`public/${basis}`);
  for (const g of plan.accenten) {
    const k = leesWav(`public/${g.pad}`);
    const van = g.frame * PER_FRAME;
    for (let i = 0; i < k.length && van + i < x.length; i++) x[van + i] += k[i] * g.volume;
  }
  for (const g of plan.bronnen) {
    const k = leesWav(`public/${g.pad}`);
    const van = g.frame * PER_FRAME;
    for (let i = 0; i < k.length && van + i < Math.min(x.length, g.tot * PER_FRAME); i++) x[van + i] += k[i] * clipVolume(g, g.frame + i / PER_FRAME);
  }
  const piek = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (piek > 0.97) throw new Error(`Stem en geluiden samen vervormen, de piek is ${piek.toFixed(2)}. Zet een volume lager.`);
  schrijfWav(`public/${wav}`, x);
  writeFileSync(lijst, JSON.stringify({basis, montage: wav, ...plan}, null, 1));
  return wav;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const naam = process.argv[2] ?? '';
  if (!/^[\w-]+$/.test(naam)) throw new Error('Geef de naam van een aflevering, bijvoorbeeld proef-geluid.');
  const a = afleveringSchema.parse(JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8')));
  const tijdlijn = JSON.parse(readFileSync(`public/werk/${naam}/tijdlijn.json`, 'utf8')) as Tijdlijn;
  const klaar = `public/werk/${naam}/beeld.json`;
  const pad = mengGeluid(naam, a, tijdlijn, existsSync(klaar) ? (JSON.parse(readFileSync(klaar, 'utf8')) as Record<string, Beeld>) : {});
  for (const g of planGeluid(a, tijdlijn).accenten) console.log(`${(g.frame / FPS).toFixed(2)} s  frame ${g.frame}  ${g.soort} in ${g.scene} bij "${g.bij}"${g.actie ? `, samen met ${g.actie}` : ''}, volume ${g.volume}`);
  console.log(`Luister naar public/${pad}`);
}
