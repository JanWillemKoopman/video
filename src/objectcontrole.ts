import {zoekMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';
import {formaatVan} from './format.ts';
import {ligtIn, tussen, type Plek} from './geo/rekenen.ts';
import {maakCamerapad} from './kaart/camera.ts';
import {bol, maakLens, projecteer} from './kaart/projectie.ts';
import {FPS} from './maten.ts';
import {bezetting, type Beelden} from './visuals/kaartruimte.ts';
import {keurMaat, type Schaal} from './kaart/schaal.ts';
import type {Vak} from './visuals/stijl.ts';

/**
 * Keurt de voorwerpen op de kaart vóór de render, vanaf versie 8 van het format: groot genoeg voor een telefoon, lang genoeg vrij
 * van venster en ondertitel, schuin genoeg om te herkennen en niet te veel tegelijk. Of het ook mooi en duidelijk is, zie je alleen
 * op het beeld zelf. De grenzen staan bij `kaart` in config/format.json.
 */
type Kaartmaat = {perBericht: [number, number]; perFilm: [number, number]; voorwerp: number; kleinst: number; zichtbaar: number; kantel: [number, number]; /** Vanaf versie 9: dunne randen en zachte schaduwen. */ fijn?: boolean; /** Vanaf versie 9: drie klassen voor de grootte, zie src/kaart/schaal.ts. */ schaal?: Schaal; /** Vanaf versie 10: een naam staat op zijn eigen land of hangt er met een korte lijn aan. */ naamplek?: boolean; /** Vanaf versie 10: de nieuwe tekening van de auto en de werf. */ vormen?: number};
export const kaartmaten = (formaat?: number) => (formaatVan(formaat) as {kaart?: Kaartmaat} | undefined)?.kaart;
export type Voorwerp = {bericht: string; naam: string; vorm: string; aantal: number; maat: number; van: number; tot: number; beweegt: boolean; plekken: Plek[]; /** Rijdt, vaart of staat op de grond, dus van recht boven slecht te herkennen. */ grond: boolean; schip: boolean; /** Alleen bij een aanval: zover kan een inslag van de plek liggen, als deel van de schermbreedte, en het moment. */ mis?: number; raak?: number};
const LUCHT = ['jet', 'vliegtuig', 'drone', 'vleugeldrone', 'helikopter', 'raket'];
/** Alle herkenbare voorwerpen van een film op de klok, uit `objecten` en uit een reis met een voertuig. */
export const voorwerpenOp = (a: Aflevering, t: Tijdlijn): Voorwerp[] => a.scenes.flatMap((s, i) => {
  const op = (m: string) => zoekMoment(t.scenes[i], m);
  const eind = t.scenes[i].eind;
  const uit: Voorwerp[] = [];
  for (const o of s.objecten) {
    if (o.soort !== 'eenheden' && o.soort !== 'aanval' && o.soort !== 'bouwsel') continue;
    const baan = 'vanaf' in o && o.vanaf ? [0.5, 0.75, 1].map((k) => tussen(o.vanaf as Plek, o.plaats as Plek, k)) : [o.plaats as Plek];
    const beweegt = o.soort === 'aanval' || (o.soort === 'eenheden' && o.beweging !== 'opstelling');
    uit.push({bericht: s.id, naam: `${o.soort} ${o.vorm}`, vorm: o.vorm, aantal: 'aantal' in o ? o.aantal : 1, maat: o.maat, van: op(o.bij) - o.eerder, tot: o.tot ? op(o.tot) : eind, beweegt,
      plekken: o.soort === 'eenheden' && o.beweging === 'stroom' ? baan : [o.plaats as Plek], grond: !LUCHT.includes(o.vorm), schip: o.vorm === 'schip' || o.vorm === 'tanker',
      ...(o.soort === 'aanval' && o.aantal > 1 ? {mis: (o.maat * (o.spreidingDoel ?? o.spreiding)) / 2, raak: op(o.raakBij ?? o.bij)} : {})});
  }
  for (const g of s.geo) if (g.soort === 'reis' && g.voertuig) {
    uit.push({bericht: s.id, naam: `reis ${g.voertuig}`, vorm: g.voertuig, aantal: g.trajecten.length * (g.aankomstBij ? 1 : g.aantal), maat: g.maat, van: op(g.bij) - g.eerder, tot: g.tot ? op(g.tot) : eind, beweegt: true,
      plekken: g.trajecten.flatMap((x) => (x.punten ? [x.punten[Math.floor(x.punten.length / 2)], ...(g.aankomstBij ? [x.punten.at(-1)!] : [])] : [])) as Plek[], grond: !LUCHT.includes(g.voertuig), schip: false});
    if (g.dicht?.voorwerp) uit.push({bericht: s.id, naam: `reis ${g.dicht.voorwerp}`, vorm: g.dicht.voorwerp, aantal: 1, maat: g.maat * 1.5, van: op(g.dicht.bij), tot: g.tot ? op(g.tot) : eind, beweegt: false, plekken: [g.dicht.plaats as Plek], grond: true, schip: false});
  }
  return uit;
});
/** Onder deze lijn staat de ondertitel, erboven blijft ruimte voor de strook met bron en zekerheid. */
const ONDER = 1400;
const BOVEN = 130;
const STAP = 3;
export const keurVoorwerpen = (a: Aflevering, t: Tijdlijn, vak: Vak, beelden: Beelden, ringen: Plek[][] = []): {fouten: string[]; vragen: string[]} => {
  const uit = {fouten: [] as string[], vragen: [] as string[]};
  const k = kaartmaten(a.formaat);
  if (!k) return uit;
  const rij = voorwerpenOp(a, t);
  const camera = maakCamerapad(a, t);
  for (const v of rij) {
    const naam = `${v.bericht}: ${v.naam}`;
    const px = Math.round(v.maat * 360);
    if (k.schaal) {
      const q = keurMaat(v.vorm, v.aantal, v.maat, k.schaal);
      if (q.fout) uit.fouten.push(`${naam} ${q.fout}`);
      if (q.vraag) uit.vragen.push(`${naam} ${q.vraag}`);
    } else if (v.maat < k.kleinst) uit.fouten.push(`${naam} is ${px} van 360 pixels breed op een telefoon. Dat is te klein om te herkennen, maak hem minstens ${k.voorwerp}.`);
    else if (v.maat < k.voorwerp) uit.vragen.push(`${naam} is ${px} van 360 pixels breed op een telefoon. Bekijk of je hem herkent, gewoon is minstens ${k.voorwerp}.`);
    if (v.schip) for (const p of v.plekken) if (ringen.some((r) => ligtIn(p, [r]))) uit.fouten.push(`${naam} vaart over land bij ${p.map((x) => x.toFixed(1)).join(', ')}.`);
    // Een voorwerp is zo groot als het scherm breed is. Verschijnt het terwijl de camera nog van ver komt, dan hangt het reusachtig over de bol.
    const [eerst, later] = [0.15, 2.5].map((s) => camera.stand(Math.min(v.tot, v.van + s)).breedte);
    if (eerst > later * 2.5 && eerst > 1500) uit.fouten.push(`${naam} verschijnt op ${v.van.toFixed(1)} s terwijl de camera nog onderweg is, en hangt dan reusachtig over de kaart. Kies bij "bij" een woord van na de aankomst.`);
    if (v.mis) {
      const km = v.mis * camera.stand(v.raak!).breedte;
      if (km > 100) uit.fouten.push(`${naam}: een inslag kan ${Math.round(km)} km naast de genoemde plek vallen. Zet "spreidingDoel" lager.`);
    }
    if (!v.plekken.length) continue;
    const bezet = bezetting(a, t, a.scenes.findIndex((s) => s.id === v.bericht), vak, beelden);
    let [vrij, langst, schuin] = [0, 0, 0];
    const door = new Set<string>();
    for (let f = Math.round(v.van * FPS); f < v.tot * FPS; f += STAP) {
      const stand = camera.stand(f / FPS);
      const lens = maakLens(stand);
      const los = v.plekken.some((p) => {
        const q = projecteer(lens, bol(...p));
        if (!q || q[0] < 30 || q[0] > 1050 || q[1] < BOVEN || q[1] > ONDER) { door.add('de rand van het beeld'); return false; }
        const b = bezet(f).find(({doos: d}) => q[0] > d[0] - 20 && q[0] < d[2] + 20 && q[1] > d[1] - 20 && q[1] < d[3] + 20);
        if (b) door.add(b.door);
        return !b;
      });
      vrij = los ? vrij + STAP / FPS : 0;
      if (vrij > langst) { langst = vrij; schuin = stand.kanteling; }
    }
    if (langst < Math.min(k.zichtbaar, (v.tot - v.van) * 0.7)) uit.fouten.push(`${naam} is maar ${langst.toFixed(1)} s vrij te zien door ${[...door].join(' en ')}. Kies een ander moment, een andere plek of laat het venster eerder weg.`);
    else if (v.grond && schuin < 20) uit.vragen.push(`${naam} staat ${Math.round(schuin)} graden schuin. Van recht boven is een voertuig of gebouw een streep. Zet in de camera "toon" met "kantel" ${k.kantel.join(' tot ')}.`);
  }
  // Twee verschillende bewegingen naast elkaar zijn er al één te veel voor één blik, tenzij ze samen één ding uitleggen.
  for (const s of a.scenes) {
    const eigen = rij.filter((v) => v.bericht === s.id && v.beweegt);
    for (const v of eigen) {
      const samen = new Set(eigen.filter((w) => w.van < v.tot - 0.5 && w.tot > v.van + 0.5).map((w) => w.vorm));
      if (samen.size > 2) { uit.vragen.push(`${s.id}: er bewegen ${[...samen].join(', ')} tegelijk. Laat er één eerder stoppen.`); break; }
    }
    if (!s.regieplan.some((p) => p.niveau === 3)) uit.vragen.push(`${s.id}: nergens speelt de kaart na wat er gebeurt. Loop de vragen onder Het visuele plan in docs/visual-direction.md nog eens na, of leg in de redactie uit waarom het nieuws zich er niet voor leent.`);
  }
  return uit;
};
