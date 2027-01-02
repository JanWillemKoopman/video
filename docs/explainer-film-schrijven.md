# Een film schrijven

De handleiding bij de bestanden van een film: ankers, clips, geluid en een eigen 3D-scène. Je hebt de code van een eerdere film hier niet voor nodig. Wat een film moet doen, staat in `docs/explainer-regie.md`. Welke vormen er al zijn, staat in `docs/explainer-technieken.md`.

## Van niets naar een eerste beeld

1. `node scripts/explainer.ts <naam> ...` zet vijf bestanden neer. Ze renderen nog niet.
2. Vul `antwoord` in `film-<naam>.json`. Zonder antwoord stopt de keuring, want het antwoord hoort er eerder te zijn dan het script.
3. `node scripts/film.ts <naam> --meting` maakt stem, tijden en geluid en zet de film in het register. Nu slaagt ook `npx tsc --noEmit`.
4. `node scripts/atelier.ts explainer-<naam> --beelden 0,2 --schaal .5`.

De eerste keer haalt de stem haar model van internet, ongeveer 650 MB in `.cache/`. Dat gebeurt één keer.

Een proef om de techniek te testen krijgt `"proef": true` in het filmbestand. Die kan nooit gepubliceerd worden.

## Stem en volgorde

`stem-<naam>.json` bevat de zinnen die de verteller zegt. `verloop` in het filmbestand zet ze op volgorde en geeft elke zin een naam.

```json
"verloop": [
  {"zin": 0, "id": "vraag", "na": 0.12},
  {"zin": 1, "id": "warmte", "na": 0.3},
  {"citaat": "directeur", "na": 0.15},
  {"zin": 2, "id": "slot", "na": 1}
]
```

`na` is de stilte ervoor. Ongeveer 0,15 tussen zinnen die bij elkaar horen, 0,3 bij een nieuwe gedachte en 0,6 bij een nieuw hoofdstuk. Spreekt de stem een naam verkeerd uit, zet die dan in `uitspraak`, ook de bezitsvorm apart: `"Maduro's"` is een ander woord dan `"Maduro"`.

## Ankers

Elk moment hangt aan een woord. Een anker mag overal staan waar een tijd hoort: in `momenten`, `beelden`, `effecten`, `hoofdstukken`, `onthullingen`, `rust`, `nadruk` en `einde`.

| Anker | Betekent |
| --- | --- |
| `"warmte"` | Het begin van de zin of het citaat met die naam |
| `"warmte$"` | Het einde ervan |
| `"warmte:split"` | Het begin van het woord "split" in die zin |
| `"warmte:the#2"` | De tweede keer dat "the" in die zin klinkt |
| `"@vat"` | Een ander moment uit `momenten` |
| `"warmte:split-0.2"` | Alles hierboven, verschoven in seconden |
| `0` | Een vaste seconde, alleen voor het begin |

Laat iets verschijnen op zijn woord of hooguit 0,1 seconde eerder. Een camera vertrekt 0,3 tot 0,6 seconde eerder, zodat hij op het woord aankomt.

```json
"momenten": {"vat": "warmte-0.3", "splijt": "warmte:split-0.1", "bol": "slot-0.75", "merk": "slot-0.35", "volgknop": "slot+1.1", "gevolgd": "slot+2"}
```

In het plan en de scène lees je ze als `T.vat` en `T.splijt`. Typ daar nooit zelf een tijd.

## Een clip

```json
{"id": "v-toren", "bestand": "toren.mp4", "van": 1.8, "op": "vraag-0.1", "tot": "@vat", "x": 0.55, "y": 0.4, "zoom": [1.1, 1.14], "db": -6, "bron": "Video: Euronews",
 "herkomst": {"url": "https://...", "maker": "...", "tijdcode": "0:12,4 tot 0:15,0", "opname": "4 januari 2026", "plaats": "...", "toont": "...", "functie": "...", "zekerheid": "...", "geluid": "...", "toestemming": "nog te vragen"}}
```

- Het bestand staat in `public/beeld/atelier/prive/bron/`, buiten git. `van` is de seconde in dat bestand.
- `x` en `y` leggen het midden van de uitsnede, van 0 tot 1. `zoom` loopt van begin naar eind. Zoom zo ver in dat balken en logo's van de zender buiten beeld vallen, en bekijk altijd het eerste en het laatste beeld.
- `db` laat het eigen geluid horen. Zonder `db` is de clip stil.
- Elk veld van `herkomst` is verplicht. Weet je iets niet, schrijf dan dat je het niet weet.
- Clips sluiten op elkaar aan door dezelfde tijd als `tot` en `op` te gebruiken. Ze mogen niet overlappen.

Een uitspraak staat in `citaten`, met de begintijd van elk woord binnen het fragment. De clip krijgt `bijCitaat`, dan lopen mond en geluid gelijk.

```json
"directeur": {"tekst": "We can stop it in seconds.", "duur": 1.6, "woorden": [0, 0.2, 0.4, 0.7, 0.8, 0.95], "clip": "directeur.mp4", "van": 12.3, "wie": "Naam, 4 januari 2026"}
```

Spreekt iemand een andere taal, zet dan de vertaling in `tekst` met `"vertaald": true`.

## Geluid

```json
"effecten": [{"soort": "veeg", "op": "@vat-0.5", "db": -12}, {"soort": "water", "op": "@vat", "tot": "@bol", "db": -16}]
```

| Soort | Klinkt als | Goed bij | Gewone `db` |
| --- | --- | --- | --- |
| `veeg`, `val`, `duik`, `ruimte` | Lucht | Een snelle camera, een afdaling, onder de grond, een draaiende bol | -9 tot -14 |
| `tik`, `cijfer`, `stoot` | Kort en zacht | Een naam, een kerncijfer, iets dat landt | -8 tot -12 |
| `stijg`, `daal`, `reeks` | Een lijn omhoog, omlaag, tikjes | Opbouw, verlies, tellen | -10 tot -14 |
| `papier`, `stift`, `vaten`, `water`, `pomp`, `veld`, `vloei` | Het ding zelf | Alleen als dat ding getekend in beeld is | -10 tot -18 |

Zonder `tot` heeft elk effect een eigen lengte. Alleen onder getekend beeld, nooit onder nieuwsbeeld. ORBIT staat al goed in `orbit` en `orbitUit`.

## Een eigen 3D-scène

Een scène bestaat uit een regie in `<naam>-plan.ts` en een plek in `<naam>.tsx`. Kijk eerst of een bestaande ruimte past: `studio` voor voorwerpen en cijfers, `aarde` voor een plek. Een `Onderdeel` is een functie die voorwerpen neerzet en teruggeeft wat er op tijd `t` beweegt, in seconden.

```ts
import * as THREE from 'three';
import {B3, stof} from '../b3/licht.ts';
import type {Onderdeel} from '../b3/onderdelen.ts';
import type {StudioRegie} from '../b3/studio.ts';
import {doos, loop, rol} from '../gereedschap.ts';

export const STAAF: [number, number, number] = [0, 2.2, 0];
const vat: Onderdeel = (scene) => {
  const grijs = new THREE.Color(B3.blauw2), rood = new THREE.Color(B3.rood); const gloei = stof(B3.blauw2, 'lak');
  scene.add(doos(4, 0.3, 3, stof(B3.blauw3, 'lak'), [0, 0.15, 0]), rol(0.3, 3.6, gloei, [0, 2.2, 0]));
  return (t) => { gloei.color.copy(grijs).lerp(rood, loop(t, T.splijt, T.splijt + 0.4)); };
};
export const WERKING: StudioRegie = {extra: [vat], camera: [
  {t: T.vat, van: [-4, 5, 15], naar: [0, 2.4, 0], hoek: 32},
  {t: T.splijt, van: [-2, 4, 12], naar: [0, 2.4, 0], hoek: 32},
  {t: T.bol, van: [-1.4, 4, 11.6], naar: [0, 2.4, 0], hoek: 32, lijn: true}]};
```

```tsx
// useT, Plaats: '../tekst.tsx'. opScherm, opTijd: '../camera.ts'.
const t = useT(); const staaf = opScherm(opTijd(WERKING.camera, t), STAAF);
<Scene bouw={B.werking} van={T.vat} tot={T.bol} />
<Wijs naam="Heat" sub="from splitting atoms" x={staaf.x} y={staaf.y} dx={120} dy={-200} op={T.splijt} tot={T.bol} maat={50} rood />
```

`B` staat buiten de component: `const B = {werking: studio(WERKING)}`. Een ruimte bouwen kost seconden, dus nooit in de component zelf.

- **Camera.** `van` is waar hij staat, `naar` waar hij naar kijkt, `hoek` is 32. Een voorwerp van vier eenheden hoog vult met een afstand van 15 ruim een derde van het beeld. Tussen twee standen vertrekt en landt hij zacht. `lijn: true` beweegt gelijkmatig, voor een lichte drift na aankomst.
- **Ruimte.** Het beeld is hoog en smal. Stapel dingen liever boven elkaar of achter elkaar dan naast elkaar. Houd de bovenste 560 beeldpunten vrij voor een kop van twee regels en 720 bij drie, en blijf boven 1400, want daaronder staat de ondertitel.
- **Glas.** Rood achter glas of water wordt roze. Zet het voorwerp dat telt ervoor, of laat de wand verdwijnen.
- **Bewegen.** Alles komt uit `t`. Gebruik `loop(t, begin, eind)` voor van 0 naar 1. Geen toeval en geen klok.
- **Waar het hoort.** Een voorwerp dat alleen bij dit onderwerp past, zoals een reactorvat, staat in het plan van de film. Kan een ander onderwerp het ook gebruiken, zet het dan in `src/atelier/b3/` zonder het onderwerp te noemen, met een regel in de index.

Onder een getekende scène hoort `Noot` met "Schematic, not to scale" of wat er eerlijk bij past. `Plaats` is het rode label linksboven, `Cijfer` een kerncijfer, `Vraagkop` een grote kop.

## Opleveren

```bash
python3 scripts/filmoplevering.py <naam> uitvoer/atelier/<map>/explainer-<naam>.mp4
```

Dat maakt de versie voor de telefoon, de preview, het kijkblad, het script, het storyboard met tijdcodes, de bronnen en de verslagen van beeld en geluid, en meet de film na. `--tekst` geeft alleen de gesproken tekst, voor de toets Alleen luisteren.

**Publiceren.** `node scripts/atelier.ts explainer-<naam> --publicatie` weigert zolang een clip niet op `vrijgegeven` staat, een bewering geen bron heeft, de toetsen of het oordeel ontbreken of het een proef is. Slaagt alles, dan rendert het zonder het merk CONCEPT. De keuring ziet of er een bron staat, niet of die klopt.
