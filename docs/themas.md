# Ontwerpstijlen

Dezelfde aflevering kan in meer dan één stijl. Tekst, stem, timing, camera, geluid, beeld en handelingen op de kaart zijn altijd gelijk. Een thema bepaalt alleen hoe het eruitziet.

| Thema | Uiterlijk |
| --- | --- |
| `default` | Satellietbeeld, donkere ruimte, oranje accenten en grote filmtitels |
| `NOS` | Lichte vectorkaart met duidelijke grenzen, zwarte koppen op wit en rood als enige accent |

`NOS` is een interne werknaam. De stijl is geïnspireerd op publieke voorbeelden en gebruikt geen logo, watermerk, lettertype of geluid van de NOS. Zet ook nooit iets in beeld waardoor het lijkt of de NOS de film maakte. De kleuren zijn een eigen keuze en geen officiële huisstijlwaarden.

## Kiezen en renderen

Vraag de gebruiker bij elke nieuwe aflevering welke stijl het wordt en zet de keuze in het afleveringsbestand als `"theme": "NOS"` of `"theme": "default"`. Zonder dat veld is het `default`.

```bash
node scripts/render.ts <naam> --theme NOS
npm run render -- --episode <naam> --theme NOS
python scripts/controle.py <naam> --theme NOS
python scripts/kijkblad.py <naam> --theme NOS
python scripts/beweging.py <naam> --theme NOS
```

- `--theme` gaat vóór het veld in de aflevering. Een onbekende naam stopt met een foutmelding.
- `default` schrijft naar `uitvoer/<naam>/<naam>.mp4`, zoals altijd. `NOS` schrijft naar `uitvoer/<naam>-NOS/<naam>-NOS.mp4`. Ze overschrijven elkaar nooit.
- Een andere stijl vraagt geen nieuwe stem, beelden of geodata. Alles onder `opname/`, `public/beeld/` en `public/geo/` wordt gedeeld. Ook de conceptmerken en `--publicatie` werken hetzelfde.
- `NOS` werkt voor afleveringen met werkwijze 3. Oudere afleveringen blijven in `default`.
- Op GitHub staat dezelfde keuze bij **Run workflow**, onder thema.

### Vooraf bekijken

```bash
node scripts/render.ts <naam> --theme NOS --beelden 0,5,20
node scripts/render.ts <naam> --theme NOS --beelden 5 --zones
npm run studio -- --props='{"naam":"<naam>","theme":"NOS"}'
```

`--zones` kleurt de randen waar TikTok, Reels en Shorts hun knoppen zetten. Dat werkt alleen met `--beelden`, dus het komt nooit in een film.

## Hoe het in elkaar zit

| Bestand | Bevat |
| --- | --- |
| `src/themas/namen.ts` | De namen, de keuze en de bestandsnamen |
| `src/themas/types.ts` | Wat een thema moet leveren |
| `src/themas/register.ts` | De lijst met thema's |
| `src/plan.ts` | De aflevering omgerekend naar frames. Elk thema krijgt hetzelfde plan |
| `src/kaart/penseel.ts` | Kleuren en materialen voor alles wat op de kaart beweegt, met de waarden van `default` |
| `src/geo/` | De geografische effecten. Eén tekenlaag, met de kleuren en letters van elk thema |
| `src/themas/default/` | De compositie van `default`. De lagen staan in `src/lagen/`, de kleuren in `src/thema.ts` |
| `src/themas/nos/` | Alles van `NOS` |

Schrijf nooit `theme === 'NOS'` in gedeelde code. Is er een verschil nodig, geef het dan een veld in `penseel.ts` of in `Thema`.

## NOS aanpassen

| Wat | Waar |
| --- | --- |
| Kleuren van tekst en vlakken | `kleuren` in `src/themas/nos/tokens.ts` |
| Kaart, grenzen, lijndikte en kleur van landen | `kaart` in hetzelfde bestand |
| Lettertype en lettermaten | `letter` en `maten`. Een ander lettertype komt lokaal binnen via npm en wordt in `index.tsx` geladen |
| Indeling, veilige zones, randen en schaduw | `raster`, `zone` en `vorm` |
| Snelheid van bewegingen | `beweging` |
| Wanneer een land kleur krijgt | `nadruk.ts` |
| Welke namen op de kaart staan en waar | `labels.ts` |
| Plaats, letter, kleur en schaduw van de visuals | `visualstijl` in `tokens.ts` |
| De 36 visuals zelf | `src/visuals/`, gedeeld met `default`, zie `docs/visuals.md` |
| Tekening van lijnen, zones, gebouwen, stempels en materialen | `objecten.ts` |
| Ondertitel, begin, tekens en slot | `Lagen.tsx` |
| De vectorkaart zelf | `Kaart.tsx` en `scripts/atlas.py` |

### Vaste keuzes van NOS

- **De kaart vult altijd het hele scherm.** Een visual ligt er los bovenop, met kaart aan alle kanten. Links en rechts blijft minstens vijf procent vrij en een visual is hooguit een derde van de hoogte.
- **De ondertitel staat onder de visual** en verspringt nooit, ook niet als er alleen kaart is.
- **Eén visual tegelijk.** De vorige is weg voordat de volgende komt.
- **Rood is het onderwerp**, geen schuld. Het eerste land van een bericht is rood, een tweede blauwgrijs en de Europese Unie lichtblauw. Twee landen die samen bij de Unie worden gevierd zijn allebei rood. Van dichtbij wordt de tint lichter.
- **Een vlag** staat klein naast de landnaam en vult nooit het land.
- **Namen** worden één keer vooraf voor de hele film geplaatst. Een naam houdt zijn kant en verdwijnt voordat hij iets raakt. Zo knippert er niets, ook als frames los van elkaar worden gerenderd.
- **Een getal** staat groot in rood. Is het een verandering in procenten, dan komen er vanzelf twee staven naast, vanaf nul en op dezelfde schaal. Een jaartal telt niet op, want onderweg zou er een verkeerd jaar staan.

### De kaart vernieuwen

`public/kaart/atlas.json` bevat land, kust, grenzen, regio's, meren, rivieren, wegen, steden en plaatsnamen uit Natural Earth, met de Nederlandse kijk op betwiste grenzen. Een render haalt niets op.

```bash
pip install -r requirements-kaart.txt
python scripts/atlas.py
```

## Een nieuw thema toevoegen

1. Zet de naam in `THEMANAMEN` in `src/themas/namen.ts`. De scripts lezen hem daar.
2. Maak `src/themas/<naam>/index.tsx` met een `Thema`. Begin met een kopie van `default/index.tsx` en vervang per keer één laag.
3. Geef een eigen `penseel` mee voor de voorwerpen op de kaart. Een heel andere tekening van één soort object komt in `eigen`.
4. Zet het thema in `src/themas/register.ts`, in `KAART` in `scripts/bronnenlijst.ts` en in de keuzelijst van `.github/workflows/video.yml`.
5. Staan de ondertitels ergens anders, pas dan `band` in `scripts/beweging.py` aan.
6. Render `proef-verhaal` en een echte aflevering in de nieuwe stijl. Render ook `default` vóór en na de wijziging en vergelijk de beelden, die moeten pixel voor pixel gelijk zijn.

## Onderzoek achter NOS

Bekeken in december 2026, als beeld en niet alleen als tekst.

| Bron | Bekeken | Wat ervan is overgenomen als principe |
| --- | --- | --- |
| Nieuwskaarten van Thijs Geritz, blog en portfolio | Alle kaarten op beide pagina's | Bijna wit land, helder water, één felle kleur voor het onderwerp, gespatieerde grijze buurlanden, arcering voor zones, dunne routes met pijlpunt |
| stories.nos.nl, kort en explainer | Zes video's, elke drie seconden een beeld | Eén regel ondertitel op een wit blok, vaste plek op de naad, scherm in twee helften, naambalk met gekleurd blok eronder |
| NOS op 3 via ikbenprins.nl en mikepieters.studio | De getoonde beelden | Witte cirkels met rode pictogrammen, groot getal met kleine toelichting |
| nos.nl en over.nos.nl | Pagina's en foto's van de nieuwe studio | Strakke zwarte koppen, veel wit, rood alleen als accent |
| Instagram van NOS en NOS Stories | Niet, achter een inlogmuur | |
| Instagram van NOS op 3 | Deels, alleen het openbare overzicht | |
| youtube.com/@nosop3 | Leeg kanaal van iemand anders | |

De letter van de NOS is commercieel. De film gebruikt `Inter` (SIL Open Font License), de letter uit de 36 ontwerpen van de designer. Hij wordt lokaal meegeleverd. De twee helften van NOS Stories zijn op verzoek van de gebruiker losgelaten voor de doorlopende kaart.
