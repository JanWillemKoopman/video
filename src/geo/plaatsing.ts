import {alleKanten, type Doos, type Geolabel, type Kant} from './labels.ts';

/**
 * Eén plaatsing voor alle namen en getallen op de kaart, vooraf uitgerekend voor de hele film. Elk label krijgt één vaste kant van
 * zijn plek en vaste momenten waarop het te zien is. Het springt dus nooit, ook niet als de camera beweegt. Is er geen ruimte voor
 * alles, dan wijkt het minst belangrijke label. Wat overlapt, wordt nooit getoond.
 */
/** Kleinste ruimte tussen twee losse labels, in pixels van 1080 breed. Op een telefoon van 360 breed zijn dat er bijna vijf. */
export const LUCHT = 14;
/** Zoveel ruimte blijft er minstens als twee labels elkaar kort naderen. Daardoor knippert een label niet. */
const KRAP = 6;
/** Frames tussen twee metingen. */
export const STAP = 3;
/** 0 het onderwerp zelf, 1 door de aflevering genoemd, 2 vanzelf erbij gezet, 3 omgeving. */
export type Rang = 0 | 1 | 2 | 3;
const GEWICHT = [6, 3, 1.2, 0.4];
/** Zoveel frames geldt een label als net genoemd. Dan is het verlies groter als het wegvalt. */
const NET_GENOEMD = 75;
/** Wat het kost om een stip of het eind van een lijn te bedekken, en om van kant te wisselen als dezelfde naam opnieuw begint. */
const STIP = 1.4;
const WISSEL = 12;
/** Wat het per moment kost als een naam zonder lijn helemaal op een ander land ligt. Meer dan een lijn, en minder dan helemaal geen naam. */
const VREEMD = 1.1;
/** Om de zoveel momenten wordt gekeken op welk land een naam ligt. */
const METING = 5;

export type Moment = {f: number; /** Hier mag nooit een label over. */ hard: Doos[]; /** Liever niet, zoals een lijn of voorwerp. */ zacht: Doos[]; /** Waar een lijn begint en eindigt. Bedek je dat, dan is niet te zien waar hij heen gaat. */ einden?: [number, number][]};
export type Stuk = {
  id: string; naam: string; rang: Rang; van: number; tot: number; kanten: Kant[];
  /** Waar het label op moment i staat. Null als zijn plek dan niet in beeld is. */ doos: (i: number, kant: Kant, nr: number) => Doos | null;
  /** De plek op de kaart zelf, die vrij moet blijven van andere labels. */ punt?: (i: number) => [number, number] | null;
  /** Een klein land mag niet achter zijn eigen naam verdwijnen. */ klein?: boolean;
  /** Vanaf versie 10 van het format: welk deel van het label op een ander land ligt, en welk deel op zee. Zo lijkt een naam nooit bij de buren te horen. */
  grond?: (d: Doos, i: number) => {vreemd: number; zee: number; /** 1 als het label los van zijn plek staat en er dus een lijn bij moet. */ los: number};
  /** De momenten waarop dit label er hoort te zijn, ook als zijn plek dan buiten beeld of achter een beeld ligt. Geldt voor getallen. */ hoort?: (i: number) => boolean;
};
export type Geplaatst = {stuk: Stuk; kant: Kant; nr: number; beurten: [number, number][]; dozen: (Doos | null)[];
  /** Seconden dat het label er had moeten staan, dat het er staat, en waardoor de rest wegvalt. */ kon: number; staat: number; door: string[]; /** Hangt met een lijn aan zijn plek. */ lijn?: boolean; /** Deel van het label dat gemiddeld op een ander land ligt, alleen bij landnamen vanaf versie 10 van het format. */ vreemd?: number};

export const raakt = (a: Doos, b: Doos, lucht = LUCHT) => a[0] - lucht < b[2] && b[0] - lucht < a[2] && a[1] - lucht < b[3] && b[1] - lucht < a[3];
const deel = (a: Doos, b: Doos) => (Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))) / Math.max(1, (a[2] - a[0]) * (a[3] - a[1]));

/** Ligt een label over een stip op de kaart? */
const opStip = (d: Doos, [x, y]: [number, number]) => raakt(d, [x - 12, y - 12, x + 12, y + 12], 4);
/** Loopt de lijn van een label naar zijn plek door een ander label heen? */
const door = ({d: [dx, dy], lijn}: Kant, d: Doos, ander: Doos): boolean => {
  if (!lijn) return false;
  const [x, y] = [(d[0] + d[2]) / 2, (d[1] + d[3]) / 2];
  return Array.from({length: 13}, (_, i) => i / 12).some((t) => { const [p, q] = [x - dx * t, y - dy * t]; return p > ander[0] - 8 && p < ander[2] + 8 && q > ander[1] - 8 && q < ander[3] + 8; });
};

/** Stukken waarin een label te zien is. Een kort moment waarin het krap wordt maar niets raakt, is geen reden om te knipperen. */
const maakBeurten = (vrij: boolean[], krap: boolean[], van: number, tot: number, min: number): [number, number][] => {
  const uit: [number, number][] = [];
  let begin = -1;
  for (let i = 0; i <= vrij.length; i++) {
    if (vrij[i]) { if (begin < 0) begin = i; continue; }
    if (begin < 0) continue;
    let j = i;
    while (j < vrij.length && !vrij[j] && krap[j] && j - i < 6) j++;
    if (vrij[j]) { i = j; continue; }
    if (i - begin >= min) uit.push([Math.max(van, begin * STAP), Math.min(tot, i * STAP)]);
    begin = -1;
  }
  return uit;
};

export const plaats = (stukken: Stuk[], momenten: Moment[]): Geplaatst[] => {
  const n = momenten.length;
  const rij = stukken.map((s, nr) => {
    const [a, b] = [Math.max(0, Math.ceil(s.van / STAP)), Math.min(n, Math.ceil(s.tot / STAP))];
    const al = new Map<number, (Doos | null)[]>();
    const dozen = (k: number) => {
      if (!al.has(k)) al.set(k, Array.from({length: Math.max(0, b - a)}, (_, i) => s.doos(a + i, s.kanten[k], k)));
      return al.get(k)!;
    };
    const punten = Array.from({length: Math.max(0, b - a)}, (_, i) => s.punt?.(a + i) ?? null);
    const weegt = (i: number) => GEWICHT[s.rang] * (momenten[i].f < s.van + NET_GENOEMD ? 1.6 : 1);
    return {s, nr, a, b, dozen, punten, weegt, eigen: new Map<number, number>(), kies: -1};
  }).filter((r) => r.b > r.a);
  type R = (typeof rij)[number];
  /** Wat een kant kost zonder naar de andere labels te kijken. */
  const eigen = (r: R, k: number) => {
    if (r.eigen.has(k)) return r.eigen.get(k)!;
    // De voorkeur voor een kant vlak bij de plek is klein. Een lijn ernaartoe kost meer, want dat is een extra ding om te zien.
    let som = (r.b - r.a) * (k * (r.s.grond ? 0.004 : 0.02) + (r.s.kanten[k].lijn ? 0.35 : 0));
    if (r.s.grond) {
      const {d: [dx, dy], lijn} = r.s.kanten[k];
      // Meten op een paar momenten is genoeg, want de camera beweegt rustig. Aan een lijn mag een naam op de buren liggen, maar liever niet.
      const rij = r.dozen(k).flatMap((d, j) => (d && j % METING === 0 ? [r.s.grond!(d, r.a + j)] : []));
      som += METING * rij.reduce((n, g) => n + g.vreemd * (lijn ? 0.2 : VREEMD) + (lijn ? 0 : g.zee * 0.25 + g.los * 0.3), 0);
      // Hoe langer de lijn, hoe langer de kijker zoekt.
      som += (r.b - r.a) * (Math.hypot(dx, dy) / 1000);
    }
    r.dozen(k).forEach((d, j) => {
      const m = momenten[r.a + j];
      if (!d || m.hard.some((h) => raakt(d, h, KRAP))) { som += r.weegt(r.a + j); return; }
      if (r.s.klein && Math.abs(r.s.kanten[k].d[0]) < d[2] - d[0] && Math.abs(r.s.kanten[k].d[1]) < 60) som += 0.7;
      // Een naam die over een voorwerp ligt, verbergt precies waar de stem het over heeft. Vanaf versie 10 weegt dat zwaarder.
      for (const z of m.zacht) som += (r.s.grond ? 2 : 0.6) * deel(d, z);
      const p = r.punten[j];
      for (const e of m.einden ?? []) if (!(p && Math.hypot(p[0] - e[0], p[1] - e[1]) < 20) && opStip(d, e)) som += STIP;
    });
    r.eigen.set(k, som);
    return som;
  };
  const samen = (r: R, k: number, o: R) => {
    const [mijn, zijn] = [r.dozen(k), o.dozen(o.kies)];
    let som = 0;
    for (let i = Math.max(r.a, o.a); i < Math.min(r.b, o.b); i++) {
      const [d, e, p, q] = [mijn[i - r.a], zijn[i - o.a], r.punten[i - r.a], o.punten[i - o.a]];
      if (d && e && raakt(d, e)) som += Math.min(r.weegt(i), o.weegt(i)) * (1 + deel(d, e));
      // Een lijn die achter een ander label verdwijnt, wijst naar het verkeerde.
      if (d && e && (door(r.s.kanten[k], d, e) || door(o.s.kanten[o.kies], e, d))) som += 2;
      // Ook de stip van een andere plaats moet te zien blijven.
      if (d && q && opStip(d, q)) som += STIP;
      if (e && p && opStip(e, p)) som += STIP;
    }
    return som;
  };
  /** Dezelfde naam die meteen opnieuw begint, bijvoorbeeld met een ander bijschrift. Die hoort aan dezelfde kant te blijven. */
  const vervolg = (r: R, o: R) => r.s.naam === o.s.naam && Math.min(Math.abs(r.s.van - o.s.tot), Math.abs(o.s.van - r.s.tot)) <= 15;
  const zelfdeKant = (p: Kant, q: Kant) => Math.sign(p.d[0]) === Math.sign(q.d[0]) && Math.sign(p.d[1]) === Math.sign(q.d[1]) && !p.lijn === !q.lijn;
  const volgorde = [...rij].sort((x, y) => x.s.rang - y.s.rang || x.s.van - y.s.van || x.nr - y.nr);
  // Eerst om de beurt, daarna mag iedereen nog een paar keer verhuizen als het geheel er beter van wordt.
  for (let ronde = 0; ronde < 5; ronde++) {
    let anders = false;
    for (const r of volgorde) {
      const buren = rij.filter((o) => o !== r && o.kies >= 0 && ((o.a < r.b && o.b > r.a) || vervolg(r, o)));
      let beste = {k: 0, som: Infinity};
      r.s.kanten.forEach((_, k) => {
        let som = eigen(r, k);
        for (const o of buren) if (som < beste.som) som += samen(r, k, o) + (vervolg(r, o) && !zelfdeKant(r.s.kanten[k], o.s.kanten[o.kies]) ? WISSEL : 0);
        if (som < beste.som - 1e-9) beste = {k, som};
      });
      if (beste.k !== r.kies) { r.kies = beste.k; anders = true; }
    }
    if (!anders) break;
  }
  // Wie blijft staan als twee labels elkaar toch raken? Het belangrijkste, en daarna wat het laatst is genoemd.
  const klaar: Geplaatst[] = [];
  for (const r of [...rij].sort((x, y) => x.s.rang - y.s.rang || y.s.van - x.s.van || x.nr - y.nr)) {
    const dozen = r.dozen(r.kies);
    const oorzaak = new Map<string, number>();
    const zicht = (lucht: number, tel = false) => Array.from({length: n}, (_, i) => {
      if (i < r.a || i >= r.b) return false;
      const d = dozen[i - r.a];
      if (!d) return false;
      const wie = momenten[i].hard.some((h) => raakt(d, h, Math.min(lucht, KRAP) - (tel ? 0 : 6))) ? 'een beeld, kop of strook' : klaar.find((k) => k.dozen[i] && raakt(d, k.dozen[i]!, lucht))?.stuk.naam;
      if (tel && wie) oorzaak.set(wie, (oorzaak.get(wie) ?? 0) + 1);
      return !wie;
    });
    const [vrij, krap] = [zicht(LUCHT, true), zicht(KRAP)];
    const beurten = maakBeurten(vrij, krap, r.s.van, r.s.tot, r.s.rang < 2 ? 5 : 13);
    const eind = Array.from({length: n}, (_, i) => (i >= r.a && i < r.b && beurten.some(([a, b]) => i * STAP >= a && i * STAP < b) ? dozen[i - r.a] : null));
    klaar.push({stuk: r.s, kant: r.s.kanten[r.kies], nr: r.kies, beurten, dozen: eind, kon: (dozen.filter((d, j) => d || r.s.hoort?.(r.a + j)).length * STAP) / 30, staat: (eind.filter(Boolean).length * STAP) / 30, door: [...oorzaak].sort((x, y) => y[1] - x[1]).map(([w]) => w)});
  }
  return klaar;
};

/** Getallen horen bij een geo-effect. Hun eigen plek is de eerste keus, daarna dezelfde kanten als een plaatsnaam. */
export const getalkanten = (l: Geolabel): Kant[] => [{d: [0, 0]}, ...(l.vorm === 'kaart' ? alleKanten('getal', l.doos[2] - l.doos[0], l.doos[3] - l.doos[1]) : [])];
/** Zet een getal op zijn gekozen kant. Nummer 0 is de plek die het effect zelf bedoelde. */
export const zetGetal = (l: Geolabel, kant: Kant, nr: number): Geolabel => {
  if (!nr) return l;
  const [b, h] = [l.doos[2] - l.doos[0], l.doos[3] - l.doos[1]];
  const [x, y] = [Math.min(1080 - 30 - b / 2, Math.max(30 + b / 2, l.punt[0] + kant.d[0])), l.punt[1] + kant.d[1]];
  const doos: Doos = [x - b / 2, y - h / 2, x + b / 2, y + h / 2];
  return {...l, x, y, doos, lijn: kant.lijn ? [...l.punt, ...rand(l.punt, doos)] : undefined};
};
/** Het dichtstbijzijnde punt van een label, waar een lijn naar zijn plek uitkomt. */
export const rand = ([x, y]: [number, number], d: Doos): [number, number] => [Math.min(d[2] - 10, Math.max(d[0] + 10, x)), Math.min(d[3], Math.max(d[1], y))];
/** Alle getallen van de film met hun kant en momenten, op naam. */
export type Geoplan = Map<string, {kant: Kant; nr: number; beurten: [number, number][]}>;
/** Hoe sterk een label op dit frame te zien is. Het komt en gaat in zes frames. */
export const beurtsterkte = (beurten: [number, number][], f: number): number => {
  const b = beurten.find(([van, tot]) => f >= van && f < tot);
  return b ? Math.min(1, (f - b[0] + 1) / 6, (b[1] - f) / 6) : 0;
};
export const gezetteLabels = (rij: Geolabel[], plan: Geoplan, f: number): Geolabel[] => rij.flatMap((l) => {
  const p = plan.get(l.id);
  const sterk = p ? beurtsterkte(p.beurten, f) : 0;
  return sterk > 0 ? [{...zetGetal(l, p!.kant, p!.nr), dekking: l.dekking * sterk}] : [];
});
