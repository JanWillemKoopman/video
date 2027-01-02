# De ontwerpstijl NOS

`NOS` is de enige actieve stijl, sinds 30 december 2026 op verzoek van de gebruiker. Een lichte vectorkaart met duidelijke grenzen, zwarte koppen op wit en rood als enige accent. Een thema bepaalt alleen hoe het eruitziet en nooit de tekst, stem, timing of feiten.

`NOS` is een interne werknaam. De stijl is geïnspireerd op publieke voorbeelden en gebruikt geen logo, watermerk, lettertype of geluid van de NOS. Zet ook nooit iets in beeld waardoor het lijkt of de NOS de film maakte. De kleuren zijn een eigen keuze en geen officiële huisstijlwaarden.

## Renderen

Er valt niets te kiezen. Laat `theme` weg in een nieuwe aflevering en gebruik geen `--theme`.

```bash
node scripts/render.ts <naam>
python scripts/controle.py <naam>
python scripts/kijkblad.py <naam>
python scripts/beweging.py <naam>
```

De film komt in `uitvoer/<naam>-NOS/<naam>-NOS.mp4`.

### De eerste stijl, default

`default` had satellietbeeld, een donkere ruimte en oranje accenten. Hij is gestopt. De code blijft staan voor de tien bestanden die ermee gemaakt zijn, met werkwijze 1 of 2 of met `"theme": "default"` erin. `tests/themas.test.ts` bevat die lijst en hij groeit nooit. Voor elke andere aflevering geeft `--theme default` een foutmelding. Maak geen nieuwe beelden, vergelijkingen of rapportages in deze stijl.

### Vooraf bekijken

```bash
node scripts/render.ts <naam> --beelden 0,5,20
node scripts/render.ts <naam> --beelden 5 --zones
npm run studio -- --props='{"naam":"<naam>"}'
```

`--zones` kleurt de randen waar TikTok, Reels en Shorts hun knoppen zetten. Dat werkt alleen met `--beelden`, dus het komt nooit in een film.

## Hoe het in elkaar zit

| Bestand | Bevat |
| --- | --- |
| `src/themas/namen.ts` | De namen, de keuze en de bestandsnamen |
| `src/themas/types.ts` | Wat een thema moet leveren |
| `src/themas/register.ts` | De lijst met thema's |
| `src/plan.ts` | De aflevering omgerekend naar frames |
| `src/kaart/penseel.ts` | Kleuren en materialen voor alles wat op de kaart beweegt, met de waarden van `default` |
| `src/geo/` | De geografische effecten. Eén tekenlaag, met de kleuren en letters van het thema |
| `src/themas/default/` | Alleen voor historische afleveringen, met `src/lagen/` en `src/thema.ts` |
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
| De 37 visuals zelf | `src/visuals/`, zie `docs/visuals.md` |
| Tekening van lijnen, zones, gebouwen, stempels en materialen | `objecten.ts` |
| Ondertitel, kop bij de wissel, serietitel, outro en volgknop | `Lagen.tsx` |
| De vectorkaart zelf | `Kaart.tsx` en `scripts/atlas.py` |

### Vaste keuzes van NOS

- **De kaart vult altijd het hele scherm.** Een visual ligt er los bovenop, met kaart aan alle kanten. Links en rechts blijft minstens vijf procent vrij en een visual is hooguit een derde van de hoogte, een staand nieuwsvenster hooguit 42 procent.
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
