import type {Tijdlijn} from '../src/aflevering.ts';
import {knipVoor, maakOndertitels} from '../src/ondertitels.ts';

const tijd = (s: number) => {
  const ms = Math.round(s * 1000);
  const deel = (n: number, w = 2) => String(Math.floor(n)).padStart(w, '0');
  return `${deel(ms / 3600000)}:${deel((ms / 60000) % 60)}:${deel((ms / 1000) % 60)},${deel(ms % 1000, 3)}`;
};

/** Dezelfde blokken en tijden als de ondertitels in beeld. */
export const maakSrt = (tijdlijn: Tijdlijn, van = 0, tot = Infinity, knip = knipVoor(undefined, 'en', 2)) =>
  // De gesproken serienaam staat in beeld als titel en hoort ook in het losse ondertitelbestand.
  maakOndertitels(tijdlijn.intro ? {...tijdlijn, scenes: [{id: 'intro', ...tijdlijn.intro}, ...tijdlijn.scenes]} : tijdlijn, knip)
    // Bij een fragment alleen de regels die daar beginnen, geteld vanaf het begin van het fragment.
    .filter((o) => o.begin >= van - 0.05 && o.begin < tot)
    .map((o) => ({...o, begin: Math.max(0, o.begin - van), eind: Math.min(o.eind, tot) - van}))
    .map((o, i) => `${i + 1}\n${tijd(o.begin)} --> ${tijd(o.eind)}\n${o.regels.map((r) => r.map((w) => w.woord).join(' ')).join('\n')}\n`)
    .join('\n');
