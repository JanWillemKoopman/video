import {readFileSync, writeFileSync} from 'node:fs';

/**
 * Leest een afleveringsbestand zo dat het bij het terugschrijven letter voor letter gelijk blijft. JavaScript maakt van 1.0 anders
 * 1, en dan denkt scripts/spraak.py dat de gesproken tekst is veranderd en komt er een nieuwe stem.
 */
export const leesPrecies = (pad: string) => JSON.parse(readFileSync(pad, 'utf8'), ((_: string, v: unknown, bron?: {source?: string}) =>
  (typeof v === 'number' && bron?.source && bron.source !== String(v) ? (JSON as unknown as {rawJSON: (s: string) => unknown}).rawJSON(bron.source) : v)) as Parameters<typeof JSON.parse>[1]);
export const schrijfPrecies = (pad: string, inhoud: unknown) => writeFileSync(pad, `${JSON.stringify(inhoud, null, 2)}\n`);
