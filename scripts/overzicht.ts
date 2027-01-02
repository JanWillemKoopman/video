/**
 * Toont de aflevering als één geheel, vóór de definitieve stem. Eén regel per bericht, met een schatting van de duur.
 * Werkt ook als het afleveringsbestand nog niet af is en noemt dan wat er mist.
 *
 *   node scripts/overzicht.ts 2026-12-30-dag
 */
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {ACTIES, afleveringSchema, formatVan, zoekMoment, type Tijdlijn} from '../src/aflevering.ts';
import {FPS} from '../src/maten.ts';
import {VAKKEN} from '../src/themas/vakken.ts';
import {geoSchema, nummersVan} from '../src/geo/soorten.ts';
import {vulVisual} from '../src/geo/gegevens.ts';
import {kiesThema} from '../src/themas/namen.ts';
import {aardVan, COMPOSITIES, VERPLAATS, zetOpRij} from '../src/visuals/composities.ts';
import {EFFECTEN} from '../src/visuals/effecten.ts';
import {keurKaart} from './geocontrole.ts';
import {controleerCompositie, herhaling, mogelijkheden, type Beelden} from '../src/visuals/kaartruimte.ts';
import {leesvenster, NA_WISSEL, RUST} from '../src/visuals/leesvenster.ts';
import {REGISTER, SOORTEN, keur, visualSchema, type Soort, type Visual} from '../src/visuals/soorten.ts';
import {maakOverzicht} from './bronnenlijst.ts';
import {keuzefouten, leesBeelden} from './voorbereiden.ts';
import {dagwoorden, satellietflits} from '../src/waakhond.ts';
import {luistervragen, toetsvragen} from './gesproken.ts';
import {formaatVan, keurDuur, meetFormaat} from '../src/format.ts';
import {isUitleg} from '../src/formaten.ts';
import {filmdelen} from '../src/wissel.ts';
import {maakSchat, wisselduur} from './schatting.ts';
import {tijdsbudget, tijdenVan} from './tijdsbudget.ts';
import {grenzenVan} from '../src/tijdsbudget.ts';

type Zin = {tekst: string; uitspraak?: Record<string, string>; pauze?: number; voordracht?: string | number};
type Concept = {werkwijze?: number; formaat?: number; selectie?: {berichten?: number; bereik?: string}; taal?: string; datum?: string; aanloop?: number; uitloop?: number; basis?: string; stem?: {tempo?: number; pauzeTussenZinnen?: number}; uitspraak?: Record<string, string>;
  scenes?: {id?: string; kop?: string; kernclaim?: string; pauzeNa?: number; zinnen?: Zin[]; verhaal?: {opening?: string; gevoel?: string; antwoordBij?: string}; keuze?: {door?: string}; overgang?: {soort?: string}; draaiboek?: {vorm: string}[]; bronnen?: {url: string}[]; vensters?: {beeld: string}[]; geluiden?: unknown[]; objecten?: {soort: string; onthulBij?: string}[]; geo?: {soort: string}[]; visuals?: Record<string, unknown>[]; alleenKaart?: {bij: string; tot?: string; waarom: string}[]; handeling?: {eerst?: string; verandert?: string; eind?: string}; zonderKaartactie?: string}[]};
const lees = <T>(pad: string) => JSON.parse(readFileSync(pad, 'utf8')) as T;
const naam = process.argv[2];
if (!naam || !existsSync(`afleveringen/${naam}.json`)) throw new Error('Geef de naam van een aflevering uit de map afleveringen.');
const a = lees<Concept>(`afleveringen/${naam}.json`);
const scenes = a.scenes ?? [];
const {berichten: BERICHTEN, duur: MAXDUUR} = formatVan({werkwijze: a.werkwijze ?? 3, formaat: a.formaat, selectie: a.selectie, scenes});
const vast = formaatVan(a.formaat);
const schat = maakSchat(a);
const tekst = (s: {zinnen?: {tekst: string}[]}[]) => JSON.stringify(s.map((x) => (x.zinnen ?? []).map((z) => z.tekst)));
const pad = `public/werk/${naam}/tijdlijn.json`;
const gemaakt = existsSync(pad) ? lees<Tijdlijn>(pad) : null;
const gemeten = gemaakt && tekst(gemaakt.scenes) === tekst(scenes) ? gemaakt : null;
const duren = gemeten ? gemeten.scenes.map((s) => s.eind - s.begin) : scenes.map((s, i) => (s.zinnen ?? []).reduce((t, z) => t + schat(z), 0) + wisselduur(a, i));
const budget = tijdsbudget(a as never, gemeten);
const totaal = gemeten?.duur ?? (grenzenVan(a.formaat) ? tijdenVan(a as never)?.film : undefined) ?? duren.reduce((t, d) => t + d, 0) + (a.aanloop ?? 0.6) + (a.uitloop ?? 1.5);

/** Seconden tot de kijker het antwoord krijgt, gemeten of geschat naar de plek van het woord in de tekst. */
const antwoorden = scenes.map((s, i) => {
  const woord = s.verhaal?.antwoordBij;
  if (!woord) return undefined;
  const alles = (s.zinnen ?? []).map((z) => z.tekst).join(' ');
  const plek = woord === 'begin' ? 0 : alles.toLowerCase().indexOf(woord.toLowerCase());
  if (plek < 0) return undefined;
  return gemeten ? zoekMoment(gemeten.scenes[i], woord) - gemeten.scenes[i].begin : (duren[i] * plek) / alles.length;
});
console.log(maakOverzicht(a, leesBeelden(naam, a.basis), duren, antwoorden));
console.log(`\nTotaal ${totaal.toFixed(1)} s, ${gemeten ? 'gemeten' : 'geschat'}. ${Number.isFinite(MAXDUUR) ? `De grens is ${MAXDUUR} s` : `Het liefst ${[vast!.duur.doel].flat().join(' tot ')} s, gewoon is ${vast!.duur.min} tot ${vast!.duur.max} s`}.\n`);

if (budget.regels.length) console.log(`${budget.regels.join('\n')}\n`);

/** De animaties op de kaart onder elkaar, zodat je ziet of ze het nieuws naspelen en onderling verschillen. */
const acties = scenes.map((s) => [...new Set((s.objecten ?? []).filter((o) => ACTIES.includes(o.soort) || o.onthulBij).map((o) => o.soort).concat((s.geo ?? []).map((g) => `geo ${g.soort}`)))]);
console.log('Animatie op de kaart');
scenes.forEach((s, i) => {
  const h = s.handeling;
  console.log(`${i + 1}. ${acties[i].join(', ') || (s.zonderKaartactie ? `geen, want ${s.zonderKaartactie}` : 'ONTBREEKT')}${acties[i].length && h ? `\n   Eerst: ${h.eerst}\n   Dan: ${h.verandert}\n   Eind: ${h.eind}` : ''}`);
});
console.log('');

const letOp: string[] = [];

/** De gekozen visuals onder elkaar, met de reden en de leestijd. Mist er iets, dan staat de volgende stap uit het ontwerp erbij. */
const seconde = (i: number, woord: string) => {
  const s = scenes[i];
  if (gemeten) return zoekMoment(gemeten.scenes[i], woord);
  const alles = (s.zinnen ?? []).map((z) => z.tekst).join(' ');
  const plek = woord === 'begin' ? 0 : woord === 'eind' ? alles.length : alles.toLowerCase().indexOf(woord.toLowerCase());
  return plek < 0 ? NaN : duren.slice(0, i).reduce((t, d) => t + d, a.aanloop ?? 0.6) + (duren[i] * plek) / Math.max(1, alles.length);
};
/** Een grafiek die op `gegevens` rust, krijgt zijn waarden en bron pas bij het lezen. Zonder dit lijken die hier te ontbreken. */
const metGegevens = (s: unknown, v: Record<string, unknown>) => {
  const g = (s as {gegevens?: {id: string}[]}).gegevens?.find((x) => x.id === v.gegevens);
  return g ? vulVisual(v as never, g as never) : v;
};
const gekozen: {i: number; soort: Soort}[] = [];
if (scenes.some((s) => s.visuals?.length)) console.log('Visuals boven de kaart');
scenes.forEach((s, i) => {
  const rij = (s.visuals ?? []).map((ruw) => ({ruw, uitslag: visualSchema.safeParse(metGegevens(s, ruw)), van: Math.max(i ? seconde(i, 'begin') + NA_WISSEL / FPS : 0, seconde(i, String(ruw.bij ?? 'begin')) - Number(ruw.eerder ?? 0.15))}));
  const klaar = zetOpRij(rij.map((x) => ({...x, tot: Math.min(x.ruw.tot ? seconde(i, String(x.ruw.tot)) : Infinity, seconde(i, 'eind'))})), (x) => !!x.ruw.samen, RUST / FPS);
  klaar.forEach(({ruw, uitslag, van, tot, gast}) => {
    const soort = ruw.soort as Soort;
    const naamVan = `Bericht ${i + 1}, visual "${ruw.soort}" op "${ruw.bij}"`;
    if (!REGISTER[soort]) return void letOp.push(`${naamVan} bestaat niet. Kies uit ${SOORTEN.join(', ')}.`);
    gekozen.push({i, soort});
    const fouten = uitslag.success ? keur(uitslag.data as Visual) : uitslag.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`);
    const duur = tot - van;
    const stappen = ((uitslag.success && (ruw.samen ? klaar[gast ?? -1]?.uitslag.data as Visual | undefined : uitslag.data as Visual)?.compositie?.dan) || []).filter((d) => seconde(i, d.bij) > van + 0.4 && seconde(i, d.bij) < tot);
    const lees = uitslag.success && !Number.isNaN(duur) ? leesvenster(uitslag.data as Visual, van, tot, (w) => seconde(i, w), ['tekst', 'grafiek'].includes(aardVan(soort)) ? (stappen.length * VERPLAATS) / FPS : 0) : undefined;
    if (lees && uitslag.success) for (const e of (uitslag.data as Visual).effecten) console.log(`     ${EFFECTEN[e.soort].nr} ${EFFECTEN[e.soort].naam} op "${e.bij}". ${e.waarom}`);
    console.log(`${i + 1}. ${van.toFixed(1)}–${tot.toFixed(1)} s ${REGISTER[soort].naam}. ${ruw.waarom ?? 'WAAROM ONTBREEKT'}`);
    if (lees) console.log(`     leesbaar na ${lees.intro.toFixed(1)} s, compleet na ${lees.alles.toFixed(1)} s, dan ${lees.netto.toFixed(1)} s te lezen en ${lees.nodig.toFixed(1)} s nodig`);
    const c = uitslag.success ? (uitslag.data as Visual).compositie : undefined;
    if (c) for (const [k, q] of [{...c, bij: ruw.bij}, ...c.dan].entries()) console.log(`     ${k ? `op "${q.bij}" naar ` : ''}${COMPOSITIES[q.vorm].nr} ${q.vorm}${q.spiegel ? ' gespiegeld' : ''}. ${q.waarom}`);
    if (ruw.samen) console.log('     staat samen met de hoofdvisual');
    if (Number.isNaN(duur)) letOp.push(`${naamVan} verwijst naar een woord dat niet in de tekst staat.`);
    const terug = REGISTER[soort].terugval;
    if (fouten.length) letOp.push(`${naamVan}: ${fouten.join('; ')}. Nodig is ${REGISTER[soort].nodig}. Zijn die gegevens er niet, neem dan ${terug === 'kaart' ? 'alleen de kaart' : `"${terug}" (${REGISTER[terug].nodig})`}.`);
    else for (const m of lees?.tekort ?? []) letOp.push(`${naamVan} ${m}. Kort in, begin eerder of kies een vorm die sneller leest.`);
  });
  for (const ruw of s.geo ?? []) {
    const g = geoSchema.safeParse(ruw);
    if (g.success) console.log(`${i + 1}. ${seconde(i, g.data.bij).toFixed(1)} s op de kaart ${nummersVan(g.data).join(', ') || 'zonder nummer'} ${g.data.soort}. ${g.data.waarom}`);
    else letOp.push(`Bericht ${i + 1}, geo-effect "${ruw.soort}": ${g.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; ')}. Zie docs/map-effects.md.`);
  }
  for (const k of s.alleenKaart ?? []) console.log(`${i + 1}. vanaf ${seconde(i, k.bij).toFixed(1)} s Alleen kaart. ${k.waarom}`);
  // Echt nieuwsbeeld telt hier niet mee: VIDEO FIRST vraagt juist om meer fragmenten, zie docs/editorial.md.
  const stil = rij.filter((v) => v.ruw.soort !== 'video').length;
  if (stil > 3) letOp.push(`Bericht ${i + 1} heeft ${stil} visuals naast de video. Wat kan de kaart zelf vertellen?`);
});
if (gekozen.length) {
  console.log('');
  gekozen.forEach((g, k) => { if (k && gekozen[k - 1].soort === g.soort && g.soort !== 'video') letOp.push(`Twee keer "${g.soort}" achter elkaar, in bericht ${gekozen[k - 1].i + 1} en ${g.i + 1}. Is dat bedoeld?`); });
  const telling = new Map<Soort, number>();
  for (const g of gekozen) telling.set(g.soort, (telling.get(g.soort) ?? 0) + 1);
  for (const [soort, n] of telling) if (n > 2 && soort !== 'foto' && soort !== 'video') letOp.push(`"${soort}" komt ${n} keer voor. Vertelt een andere vorm een van die momenten beter?`);
  const getallen = gekozen.filter((g) => REGISTER[g.soort].groep === 'cijfer').length;
  if (getallen > 4) letOp.push(`Er staan ${getallen} getallen in de film. Welke onthoudt de kijker echt?`);
  if (new Set(gekozen.map((g) => g.soort)).size < 4 && gekozen.filter((g) => g.soort !== 'video').length > 6) letOp.push('De film gebruikt minder dan vier verschillende vormen. Kijk met docs/visuals.md of de inhoud om iets anders vraagt.');
}
scenes.forEach((s, i) => {
  if (!acties[i].length && !(isUitleg(a) && s.zonderKaartactie)) letOp.push(`Bericht ${i + 1} heeft geen animatie op de kaart. ${s.zonderKaartactie ? 'Is er echt geen plek of handeling om na te spelen?' : 'Kies of bouw er een, zie docs/regie.md.'}`);
  const zelfde = scenes.findIndex((_, j) => j < i && acties[j].length > 0 && acties[j].join() === acties[i].join());
  if (zelfde >= 0 && !isUitleg(a)) letOp.push(`Bericht ${zelfde + 1} en ${i + 1} hebben dezelfde animatie op de kaart. Past er bij een van de twee iets eigens?`);
});
for (const f of keuzefouten(naam, a)) letOp.push(`${f[0].toUpperCase()}${f.slice(1)}.`);
if (scenes.length !== BERICHTEN) letOp.push(`Er staan ${scenes.length} berichten in, het format vraagt er ${BERICHTEN}.`);
if ((a.formaat ?? 0) >= 5) letOp.push(...luistervragen(scenes, isUitleg(a)), ...toetsvragen(naam, a.formaat));
for (const regel of budget.regels.length ? budget.meldingen.map((m) => m.tekst) : keurDuur(a as never, totaal)) letOp.push(regel.replace(/^LET OP /, ''));
if (totaal > MAXDUUR) letOp.push('Te lang. Schrap inhoud bij het bericht dat het minst verliest.');
const gelijk = (wat: string, van: (s: (typeof scenes)[number]) => string | undefined) => scenes.slice(1).forEach((s, i) => {
  if (van(s) && van(s) === van(scenes[i])) letOp.push(`Bericht ${i + 1} en ${i + 2} ${wat} ("${van(s)}"). Is dat bedoeld?`);
});
gelijk('openen met dezelfde soort zin', (s) => s.verhaal?.opening);
gelijk('openen met dezelfde beeldvorm', (s) => s.draaiboek?.[0]?.vorm);
if (scenes.length > 2 && scenes[0].verhaal?.gevoel && scenes.every((s) => s.verhaal?.gevoel === scenes[0].verhaal!.gevoel)) letOp.push(`Elk bericht mikt op ${scenes[0].verhaal.gevoel}.`);
antwoorden.forEach((t, i) => {
  if (t === undefined && scenes[i].verhaal?.antwoordBij) letOp.push(`Bericht ${i + 1}: "${scenes[i].verhaal!.antwoordBij}" komt niet voor in de tekst.`);
  // Een bericht van het vaste weekformat legt eerst uit wie of waar. Daar mag het antwoord later komen.
  // In een explainer staat het antwoord in het laatste hoofdstuk, dat keurt src/uitleg.ts.
  if (!isUitleg(a) && (t ?? 0) > (vast ? vast.bericht.min : 6)) letOp.push(`Bericht ${i + 1} geeft het antwoord pas na ${t!.toFixed(1)} s. Kan dat eerder?`);
});
/** Elk moment in het bestand moet een gesproken woord zijn. Anders stopt pas de render, na de stem en de beelden. */
const MOMENT = new Set(['bij', 'op', 'tot', 'raakBij', 'onthulBij', 'breekBij', 'onderregelBij', 'aankomstBij', 'naschokkenBij', 'nuBij']);
const kaal = (w: string) => w.toLowerCase().replace(/^[^\p{L}\p{N}€]+|[^\p{L}\p{N}%]+$/gu, '');
const momenten = (x: unknown): string[] => !x || typeof x !== 'object' ? [] : Object.entries(x).flatMap(([k, w]) => (MOMENT.has(k) && typeof w === 'string' ? [w] : momenten(w)));
scenes.forEach((s, i) => {
  const gezegd = ` ${(s.zinnen ?? []).flatMap((z) => z.tekst.split(/\s+/)).map(kaal).join(' ')} `;
  const {zinnen, periode, bronnen, ...rest} = s as Record<string, unknown>;
  for (const w of new Set(momenten(rest))) if (w !== 'begin' && w !== 'eind' && !gezegd.includes(` ${w.split(/\s+/).map(kaal).join(' ')} `)) letOp.push(`Bericht ${i + 1}: het moment "${w}" komt niet voor in de tekst. De render stopt daarop.`);
});
// Een kale luchtfoto zegt niet van wanneer hij is. Bij nieuws lijkt hij dan bewijs van de situatie na de gebeurtenis.
scenes.forEach((s, i) => {
  if (((s as {objecten?: {soort: string; voor?: string}[]}).objecten ?? []).some((o) => o.soort === 'luchtfoto' && !o.voor)) letOp.push(`Bericht ${i + 1} toont een luchtfoto zonder datum in beeld. Gebruik bij nieuws het geografische effect satelliet, dat zet de opnamedatum erbij.`);
});
scenes.forEach((s, i) => {
  for (const w of satellietflits((s as {geo?: {soort: string; bij?: string; tot?: string}[]}).geo ?? [])) letOp.push(`Bericht ${i + 1} wisselt op "${w}" van satellietbeeld en toont daar even de gewone kaart. Zet beide beelden in één satellieteffect of laat het tweede een paar woorden eerder beginnen.`);
  for (const t of dagwoorden(s.zinnen ?? [])) letOp.push(`Bericht ${i + 1}: "${t}" klopt alleen op de dag van de opname. Gaat de film later online, pas de zin dan aan.`);
});
const CLICHE = /gaat viral|geloof(t)? (je )?nooit|in shock|niet te geloven|dit wil je niet missen|wacht tot het (eind|einde)/i;
for (const s of scenes) for (const t of [s.kop, ...(s.zinnen ?? []).map((z) => z.tekst)]) if (t && CLICHE.test(t)) letOp.push(`"${t}" is een standaardkreet. Gebruik het feit dat verrast.`);
// Hoofdstukken van één explainer rusten vaak op dezelfde bron. Bij losse berichten is dat verdacht.
if (!isUitleg(a)) scenes.forEach((s, i) => scenes.slice(i + 1).forEach((x, j) => {
  if (s.bronnen?.some((b) => new URL(b.url).pathname !== '/' && x.bronnen?.some((y) => y.url === b.url))) letOp.push(`Bericht ${i + 1} en ${i + j + 2} delen een bron. Gaat het om twee verschillende gebeurtenissen?`);
}));
if (scenes.length > 2 && scenes[1].overgang?.soort && scenes.slice(1).every((s) => s.overgang?.soort === scenes[1].overgang!.soort)) letOp.push(`Elke overgang is "${scenes[1].overgang.soort}".`);
// Een bron die al eerder is gebruikt, wijst op terugkerend nieuws. Dan moet er een nieuwe ontwikkeling zijn.
for (const bestand of readdirSync('afleveringen').filter((b) => b.endsWith('.json') && b !== `${naam}.json` && b !== `${a.basis}.json`)) {
  const eerder = lees<Concept & {soort: string; proefscene?: unknown}>(`afleveringen/${bestand}`);
  // Een andere montage van dezelfde editie is geen eerder nieuws.
  if (eerder.soort !== 'nieuws' || eerder.proefscene || (a.basis && eerder.basis === a.basis)) continue;
  for (const s of scenes) if (s.bronnen?.some((b) => eerder.scenes?.some((e) => e.bronnen?.some((x) => x.url === b.url)))) letOp.push(`"${s.id}" gebruikt een bron die ook in ${bestand.replace('.json', '')} stond. Wat is er sindsdien nieuw?`);
}
scenes.forEach((s, i) => {
  const n = s.geluiden?.length ?? 0;
  if (n > 2) letOp.push(`Bericht ${i + 1} heeft ${n} geluidsaccenten. Eén of twee is meestal genoeg. Welke actie is echt belangrijk?`);
});
for (const l of letOp) console.log(`LET OP ${l}`);
const uitslag = afleveringSchema.safeParse(a);
if (uitslag.success && gemeten && uitslag.data.werkwijze === 3 && uitslag.data.scenes.some((s) => s.visuals.length)) {
  const vak = VAKKEN[kiesThema(undefined, uitslag.data)];
  const beelden: Beelden = Object.fromEntries(Object.entries(leesBeelden(naam, a.basis)).map(([id, b]) => {
    const {breedte = 1600, hoogte = 900, vrijstaand} = b as {breedte?: number; hoogte?: number; vrijstaand?: {bestand: string; vak?: [number, number, number, number]}};
    return [id, {breedte, hoogte, vrij: vrijstaand && {pad: vrijstaand.bestand, vak: vrijstaand.vak}}];
  }));
  if (uitslag.data.intro) {
    const klok = (x: number) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, '0')}`;
    console.log(['\nDe montage op de klok.', '| Deel | Van | Tot | Duur |', '| --- | --- | --- | --- |', ...filmdelen(uitslag.data, gemeten).map((d) => `| ${d.soort[0].toUpperCase()}${d.soort.slice(1)}, ${d.naam} | ${klok(d.van)} | ${klok(d.tot)} | ${(d.tot - d.van).toFixed(1)} s |`)].join('\n'));
  }
  const metingen = meetFormaat(uitslag.data, gemeten);
  if (metingen.length) console.log(['\nHet vaste format, uit config/format.json.', '| Deel | Gemeten | Richtlijn | |', '| --- | --- | --- | --- |', ...metingen.map((m) => `| ${m.deel} | ${m.waarde.toFixed(1)} s | ${m.min} tot ${m.max} s | ${m.goed ? 'goed' : 'LET OP'} |`)].join('\n'));
  console.log('\nWaar elke visual kan staan. Tussen haakjes wat hij op de kaart te lang zou bedekken.');
  uitslag.data.scenes.forEach((_, i) => mogelijkheden(uitslag.data, gemeten, i, vak, beelden).forEach(({v, vormen}) => console.log(`${i + 1}. ${v.soort} op "${v.bij}": ${vormen.map((x) => `${x.vorm}${x.bedekt.length ? ` (${[...new Set(x.bedekt)].join(', ')})` : ''}`).join(', ')}`)));
  for (const m of controleerCompositie(uitslag.data, gemeten, vak, beelden)) console.log(`LET OP ${m}`);
  const kaart = keurKaart(naam, uitslag.data, gemeten, vak, beelden);
  for (const m of kaart.fouten) console.log(`KAART ${m}`);
  for (const m of kaart.vragen) console.log(`LET OP ${m}`);
}
if (uitslag.success) for (const m of herhaling(uitslag.data)) console.log(`LET OP ${m}`);
if (!uitslag.success) console.log(`\nNog niet rond:\n${uitslag.error.issues.map((i) => `- ${i.path.join('.')}${i.path.length ? ': ' : ''}${i.message}`).join('\n')}`);
else console.log(uitslag.data.cameravoering && uitslag.data.scenes.some((s) => !s.camera.some((c) => c.naar)) ? `\nDe camera is nog niet uitgerekend. Draai node scripts/camera.ts ${naam}.` : '\nHet afleveringsbestand is volledig.');
