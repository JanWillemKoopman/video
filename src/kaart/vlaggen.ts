import codes from '../../public/vlag/landen.json' with {type: 'json'};

/** Vlaggen als eenvoudige tekening, met de landnamen uit public/kaart/wereld.json. Voeg een land hier toe zodra het nodig is. */
type Doek = CanvasRenderingContext2D;
type Vlag = (x: Doek, w: number, h: number) => void;

const banen = (kleuren: string[], delen = kleuren.map(() => 1), staand = false): Vlag => (x, w, h) => {
  const som = delen.reduce((a, b) => a + b, 0);
  let van = 0;
  kleuren.forEach((k, i) => {
    const deel = delen[i] / som;
    x.fillStyle = k;
    // Eén pixel overlap, zodat er geen naad tussen twee banen zit.
    if (staand) x.fillRect(van * w, 0, deel * w + 1, h);
    else x.fillRect(0, van * h, w, deel * h + 1);
    van += deel;
  });
};
const staand = (...k: string[]) => banen(k, undefined, true);
const liggend = (...k: string[]) => banen(k);
/** Scandinavisch kruis. De maten zijn delen van de hoogte. */
const kruis = (grond: string, lagen: [string, number][], midden = 0.375): Vlag => (x, w, h) => {
  x.fillStyle = grond;
  x.fillRect(0, 0, w, h);
  for (const [k, dik] of lagen) {
    x.fillStyle = k;
    x.fillRect(midden * w - (dik * h) / 2, 0, dik * h, h);
    x.fillRect(0, h / 2 - (dik * h) / 2, w, dik * h);
  }
};

const VLAGGEN: Record<string, Vlag> = {
  Oekraïne: liggend('#0057B7', '#FFD700'),
  Rusland: liggend('#FFFFFF', '#0039A6', '#D52B1E'),
  Nederland: liggend('#AE1C28', '#FFFFFF', '#21468B'),
  Duitsland: liggend('#000000', '#DD0000', '#FFCE00'),
  Luxemburg: liggend('#ED2939', '#FFFFFF', '#00A1DE'),
  Oostenrijk: liggend('#C8102E', '#FFFFFF', '#C8102E'),
  Hongarije: liggend('#CE2939', '#FFFFFF', '#477050'),
  Bulgarije: liggend('#FFFFFF', '#00966E', '#D62612'),
  Polen: liggend('#FFFFFF', '#DC143C'),
  Estland: liggend('#0072CE', '#000000', '#FFFFFF'),
  Litouwen: liggend('#FDB913', '#006A44', '#C1272D'),
  Letland: banen(['#9E3039', '#FFFFFF', '#9E3039'], [2, 1, 2]),
  Armenië: liggend('#D90012', '#0033A0', '#F2A800'),
  Jemen: liggend('#CE1126', '#FFFFFF', '#000000'),
  Indonesië: liggend('#CE1126', '#FFFFFF'),
  België: staand('#000000', '#FAE042', '#ED2939'),
  Frankrijk: staand('#0055A4', '#FFFFFF', '#EF4135'),
  Italië: staand('#009246', '#FFFFFF', '#CE2B37'),
  Ierland: staand('#169B62', '#FFFFFF', '#FF883E'),
  Roemenië: staand('#002B7F', '#FCD116', '#CE1126'),
  Nigeria: staand('#008751', '#FFFFFF', '#008751'),
  Denemarken: kruis('#C8102E', [['#FFFFFF', 1 / 7]]),
  Zweden: kruis('#006AA7', [['#FECC02', 0.2]]),
  Finland: kruis('#FFFFFF', [['#002F6C', 3 / 11]]),
  Noorwegen: kruis('#BA0C2F', [['#FFFFFF', 0.25], ['#00205B', 0.125]]),
  Japan: (x, w, h) => {
    x.fillStyle = '#FFFFFF';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#BC002D';
    x.beginPath();
    x.arc(w / 2, h / 2, h * 0.3, 0, 7);
    x.fill();
  },
};
/** Alle andere landen komen uit public/vlag/ (flag-icons, MIT). Die plaatjes moeten vooraf geladen zijn. */
const bestand = codes as Record<string, string>;
const plaatjes = new Map<string, HTMLImageElement>();
export const metVlag = [...new Set([...Object.keys(VLAGGEN), ...Object.keys(bestand)])];
export const laadVlaggen = async (landen: string[], adres: (pad: string) => string) => {
  await Promise.all([...new Set(landen)].filter((l) => !VLAGGEN[l] && !plaatjes.has(l)).map(async (land) => {
    const beeld = new Image(1280, 960);
    beeld.src = adres(`vlag/${bestand[land]}.svg`);
    await beeld.decode();
    plaatjes.set(land, beeld);
  }));
};
export const tekenVlag = (land: string, x: Doek, w: number, h: number) => {
  if (VLAGGEN[land]) return VLAGGEN[land](x, w, h);
  const beeld = plaatjes.get(land);
  if (!beeld) throw new Error(`De vlag van "${land}" is niet geladen.`);
  x.drawImage(beeld, 0, 0, w, h);
};

type Punt = [number, number];
/** Het langste stuk grens dat twee landen delen. Beide contouren komen uit hetzelfde bestand. */
export const gedeeldeGrens = (a: number[][][], b: number[][][]): Punt[] => {
  const s = (p: number[]) => `${p[0]},${p[1]}`;
  const ander = new Set(b.flat().map(s));
  let best: Punt[] = [];
  for (const ring of a) {
    const raak = ring.map((p) => ander.has(s(p)));
    const n = ring.length;
    // Begin op een punt dat niet gedeeld is, zodat een stuk over het beginpunt van de ring heel blijft.
    const start = raak.indexOf(false);
    if (start < 0) continue;
    let nu: Punt[] = [];
    let gat = 0;
    for (let i = 1; i <= n; i++) {
      const j = (start + i) % n;
      // Eén afgerond punt dat net verschilt, breekt de grens niet.
      if (raak[j]) gat = 0;
      else if (++gat > 2) nu = [];
      if (raak[j]) nu.push(ring[j] as Punt);
      if (nu.length > best.length) best = [...nu];
    }
  }
  return best;
};

/** Van 1 (vlag zichtbaar) naar 0 (weg) als de camera inzoomt. De maten zijn kilometers. Een klein land mag van dichterbij dan een groot land. */
export const vlagZicht = (landbreedte: number, beeldbreedte: number) => {
  const grens = Math.min(700, 0.7 * landbreedte);
  return Math.min(1, Math.max(0, (beeldbreedte / grens - 0.7) / 0.3));
};
