# Gebruik

Alles hieronder werkt zoals het er staat. De twee voorbeelden zijn de composities `voorbeeld-kaart` en `voorbeeld-3d` uit `src/library/demos/voorbeeld.tsx`.

## Op de kaart

```tsx
import {Kaartlaag, kaartmodel, maakRoute, maatVan, opRoute} from '../library/kaart.ts';

const ROUTE: [number, number][] = [[1.9, 52.1], [3.0, 52.0], [3.9, 51.99]];
// `lens` is dezelfde lens als die van de kaart eronder, `breedte` het aantal kilometers in beeld.
const schip = opRoute(maakRoute(ROUTE), voortgang, maatVan(kaartmodel('container-ship'), 'middel') * breedte);

<Kaartlaag lens={lens} objecten={[
  {id: 'container-ship', plaats: schip.plaats, koers: schip.koers, spoor: schip.spoor, klasse: 'middel'},
]} />
```

| Eigenschap | Betekenis |
| --- | --- |
| `id`, `plaats` | Verplicht. `plaats` is lengtegraad, breedtegraad |
| `koers` | Kompaskoers, 0 is noord en 90 is oost. Bij de kraan wijst de arm in deze richting, dus naar het water |
| `klasse` | `klein`, `middel` (standaard) of `groot`. De maten komen uit `config/format.json` |
| `variant` | `neutraal`, `licht`, `donker`, `warm` of `groen`. Alleen de hoofdkleur verandert |
| `hoogte`, `helling` | Voor het vliegtuig. `opRoute` geeft de helling in een bocht |
| `spoor` | Kielzog van een schip, uit `opRoute` |
| `nadruk` | `{deel: 'boortoren', u: 1}` kleurt één onderdeel rood en dempt de rest |
| `zicht` | Van 0 tot 1, om een voorwerp te laten komen of gaan |
| `opties` | Containerschip `vulling` 0 tot 1. Kraan `slag` en `hijs` 0 tot 1, `last` en `kade` |

- Een voorwerp houdt op het scherm dezelfde maat, ook als de camera inzoomt. Het is een teken en geen schaalmodel.
- Achter de rand van de wereldbol lost het vanzelf op.
- Kantel de kaart 25 tot 45 graden. Recht van boven valt de hoogte weg.
- `opRoute` bewaakt niet of een route over water gaat. Gebruik voor nieuws een zeeroute uit `scripts/geodata.py`.
- Binnen een aflevering werkt dit nog niet via het afleveringsbestand. Die koppeling staat klaar als voorstel in `docs/library/integration.md`.

## In 3D

```tsx
import {Voorwerp3d} from '../library/drie.ts';

<Voorwerp3d id="oil-tanker" kijk={{draai: 30, op: 20}} toestand={{lading: 1}} nadruk={{deel: 'laadpunt', u: 1}} vaart={1} />
```

`Voorwerp3d` zet het voorwerp in de lichte studio van B3, met licht, schaduw en zee of vloer. `kijk` draait de camera in graden om het voorwerp, met 0 recht van voren. Zonder `kader` past het hele voorwerp in beeld. Met `naar` en `kader` in meters maak je een close-up.

`grond` is `zee`, `vloer`, `geen` of `zeeblok`. Het laatste is een uitgesneden blok zee met bodem, met `diepte` in meters. Geef het boorplatform dan `opties={{onderwater: 75}}`, zodat de poten tot de bodem lopen.

| Id | `opties` | `toestand` | Onderdelen voor `nadruk` en `verberg` |
| --- | --- | --- | --- |
| `oil-tanker` | `variant` | `lading`, `deining` | romp, dek, leidingen, laadpunt, loopbrug, tanks, kranen, voorschip, opbouw, schoorsteen, reddingsboten |
| `container-ship` | `variant`, `vulling`, `lagen`, `zaad`, `vrij` | `geladen`, `diepgang`, `deining` | romp, dek, sjorbruggen, brug, reddingsboten, schoorsteen, voorschip, lading-achter, lading-midden, lading-voor |
| `container` | `kleur` | geen | romp, hoekstukken, deuren |
| `passenger-aircraft` | `variant` | `onderstel`, `helling`, `stijging` | romp, ramen, cockpit, deuren, vleugels, motoren, staart, onderstel |
| `offshore-platform` | `variant`, `onderwater` | `kraan`, `boor` | onderstel, boorbuizen, leidingen, dekken, installaties, boortoren, woonblok, helidek, kranen, fakkelarm, reddingsboten |
| `harbour-crane` | `variant` | `kar`, `hijs`, `giek`, `klem`, `slinger` | onderstel, draagconstructie, ligger, mast, machinehuis, trappen, arm, kraanwagen, grijper, kabels, rails |

### In een eigen scène

```ts
import {maakModel} from '../library/drie.ts';

const schip = maakModel('container-ship', {vulling: 0.9});
scene.add(schip.groep);
schip.zet({geladen: 0.5});
schip.nadruk({deel: 'lading-midden', u: 1});
schip.verberg(['reddingsboten']);
```

Een model staat op ware grootte in meters. x is vooruit, y omhoog en z naar rechts. Nul is de waterlijn, de kade of de grond. Roep in elk frame `zet` aan met de hele toestand. Wat je weglaat krijgt de beginwaarde, zodat een frame nooit afhangt van het vorige.

## Animaties

| Beweging | Hoe |
| --- | --- |
| Varen of vliegen over een route | `opRoute(maakRoute(punten), voortgang, lengte)` geeft plek, koers, helling en kielzog |
| Container overslaan | `overslag(t, {van, naar})` geeft de stand van de kraan en de plek van de container. De hele beweging duurt `OVERSLAG_DUUR`, 14 seconden. Zet `veilig` boven de hoogste stapel |
| Schip laden of lossen | `toestand={{geladen: u}}` |
| Onderdeel uitlichten | `nadruk={{deel, u}}` |
| Verschijnen in 3D | `verschijn(model, u)` |
| Verschijnen op de kaart | `zicht: u` |
| Landingsgestel | `toestand={{onderstel: u}}` |

Alle bewegingen zijn rekenwerk met het framenummer als enige bron. Er is geen klok, geen toeval en geen natuurkundige simulatie.

## Een demonstratie renderen

```bash
export REMOTION_BROWSER=$(ls /opt/pw-browsers/*/*/chrome-headless-shell | tail -1)
node scripts/bibliotheekfilm.ts --lijst
node scripts/bibliotheekfilm.ts voorbeeld-kaart --beelden 1,3 --schaal 0.5
node scripts/bibliotheekfilm.ts haven
```

De uitvoer komt in `uitvoer/bibliotheek/` en gaat niet mee in git.

Een nieuwe demonstratie is een component in `src/library/demos/` met een regel `<Composition ... />` in `src/library/demos/index.tsx`. Kopieer `voorbeeld.tsx` als begin.

## Testen

```bash
node --test tests/bibliotheek.test.ts
npx tsc --noEmit
```

## Een voorwerp toevoegen

1. Zoek eerst of het er al is, ook onder `b3-` en bij de oudere voorwerpen.
2. Teken de kaartuitvoering in `src/library/objects/<categorie>/<id>.map.ts` met `doos3`, `blok3`, `balk3`, `buis3` en `huid` uit `src/library/geography/lichaam.ts`. Het voorwerp is ongeveer één eenheid lang. Geef details die pas bij een grote maat zichtbaar mogen worden `vanaf`.
3. Bouw de 3D-uitvoering in `<id>.ts` met `samenstel()`, in meters, met benoemde onderdelen. Alles wat beweegt gaat door `zet`.
4. Schrijf het in bij `src/library/geography/modellen.ts` en bij `MAKERS` in `src/library/drie.ts`, met de thuisgrond in `src/library/shared/Voorwerp3d.tsx`.
5. Zet het in `src/library/catalog/objecten.ts` met `status: 'review'` en `approved: false`, met Nederlandse en Engelse zoekwoorden.
6. Voeg het toe aan `src/library/demos/objecten.ts` en bekijk het op 360 bij 640.
7. Draai de tests. Die meten maat, geldige vlakken en determinisme ook voor het nieuwe voorwerp.

Eén uitvoering mag ook. Vermeld in de catalogus alleen het niveau dat bestaat.

## Een voorwerp verbeteren

Zolang het `review` is, mag je het aanpassen. Is het goedgekeurd en al in een film gebruikt, verander dan de tekening niet stilzwijgend. Maak een nieuwe uitvoering naast de oude en laat de versie van het format kiezen, zoals `kaart.vormen` in `config/format.json` nu al doet voor de auto en de werf.
