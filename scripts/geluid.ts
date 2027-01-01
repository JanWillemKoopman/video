/**
 * Zet de geluidsaccenten en het originele clipgeluid onder de stem, op dezelfde frames als in de film.
 * De render doet dit zelf. Los draaien geeft binnen een paar tellen een luisterversie zonder beeld:
 *
 *   node scripts/geluid.ts <naam>      (schrijft public/werk/<naam>/montage.wav)
 */
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {afleveringSchema, type Aflevering, type Beeld, type Tijdlijn} from '../src/aflevering.ts';
import {BRANDING, demping, keurBranding, meetBranding, type Merkklank} from '../src/branding.ts';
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
/** Geluid in het midden gaat met dit deel naar links en naar rechts. Samen is het dan even luid als in één kanaal. */
const MIDDEN = Math.SQRT1_2;
/** Leest het merkgeluid in twee kanalen. Ontbreekt het of is het een ander bestand, dan stopt de mix. Een film zonder intro en outro mag nooit ongemerkt ontstaan. */
export const leesMerk = (k: Pick<Merkklank, 'deel' | 'pad' | 'sha256'>): [Float32Array, Float32Array] => {
  const pad = `public/${k.pad}`;
  if (!existsSync(pad)) throw new Error(`Het merkgeluid voor de ${k.deel} ontbreekt: ${pad}. Haal het terug met git checkout -- ${pad}. Zonder dit bestand komt er geen film.`);
  const b = readFileSync(pad);
  if (createHash('sha256').update(b).digest('hex') !== k.sha256) throw new Error(`${pad} is niet het bestand dat in config/audio-branding.json staat. Zet een nieuwe versie er als eigen versie naast, zie docs/audio-branding.md.`);
  let [kanalen, bits] = [0, 0];
  for (let p = 12; p + 8 <= b.length; ) {
    const [id, maat] = [b.toString('latin1', p, p + 4), b.readUInt32LE(p + 4)];
    if (id === 'fmt ') {
      [kanalen, bits] = [b.readUInt16LE(p + 10), b.readUInt16LE(p + 22)];
      if (kanalen !== 2 || b.readUInt32LE(p + 12) !== HZ || ![16, 24].includes(bits)) throw new Error(`${pad} is geen WAV in stereo van 48 kHz met 16 of 24 bits.`);
    }
    if (id === 'data') {
      const stap = bits / 8;
      const n = Math.floor(Math.min(maat, b.length - p - 8) / (2 * stap));
      const kanaal = (c: number) => Float32Array.from({length: n}, (_, i) => b.readIntLE(p + 8 + (2 * i + c) * stap, stap) / 2 ** (bits - 1));
      return [kanaal(0), kanaal(1)];
    }
    p += 8 + maat + (maat % 2);
  }
  throw new Error(`${pad} bevat geen geluid.`);
};
/** Schrijft een WAV van 16 bits en 48 kHz, in één kanaal of, met `rechts`, in twee. */
export const schrijfWav = (pad: string, x: Float32Array, rechts?: Float32Array) => {
  const k = rechts ? 2 : 1;
  const b = Buffer.alloc(44 + x.length * 2 * k);
  b.write('RIFF', 0, 'latin1');
  b.writeUInt32LE(36 + x.length * 2 * k, 4);
  b.write('WAVEfmt ', 8, 'latin1');
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(k, 22);
  b.writeUInt32LE(HZ, 24);
  b.writeUInt32LE(HZ * 2 * k, 28);
  b.writeUInt16LE(2 * k, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36, 'latin1');
  b.writeUInt32LE(x.length * 2 * k, 40);
  [x, ...(rechts ? [rechts] : [])].forEach((spoor, c) => spoor.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + (i * k + c) * 2)));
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

/**
 * Het merkgeluid van intro en outro in twee kanalen, even lang als de film. De originele bestanden blijven ongewijzigd en alles wat hier
 * gebeurt is volume: een korte fade aan de randen, de stand uit de config en wegzakken voor de stem. `rechtsOmkeren` draait de
 * polariteit van rechts om als een bestand in tegenfase is geleverd. Zonder dat valt het op een telefoon met één luidspreker grotendeels weg.
 */
export const mengMerk = (plan: Merkklank[], versie: string, stem: Float32Array): [Float32Array, Float32Array] => {
  const {stap, factor} = demping(stem, HZ, BRANDING.versies[versie].onderStem);
  const uit: [Float32Array, Float32Array] = [new Float32Array(stem.length), new Float32Array(stem.length)];
  for (const k of plan) {
    const bron = leesMerk(k);
    const van = Math.round(k.start * HZ);
    bron.forEach((spoor, c) => {
      const sterk = k.volume * (c === 1 && k.rechtsOmkeren ? -1 : 1);
      for (let i = 0; i < spoor.length && van + i < stem.length; i++) {
        const [plek, rand] = [(van + i) / stap, Math.min(1, i / (k.fadeIn * HZ), (spoor.length - i) / (k.fadeUit * HZ))];
        const nu = Math.min(factor.length - 1, Math.floor(plek));
        const zacht = factor[nu] + (factor[Math.min(factor.length - 1, nu + 1)] - factor[nu]) * (plek - Math.floor(plek));
        uit[c][van + i] += spoor[i] * sterk * rand * zacht;
      }
    });
  }
  return uit;
};

/** Geeft het geluidsspoor voor de film, als pad binnen public/. Zonder accenten blijft dat het spoor van scripts/spraak.py. */
export const mengGeluid = (naam: string, a: Aflevering, tijdlijn: Tijdlijn, beelden: Record<string, Beeld> = {}): string => {
  const [plan, wav, lijst] = [planGeluid(a, tijdlijn, beelden), `werk/${naam}/montage.wav`, `public/werk/${naam}/geluid.json`];
  const los = [...keurUitspraken(a, tijdlijn, plan.bronnen, beelden), ...keurBranding(a, tijdlijn)];
  if (los.length) throw new Error(los.join('\n'));
  const basis = tijdlijn.mix ?? tijdlijn.audio;
  rmSync(lijst, {force: true});
  rmSync(`public/${wav}`, {force: true});
  if (!plan.accenten.length && !plan.bronnen.length && !plan.branding) return basis;
  const x = leesWav(`public/${basis}`);
  const merk = plan.branding && mengMerk(plan.branding, a.audiobranding!, x);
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
  // Stem, clips en accenten staan in het midden, 3 dB zachter per kanaal. Dat deed ffmpeg al bij elke eerdere film, dus de stem blijft even luid.
  // Alleen het merkgeluid heeft twee kanalen, dus een film zonder blijft precies wat hij was.
  const kanalen = merk ? merk.map((m) => m.map((v, i) => v + x[i] * MIDDEN)) : [x];
  const piek = Math.max(...kanalen.map((k) => k.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  if (piek > 0.97) throw new Error(`Stem en geluiden samen vervormen, de piek is ${piek.toFixed(2)}. Zet een volume lager.`);
  schrijfWav(`public/${wav}`, kanalen[0], kanalen[1]);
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
  for (const m of meetBranding(a, tijdlijn)) console.log(`${m.tijd.toFixed(2)} s  ${BRANDING.versies[a.audiobranding!].naam} ${m.deel}, ${m.klank}, bij ${m.beeld} op ${m.beeldTijd.toFixed(2)} s (${m.naast >= 0 ? '+' : ''}${m.naast.toFixed(2)})`);
  console.log(`Luister naar public/${pad}`);
}
