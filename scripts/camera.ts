/**
 * De automatische camera: rekent uit de inhoud van een aflevering de camerastanden uit en legt ze vast in het afleveringsbestand.
 *
 *   node scripts/camera.ts 2026-12-30-wereldweek-v4             (rekent uit en schrijft)
 *   node scripts/camera.ts 2026-12-30-wereldweek-v4 --droog     (laat alleen zien wat er zou komen)
 *   node scripts/camera.ts 2026-12-30-wereldweek-v4 --controle  (meet de vastgelegde camera na, werkt ook bij een oude film)
 *   node scripts/camera.ts --lijst                               (tabel uit het register, voor docs/camera.md)
 *
 * Zonder stem werkt het met een geschatte klok, zodat de stem al weet hoe ver de camera moet vliegen. Draai het na de stem opnieuw.
 */
import {existsSync, readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {afleveringSchema, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {controleerCamera} from '../src/camera/controle.ts';
import {berekenCamera, verhuisGeluid} from '../src/camera/plan.ts';
import {controleerLabels} from '../src/themas/nos/labelcontrole.ts';
import {CAMERAS, CAMERAVERSIE} from '../src/camera/soorten.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import type {Beelden} from '../src/visuals/kaartruimte.ts';
import {maatVan, sleutelVan} from './camerasleutel.ts';
import {leesAtlas, leesGeo} from './geocontrole.ts';
import {leesPrecies, schrijfPrecies} from './json.ts';
import {schatTijdlijn} from './schatting.ts';

/** De tijdlijn van de stem, of een schatting als die er nog niet is. */
export const klokVan = (naam: string, a: Aflevering): {t: Tijdlijn; geschat: boolean} => {
  const zinnen = (s: {zinnen: {tekst: string}[]}[]) => JSON.stringify(s.map((x) => x.zinnen.map((z) => z.tekst)));
  for (const pad of [`public/werk/${naam}/tijdlijn.json`, `opname/${naam}/tijdlijn.json`]) {
    if (!existsSync(pad)) continue;
    const t = JSON.parse(readFileSync(pad, 'utf8')) as Tijdlijn;
    if (zinnen(t.scenes) === zinnen(a.scenes)) return {t, geschat: false};
  }
  return {t: schatTijdlijn(a), geschat: true};
};

const hoofd = () => {
  const {positionals, values} = parseArgs({allowPositionals: true, options: {droog: {type: 'boolean', default: false}, controle: {type: 'boolean', default: false}, lijst: {type: 'boolean', default: false}}});
  if (values.lijst) return console.log(['| Nr | Naam | Techniek | Wanneer | Hoe |', '| --- | --- | --- | --- | --- |', ...CAMERAS.map((c) => `| ${c.nr} | ${c.naam} | ${c.techniek} | ${c.wanneer} | ${c.hoe} |`)].join('\n'));
  const naam = positionals[0];
  const pad = `afleveringen/${naam}.json`;
  if (!naam || !existsSync(pad)) throw new Error('Geef de naam van een aflevering uit de map afleveringen.');
  const ruw = leesPrecies(pad);
  let a = afleveringSchema.parse(JSON.parse(JSON.stringify(ruw)));
  const {t, geschat} = klokVan(naam, a);
  const beelden: Beelden = maatVan(naam, a);
  const inv = {t, atlas: leesAtlas(), geo: leesGeo(naam, a), vak: VAKKEN.NOS, beelden};
  if (geschat) console.log('Er is nog geen stem bij deze tekst. Dit is een schatting, draai het na scripts/spraak.py opnieuw.');
  if (!values.controle) {
    if (!a.cameravoering) throw new Error(`${naam} heeft een handcamera en die verandert niet. Zet "cameravoering": {"versie": ${CAMERAVERSIE}} in een nieuwe versie van de aflevering, of gebruik --controle.`);
    const camera = berekenCamera({a, ...inv});
    camera.forEach((rij, i) => {
      ruw.scenes[i].camera = rij;
      const oud = ruw.scenes[i].geluiden;
      if (!oud) return;
      ruw.scenes[i].geluiden = verhuisGeluid(oud, rij, t.scenes[i]);
      if (JSON.stringify(oud) !== JSON.stringify(ruw.scenes[i].geluiden)) console.log(`${ruw.scenes[i].id}: het geluid van de camera gaat mee naar ${ruw.scenes[i].geluiden.map((g: {bij: string}) => `"${g.bij}"`).join(', ') || 'geen enkele beweging, dus het vervalt'}`);
    });
    a = afleveringSchema.parse(JSON.parse(JSON.stringify(ruw)));
    ruw.cameravoering = {versie: a.cameravoering!.versie, sleutel: sleutelVan(a, t, beelden, inv.geo)};
    a.cameravoering = ruw.cameravoering;
    if (!values.droog) schrijfPrecies(pad, ruw);
  }
  a.scenes.forEach((s) => s.camera.forEach((c) => {
    const n = typeof c.naar === 'object' ? `${c.naar.plaats.join(', ')} op ${c.naar.breedte} km` : c.naar;
    console.log(`${s.id.padEnd(10)} "${c.op}"${c.eerder ? ` ${c.eerder} s eerder` : ''}, ${c.duur.toFixed(1)} s  ${n}  ${c.berekend ? `[${c.berekend.cam.join(' ')}] oordeel ${c.berekend.oordeel}` : `HANDMATIG ${c.handmatig ?? ''}`}`);
    if (c.berekend) console.log(`           ${c.berekend.reden}${c.berekend.meldingen.map((m) => `\n           LET OP ${m}`).join('')}`);
  }));
  const {uitslag, meting} = controleerCamera({a, ...inv});
  console.log(`\nKern vrij en groot genoeg in ${Math.round(meting.goed * 100)}% van de rusttijd, langste dip ${meting.dip.toFixed(1)} s, ${meting.bewegingen} bewegingen.`);
  for (const [soort, rij] of [['FOUT', uitslag.fouten], ['WAARSCHUWING', uitslag.waarschuwingen], ['SUGGESTIE', uitslag.suggesties]] as const) for (const m of rij) console.log(`${soort} ${m}`);
  const namen = controleerLabels(a, t, inv.atlas, inv.geo, beelden);
  for (const m of namen?.fouten ?? []) console.log(`FOUT ${m}`);
  for (const m of namen?.waarschuwingen ?? []) console.log(`WAARSCHUWING ${m}`);
  if ((uitslag.fouten.length || namen?.fouten.length) && values.controle && a.cameravoering) process.exitCode = 1;
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) hoofd();
