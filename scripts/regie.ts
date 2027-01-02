/**
 * Meet de regie van een of meer films met dezelfde maat: vensters, kaartanimaties, rollen van de kaart en afwisseling.
 *
 *   node scripts/regie.ts 2026-12-17-wereldweek 2026-12-17-wereldweek-mvp5
 *   node scripts/regie.ts 2026-12-17-wereldweek-mvp5 --momenten      (elke kaartanimatie met tijdcode)
 */
import {existsSync, readFileSync} from 'node:fs';
import {afleveringSchema} from '../src/aflevering.ts';
import {meetBeeld} from '../src/beeldverdeling.ts';
import {meetRegie, VERDELING, type Verdeelsoort} from '../src/regiemeting.ts';
import {klokVan} from './camera.ts';
import {maatVan} from './camerasleutel.ts';

const namen = process.argv.slice(2).filter((x) => !x.startsWith('--'));
if (!namen.length) throw new Error('Geef een of meer namen uit de map afleveringen.');
const s = (x: number) => `${x.toFixed(1)} s`;
const p = (x: number) => `${Math.round(100 * x)}%`;
const rijen = namen.map((naam) => {
  const pad = `afleveringen/${naam}.json`;
  if (!existsSync(pad)) throw new Error(`Aflevering ${naam} bestaat niet.`);
  const a = afleveringSchema.parse(JSON.parse(readFileSync(pad, 'utf8')));
  const {t} = klokVan(naam, a);
  const beelden = maatVan(naam, a);
  const [m, b] = [meetRegie(a, t, beelden), meetBeeld(a, t, beelden)];
  const tel = (...soorten: string[]) => String(m.loop.filter((x) => soorten.includes(x.soort)).length);
  const deel = (x?: number) => (x === undefined ? 'niet vastgelegd' : `${s(x)}, ${p(x / m.nieuws)}`);
  return {naam, m, cijfers: {
    'Hele film': s(t.duur), 'Eerste nieuwszin': s(t.scenes[0].zinnen[0].begin), 'Eerste nieuwsclip': s(b.eerste), 'Echte video in de nieuwstijd': p(b.videoZichtbaar / m.nieuws),
    'Tijd met video': s(b.videoZichtbaar), Fragmenten: String(b.fragmenten.length), 'Gemiddelde breedte video': p(m.breedte), 'Gemiddelde breedte liggende video': p(m.liggend), 'Smalste liggende video': p(m.smalst), 'Scherm bedekt als er video staat': p(m.vlak), 'Scherm bedekt door video in de nieuwstijd': p(m.vlakNieuws),
    'Maat compact': deel(m.maten.compact), 'Maat standard': deel(m.maten.standard), 'Maat large': deel(m.maten.large), 'Maat hero': deel(m.maten.hero), 'Alleen kaart': deel(m.alleenKaart),
    'Bewegende formaatwisselingen': tel('maat'), 'Bewegende positiewijzigingen': tel('plek'), 'Sneden binnen hetzelfde venster': tel('snede'), 'Volgende clip in een ander venster': tel('sprong'), 'Zelfde venster opnieuw geopend': tel('opnieuw'), 'Venster verschijnt': tel('verschijnt'), 'Venster verdwijnt': tel('verdwijnt'),
    'Rol context': deel(m.rollen.context), 'Rol steun': deel(m.rollen.steun), 'Rol hoofdrol': deel(m.rollen.hoofdrol),
    Kaartanimaties: String(m.kaartmomenten.length), 'Soorten kaartanimaties': `${m.kaartsoorten.length}, ${m.kaartsoorten.join(', ')}`, 'Soorten visuals': `${m.visuals.length}, ${m.visuals.join(', ')}`,
    Composities: `${m.composities.length}, ${m.composities.join(', ')}`, 'Verschillende plekken en maten': String(m.plekken.length), 'Origineel geluid': s(m.origineel), 'Originele uitspraken': String(m.uitspraken),
    ...Object.fromEntries(Object.entries(VERDELING).map(([k, n]) => [n, String(m.verdeling[k as Verdeelsoort])])), 'Soorten bewegende objecten': m.voorwerpsoorten.length ? `${m.voorwerpsoorten.length}, ${m.voorwerpsoorten.join(', ')}` : '0',
    'Niveau 1, 2 en 3': Object.keys(m.niveaus).length ? [1, 2, 3].map((n) => s(m.niveaus[n as 1 | 2 | 3] ?? 0)).join(', ') : 'niet vastgelegd',
    'Kaart legt alleen uit': s(m.kaartAlleenUitleg), 'Kaart en video leggen samen uit': s(m.kaartMetVideo), 'Langst niets inhoudelijks op de kaart': `${s(m.leegsteKaart.duur)} vanaf ${s(m.leegsteKaart.van)}`,
    'Langst niets nieuws op de kaart': `${s(m.stilsteKaart.duur)} vanaf ${s(m.stilsteKaart.van)}`,
  } as Record<string, string>};
});
console.log(`| Onderdeel | ${namen.join(' | ')} |\n|${' --- |'.repeat(namen.length + 1)}`);
for (const k of Object.keys(rijen[0].cijfers)) console.log(`| ${k} | ${rijen.map((r) => r.cijfers[k]).join(' | ')} |`);
if (process.argv.includes('--momenten')) for (const r of rijen) {
  console.log(`\n${r.naam}`);
  for (const k of r.m.loop) console.log(`${k.op.toFixed(1).padStart(5)} s  ${k.bericht.padEnd(10)} venster ${k.soort}, ${k.beeld}`);
  for (const k of r.m.kaartmomenten) console.log(`${k.van.toFixed(1).padStart(5)}–${k.tot.toFixed(1)} s  ${k.bericht.padEnd(10)} ${k.soort}${k.aantal > 1 ? `, ${k.aantal} samen` : ''}`);
}
