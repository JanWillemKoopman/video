/**
 * Meet hoeveel van een film echt bewegend nieuwsbeeld is, naast foto's, kaart en grafieken. Rekent alleen, zonder beeld.
 *
 *   node scripts/beeldverdeling.ts 2026-12-31-wereldweek
 */
import {existsSync, readFileSync} from 'node:fs';
import {afleveringSchema, type Beeld} from '../src/aflevering.ts';
import {beeldvragen, meetBeeld} from '../src/beeldverdeling.ts';
import {beeldkeuze, KIJKTIJD, meetKijktijd, type Kijksoort} from '../src/kijktijd.ts';
import {klokVan} from './camera.ts';
import {maatVan} from './camerasleutel.ts';
import {leesBeelden} from './voorbereiden.ts';

const naam = process.argv[2];
const pad = `afleveringen/${naam}.json`;
if (!naam || !existsSync(pad)) throw new Error('Geef de naam van een aflevering uit de map afleveringen.');
const a = afleveringSchema.parse(JSON.parse(readFileSync(pad, 'utf8')));
const klaar = `public/werk/${naam}/beeld.json`;
const lengtes = existsSync(klaar) ? Object.fromEntries(Object.entries(JSON.parse(readFileSync(klaar, 'utf8')) as Record<string, Beeld>).filter(([, b]) => b.frames).map(([id, b]) => [id, b.frames!])) : {};
const {t, geschat} = klokVan(naam, a);
const m = meetBeeld(a, t, maatVan(naam, a), lengtes);
const lijst = leesBeelden(naam, a.basis);
const deel = (s: number) => `${s.toFixed(1).padStart(5)} s  ${Math.round((100 * s) / m.duur).toString().padStart(3)}% van de film  ${Math.round((100 * s) / m.nieuws).toString().padStart(3)}% van het nieuws`;
console.log(`${naam}, ${m.duur.toFixed(1)} s${geschat ? ', geschat' : ''}, waarvan ${m.nieuws.toFixed(1)} s nieuws met de vluchten erbij\n`);
for (const [wat, s] of Object.entries(m.seconden)) console.log(`${wat.padEnd(17)}${wat === 'titel' ? `${s.toFixed(1).padStart(5)} s  serietitel en outro` : deel(s)}`);
console.log(`\nVideo ergens in beeld  ${m.videoZichtbaar.toFixed(1)} s, waarvan archief ${m.archief.toFixed(1)} s\nEerste nieuwsbeeld     ${m.eerste.toFixed(1)} s\nLangste stuk zonder    ${m.langsteZonder.duur.toFixed(1)} s, vanaf ${m.langsteZonder.van.toFixed(1)} s`);
console.log(`Berichten met video    ${m.berichten.filter((b) => b.video > 0).length} van ${m.berichten.length}\nUnieke fragmenten      ${new Set(m.fragmenten.map((x) => x.beeld)).size}\nBronnen van video      ${[...new Set(m.fragmenten.map((x) => lijst[x.beeld]?.artikel?.uitgever ?? 'onbekend'))].join(', ')}\n`);
for (const b of m.berichten) console.log(`${b.id.padEnd(10)} ${b.video.toFixed(1)} van ${b.duur.toFixed(1)} s video, ${b.na === undefined ? 'geen beeld' : `beeld ${b.na.toFixed(1)} s na het eerste woord`}. ${b.fragmenten.join(', ')}`);
console.log('');
for (const x of m.fragmenten) console.log(`${(x.van / 30).toFixed(1).padStart(5)}–${(x.tot / 30).toFixed(1)} s  ${x.beeld.padEnd(9)} ${lijst[x.beeld]?.toont ?? ''}`);
const k = meetKijktijd(a, t, maatVan(naam, a));
console.log('\nKijktijd over het nieuws. De soorten overlappen, tel ze niet op (docs/meten.md)');
for (const [soort, wat] of Object.entries(KIJKTIJD)) console.log(`${wat.padEnd(46)}${k.seconden[soort as Kijksoort].toFixed(1).padStart(5)} s  ${Math.round((100 * k.seconden[soort as Kijksoort]) / k.nieuws).toString().padStart(3)}%`);
console.log(`Terwijl de kaart uitlegt staat erboven: niets ${k.kaartMet.niets.toFixed(1)} s, nieuwsbeeld ${k.kaartMet.nieuwsbeeld.toFixed(1)} s, een uitspraakkaart ${k.kaartMet.uitspraak.toFixed(1)} s, iets anders ${k.kaartMet.anders.toFixed(1)} s\n`);
for (const v of [...beeldvragen(a, m), ...beeldkeuze(a, t, m, lijst)]) console.log(`LET OP ${v}`);
