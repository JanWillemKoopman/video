import {existsSync, readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

/**
 * Laat alleen horen wat de kijker hoort, zonder een woord over het beeld. Voor de toets Alleen luisteren in docs/editorial.md.
 *
 *   node scripts/gesproken.ts <naam>
 *
 * Geef deze tekst aan een lezer die het afleveringsbestand niet kent, en stel de vragen uit docs/editorial.md.
 */
import {isUitleg} from '../src/formaten.ts';

type Zin = {tekst: string; origineel?: unknown};
type Scene = {id?: string; kop?: string; zinnen?: Zin[]};

export const gesproken = (scenes: Scene[], doorlopend = false): string =>
  scenes.map((s, i) => `${doorlopend ? '' : `Item ${i + 1}\n`}${(s.zinnen ?? []).map((z) => (z.origineel ? `[another voice] ${z.tekst}` : z.tekst)).join('\n')}`).join('\n\n');

// De namen komen uit de landcodes van Intl, met wat de stem er in gewoon Engels van maakt.
const namen = new Intl.DisplayNames(['en'], {type: 'region'});
const CODES = Object.values(JSON.parse(readFileSync('public/vlag/landen.json', 'utf8')) as Record<string, string>).filter((c) => /^[a-z]{2}$/.test(c)).map((c) => c.toUpperCase());
const EXTRA = ['US', 'U.S.', 'America', 'UK', 'Britain', 'England', 'Scotland', 'Turkey', 'Palestinian', 'Gaza', 'West Bank', 'Europe', 'European Union', 'EU', 'Africa', 'Asia', 'Middle East', 'Persian Gulf', 'Caribbean', 'Antarctica', 'Arctic', 'Balkans'];
const gebieden = [...new Set([...CODES.map((c) => { try { return namen.of(c); } catch { return undefined; } }).filter((n): n is string => !!n && n.length > 2), ...EXTRA])];
const noemtPlek = (t: string) => gebieden.some((g) => new RegExp(`(^|[^\\p{L}])${g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(t));
/** Woorden die zonder beeld nergens naar wijzen. */
const WIJST = /\b(here|look at|as you can see|this is|these are)\b/i;
const VERWIJST = /\b(that war|this war|the war(?! in| on| between| with)|both sides|the country|they|he|she)\b/i;

/** Vragen bij de tekst, nooit een blokkade. Of een bericht echt te volgen is, beoordeelt een lezer. */
export const luistervragen = (scenes: Scene[], doorlopend = false): string[] => scenes.flatMap((s, i) => {
  const eigen = (s.zinnen ?? []).filter((z) => !z.origineel).map((z) => z.tekst);
  if (!eigen.length) return [];
  const uit: string[] = [];
  // Een explainer is één verhaal. Alleen het begin moet zelf zeggen waar het over gaat.
  if (!(doorlopend && i) && !noemtPlek(eigen.slice(0, 2).join(' '))) uit.push(`Bericht ${i + 1} noemt in de eerste twee zinnen geen land of regio. Hoort iemand zonder beeld waar dit is en wie erbij betrokken zijn?`);
  const vaag = eigen[0].match(VERWIJST);
  if (vaag && !(doorlopend && i)) uit.push(`Bericht ${i + 1} begint met "${vaag[0]}" voordat is verteld wie of wat dat is.`);
  for (const t of eigen) { const w = t.match(WIJST); if (w) uit.push(`Bericht ${i + 1}: "${w[0]}" in "${t}" wijst misschien naar het beeld. Klopt de zin ook voor wie alleen luistert?`); }
  return uit;
});

/** De twee toetsen horen vanaf versie 5 van het format in de redactie te staan. */
export const TOETSEN = ['Alleen luisteren', 'Alleen kijken'] as const;
/** Een explainer krijgt er twee bij, zie docs/explainer-editorial.md. */
export const UITLEGTOETSEN = [...TOETSEN, 'Visuele meerwaarde', 'De centrale vraag'] as const;
export const toetsvragen = (naam: string, formaat: number | undefined): string[] => {
  if ((formaat ?? 0) < 5) return [];
  const pad = `redactie/${naam}.md`;
  const tekst = existsSync(pad) ? readFileSync(pad, 'utf8') : '';
  return (isUitleg({formaat}) ? UITLEGTOETSEN : TOETSEN).filter((t) => !new RegExp(`^#+ ${t}\\b`, 'm').test(tekst)).map((t) => `In ${pad} ontbreekt de toets "${t}". De vragen staan in docs/${isUitleg({formaat}) ? 'explainer-' : ''}editorial.md.`);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const naam = process.argv[2];
  if (!naam || !existsSync(`afleveringen/${naam}.json`)) throw new Error('Geef de naam van een aflevering uit de map afleveringen.');
  const a = JSON.parse(readFileSync(`afleveringen/${naam}.json`, 'utf8')) as {formaat?: number; scenes: Scene[]};
  console.log(gesproken(a.scenes, isUitleg(a)));
}
