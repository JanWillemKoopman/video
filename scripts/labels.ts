/**
 * Laat zien waar elke naam en elk getal op de kaart komt te staan, en wat er moet wijken. Rekent alleen, zonder beeld.
 *
 *   node scripts/labels.ts 2026-12-30-wereldweek-v5
 */
import {existsSync, readFileSync} from 'node:fs';
import {afleveringSchema} from '../src/aflevering.ts';
import {controleerLabels} from '../src/themas/nos/labelcontrole.ts';
import {klokVan} from './camera.ts';
import {maatVan} from './camerasleutel.ts';
import {leesAtlas, leesGeo} from './geocontrole.ts';

const naam = process.argv[2];
const pad = `afleveringen/${naam}.json`;
if (!naam || !existsSync(pad)) throw new Error('Geef de naam van een aflevering uit de map afleveringen.');
const a = afleveringSchema.parse(JSON.parse(readFileSync(pad, 'utf8')));
const uit = controleerLabels(a, klokVan(naam, a).t, leesAtlas(), leesGeo(naam, a), maatVan(naam, a));
if (!uit) throw new Error(`${naam} houdt de labels van zijn eigen tijd. Dit werkt vanaf versie 2 van "cameravoering".`);
for (const p of uit.plan.verslag) console.log(`${(p.stuk.van / 30).toFixed(1).padStart(5)} s  belang ${p.stuk.rang}  ${p.stuk.naam.padEnd(26)} kant ${p.kant.d.map((v) => Math.round(v)).join(', ').padEnd(12)}${p.kant.lijn ? ' met lijn' : ''}  ${p.beurten.map(([x, y]) => `${(x / 30).toFixed(1)} tot ${(Math.min(y, 3e5) / 30).toFixed(1)}`).join(', ') || 'NIET TE ZIEN'}${p.door.length ? `  wijkt voor ${p.door.slice(0, 3).join(', ')}` : ''}`);
for (const m of uit.fouten) console.log(`FOUT ${m}`);
for (const m of uit.waarschuwingen) console.log(`WAARSCHUWING ${m}`);
if (uit.fouten.length) process.exitCode = 1;
