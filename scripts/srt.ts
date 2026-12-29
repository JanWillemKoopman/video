import type {Tijdlijn} from '../src/aflevering.ts';
import {maakOndertitels} from '../src/ondertitels.ts';

const tijd = (s: number) => {
  const ms = Math.round(s * 1000);
  const deel = (n: number, w = 2) => String(Math.floor(n)).padStart(w, '0');
  return `${deel(ms / 3600000)}:${deel((ms / 60000) % 60)}:${deel((ms / 1000) % 60)},${deel(ms % 1000, 3)}`;
};

/** Dezelfde blokken en tijden als de ondertitels in beeld. */
export const maakSrt = (tijdlijn: Tijdlijn) =>
  maakOndertitels(tijdlijn)
    .map((o, i) => `${i + 1}\n${tijd(o.begin)} --> ${tijd(o.eind)}\n${o.regels.map((r) => r.map((w) => w.woord).join(' ')).join('\n')}\n`)
    .join('\n');
