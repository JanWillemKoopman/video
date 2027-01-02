import type {Tijdlijn} from '../aflevering.ts';
import config from '../../config/explainer.json' with {type: 'json'};
import type {Clip, Montage} from './plan.ts';

/**
 * De keuring van een film van The World Explained. Een fout stopt de productie, want dan klopt er iets niet. Een melding gaat over tempo of
 * lengte. Dat zijn creatieve richtlijnen uit config/explainer.json: lees de melding, en houd je keuze als het verhaal daar beter van wordt.
 */
export const FILM = config.film;
const HERKOMST = ['url', 'maker', 'tijdcode', 'opname', 'plaats', 'toont', 'functie', 'zekerheid', 'geluid', 'toestemming'] as const;
export const VRIJ = 'vrijgegeven';
const tel = (t: string) => t.split(/\s+/).filter(Boolean).length;
const zinnenVan = (m: Montage, o: Tijdlijn) => m.stem.zinnen.map(({nr, op}) => { const z = o.scenes[0].zinnen[nr]; return {op, eind: op + z.eind - z.begin, tekst: z.tekst}; });
/** Alles wat klinkt als stem: de verteller en de uitspraken van betrokkenen, op volgorde. */
const spraak = (m: Montage, o: Tijdlijn) => [...zinnenVan(m, o).map((z) => ({...z, wie: 'verteller'})), ...(m.citaten ?? []).map((c) => ({op: c.op, eind: c.op + c.duur, tekst: c.tekst, wie: 'citaat'}))].sort((a, b) => a.op - b.op);

export const tempo = (m: Montage, opname: Tijdlijn) => {
  const z = zinnenVan(m, opname); const woorden = z.reduce((n, x) => n + tel(x.tekst), 0); const duur = z.reduce((n, x) => n + x.eind - x.op, 0);
  const h = m.hoofdstukken ?? []; return {woorden, perMinuut: Math.round((woorden / duur) * 60), beeld: (100 * m.beelden.reduce((n, b) => n + b.tot - b.op, 0)) / m.duur, hoofdstukken: h.map((x, i) => ({...x, duur: (h[i + 1]?.op ?? m.duur) - x.op}))};
};

/** De tempometing. Wat als onthulling telt, is met de hand benoemd in `onthullingen`. Het is een diagnose en zegt niets over echte kijkers. */
export const meetFilm = (m: Montage, o: Tijdlijn) => {
  const q = m.onthullingen ?? []; const punten = [...q.map((x) => x.op), m.duur]; const gaten = punten.slice(1).map((t, i) => ({op: punten[i], duur: t - punten[i], wat: q[i].wat})).sort((a, b) => b.duur - a.duur);
  const groot = q.filter((x) => x.groot); const grootGat = [...groot.map((x) => x.op), m.duur].slice(1).map((t, i) => t - groot[i].op);
  const s = spraak(m, o); const video = m.beelden.filter((b) => !b.bestand.endsWith('.jpg')); const som = (r: {op: number; tot: number}[]) => r.reduce((n, b) => n + b.tot - b.op, 0);
  // Omgevingsgeluid: een clip met eigen geluid. Het deel zonder stem is wat de kijker echt alleen hoort.
  const klank = m.beelden.filter((b) => b.db !== undefined); const vrij = klank.reduce((n, b) => { let k = b.tot - b.op; for (const x of s) k -= Math.max(0, Math.min(b.tot, x.eind) - Math.max(b.op, x.op)); return n + k; }, 0);
  const werelden = groot.map((x) => (x.soort === 'nieuwsbeeld' ? 'echt' : 'getekend'));
  return {...tempo(m, o), duur: m.duur, citaten: (m.citaten ?? []).length, citaatTijd: (m.citaten ?? []).reduce((n, c) => n + c.duur, 0), vraagUit: s[0]?.eind ?? 0, onthullingen: q.length, groot: groot.length,
    gemiddeld: m.duur / Math.max(1, q.length), grootGemiddeld: m.duur / Math.max(1, groot.length), grootLangst: Math.max(0, ...grootGat), gaten: gaten.slice(0, 5), clips: video.length, clipGemiddeld: som(video) / Math.max(1, video.length), clipLangst: Math.max(0, ...video.map((b) => b.tot - b.op)),
    omgeving: som(klank), omgevingVrij: vrij, overgangen: werelden.filter((w, i) => i && w !== werelden[i - 1]).length, perSoort: Object.fromEntries(['nieuwsbeeld', 'kaart', '3d', 'grafiek'].map((k) => [k, q.filter((x) => x.soort === k).length])), rust: m.rust ?? [], stilte: m.duur - s.reduce((n, x) => n + x.eind - x.op, 0)};
};

const herkomstFouten = (b: Clip, publicatie: boolean): string[] => {
  const h = b.herkomst; if (!b.bron) return [`Clip ${b.id} heeft geen bronregel in beeld.`];
  if (!h) return [`Clip ${b.id} heeft geen herkomst.`]; const mist = HERKOMST.filter((k) => !h[k]?.trim());
  return [...(mist.length ? [`Clip ${b.id} mist in de herkomst: ${mist.join(', ')}.`] : []), ...(h.url && !/^https:\/\//.test(h.url) ? [`Clip ${b.id} heeft geen geldig webadres.`] : []), ...(publicatie && h.toestemming !== VRIJ ? [`Clip ${b.id} is niet vrijgegeven (${h.toestemming}).`] : [])];
};

/** De publicatiekeuring van het redactiebestand. Ze ziet of het onderzoek is vastgelegd, niet of het klopt. Dat blijft werk van een mens. */
export const keurRedactie = (tekst: string): string[] => {
  const deel = (kop: string) => tekst.split(new RegExp(`^## ${kop}.*$`, 'm'))[1]?.split(/^## /m)[0].trim() ?? '';
  const rijen = deel('Beweringen').split('\n').filter((r) => r.startsWith('|')).slice(2).map((r) => r.split('|').slice(1, -1).map((c) => c.trim()));
  return [...(/Peildatum[^\n]*\d{4}/.test(tekst) ? [] : ['Het redactiebestand noemt geen peildatum.']), ...(rijen.length ? [] : ['Het redactiebestand heeft geen beweringen.']), ...rijen.filter((c) => !c[2]).map((c) => `Bij "${c[0]}" staat geen bron.`),
    ...(/https:\/\//.test(deel('Beweringen')) || !rijen.length ? [] : ['Geen enkele bewering heeft een link naar een bron.']), ...(deel('Vier toetsen') ? [] : ['De vier toetsen zijn niet ingevuld.']), ...(deel('Oordeel') ? [] : ['Het oordeel ontbreekt.'])];
};

export const keurFilm = (m: Montage, o: Tijdlijn, {publicatie}: {publicatie: boolean}) => {
  const fouten: string[] = [], meldingen: string[] = []; const r = meetFilm(m, o); const s = spraak(m, o); const F = FILM;
  if (m.productie?.format !== 'explainer') fouten.push('Een film legt het format vast met "productie": {"format": "explainer", ...}.');
  if (!m.vraag?.trim().endsWith('?')) fouten.push('De film heeft geen centrale vraag.');
  if (!m.antwoord?.trim()) fouten.push('Het antwoord op de centrale vraag ontbreekt.');
  if (publicatie && m.proef) fouten.push('Dit is een technische proef en geen film om te publiceren.');
  for (const [i, x] of s.entries()) if (i && x.op < s[i - 1].eind - 0.01) fouten.push(`"${x.tekst}" begint voordat "${s[i - 1].tekst}" klaar is.`);
  for (const b of m.beelden) { fouten.push(...herkomstFouten(b, publicatie)); if (!(b.tot > b.op) || b.tot > m.duur + 0.05) fouten.push(`Clip ${b.id} loopt van ${b.op} tot ${b.tot}.`); }
  const op = [...m.beelden].sort((a, b) => a.op - b.op); for (const [i, b] of op.entries()) if (i && b.op < op[i - 1].tot - 0.001) fouten.push(`Clip ${b.id} begint terwijl ${op[i - 1].id} nog loopt.`);
  for (const c of m.citaten ?? []) { if (!c.clip || c.van === undefined) fouten.push(`De uitspraak "${c.tekst}" heeft geen eigen geluid.`); if (c.woorden.length !== tel(c.tekst)) fouten.push(`De uitspraak "${c.tekst}" heeft ${c.woorden.length} woordtijden.`); if (!m.beelden.some((b) => b.op <= c.op && b.tot >= c.op + c.duur - 0.05)) fouten.push(`Bij de uitspraak "${c.tekst}" staat de spreker niet de hele tijd in beeld.`); }
  const q = m.onthullingen ?? []; if (!q.length) fouten.push('Het storyboard ontbreekt: vul "onthullingen".'); for (const [i, x] of q.entries()) if (i && x.op < q[i - 1].op) fouten.push(`Onthulling "${x.wat}" staat niet op volgorde.`);
  if (m.orbit === undefined || m.orbitUit === undefined) fouten.push('ORBIT hoort in de opening en in de outro.');
  if (m.duur > F.duur.max || m.duur < F.duur.min) meldingen.push(`De film duurt ${m.duur.toFixed(1)} s, gewoon is ${F.duur.min} tot ${F.duur.max}. Schrijf de reden op of schrap.`);
  if (m.lengte && Math.abs(m.duur - m.lengte) > m.lengte * 0.08 && m.lengte !== F.duur.kort) meldingen.push(`Gevraagd is ongeveer ${m.lengte} s, de film duurt ${m.duur.toFixed(1)} s.`);
  if (m.aard) { const [lo, hi] = F.echtBeeld[m.aard].map((x) => 100 * x); if (r.beeld < lo || r.beeld > hi) meldingen.push(`${r.beeld.toFixed(0)} procent echt beeld, bij een ${m.aard} is ${lo} tot ${hi} gewoon.`); }
  const [a, b] = F.tempo.woordenPerMinuut; if (r.perMinuut < a || r.perMinuut > b) meldingen.push(`De stem spreekt ${r.perMinuut} woorden per minuut, gewoon is ${a} tot ${b}. Verbeter eerst de zinnen.`);
  if (r.vraagUit > F.tempo.vraagBinnen) meldingen.push(`De vraag is pas na ${r.vraagUit.toFixed(1)} s uitgesproken.`);
  const H = m.hoofdstukken ?? []; if (H.length - 1 < 3 || H.length - 1 > 7) meldingen.push(`De film heeft ${Math.max(0, H.length - 1)} hoofdstukken naast de outro, drie tot zeven is gewoon.`);
  for (const h of H) if (!h.begrijpt?.trim()) meldingen.push(`Bij "${h.naam}" staat niet wat de kijker daarna begrijpt.`);
  const outro = H.at(-1)?.op ?? m.duur; const uitgelegd = (g: {op: number; duur: number}) => g.op >= outro - 0.1 || r.rust.some((x) => x.op < g.op + g.duur && x.tot > g.op); for (const g of r.gaten) if (g.duur > F.tempo.onthulling && !uitgelegd(g)) meldingen.push(`Na "${g.wat}" op ${g.op.toFixed(1)} s komt er ${g.duur.toFixed(1)} s niets nieuws.`);
  if (r.grootLangst > F.tempo.groot) meldingen.push(`Het beeld blijft ${r.grootLangst.toFixed(1)} s in dezelfde wereld.`);
  for (const h of r.hoofdstukken) if (h.duur > h.budget * 1.15) meldingen.push(`"${h.naam}" duurt ${h.duur.toFixed(1)} s, het budget was ${h.budget}.`);
  return {fouten, meldingen};
};
