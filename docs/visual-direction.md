# Visuele regie

Zo vertellen kaart, video en stem samen een bericht. De gebruiker keurde deze richting goed: de lichte NOS-stijl, de bol, de opening, de vensters, de kleine voorwerpen en de uitspraakkaarten van MVP 6.2. Verander ze niet bij een productie. De getallen staan in `config/format.json`, goede voorbeelden van elk onderdeel in `docs/voorbeelden.md`.

## Wie doet wat

| Onderdeel | Taak |
| --- | --- |
| Wereldkaart | Vertelt het verhaal: waar, hoe en waarheen |
| Video | Laat zien wat er echt gebeurt |
| Animatie op de kaart | Legt uit hoe het gebeurt of hoe groot het is |
| Stem | Zegt waarom het ertoe doet |
| Origineel geluid en uitspraken | Maken het echt |
| Grafiek, citaat en artikel | Maken één gegeven of uitspraak duidelijk |

**De kaart is levendig en de compositie is rustig.** De energie komt uit het nieuwsbeeld, de gebeurtenissen op de kaart, het eigen geluid en de uitspraken. Ze komt niet uit vensters die schuiven en groeien.

De kaart is geen achtergrond. Zet in gedachten het geluid uit. Begrijpt een kijker dan nog waar het is en wat er verandert, dan klopt de regie.

## De opening

De film opent met de wereldbol. Dit vervangt de opening met direct een videovenster, die de gebruiker na MVP 4 hinderlijk vond.

- **De eerste twee seconden blijven vrij** van video, foto, portret, artikel en informatiekaart. De waarde staat in `vensterVrij` en de render stopt als iets eerder komt.
- De bol draait al op het eerste frame, met de serietitel en de periode erboven.
- De titel maakt plaats voordat de kop van het eerste bericht komt. De eerste clip komt pas als de plek te zien is.
- De eerste zin is meteen nieuws. Er is geen begroeting en geen inleiding.
- Kies het begin van de eerste clip zo dat zijn sterkste moment na de opening valt.

De gebruiker koos op 1 januari 2027 definitief voor deze opening, `titel`. `scripts/nieuw.ts` zet haar neer en het format laat geen andere toe. Maak geen nieuwe varianten.

| Wanneer | Wat je ziet |
| --- | --- |
| 0,0 s | De draaiende bol met de serietitel groot en de periode in een rode strook |
| 0,9 s | De camera vertrekt naar het eerste bericht |
| 1,35 s | De stem begint met de eerste nieuwszin |
| 1,75 s | De titel maakt plaats, de kop van het eerste bericht volgt op 2,05 s |
| 2,7 s | De camera is er |
| 3,0 s | Op zijn vroegst de eerste clip |

Er staan geen genummerde punten op de bol. De openingen `snel` en `punten` horen bij versie 3 van het format en blijven alleen bestaan om die film te kunnen renderen.

Het openen van de aflevering wisselt dus niet meer van vorm. **De eerste zin wel.** Lees de eerste zin van de vorige drie afleveringen terug en herhaal hem niet.

## Drie rollen van de kaart

Leg per passage vast welke rol de kaart heeft. Het streven is een richting, de inhoud beslist.

| `kaartrol` | Wat er gebeurt | Streven |
| --- | --- | --- |
| `context` | Het beeld of de uitspraak krijgt de aandacht. De kaart wijst rustig de plek aan | 45% |
| `steun` | Kaart en beeld vertellen tegelijk. Een brandend schip met zijn vaarweg, een wrak met de plek van de fabriek | 35% |
| `hoofdrol` | De video is weg of klein. De kaart legt het zelf uit | 20% |

## Drie niveaus van de kaart

De rol zegt hoeveel aandacht de kaart krijgt. Het `niveau` zegt wat ze vertelt. Kies het per passage.

| `niveau` | De kaart laat zien | Voorbeelden |
| --- | --- | --- |
| 1, waar | Waar het is | Een gekleurd land, een naam, een stip, de camera die inzoomt |
| 2, uitleg | Een verband | Een afstand, een verbinding, cijfers per land, twee satellietbeelden, wie wat zegt op zijn eigen plek |
| 3, naspelen | Wat er gebeurt | Tankers door een zeestraat, bussen die elkaar passeren, een weg die dichtgaat, een lijn die breekt |

**Zoek bij elk bericht eerst naar niveau 3.** Kan het niet eerlijk of heeft het nieuws geen beweging, dan is niveau 2 goed. Streef naar twee of drie betekenisvolle animaties per bericht en acht tot twaalf per film, met regelmatig een paar seconden waarin de kaart het alleen vertelt. Eén sterke scène is meer waard dan vier matige. De aantallen staan bij `kaart` in `config/format.json` en stoppen nooit een render.

Bij niveau 2 en 3 hoort in `mist` wat de kijker minder goed begrijpt als je deze kaart weghaalt. Weet je dat niet, haal de animatie dan weg.

## Het visuele plan

Dit komt ná de nieuwskeuze en het uitzoeken van de feiten, en **vóór het zoeken naar clips**. Wie eerst de vensters vult, houdt voor de kaart alleen stippen over. Zo ging het in MVP 6.

Schrijf per bericht vijf korte antwoorden in `redactie/<naam>.md`.

1. **De kern.** Wat gebeurde er, en wat moet iemand na één keer kijken weten?
2. **Het toneel.** Welke landen, plekken, mensen, voertuigen, gebouwen of natuur spelen mee, wat beweegt waarheen en wat verandert er?
3. **De kaart.** Welke handeling maakt dat duidelijk, met welk onderdeel uit `docs/kaartobjecten.md`, `docs/map-effects.md` of `docs/verhaal.md`, en wat mist de kijker zonder? Waar vertelt ze het alleen?
4. **Het beeld.** Waar is een echte clip sterker, waar werken ze samen en waar is rust nodig, zoals bij een uitspraak of een emotioneel moment?
5. **De grens.** Wat is niet bekend of maar een bewering: plek, richting, route, aantal, periode? Wat zegt het `bijschrift` dan?

Maak daarna één storyboard per bericht, met per zin de tekst, de clip, de kaart met haar niveau en de camera. Plan ze samen. Laat een handeling beginnen op haar woord, of hooguit een halve seconde eerder.

## Het regieplan

Elk bericht heeft vóór de stem een `regieplan` met twee tot vijf regels. Het is de korte vorm van het storyboard. Alle voorbeelden in de documentatie komen uit `afleveringen/2027-01-01-wereldweek-mvp6-3.json`, kijk daar hoe het in zijn geheel staat.

```json
{"bij": "About a fifth", "kijker": "Waarom de hele wereld hierop let", "blik": "kaart", "kaartrol": "hoofdrol", "niveau": 3,
 "mist": "Dat bijna alles door één smalle plek moet", "bron": "AP van 18 maart 2026. De vaarweg is door ons berekend over water"}
```

Loop per passage deze vragen na. Alleen de antwoorden die niet uit het bestand blijken, schrijf je op.

1. Wat zegt de stem, en wat moet de kijker nu begrijpen?
2. Waar kijkt hij naar? Dat is er altijd één.
3. Welke rol heeft de kaart, en legt een animatie iets uit?
4. Is er echt beeld, hoe groot moet het zijn en waar staat het?
5. Is er geluid of een uitspraak die meer zegt dan de stem?
6. Welke bron draagt dit beeld of deze beweging?

## Eén ding tegelijk

Geef elke passage drie lagen. Weet je niet wat bovenaan staat, dan is de passage te vol.

| Laag | Wat | Voorbeelden |
| --- | --- | --- |
| Eerste | Waar de kijker naar kijkt. Precies één, hetzelfde als `blik` | Een clip, een handeling op de kaart, een uitspraakkaart, een cijfer |
| Tweede | Wat dat ene ding helpt begrijpen. Hooguit twee | De plek, een lijn, een gekleurd land |
| Steun | Klein en stil | Ondertitel, datum, bron, `bijschrift` |

**Komt er een nieuw eerste ding, laat het vorige dan gaan.** Gebruik `tot`. Een stempel, naam of cijfer dat zijn werk heeft gedaan, gaat weg. Vraag bij elk label of de stem of de kaart het al zegt.

**Kaart en clip samen is onze kracht.** Laat de clip onderin lopen terwijl de kaart erboven rustig de plek of het verband toont. Geef de kaart het scherm alleen als de handeling de ruimte nodig heeft.

## Vensters

**De inhoud van het videovenster mag regelmatig veranderen. Het videovenster zelf blijft zoveel mogelijk op zijn plaats.** Dit is de belangrijkste regel van dit hoofdstuk. De kijker hoeft dan nooit te zoeken waar het nieuwsbeeld staat.

Elke clip staat in compositie `venster` met een `waarom`. Laat `maat` en `plek` weg en hij krijgt vanzelf de gewone, `standard` en `middenonder`.

| `maat` | Breedte | Waarvoor |
| --- | --- | --- |
| `standard` | 72% | Gewoon nieuwsbeeld. Dit is de eerste keuze |
| `compact` | 62% | Alleen als het gewone venster te veel van de kaart bedekt die er nu toe doet |
| `large` | 82% | Een indrukwekkende gebeurtenis, een gezicht dat ertoe doet, een interview of detail |
| `hero` | 90% | Een uitzonderlijk moment dat de ruimte aantoonbaar nodig heeft |

Liggend beeld wordt niet smaller dan 60 procent. Het gemiddelde ligt liefst tussen 70 en 75 procent. Er is geen verdeling om te halen.

**Staand en vierkant beeld** krijgt hetzelfde oppervlak als liggend beeld van die maat en wordt hooguit 42 procent van het scherm hoog. Kijk op telefoonformaat of het onderwerp groot genoeg is.

### Eén venster per reeks

- Volgen clips elkaar op, zet ze dan in `knippen` van de eerste. Het beeld wisselt met een gewone snede en titel, datum en bron wisselen mee. Alle clips in die reeks krijgen de vorm van de eerste liggende.
- Kies per bericht één maat en één plek. Een nieuwe zin, een nieuwe clip of een paar seconden later is geen reden om die te veranderen.
- Het venster mag weg als de kaart, een artikel, een portret of een grafiek het overneemt. Komt het daarna terug, zet het dan liefst op dezelfde plek.
- Met `dan` verandert een venster bewegend van maat of plek. De gewone keuze is nooit, MVP 5.1 tot en met 6.3 doen het nergens. Het mag hooguit één keer per bericht en alleen als de kijker er iets aan heeft. Goede redenen zijn een detail dat anders niet te zien is, een gezicht dat ruimte verdient, of een cijfer waarvoor plek nodig is.
- Bedekt het venster de plek waar het om gaat, kijk dan eerst of een andere uitsnede van de kaart dat oplost. Schuif pas daarna het venster opzij, naar `linksonder`, `rechtsonder`, `links` of `rechts`.

De render stopt op meer dan één bewegende wissel per bericht, op hetzelfde venster dat direct opnieuw opent en op een clip die direct na een andere in een ander venster komt. Alleen een andere beeldverhouding mag dat. Is een afwijking echt beter, schrijf dan in `uitzondering` van de compositie wat de kijker eraan heeft.

### De titelbalk

Boven het beeld staat een smalle balk met links de titel en rechts CONCEPT zolang het beeld niet is vrijgegeven. Onder in het beeld staan alleen de datum en de maker. Zo blijft het beeld zelf vrij en zie je bij elk fragment apart of er nog toestemming nodig is. Maak een tekst nooit kleiner om hem passend te krijgen, maar kort hem in.

## Wat de kaart laat gebeuren

Hoeveel staat onder Drie niveaus van de kaart. Haal een aantal nooit met versiering.

Een animatie telt als hij antwoord geeft op waar, wat, hoe, hoe groot, waarheen, wat er verandert of wie het raakt. Een vlucht van de camera, een plaatsnaam, een cirkel, een stempel en een rood land tellen niet.

| Het nieuws gaat over | Kijk eerst naar |
| --- | --- |
| Een aantal mensen of dingen | `eenheden` met een stempel die zegt waar één teken voor staat |
| Een aanval of ontploffing | `aanval`, `knal`, `bouwsel`. Laat de raket pas vlak bij de plek verschijnen als de route niet bekend is |
| Een afstand | `straal` met `naar`, een meetlijn. Een kring lijkt op een getroffen gebied |
| Een weg of grens die dichtgaat | `reis` met `dicht` en `"voorwerp": "versperring"` |
| Partijen die elkaar tegenspreken | Na elkaar een `uitspraak` op dezelfde plek, zie Uitspraken in `docs/visuals.md`. Nooit stapelen |
| Landen die samenkomen of een band hebben | `reis` met `wijze` op `verbinding` en een lijn per land op haar eigen woord, met `uitlichten` per land. Geen vliegtuigen voor een aangekondigd bezoek |
| Een verhouding | `aandeel` in `kaartje` onder de handeling, zoals vijf olievaten onder de tankers |
| Scheepvaart of handel | `reis` over water, `stromen` als er cijfers zijn, `eenheden` met `tanker` |
| Een verbinding die ontstaat of breekt | `boog` met `breekBij`, samen met `duo` |
| Een ramp of verandering op de grond | `satelliet` met twee datums. Gebruik `"overgang": "schuif"` als de opnamen van dezelfde satelliet zijn en precies op elkaar liggen, zonder venster erbovenop |
| Natuurgeweld | `stormbaan`, `weerfront`, `ontwikkeling`, `beving` of `vulkaan`, met meting, verwachting en uitleg uit elkaar |
| Cijfers per land | `waarden`, met een grafiek uit hetzelfde blok `gegevens` |
| Een onderwerp dat verschuift | Laat de kleur van het vorige land doven met `tot` in `uitlichten`. Een land met een grote naam houdt zijn kleur |

Een laag die rood blijft na het einde van het verhaal, vertelt iets verkeerds. Zet daarom bij `uitlichten`, `zone` en `knal` altijd een `tot` als het nieuws verandert.

**Van bovenaf is een bus een streepje.** Zet bij elk voertuig en gebouw `kantel` in `toon` van de camera, meestal 25 tot 40. De rest van `camera` blijft leeg, want de uitsnede rekent het systeem uit. Vliegtuigen en drones zijn ook van boven goed te herkennen. Laat `maat` weg, dan krijgt elk voorwerp de gewone maat van zijn klasse, zie Maat en stand in `docs/kaartobjecten.md`. Groter is zelden beter: een groot voorwerp ligt als een sticker op de kaart.

**Een voorwerp staat nooit achter een venster.** Laat het venster weg als het voorwerp het verhaal vertelt, of zet het voorwerp in de bovenste helft.

## Rust

| Nu in beeld | Wie de aandacht krijgt | Wat stil blijft |
| --- | --- | --- |
| Een uitspraak | De persoon | Het venster en de kaart, zonder extra animatie |
| Uitleg op de kaart | De kaart, liefst zonder venster | De camera, zodra alles in beeld staat |
| Een indrukwekkende clip | De clip | De kaart wijst alleen de plek aan |
| Een grafiek | De grafiek | De camera en de plek van de grafiek |

- Eén ding vraagt de aandacht en hooguit één ding beweegt erbij.
- **Twee spektakels komen na elkaar.** Laat een klap op de kaart eerst zien en het echte beeld ervan een halve tot hele seconde later.
- Achter een uitspraak die raakt, beweegt verder niets. Dat zijn de stille momenten die het format mag hebben.
- **Een menselijk moment is het rustigste stuk van de film.** De kaart wijst hooguit het land aan. Zie Het menselijke moment in `docs/video-first.md`.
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

De bibliotheek raakt uit gewoonte vergeten, niet door de techniek. Loop daarom bij het visuele plan de tabellen in `docs/kaartobjecten.md`, `docs/map-effects.md` en `docs/visuals.md` na, met deze drie vragen.

- Praten twee mensen langs elkaar heen of tegen elkaar? Kijk naar `duo`, `quote` en een eigen uitspraak.
- Zegt de stem een verhouding of verandering? Kijk naar `aandeel`, `groei`, `versus` en `tijdlijn`.
- Staat er iets op papier? Laat het `artikel` of document zien met `stift` op de woorden waar het om gaat.

Gebruik niets omdat het er is. Een aflevering met vier soorten die kloppen is beter dan een met tien.

## Wat eerlijk blijft

- Verzin geen route, vertrekpunt, aantal, wapen of inslagplek. Weet je alleen de stad, wijs dan de stad aan.
- Een eigen berekening, schets of verhouding staat zo in beeld, zoals `Schematic route` of `1 bus icon ≈ 100 people`.
- Een bewering krijgt de naam van wie haar doet, ook op de kaart.
- Laat zien wat voor route het is. Gevlogen of gevaren is een doorgetrokken lijn met bron. Gepland is een `verbinding` zonder voertuig, met `Planned`. Een bereik of dreiging eindigt vóór het doel of breekt, zoals de lijn van Cuba naar Florida. Is de plek niet bekend, wijs dan het land of de streek aan.
- Drie drones in beeld zijn er geen drie in het echt. Zeg `Illustration` in het `bijschrift` of waar één teken voor staat.
- Schepen varen over water. `scripts/geodata.py zeeroute` rekent de weg uit en weigert land.
- Kaart en grafiek lezen hetzelfde blok `gegevens`.
- Twee beelden na elkaar suggereren een verband. Klopt dat niet, zet dan de kaart ertussen.

## Controle

`node scripts/regie.ts <naam>` meet breedte en oppervlak van de video, de tijd per maat, de rollen en niveaus van de kaart en de afwisseling. Camerabewegingen, markeringen, labels, lijnen, cijfers, animaties, voorwerpen en reconstructies telt hij apart, zodat versiering niet meetelt als uitleg. Hij telt ook hoe vaak het venster echt beweegt, los van gewone sneden. Met meer namen vergelijk je films met dezelfde maat, en met `--momenten` krijg je elke kaartanimatie met tijdcode.

`tests/regie.test.ts` bewaakt de opening, de maten, het regieplan en de overgangen, en dat eerdere afleveringen gelijk blijven. De render stopt op een venster in de eerste twee seconden, een onrustig venster, een clip buiten `venster`, een ontbrekend regieplan en drie gelijke overgangen. Vanaf versie 8 stopt hij ook zonder `niveau`, `mist` of `bijschrift` en bij een voorwerp dat achter een venster staat, zie `src/objectcontrole.ts`. Vanaf versie 9 ook bij een voorwerp dat te klein of te groot is, een stempel met `wie` en een uitspraakkaart die blijft staan terwijl iemand zelf spreekt.

Kijk daarna zelf. De meting ziet niet of een fabriek herkenbaar is, of een gezicht onder een naambalk verdwijnt en of een beeld raakt. Bekijk de film op 360 bij 640 pixels en zet bij elk beeld de vraag waar je oog heen gaat.

## Teststatus

Getest met echt materiaal in de weekafleveringen van MVP 5.1 tot en met 6.3. De overgang `rustig` en de plekken `links` en `rechts` zijn alleen met tests doorgerekend.
