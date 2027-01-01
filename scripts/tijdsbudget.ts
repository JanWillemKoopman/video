import {existsSync, readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import type {Aflevering, Tijdlijn} from '../src/aflevering.ts';
import stemmen from '../config/stemmen.json' with {type: 'json'};
import {grenzenVan, keurTijden, meetTijden, soortDuur, type Melding, type Tijden} from '../src/tijdsbudget.ts';
import {maakSchat, schatTijdlijn, wisselduur, type SchatZin} from './schatting.ts';

/**
 * Het tijdsbudget per bericht naast de geschatte of gemeten duur. Werkt al vóór het schrijven, als alleen `budget` is ingevuld.
 *
 *   node scripts/tijdsbudget.ts <naam>
 *
 * De richtlijnen staan onder Duur in docs/format.md. scripts/overzicht.ts en scripts/stem.ts tonen dezelfde tabel.
 */
type Scene = Aflevering['scenes'][number];
const SLOT = 2;
/** De zinnen van het nieuws. In het laatste bericht staan ook de twee vaste slotzinnen, en die horen bij de outro. */
const nieuwszinnen = (a: Aflevering, i: number): SchatZin[] => { const z = (a.scenes[i].zinnen ?? []) as SchatZin[]; return i === a.scenes.length - 1 && a.volg ? z.slice(0, -SLOT) : z; };
const geschreven = (a: Aflevering) => a.scenes.length > 0 && a.scenes.every((_, i) => nieuwszinnen(a, i).length > 0);

/** De tijden van de echte stem, of een schatting. Zonder volledige tekst is er nog niets te meten. */
export const tijdenVan = (a: Aflevering, t?: Tijdlijn | null): Tijden | undefined => (t ? meetTijden(a, t) : geschreven(a) ? meetTijden(a, schatTijdlijn(a)) : undefined);

export const tijdsbudget = (a: Aflevering, t?: Tijdlijn | null): {regels: string[]; meldingen: Melding[]} => {
  const g = grenzenVan(a.formaat);
  if (!g) return {regels: [], meldingen: []};
  const tijden = tijdenVan(a, t);
  const schat = maakSchat(a as never);
  const rijen = a.scenes.map((s: Scene, i) => {
    const zinnen = nieuwszinnen(a, i);
    const eigen = zinnen.filter((z) => !z.origineel).reduce((n, z) => n + z.tekst.split(/\s+/).length, 0);
    const origineel = zinnen.filter((z) => z.origineel).reduce((n, z) => n + schat(z), 0);
    const d = tijden?.berichten[i];
    const ruimte = s.budget?.seconden ? Math.max(0, Math.round((s.budget.seconden - wisselduur(a as never, i) - origineel) * stemmen.woordenPerSeconde)) : undefined;
    return `| ${i + 1}. ${s.id} | ${s.budget?.seconden ? `${s.budget.seconden} s` : 'ONTBREEKT'} | ${d === undefined ? 'nog geen tekst' : `${d.toFixed(1)} s, ${soortDuur(g, Math.round(d * 10) / 10)}`} | ${eigen} van ongeveer ${ruimte ?? '?'} |`;
  });
  return {
    regels: [`Tijdsbudget, ${t ? 'gemeten met de stem' : tijden ? 'geschat uit de tekst' : 'vóór het schrijven'}.`, '| Bericht | Budget | Duur met vlucht en rust | Woorden van de nieuwslezer |', '| --- | --- | --- | --- |', ...rijen, ...(tijden ? [`| Outro | | ${tijden.outro.toFixed(1)} s | |`, `| Hele film | | ${tijden.film.toFixed(1)} s | |`] : [])],
    meldingen: keurTijden(a, tijden),
  };
};

/** Vóór de opname. Lang mag altijd, maar niet zonder budget en zonder de reden die docs/format.md vraagt. */
export const keurVoorStem = (a: Aflevering, t?: Tijdlijn | null) => {
  const {regels, meldingen} = tijdsbudget(a, t);
  for (const r of [...regels, ...meldingen.map((m) => m.tekst)]) console.log(r);
  const open = meldingen.filter((m) => m.stopt);
  if (open.length) throw new Error(`Er is nog geen stem vastgelegd. Kort eerst de tekst in, of schrijf op waarom de tijd nodig is:\n${open.map((m) => `- ${m.tekst}`).join('\n')}\nDe richtlijnen staan onder Duur in docs/format.md.`);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const naam = process.argv[2];
  if (!naam || !existsSync(`afleveringen/${naam}.json`)) throw new Error('Geef de naam van een aflevering uit de map afleveringen.');
  const a = JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8')) as Aflevering;
  const tekst = (s: {zinnen?: {tekst: string}[]}[]) => JSON.stringify(s.map((x) => (x.zinnen ?? []).map((z) => z.tekst)));
  const t = [`public/werk/${naam}/tijdlijn.json`, `opname/${naam}/tijdlijn.json`].filter((p) => existsSync(p)).map((p) => JSON.parse(readFileSync(p, 'utf8')) as Tijdlijn).find((x) => tekst(x.scenes) === tekst(a.scenes));
  const {regels, meldingen} = tijdsbudget(a, t);
  console.log(regels.length ? [...regels, '', ...meldingen.map((m) => m.tekst)].join('\n') : `${naam} volgt geen format met een tijdsbudget. Dat bestaat vanaf versie 7.`);
}
