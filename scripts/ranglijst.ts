/**
 * Rekent de redactionele ranglijst van een internationale weekaflevering uit en controleert of de keuze te volgen is.
 * Het bestand redactie/<naam>-longlist.json is met de hand ingevuld. De tabel komt in redactie/<naam>-ranglijst.md.
 *
 *   node scripts/ranglijst.ts 2026-12-30-wereldweek
 */
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {alsTabel, gerangschikt, keurRanglijst, ranglijstSchema} from '../src/ranglijst.ts';

const naam = process.argv[2];
const pad = `redactie/${naam}-longlist.json`;
if (!naam || !existsSync(pad)) throw new Error(`Maak eerst ${naam ? pad : 'redactie/<naam>-longlist.json'}. De velden staan in src/ranglijst.ts.`);
const r = ranglijstSchema.parse(JSON.parse(readFileSync(pad, 'utf8')));
for (const [i, k] of gerangschikt(r).entries()) console.log(`${String(i + 1).padStart(2)}. ${k.score.toFixed(2)} ${r.gekozen.includes(k.id) ? '*' : ' '} ${k.onderwerp}`);
const aflevering = `afleveringen/${naam}.json`;
const film = existsSync(aflevering) ? (JSON.parse(readFileSync(aflevering, 'utf8')) as {formaat?: number; scenes: {id: string}[]}) : undefined;
const fouten = keurRanglijst(r, film?.scenes.map((s) => s.id), film?.formaat);
writeFileSync(`redactie/${naam}-ranglijst.md`, `# Ranglijst ${naam}\n\n${alsTabel(r).trim()}\n`);
for (const f of fouten) console.error(`Let op: ${f}.`);
if (fouten.length) process.exitCode = 1;
