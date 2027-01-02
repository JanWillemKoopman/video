# Geografische effecten

Een visual bepaalt wat je boven de kaart ziet, een effect waar je naar kijkt, een compositie waar alles staat en een geografisch effect wat er op de kaart zelf gebeurt. Claude kiest het effect, legt de reden vast in `geo` en de render voert het uit. De smaak staat in `docs/regie.md`, de databronnen in `docs/kaartbronnen.md`.

Veertien soorten dekken 29 effecten. Ze delen dezelfde meetkunde, labels, strook en controle.

## Alle effecten

`node scripts/geoeffecten.ts` zet ze op één blad, met `--film` achter elkaar en met `--soort G08` apart. De tabel komt uit `--lijst` en een test vergelijkt haar met de code.

| Nr | Naam | In het bestand | Hoe | Gebruik het voor |
| --- | --- | --- | --- | --- |
| G01 | Country data fill | `waarden` | vorm vlak | landen of regio's vergelijken op een relatieve waarde |
| G02 | Proportional symbols | `waarden` | vorm symbool | absolute aantallen op hun plek |
| G03 | Geographic numbers | `waarden` | vorm getal | een paar exacte getallen op hun plek |
| G04 | Geographic data focus | `waarden` | focus, of een focus-effect in een visual met dezelfde gegevens | één land uit een vergelijking lichten en daarna weer alles tonen |
| G05 | Data flow | `stromen` | richting uit of naar | geld, goederen of mensen, met een dikte die klopt met de hoeveelheid |
| G06 | Heatmap | `dichtheid` | vakken van gelijke grootte | waar honderden echte plekken dicht op elkaar liggen |
| G07 | Flight route | `reis` | wijze vlucht | een vlucht tussen twee plekken |
| G08 | Maritime route | `reis` | wijze zee | een schip of zeeroute, altijd over water |
| G09 | Ground route | `reis` | wijze land | een weg of spoorlijn |
| G10 | Route diversion | `reis` | omleiding | een nieuwe weg omdat de oude niet meer kan |
| G11 | Route interruption | `reis` | dicht | een verbinding die wegvalt |
| G12 | Multiple connections | `reis` | meer trajecten | één plek met banden naar meer plekken |
| G13 | Area expansion | `ontwikkeling` | vorm gebied, latere stap groter | een gebied dat groeit |
| G14 | Area reduction | `ontwikkeling` | vorm gebied, latere stap kleiner | een gebied dat krimpt |
| G15 | Moving boundary | `ontwikkeling` | vorm grens | een kust, front of gletsjerrand die verschuift |
| G16 | Satellite timeline | `satelliet` | een tot acht gedateerde beelden | een plek die van boven zichtbaar verandert |
| G17 | Geographic reconstruction | `reconstructie` | stappen met tijd en plek | wat er waar en in welke volgorde gebeurde |
| G18 | Infrastructure reveal | `ontwikkeling` | vorm bouw | een weg, spoorlijn, dam of landingsbaan die ontstaat |
| G19 | Disputed territory | `status` | aard betwist | een gebied dat meer partijen claimen |
| G20 | Controlled territory | `status` | aard controle | wie een gebied feitelijk in handen heeft |
| G21 | Impact radius | `straal` | betekenis afstand of getroffen | hoe ver iets is of reikt |
| G22 | Restricted zone | `status` | aard beperkt | een gebied waar je niet in mag |
| G23 | Geographic comparison | `vergelijk` | van en naar | de grootte van een onbekend gebied naast een bekend gebied |
| G24 | Volcanic eruption | `vulkaan` | fasen | een vulkaan die rookt of uitbarst |
| G25 | Wildfire | `ontwikkeling` | textuur brand | verbrand gebied volgens een meting |
| G26 | Flooding | `ontwikkeling` | textuur water | ondergelopen gebied volgens een meting |
| G27 | Earthquake | `beving` | magnitude en naschokken | waar een aardbeving was en wat erna kwam |
| G28 | Storm track | `stormbaan` | gemeten en verwachte punten | waar een storm was en waar hij heen kan |
| G29 | Weather front | `weerfront` | kou of warmte | weer dat omslaat en over een land trekt |

## Kiezen

Loop deze vragen per bericht langs, vóór de tekst vaststaat.

1. Heeft het nieuws een plek, en is die plek belangrijk voor het begrip?
2. Beweegt er iets van de ene plek naar de andere? Kijk bij routes.
3. Verandert er iets op dezelfde plek? Kijk bij tijd.
4. Zijn er cijfers per land of plek? Kijk bij cijfers.
5. Gaat het om van wie iets is of hoe ver iets reikt? Kijk bij grenzen.
6. Welke gegevens staan echt vast, met een bron en een datum? Wat er niet is, teken je niet.
7. Kan de kaart de zin alleen vertellen? Dan komt er geen visual bij.
8. Welk effect laat iets zien wat de stem niet zegt?
9. Welke compositie houdt de plek, lijn of het gebied vrij?
10. Wat moet er samen in beeld? De automatische camera kiest de stand, met begin en eind van een route samen.
11. Op welk woord begint het, en op welk woord is het klaar?
12. Beweegt of verandert er iets in het nieuws, en staat dat als voorwerp of handeling op de kaart? Een markering alleen zegt waar, niet wat.

Er is geen verplicht aantal. Kies liever een handeling dan een kring of puls. Herkenbare voorwerpen staan in `docs/kaartobjecten.md`. Zet nooit twee effecten met een eigen strook tegelijk aan, het tweede krijgt `"legenda": false`.

## In het afleveringsbestand

```json
"gegevens": [{"id": "herstel", "titel": "Final EU recovery payments", "soort": "bedrag", "eenheid": "billion euros", "periode": "28 Dec 2026",
  "maat": {"voor": "€", "na": "bn", "decimalen": 1}, "totaal": 33.6,
  "herkomst": {"bron": "European Commission", "url": "https://...", "aard": "gemeten", "peildatum": "28 Dec 2026"},
  "waarden": [{"naam": "Italy", "gebied": "Italy", "waarde": 28.4}, {"naam": "Romania", "gebied": "Romania", "waarde": 4.2}, {"naam": "Slovakia", "gebied": "Slovakia", "waarde": 1}]}],
"geo": [{"soort": "stromen", "gegevens": "herstel", "midden": [4.35, 50.85], "bij": "begin", "waarom": "De dikte laat zien dat bijna alles naar Italië gaat"}],
"visuals": [{"soort": "geldstromen", "gegevens": "herstel", "bij": "begin", "waarom": "..."}]
```

Kaart, grafiek en labels lezen uit hetzelfde blok. Noemt een visual een ander getal, dan wordt het bestand geweigerd. Alle velden staan met uitleg in `src/geo/soorten.ts` en `src/geo/gegevens.ts`.

## Herkomst en zekerheid

Elk effect heeft `herkomst` met bron, link, peildatum en `aard`. Maker, publicatiedatum, nauwkeurigheid, onzekerheid en voorwaarden vul je in als ze bekend zijn. Gemeten krijgt geen label. Berekend, schatting, prognose en illustratief staan in beeld.

| Weg | Lijn | In beeld |
| --- | --- | --- |
| `werkelijk` | Doorgetrokken | Niets extra |
| `schematisch` | Gestreept | Schematic route |
| `abstract` | Gestippeld, zonder voertuig | Link, not a route |

**Voorwerpen uit `objecten` zeggen ook hoe zeker ze zijn.** Vanaf versie 8 van het format heeft elke `eenheden`, `aanval` en `bouwsel` een `bijschrift` van hooguit 44 tekens. Het staat linksboven zolang het voorwerp er staat.

| De beweging op de kaart is | Schrijf |
| --- | --- |
| Een bevestigde gebeurtenis zonder bekende route | `Schematic, not the real flight path` |
| Uitleg van iets dat niet gebeurd is | `Illustration, no real drone flight` |
| Een bewering | Een uitspraakkaart met wie het zegt, zie Uitspraken in `docs/visuals.md` |
| Gepland | `Planned for 3 January`, en het voertuig stopt vóór de bestemming |
| Een verhouding | `Schematic: 1 bus = about 100 people` |
| Een gebouw als herkenning | `Azadi Tower, Tehran (illustration)` |
| Een plek die maar ongeveer bekend is | `zone` met `vulling` op `ongeveer` en `Exact spot not known` als onderregel |

De wereldkaart volgt Natural Earth in de Nederlandse uitvoering. Daarop hoort de Westelijke Sahara bij Marokko, Noord-Cyprus bij Cyprus, Somaliland bij Somalië en de Krim bij Oekraïne. Gaat het nieuws over zo'n gebied, gebruik dan altijd G19 of G20.

## Controle

`scripts/overzicht.ts` en `scripts/render.ts` rekenen de kaart van tevoren na, met de echte camera en visuals. Een regel met KAART stopt de film.

| Wat | Eis |
| --- | --- |
| Lijn | 60 procent vrij en in beeld, minstens een seconde |
| Gebied | 50 procent vrij en in beeld, minstens een seconde |
| Plekken | 60 procent vrij en in beeld, minstens een seconde |
| Label | Minstens 0,8 seconde leesbaar |
| Zeeroute | Hooguit 30 kilometer over land, kanalen uitgezonderd |
| Landroute | Hooguit 60 kilometer over zee |
| Visual boven een geo-effect | Heeft een `compositie` |
| Voorwerp, vanaf versie 8 | Minstens 6,5 procent van de schermbreedte, en 1,5 seconde vrij van venster, rand en ondertitel. Onder 8,5 procent of bij minder dan 20 graden schuin volgt een vraag. Vanaf versie 9 gelden de klassen uit `docs/kaartobjecten.md`, met ook een bovengrens |

Een vraag houdt de film niet tegen. Die komt bijvoorbeeld als een getal in km² meer dan 20 procent afwijkt van de vorm. Een bewuste uitzondering staat in `magBedekken` van de compositie, en `waarom` legt die uit.

## Cijfers op de kaart

### G01 Country data fill

- **Doel.** Laat in één blik zien waar iets hoog of laag is.
- **Gebruik.** Drie of meer landen of regio's met een percentage, gemiddelde of verhouding.
- **Mijd.** Bij aantallen, want een groot land lijkt dan vanzelf veel. Bij één of twee landen.
- **Gegevens.** `gegevens` met per waarde een `gebied`. Een land zonder cijfer staat erin met `null`.
- **Instellingen.** `grenzen` met één tot vijf ronde klassengrenzen, `schaal`, `toon` voor de getallen erbij.
- **Schaal.** Continent, land of provincie. Niet voor de hele wereld als kleine landen tellen.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G04, een ranglijst met dezelfde `gegevens`.
- **Journalistiek.** Geef een regionaal totaal nooit per land een kleur. Grijs gearceerd betekent geen gegevens en is geen nul.
- **Techniek.** Hooguit één kleurschaal per bericht. Een absoluut aantal vraagt `absoluutMag` met een reden.
- **Voorbeeld.** `--soort G01`, jeugdwerkloosheid per land van Eurostat, en `--soort X2` met provincies.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G02 Proportional symbols

- **Doel.** Laat hoeveelheden vergelijken op hun plek.
- **Gebruik.** Aantallen, bedragen of aandelen van een wereldtotaal.
- **Mijd.** Bij negatieve waarden of als alle cirkels bijna even groot zijn.
- **Gegevens.** `gegevens` met `gebied` of `plaats`.
- **Instellingen.** `maxStraal` van 30 tot 170 pixels, `toon`.
- **Schaal.** Wereld tot provincie.
- **Composities.** `laag`, `links`, `rechts` en `kaart`. In `stapel` alleen met kleine cirkels bovenin.
- **Samen met.** G04, G05 na elkaar, een kerncijfer.
- **Journalistiek.** De oppervlakte klopt met het getal, niet de doorsnede. Zeg met `rest` dat er meer landen zijn.
- **Techniek.** Een naam staat alleen in de cirkel als hij er helemaal in past, anders eronder.
- **Voorbeeld.** `--soort G02` en het bericht over cacao.
- **Status.** In echte afleveringen, `2026-12-30-week-v3` en `2026-12-30-wereldweek`.

### G03 Geographic numbers

- **Doel.** Zet een exact getal op de plek waar het over gaat.
- **Gebruik.** Twee tot vijf getallen die de kijker moet onthouden.
- **Mijd.** Bij meer dan acht getallen, dan leest niemand ze.
- **Gegevens.** `gegevens`.
- **Instellingen.** `toon`.
- **Schaal.** Continent tot stad.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G21, G17.
- **Journalistiek.** Het getal is precies dat van de bron, met de eenheid in de strook.
- **Techniek.** Getallen die elkaar raken, schuiven uiteen. Past dat niet, dan vervalt het minst belangrijke.
- **Voorbeeld.** `--soort G03`, inwoners per km² van het CBS.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G04 Geographic data focus

- **Doel.** Wijst het land aan dat de stem noemt, terwijl de rest rustig wordt.
- **Gebruik.** De stem noemt één of twee landen uit een vergelijking.
- **Mijd.** Als elk woord een ander land aanwijst. Onder een seconde is het onrust.
- **Gegevens.** Dezelfde `gegevens` op de kaart en in de visual.
- **Instellingen.** `focus` in het geo-effect, of een effect `focus` in de visual. Dan volgt de kaart vanzelf.
- **Schaal.** Gelijk aan G01, G02 en G05.
- **Composities.** `laag`, met de kaart erboven vrij.
- **Samen met.** G01, G02, G05 en E22.
- **Journalistiek.** Kaart en grafiek lezen uit één blok `gegevens` en kunnen elkaar niet tegenspreken.
- **Techniek.** De andere landen dimmen, ze verdwijnen niet.
- **Voorbeeld.** `--soort G04`, `--soort X1` en het bericht over Zuid-Korea.
- **Status.** In een echte aflevering, `2026-12-30-week-v3`.

### G05 Data flow

- **Doel.** Laat zien hoeveel er waarheen gaat.
- **Gebruik.** Geld, goederen of mensen met een bekend aantal per bestemming.
- **Mijd.** Als alleen het totaal bekend is. Gebruik dan G12 of één lijn zonder getal.
- **Gegevens.** `gegevens` met absolute waarden, en `midden`.
- **Instellingen.** `richting`, `maxDikte`, `duur`, `focus`.
- **Schaal.** Land tot wereld. Op de bol kies je een stand waarin begin en eind allebei te zien zijn.
- **Composities.** `laag`, `links`, `rechts` en `kaart` en `groot` als de stromen boven het beeld uitkomen.
- **Samen met.** Geldstromen of ranglijst met dezelfde `gegevens`.
- **Journalistiek.** Verdeel nooit zelf een totaal over landen. De lijn is geen gevlogen of gevaren route.
- **Techniek.** De dikte is recht evenredig, met een ondergrens van enkele pixels zodat een kleine stroom zichtbaar blijft.
- **Voorbeeld.** `--soort G05`, `--soort X1` en het bericht over Zuid-Korea.
- **Status.** In een echte aflevering, `2026-12-30-week-v3`.

### G06 Heatmap

- **Doel.** Laat zien waar iets zich ophoopt.
- **Gebruik.** Honderden losse plekken met echte coördinaten.
- **Mijd.** Bij minder dan ongeveer vijftig plekken, of als plekken bij een stad zijn geschat.
- **Gegevens.** Een geobestand met punten.
- **Instellingen.** `km` per vak, `grenzen`, `eenheid`.
- **Schaal.** Wereld, continent of groot land.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G27.
- **Journalistiek.** Veel meldingen kan ook betekenen dat er veel wordt gemeten. Zeg vanaf welke drempel geteld is.
- **Techniek.** Vakken van gelijke oppervlakte, geen vloeiende vlekken, want die suggereren metingen ertussen.
- **Voorbeeld.** `--soort G06`, aardbevingen in 2026 van de USGS.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

## Routes en verbindingen

### G07 Flight route

- **Doel.** Laat een vlucht zien.
- **Gebruik.** Vertrek en aankomst doen ertoe.
- **Mijd.** Als de afstand geen rol speelt.
- **Gegevens.** Twee punten of een vastgelegde track.
- **Instellingen.** `weg`, `voertuig`, `aankomstBij`, `maat`.
- **Schaal.** Land tot wereld.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G11, G12.
- **Journalistiek.** Zonder track is het `schematisch`. Dan staat er Schematic route in beeld.
- **Techniek.** Volgt de kortste weg over de bol, ook over de datumgrens.
- **Voorbeeld.** `--soort G07`.
- **Status.** In echte afleveringen, `2026-12-24-wereldweek`, de vlucht van Tel Aviv naar Florida, `2027-01-01-wereldweek`, ministers uit vijf landen naar Teheran, en `2027-01-01-wereldweek-mvp6-1`, dezelfde vluchten groter en als gepland. Ook technisch gedemonstreerd, met een berekende route.

### G08 Maritime route

- **Doel.** Laat een schip of handelsroute over zee zien.
- **Gebruik.** Goederen of schepen gaan van haven naar haven.
- **Mijd.** Als het vervoer niet per schip gaat of als dat niet bekend is.
- **Gegevens.** `geodata.py zeeroute` met `--via`, en `--dicht` voor een gesloten kanaal.
- **Instellingen.** `voertuig`, `aantal`, `rit`, `weg`.
- **Schaal.** Regio tot wereld.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G10, G11, G02.
- **Journalistiek.** Een berekende zeeroute is altijd `schematisch`. Het aantal scheepjes is geen telling.
- **Techniek.** De controle weigert meer dan 30 kilometer over land. Kanalen zijn uitgezonderd.
- **Voorbeeld.** `--soort G08` en het bericht over cacao.
- **Status.** In echte afleveringen, `2026-12-10-wereldweek`, `2026-12-17-wereldweek-mvp5`, `2026-12-17-wereldweek-mvp5-1`, `2026-12-17-wereldweek-mvp5-2`, `2026-12-17-wereldweek-mvp5-3`, `2026-12-24-wereldweek`, `2026-12-30-week-v3`, `2026-12-30-wereldweek`, `2026-12-30-wereldweek-v2`, `2026-12-30-wereldweek-v3`, `2026-12-30-wereldweek-v4`, `2026-12-30-wereldweek-v5`, `2026-12-31-wereldweek`, `2026-12-31-wereldweek-mvp3`, `2026-12-31-wereldweek-mvp3-def`, `2027-01-01-wereldweek-mvp6-1`, `2027-01-01-wereldweek-mvp6-2` en `2027-01-01-wereldweek-mvp6-3`, tankers door de Straat van Hormuz.

### G09 Ground route

- **Doel.** Laat een reis over weg of spoor zien.
- **Gebruik.** De echte weg is bekend.
- **Mijd.** Als je alleen begin en eind hebt en de weg ertoe doet.
- **Gegevens.** `geodata.py spoor`, `lijn` of `geojson`.
- **Instellingen.** `voertuig`, `aankomstBij`.
- **Schaal.** Stad tot land.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G11, G18.
- **Journalistiek.** `werkelijk` mag alleen met een vastgelegde weg.
- **Techniek.** De controle weigert meer dan 60 kilometer over zee. Controleer de lengte van een spoorlijn, het net bevat soms omwegen.
- **Voorbeeld.** `--soort G09`, spoor van Amsterdam naar Utrecht.
- **Status.** In echte afleveringen, `2026-12-30-wereldweek`, `2026-12-30-wereldweek-v2`, `2026-12-30-wereldweek-v3`, `2026-12-30-wereldweek-v4`, `2026-12-30-wereldweek-v5`, `2027-01-01-wereldweek`, `2027-01-01-wereldweek-mvp6-1`, `2027-01-01-wereldweek-mvp6-2` en `2027-01-01-wereldweek-mvp6-3`.

### G10 Route diversion

- **Doel.** Laat zien hoeveel langer de nieuwe weg is.
- **Gebruik.** Een weg valt weg en er is een ander.
- **Mijd.** Als niet bekend is waar het verkeer heen gaat.
- **Gegevens.** De oude en de nieuwe route.
- **Instellingen.** `dicht`, `omleiding` met `naam` voor de lengte.
- **Schaal.** Regio tot wereld.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G08, G09, G11.
- **Journalistiek.** Noem de lengte alleen als hij berekend of gemeld is.
- **Techniek.** De oude weg blijft als dunne lijn staan.
- **Voorbeeld.** `--soort G10`, Suez en om Afrika heen.
- **Status.** Alleen technisch gedemonstreerd, met een berekende route. De afsluiting in het voorbeeld is geen nieuws.

### G11 Route interruption

- **Doel.** Laat een verbinding wegvallen.
- **Gebruik.** Een grens, brug, kanaal of lijn gaat dicht.
- **Mijd.** Bij vertraging. Dicht is dicht.
- **Gegevens.** Een route en de plek van de blokkade.
- **Instellingen.** `dicht` met `tekst`. Met `"voorwerp": "versperring"` komt er een wegversperring en sluiten de auto's achter elkaar aan.
- **Schaal.** Stad tot wereld.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G08, G09, G22.
- **Journalistiek.** Zet de blokkade op de gemelde plek.
- **Techniek.** Voertuigen stoppen ervoor, het stuk erachter wordt grijs.
- **Voorbeeld.** `--soort G11`.
- **Status.** In echte afleveringen, `2027-01-01-wereldweek-mvp6-1`, `2027-01-01-wereldweek-mvp6-2` en `2027-01-01-wereldweek-mvp6-3`, een wegversperring op de weg naar het vliegveld van Beiroet. Ook technisch gedemonstreerd met het rode teken.

### G12 Multiple connections

- **Doel.** Laat zien dat één plek banden heeft met veel plekken.
- **Gebruik.** Een netwerk, vluchten vanaf één luchthaven.
- **Mijd.** Als er aantallen zijn. Kies dan G05.
- **Gegevens.** Per band twee punten.
- **Instellingen.** `trajecten`, tot twaalf.
- **Schaal.** Continent of wereld.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G03.
- **Journalistiek.** `abstract` rijdt of vaart nooit en krijgt Link, not a route.
- **Techniek.** Lijnen even dik en gestippeld.
- **Voorbeeld.** `--soort G12`.
- **Status.** In echte afleveringen, `2026-12-30-wereldweek`, `2026-12-30-wereldweek-v2`, `2026-12-30-wereldweek-v3`, `2026-12-30-wereldweek-v4`, `2026-12-30-wereldweek-v5`, `2027-01-01-wereldweek`, `2027-01-01-wereldweek-mvp6-1`, `2027-01-01-wereldweek-mvp6-2` en `2027-01-01-wereldweek-mvp6-3`.

## Ontwikkelingen in de tijd

### G13 Area expansion

- **Doel.** Laat zien hoe een gebied groeit.
- **Gebruik.** Minstens twee gemeten standen.
- **Mijd.** Als er één stand is. Dan is het een vlak met een oppervlakte en geen groei.
- **Gegevens.** `geodata.py vlak`, `lijn --vlak` of `geojson` per meetmoment.
- **Instellingen.** `stappen` met `tijd` en `waarde`, `overgang`, `kleur`.
- **Schaal.** Rif of wijk tot land.
- **Composities.** `kaart` is het best, daarna `laag`.
- **Samen met.** G16.
- **Journalistiek.** Tussen twee metingen teken je geen verloop, tenzij `schematisch` met label.
- **Techniek.** De vorige rand blijft dun staan. De controle vergelijkt km² met de vorm.
- **Voorbeeld.** `--soort G13`, Antelope Reef in vier metingen.
- **Status.** In echte afleveringen, `2026-12-30-wereldweek`, `2026-12-30-wereldweek-v2`, `2026-12-30-wereldweek-v3`, `2026-12-30-wereldweek-v4` en `2026-12-30-wereldweek-v5`.

### G14 Area reduction

- **Doel.** Laat zien hoe een gebied krimpt.
- **Gebruik.** Een meer, bos of front dat kleiner wordt.
- **Mijd.** Als het verschil een seizoen is en je dat niet zegt.
- **Gegevens.** Gelijk aan G13.
- **Instellingen.** Gelijk aan G13.
- **Schaal.** Rif of wijk tot land.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G16, G03.
- **Journalistiek.** Meet beide dagen op dezelfde manier.
- **Techniek.** Groei of krimp volgt uit de oppervlakte van de vormen, niet uit een instelling.
- **Voorbeeld.** `--soort G14`, het stuwmeer van Kachovka.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G15 Moving boundary

- **Doel.** Laat een rand verschuiven.
- **Gebruik.** Een kust, gletsjer of front met twee gemeten standen.
- **Mijd.** Als alleen een richting bekend is.
- **Gegevens.** Twee lijnen van `geodata.py vlak --lijn --kant`.
- **Instellingen.** `overgang`, `kleur`.
- **Schaal.** Tientallen tot honderden kilometers.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G16.
- **Journalistiek.** Een frontlijn uit een oorlog heeft een datum en een bron. Zet die in de strook.
- **Techniek.** Vloeiend bewegen mag alleen als `schematisch`.
- **Voorbeeld.** `--soort G15`, oever van het Urmiameer.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G16 Satellite timeline

- **Doel.** Laat een plek van boven echt veranderen.
- **Gebruik.** Bouw, brand, droogte of schade die op 10 meter per pixel te zien is.
- **Mijd.** Bij gebouwen of mensen, daarvoor is het beeld te grof.
- **Gegevens.** `geodata.py opname` met steeds hetzelfde vak. Het ruimere beeld voor de vlucht erheen en terug komt er vanzelf bij, zie `docs/camera.md`.
- **Instellingen.** Een tot acht `beelden`, `overgang`, `duur`. Eén beeld is er voor een plek in het nieuws die van dichtbij getoond wordt. De datum staat er dan bij, want een kale `luchtfoto` lijkt bewijs van na de gebeurtenis. Zet in de titel of het beeld van ervoor is.
- **Schaal.** Een vak van ongeveer 5 tot 50 kilometer.
- **Composities.** `kaart`. Een venster bedekt juist de verandering.
- **Samen met.** G13, G18.
- **Journalistiek.** Elk beeld heeft een datum. Een willekeurig perceel is geen bewijs.
- **Techniek.** Zelfde bron en zelfde helderheid, anders lijkt het weer op verandering. Volgt een tweede satellietbeeld, laat het dan een paar woorden eerder beginnen dan het eerste stopt. Anders flitst de gewone kaart ertussen. `overzicht.ts` meldt dat.
- **Voorbeeld.** `--soort G16` en het bericht over Antelope Reef.
- **Status.** In echte afleveringen, `2026-12-17-wereldweek-mvp5`, `2026-12-17-wereldweek-mvp5-1`, `2026-12-17-wereldweek-mvp5-2`, `2026-12-17-wereldweek-mvp5-3`, `2026-12-30-week-v3`, `2026-12-30-wereldweek`, `2026-12-30-wereldweek-v2`, `2026-12-30-wereldweek-v3`, `2026-12-30-wereldweek-v4`, `2026-12-30-wereldweek-v5`, `2027-01-01-wereldweek`, `2027-01-01-wereldweek-mvp6-1`, `2027-01-01-wereldweek-mvp6-2` en `2027-01-01-wereldweek-mvp6-3`.

### G17 Geographic reconstruction

- **Doel.** Laat zien wat waar en in welke volgorde gebeurde.
- **Gebruik.** Een ongeluk, vlucht of aanval met tijden en plekken.
- **Mijd.** Als de volgorde niet vaststaat.
- **Gegevens.** Per stap `tijd`, `tekst` en `plaats`.
- **Instellingen.** `lijn`, `onzeker` per stap.
- **Schaal.** Straat tot regio.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G09, G21.
- **Journalistiek.** De stippellijn is een volgorde en geen route. Wat niet bevestigd is, krijgt Unconfirmed.
- **Techniek.** Twee tot zeven stappen.
- **Voorbeeld.** `--soort G17`, de Ever Given.
- **Status.** In echte afleveringen, `2027-01-01-wereldweek-mvp6-1`, `2027-01-01-wereldweek-mvp6-2` en `2027-01-01-wereldweek-mvp6-3`, voor en tijdens het bestand in Oekraïne, met alleen de tijdbalk. Met plekken alleen in de demonstratie.

### G18 Infrastructure reveal

- **Doel.** Laat zien wat er gebouwd is.
- **Gebruik.** Een landingsbaan, dam, weg of spoorlijn.
- **Mijd.** Bij een plan zonder vastgesteld tracé.
- **Gegevens.** Een lijn, afgelezen op een beeld of uit een officiële kaart.
- **Instellingen.** `stappen` met `tijd` en `waarde`.
- **Schaal.** Hooguit enkele kilometers tot een land.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G16.
- **Journalistiek.** Zeg of het af, in aanbouw of gepland is.
- **Techniek.** De lijn groeit over zijn echte lengte.
- **Voorbeeld.** `--soort G18` en de landingsbaan op Antelope Reef.
- **Status.** In een echte aflevering, `2026-12-30-week-v3`.

## Grenzen, claims en afstanden

### G19 Disputed territory

- **Doel.** Laat zien dat een gebied omstreden is en tussen wie.
- **Gebruik.** Het conflict gaat over het gebied zelf.
- **Mijd.** Als er maar één partij wordt genoemd.
- **Gegevens.** `geodata.py betwist`. Met `--groep` voor losse eilanden.
- **Instellingen.** `partijen`, `stand`.
- **Schaal.** Eilandengroep tot land.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G20, G16.
- **Journalistiek.** Noem alle partijen, ook als de stem er twee noemt. Een claim is nooit een vaststaande grens. Een omtrek om eilanden is geen grens op zee.
- **Techniek.** Strepen in meer kleuren en een gestippelde rand.
- **Voorbeeld.** `--soort G19` en de Paraceleilanden.
- **Status.** In een echte aflevering, `2026-12-30-week-v3`.

### G20 Controlled territory

- **Doel.** Laat zien wie een gebied feitelijk in handen heeft.
- **Gebruik.** Controle en grens zijn niet hetzelfde.
- **Mijd.** Als de bron alleen een claim meldt.
- **Gegevens.** Een vlak met datum en bron.
- **Instellingen.** `partijen` met één naam, `stand`.
- **Schaal.** Regio tot land.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G15, G19.
- **Journalistiek.** Zet erbij wanneer het zo was. Controle is geen erkenning.
- **Techniek.** Een vlak met een onderbroken rand.
- **Voorbeeld.** `--soort G20`, Noord-Cyprus.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G21 Impact radius

- **Doel.** Laat zien hoe ver iets is of reikt.
- **Gebruik.** Een afstand die de kijker anders niet voelt.
- **Mijd.** Om schade te suggereren die niemand meldde.
- **Gegevens.** `plaats` en ringen in kilometers.
- **Instellingen.** `betekenis`, één tot drie `ringen`. Met `naar` wordt het een meetlijn met één getal, en dat is de gewone keuze voor een afstand. Een kring om een stad leest al snel als getroffen gebied.
- **Schaal.** Stad tot continent.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G17, G22.
- **Journalistiek.** `afstand` krijgt Distance only. `getroffen` mag alleen met een bron die dat gebied noemt.
- **Techniek.** Een echte cirkel op de bol.
- **Voorbeeld.** `--soort G21`.
- **Status.** In echte afleveringen, `2027-01-01-wereldweek`, een ring van 10 kilometer rond Beiroet, en `2027-01-01-wereldweek-mvp6-1`, `2027-01-01-wereldweek-mvp6-2` en `2027-01-01-wereldweek-mvp6-3`, dezelfde afstand als meetlijn.

### G22 Restricted zone

- **Doel.** Laat zien waar je niet mag komen.
- **Gebruik.** Een afgesloten luchtruim, ramp- of vaarzone.
- **Mijd.** Als de grens van de zone niet bekend is.
- **Gegevens.** Een vlak of een straal.
- **Instellingen.** `stand`, `partijen` voor wie het instelde.
- **Schaal.** Wijk tot land.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G11, G21.
- **Journalistiek.** Noem wie de zone instelde en wanneer.
- **Techniek.** Schuine arcering met een vaste rand.
- **Voorbeeld.** `--soort G22`, de zone rond Tsjernobyl in 1986.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G23 Geographic comparison

- **Doel.** Laat een onbekende grootte voelen.
- **Gebruik.** Een gebied is groter of kleiner dan mensen denken.
- **Mijd.** Als vergelijking tussen landen die een oordeel lijkt.
- **Gegevens.** `van` en `naar`.
- **Instellingen.** `naam`, `kleur`.
- **Schaal.** Elke schaal.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G13.
- **Journalistiek.** Kies een plek die de kijker kent en niet een die het verschil overdrijft.
- **Techniek.** Draait de vorm over de bol, dus de oppervlakte blijft gelijk.
- **Voorbeeld.** `--soort G23`, Groenland op Afrika.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

## Natuurverschijnselen

### G24 Volcanic eruption

- **Doel.** Laat zien welke berg uitbarst en waar.
- **Gebruik.** Een vulkaan in het nieuws.
- **Mijd.** Als je beeld hebt en de plek al duidelijk is.
- **Gegevens.** `plaats` en `fasen` op gesproken woorden.
- **Instellingen.** `maat`, `fasen` met rust, rook en uitbarsting.
- **Schaal.** Eiland of regio.
- **Composities.** `laag`, `links`, `rechts` en `kaart` en `groot`.
- **Samen met.** G16, G21.
- **Journalistiek.** Een tekening, dus `illustratief`. De tekening zegt niets over de hoogte van de pluim of de weg van de lava.
- **Techniek.** De berg staat op schaal van het scherm en niet van de kaart.
- **Voorbeeld.** `--soort G24` en Kīlauea.
- **Status.** In een echte aflevering, `2026-12-30-week-v3`.

### G25 Wildfire

- **Doel.** Laat zien welk gebied is verbrand.
- **Gebruik.** Een gemeten brandgebied.
- **Mijd.** Tijdens de brand zonder meting. Dan alleen de plek.
- **Gegevens.** `geodata.py geojson` met een officiële omtrek of `vlak --meet brand`.
- **Instellingen.** `textuur` brand, `stappen`.
- **Schaal.** Wijk tot regio.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G13, G16.
- **Journalistiek.** De omtrek is wat verbrandde, niet elk huis erin.
- **Techniek.** Een rustige gloed langs de rand, geen vlammen.
- **Voorbeeld.** `--soort G25`, de Palisades Fire.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G26 Flooding

- **Doel.** Laat zien hoe ver het water kwam.
- **Gebruik.** Een overstroming met satellietbeeld.
- **Mijd.** Onder wolken, dan meet je niets.
- **Gegevens.** `geodata.py vlak --meet water` voor en na. Bruin water met veel slib valt daarmee weg, gebruik dan `--meet rivier`. Ligt de plek op de rand van twee opnamen van dezelfde dag, geef ze dan allebei aan `--scene` mee, met een komma. Dat werkt bij `opname` en bij `vlak`.
- **Instellingen.** `textuur` water, `stappen`.
- **Schaal.** Regio.
- **Composities.** `kaart` en `laag`.
- **Samen met.** G16, G13.
- **Journalistiek.** Water op beeld kan ook een rijstveld of meer zijn. Laat de gewone stand zien.
- **Techniek.** Een beeld heeft een rand. Noem het een deel van de streek als de overstroming doorloopt.
- **Voorbeeld.** `--soort G26`, een deel van Sindh.
- **Status.** In echte afleveringen, `2026-12-30-wereldweek`, `2026-12-30-wereldweek-v2`, `2026-12-30-wereldweek-v3`, `2026-12-30-wereldweek-v4` en `2026-12-30-wereldweek-v5`.

### G27 Earthquake

- **Doel.** Laat zien waar het beefde en wat erna kwam.
- **Gebruik.** Een aardbeving met magnitude en plek.
- **Mijd.** Om de schade te tonen. Dat zegt de magnitude niet.
- **Gegevens.** `plaats`, `magnitude`, naschokken uit de USGS.
- **Instellingen.** `diepte`, `naschokkenBij`.
- **Schaal.** Stad tot regio.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G06, G21.
- **Journalistiek.** De ringen zijn geen getroffen gebied.
- **Techniek.** Golven lopen uit en stoppen. De maat van een naschok volgt zijn magnitude.
- **Voorbeeld.** `--soort G27`, Kamtsjatka 2025.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G28 Storm track

- **Doel.** Laat zien waar een storm was en waar hij heen kan.
- **Gebruik.** Een orkaan of tyfoon met een officiële verwachting.
- **Mijd.** Als de verwachting ouder is dan een dag.
- **Gegevens.** Punten met tijd, kracht en onzekerheid.
- **Instellingen.** `straal`, `nuBij`, `verwacht`.
- **Schaal.** Regio tot oceaan.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G21.
- **Journalistiek.** De kegel is waar het midden heen kan en niet hoe breed de storm is.
- **Techniek.** De verwachting is gestippeld en komt uit het bulletin.
- **Voorbeeld.** `--soort G28`, orkaan Melissa van NOAA.
- **Status.** In de demonstratie met echte gegevens. Nog niet in een aflevering.

### G29 Weather front

- **Doel.** Laat weer over een land trekken.
- **Gebruik.** Een omslag die de kijker merkt.
- **Mijd.** Bij gewoon weer zonder gevolg.
- **Gegevens.** Twee lijnen met evenveel punten.
- **Instellingen.** `front`, `duur`.
- **Schaal.** Land tot continent.
- **Composities.** `laag`, `links`, `rechts` en `kaart`.
- **Samen met.** G03.
- **Journalistiek.** Zonder officiële weerkaart is het `illustratief`.
- **Techniek.** De tekens staan aan de kant waar het front heen gaat.
- **Voorbeeld.** `--soort G29`.
- **Status.** Alleen technisch gedemonstreerd, met een illustratie.

## Grenzen van de bibliotheek

- Satellietbeeld heeft 10 meter per pixel. Losse huizen, voertuigen en mensen zijn niet te zien.
- Bewolking bepaalt welke dagen bruikbaar zijn. Kijk elk beeld zelf na.
- Niet zelfstandig te kiezen zonder extra onderzoek zijn G15 bij een oorlogsfront, G20, G22 en G25 tijdens een lopende brand. Daar ontbreekt meestal een vrije en actuele omtrek.
- Labels van kleine landen naast elkaar passen niet altijd. Het minst belangrijke vervalt, de lijn blijft.
- Een foto die aan een plek op de bol vastzit en 3D-grafieken uit een land horen bij fase 2C.
