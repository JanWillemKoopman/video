# Visuele regie

Zo vertellen kaart, video en stem samen een bericht. Geldt vanaf versie 3 van het format en is in MVP 5 vastgelegd, op 1 januari 2027. De getallen staan op één plek, in `config/format.json` en `src/visuals/composities.ts`. Dit bestand legt uit wat ze betekenen en hoe je kiest.

## Wie doet wat

| Onderdeel | Taak |
| --- | --- |
| Wereldkaart | Vertelt het verhaal: waar, hoe en waarheen |
| Video | Laat zien wat er echt gebeurt |
| Animatie op de kaart | Legt uit hoe het gebeurt of hoe groot het is |
| Stem | Zegt waarom het ertoe doet |
| Origineel geluid en uitspraken | Maken het echt |
| Grafiek, citaat en artikel | Maken één gegeven of uitspraak duidelijk |

De kaart is geen achtergrond. Zet in gedachten het geluid uit. Begrijpt een kijker dan nog waar het is en wat er verandert, dan klopt de regie.

## De opening

De film opent met de wereldbol. Dit vervangt de opening met direct een videovenster, die de gebruiker na MVP 4 hinderlijk vond.

- **De eerste twee seconden blijven vrij** van video, foto, portret, artikel en informatiekaart. De waarde staat in `vensterVrij` en de render stopt als iets eerder komt.
- De bol draait al op het eerste frame, met de serietitel en de periode erboven.
- De titel maakt plaats voordat de kop van het eerste bericht komt. De eerste clip komt pas als de plek te zien is.
- De eerste zin is meteen nieuws. Er is geen begroeting en geen inleiding.
- Kies het begin van de eerste clip zo dat zijn sterkste moment na de opening valt.

`intro.opening` kiest er een. `scripts/nieuw.ts` zet de standaard neer.

| Naam | Wat je ziet | Eerste woord | Eerste clip |
| --- | --- | --- | --- |
| `punten`, de standaard | De vier plekken van de week springen genummerd op de draaiende bol. Dan vliegt de camera naar nummer 1 | 0,9 s | 2,5 s |
| `titel` | Rustig, met de titel langer in beeld | 1,35 s | 3,0 s |
| `snel` | De stem begint bijna direct en de bol zet meteen koers | 0,3 s | 2,2 s |

`punten` is gekozen omdat de kijker in één seconde ziet dat dit over de hele wereld gaat en dat er vier verhalen komen. `snel` past als de eerste zin zelf alle aandacht pakt, maar de titel is dan amper een halve seconde te lezen. `titel` is het rustigst en verliest de meeste tijd.

Het openen van de aflevering wisselt dus niet meer van vorm. **De eerste zin wel.** Lees de eerste zin van de vorige drie afleveringen terug en herhaal hem niet.

## Drie rollen van de kaart

Leg per passage vast welke rol de kaart heeft. Het streven is een richting, de inhoud beslist.

| `kaartrol` | Wat er gebeurt | Streven |
| --- | --- | --- |
| `context` | Het beeld of de uitspraak krijgt de aandacht. De kaart wijst rustig de plek aan | 45% |
| `steun` | Kaart en beeld vertellen tegelijk. Een brandend schip met zijn vaarweg, een wrak met de plek van de fabriek | 35% |
| `hoofdrol` | De video is weg of klein. De kaart legt het zelf uit | 20% |

## Het regieplan

Elk bericht heeft vóór de stem een `regieplan` met twee tot vijf regels. Het is een hulpmiddel en geen verslag, dus houd het kort.

```json
{"bij": "About a fifth", "kijker": "Waarom de hele wereld hierop let", "blik": "kaart", "kaartrol": "hoofdrol",
 "bron": "AP van 18 maart 2026. De vaarweg is door ons berekend over water"}
```

Loop per passage deze vragen na. Alleen de antwoorden die niet uit het bestand blijken, schrijf je op.

1. Wat zegt de stem, en wat moet de kijker nu begrijpen?
2. Waar kijkt hij naar? Dat is er altijd één.
3. Welke rol heeft de kaart, en legt een animatie iets uit?
4. Is er echt beeld, hoe groot moet het zijn en waar staat het?
5. Is er geluid of een uitspraak die meer zegt dan de stem?
6. Welke bron draagt dit beeld of deze beweging?

## Vensters

Hoelang video te zien is en hoe groot hij staat, zijn twee verschillende dingen. Veel video mag, een groot venster moet je verdienen. Elke clip staat in compositie `venster` met een `maat`, een `plek` en een `waarom`.

| `maat` | Breedte | Waarvoor | Streven |
| --- | --- | --- | --- |
| `compact` | 50% | De kaart vertelt, het beeld steunt | 25% |
| `standard` | 65% | Gewoon nieuwsbeeld. Begin hier | 50% |
| `large` | 76% | Een interview of een beeld dat detail vraagt | 20% |
| `hero` | 86% | Een uitzonderlijk moment, kort | 5% |

- **Staand en vierkant beeld** krijgt hetzelfde oppervlak als liggend beeld van die maat. Een telefoonfilmpje vult dus nooit vanzelf de halve hoogte.
- **Plek.** `linksonder`, `middenonder`, `rechtsonder`, `links` of `rechts`. Kijk eerst waar op de kaart iets gebeurt en zet het venster aan de andere kant.
- **Kleiner na het moment.** Met `dan` wordt het venster kleiner zodra het belangrijkste voorbij is. De clip loopt door. Verander alleen als de kaart het overneemt of het gezicht ertoe doet, nooit voor de beweging.
- Tekst en grafieken houden hun vaste plek onderin en veranderen tijdens het lezen niet van breedte.

Stel bij elke clip deze vragen. Wat moet je zien, hoe groot moet dat minstens, wat staat er dan op de kaart, en kan het daarna kleiner?

## Wat de kaart laat gebeuren

Zoek per bericht naar twee tot vier animaties die iets uitleggen, en per aflevering naar één tot drie grotere uitlegmomenten. Haal het aantal nooit met versiering. Minder is beter dan een beweging zonder betekenis.

Een animatie telt als hij antwoord geeft op waar, wat, hoe, hoe groot, waarheen, wat er verandert of wie het raakt. Een vlucht van de camera, een plaatsnaam, een cirkel, een stempel en een rood land tellen niet.

| Het nieuws gaat over | Kijk eerst naar |
| --- | --- |
| Een aantal mensen of dingen | `eenheden` met een stempel die zegt waar één teken voor staat |
| Een aanval of ontploffing | `aanval`, `knal`, `bouwsel`. Laat de raket pas vlak bij de plek verschijnen als de route niet bekend is |
| Scheepvaart of handel | `reis` over water, `stromen` als er cijfers zijn, `eenheden` met `tanker` |
| Een verbinding die ontstaat of breekt | `boog` met `breekBij`, samen met `duo` |
| Een ramp of verandering op de grond | `satelliet` met twee datums, met `foto` en `voorna` als detail |
| Natuurgeweld | `stormbaan`, `weerfront`, `ontwikkeling`, `beving` of `vulkaan`, met meting, verwachting en uitleg uit elkaar |
| Cijfers per land | `waarden`, met een grafiek uit hetzelfde blok `gegevens` |
| Een onderwerp dat verschuift | Laat de kleur van het vorige land doven met `tot` in `uitlichten`. Een land met een grote naam houdt zijn kleur |

Een laag die rood blijft na het einde van het verhaal, vertelt iets verkeerds. Zet daarom bij `uitlichten`, `zone` en `knal` altijd een `tot` als het nieuws verandert.

**Van bovenaf is een bus een streepje.** Zet voorwerpen en gebouwen op een schuine kaart met een `kanteling` van 25 tot 50, anders herkent niemand ze. Bekijk ze op telefoonformaat.

## Rust

- Eén ding vraagt de aandacht en hooguit één ding beweegt erbij.
- Achter een uitspraak die raakt, beweegt verder niets. Dat zijn de stille momenten die het format mag hebben.
- Geen camerabeweging terwijl de kijker een grafiek leest.
- Een naam of getal blijft staan tot hij rustig gelezen is. `src/ritme.ts` rekent dat na.

## Overgangen

`wissel.soort` zegt hoe de camera gaat. Kies hem bij de afstand en de toon.

| `soort` | Beweging | Past bij |
| --- | --- | --- |
| `bol` | Helemaal uit tot de hele aarde | Een ander werelddeel |
| `uit` | Uitzoomen tot beide plekken te zien zijn en weer in | Een sprong binnen een deel van de wereld |
| `streek` | Laag over de kaart | Een plek tot 4500 kilometer verder |
| `rustig` | Traag en zonder geluid | Na een zwaar einde |

Elke soort heeft zijn eigen duur en geluid. Drie keer dezelfde soort achter elkaar mag niet, en een lage vlucht over te grote afstand ook niet. De render weigert dat.

Een overgang die vanuit een schip of route naar het volgende bericht gaat, kan alleen als er echt een verband is. Daar is nog geen vorm voor.

## De bibliotheken gebruiken

In de drie afleveringen van MVP 4 kwamen 6 van de 36 visuals en 2 van de 17 effecten voor. De oorzaak was gewoonte en niet de techniek. Loop daarom vóór de stem per bericht de tabellen in `docs/visuals.md` en `docs/map-effects.md` na, met deze drie vragen.

- Praten twee mensen langs elkaar heen of tegen elkaar? Kijk naar `duo`, `quote` en een eigen uitspraak.
- Zegt de stem een verhouding of verandering? Kijk naar `aandeel`, `groei`, `versus` en `tijdlijn`.
- Staat er iets op papier? Laat het `artikel` of document zien met `stift` op de woorden waar het om gaat.

Gebruik niets omdat het er is. Een aflevering met vier soorten die kloppen is beter dan een met tien.

## Wat eerlijk blijft

- Verzin geen route, vertrekpunt, aantal, wapen of inslagplek. Weet je alleen de stad, wijs dan de stad aan.
- Een eigen berekening, schets of verhouding staat zo in beeld, zoals `Schematic route` of `1 bus = 100 people`.
- Een bewering krijgt de naam van wie haar doet, ook op de kaart.
- Schepen varen over water. `scripts/geodata.py zeeroute` rekent de weg uit en weigert land.
- Kaart en grafiek lezen hetzelfde blok `gegevens`.
- Twee beelden na elkaar suggereren een verband. Klopt dat niet, zet dan de kaart ertussen.

## Controle

`node scripts/regie.ts <naam>` meet breedte en oppervlak van de video, de tijd per maat, de rollen van de kaart, de kaartanimaties en de afwisseling. Met twee namen vergelijk je twee films met dezelfde maat, en met `--momenten` krijg je elke kaartanimatie met tijdcode.

`tests/regie.test.ts` bewaakt de opening, de maten, het regieplan en de overgangen, en dat eerdere afleveringen gelijk blijven. De render stopt op een venster in de eerste twee seconden, een clip buiten `venster`, een ontbrekend regieplan en drie gelijke overgangen.

Kijk daarna zelf. De meting ziet niet of een fabriek herkenbaar is, of een gezicht onder een naambalk verdwijnt en of een beeld raakt. Bekijk de film op 360 bij 640 pixels en zet bij elk beeld de vraag waar je oog heen gaat.

## Teststatus

Getest met echt materiaal in `2026-12-17-wereldweek-mvp5`, naast de versie uit MVP 4. De meting en het oordeel staan in `docs/mvp5-praktijktest.md`. De overgang `rustig` en de plekken `links` en `rechts` zijn alleen met tests doorgerekend.
