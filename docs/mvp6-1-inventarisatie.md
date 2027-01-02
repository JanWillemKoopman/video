# Inventarisatie voor MVP 6.1

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

Gemaakt op 1 januari 2027, vóór de regie van MVP 6.1. De tellingen komen uit de 27 nieuwsafleveringen in `afleveringen/`, zonder MVP 6.1 zelf. Veel daarvan zijn versies van dezelfde week, dus het aantal films zegt meer over gewoonte dan over afwisseling. Dit is een momentopname. De levende lijst staat in `docs/kaartobjecten.md`.

## Het oordeel

**MVP 6 had weinig bewegende voorwerpen door de regie en de instructies, en pas op de derde plaats door de techniek.** De tekeningen, routes en controles waren er al. Ze kwamen te laat in beeld bij het maken.

| Oorzaak | Gewicht | Wat er gebeurde | Opgelost |
| --- | --- | --- | --- |
| Eigen redactionele keuzes | Groot | Ik vulde eerst 17 clips in de vensters en zocht daarna iets voor de kaart. Ik koos in alle zes de visuals voor `video`, en wat er aan kaartscènes was duurde hooguit vijf seconden | Het visuele plan komt nu vóór het zoeken naar clips |
| Volgorde in de skill | Groot | Stap 2 zei "Begin met bewegend beeld". De bibliotheek kwam pas in stap 4 en 7, toen de montage al vaststond | Volgorde in de skill omgedraaid, met de bibliotheek in stap 2 |
| VIDEO FIRST | Middel | Het percentage video werd gemeten en had een streefwaarde. Voor de kaart bestond niets vergelijkbaars | Richtlijn voor de kaart in `config/format.json` en een eigen meting. VIDEO FIRST blijft |
| Automatische camera | Middel | Hij bleef tot 12 graden schuin. Een bus wordt dan een streep, dus een voertuig kiezen loonde niet | `kantel` in `toon`, ook boven een satellietbeeld |
| Ritmecontrole | Klein | Een lopende clip telt als beweging. Een kaart zonder verhaal kwam daardoor ongemerkt door | `regie.ts` meet nu hoelang de kaart niets toevoegt |
| Meting van kaartanimaties | Klein | Een rookwolk, satellietbeeld en cirkel telden als animatie. MVP 6 kreeg er zo acht, terwijl er vier iets uitlegden | Acht aparte tellingen |
| Ontmoedigende zinnen | Klein | "Minder is beter", "Dan is dat genoeg" en "Forceer dat niet" stonden in vier bestanden, zonder tegenhanger | Herschreven. Versiering blijft verboden |
| Schermruimte en tijd | Klein | Het venster vult de onderste helft en een bericht duurt twintig seconden. Dat vraagt kiezen, maar MVP 5.1 had met dezelfde vensters wel grote bussen | Het venster gaat weg als de kaart vertelt |
| Ontbrekende voorwerpen | Klein | Alleen de Cubaanse drone, een wegversperring en een herkenbaar Teheran misten echt | Gebouwd |

De busjes waren in MVP 6 klein omdat ik één bus per land koos op 11 graden schuin, naast een open venster. In MVP 5.1 tot en met 5.3 waren het twee rijen van tien, op 40 graden en zonder venster.

## Voorwerpen en gebouwen

"Nu overwogen" betekent dat het in een lijst staat die een nieuwe sessie leest vóór het zoeken naar clips. Vóór MVP 6.1 stond alles pas ná de clips in de werkwijze. Alles in deze tabel is technisch beschikbaar.

| Naam | Functie en nieuws | Eerder gebruikt | In MVP 6 | In MVP 6.1 | Nu overwogen | Verbetering nodig |
| --- | --- | --- | --- | --- | --- | --- |
| `tanker` | Olie, zeestraat | 35 in 14 | Nee | 1 | Ja | Nee |
| `schip` | Handel en marine | 3 in 3 | Nee | Nee | Ja | Ja, containerschip en marineschip zijn nu hetzelfde schip |
| `vliegtuig` | Reizen, diplomatie | 4 in 4 | 1 | 1 | Ja | Nee |
| `jet` | Luchtaanval | 19 in 10 | Nee | Nee | Ja | Nee |
| `helikopter` | Redding, leger | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `drone` | Aanval, verkenning | 12 in 12 | 1 | 1 | Ja | Nee |
| `vleugeldrone` | Het Cubaanse type | Nooit | Nee | 1 | Ja | Nieuw |
| `raket` | Raketaanval | 21 in 16 | Nee | Nee | Ja | Nee |
| `touringcar` | Gevangenenruil, evacuatie | Nooit | Nee | 2 | Ja | Nieuw |
| `bus` | Stadsvervoer | 9 in 5 | 1 | Nee | Ja | Vervangen door de touringcar waar de bus groot in beeld komt |
| `auto` | Verkeer | 8 in 2 | Nee | 1 | Ja | Nee |
| `vrachtwagen` | Goederen, hulp | 4 in 2 | Nee | Nee | Ja | Nee |
| `politieauto` | Politie | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `tank` | Leger | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `trein` | Spoor | 2 in 2 | Nee | Nee | Ja | Nee |
| `versperring` | Weg of grens dicht | Nooit | Nee | 1 | Ja | Nieuw |
| `munt` | Geld | 12 in 2 | Nee | Nee | Ja | Nee |
| `doos` | Goederen, hulp | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `chip` | Techniek | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `bal` | Sport | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `fabriek` | Industrie | 13 in 7 | Nee | Nee | Ja | Nee |
| `werf` | Scheepswerf, haven | Nooit | Nee | 1 | Ja | Nieuw |
| `haven` | Handel | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `stad` | Een stad als doel | 11 in 5 | Nee | Nee | Ja | Nee |
| `parlement` | Besluiten | 2 in 1 | Nee | Nee | Ja | Nee |
| `ambassade` | Diplomatie | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `datacentrum` | Techniek | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `stadion` | Sport | Nooit | Nee | Nee | Ja | Nog beoordelen met nieuws |
| `azadi` | Teheran | Nooit | Nee | 1 | Ja | Nieuw |

## Handelingen op de kaart

| Naam | Functie en nieuws | Eerder gebruikt | In MVP 6 | In MVP 6.1 | Nu overwogen | Verbetering nodig |
| --- | --- | --- | --- | --- | --- | --- |
| `eenheden` | Groep voertuigen die aankomt, rijdt, cirkelt of staat | 61 in 13 | Nee | 3 | Ja | Nu met `bijschrift` |
| `aanval` | Vlucht met inslag | 50 in 18 | 1 | 1 | Ja | Nu met `bijschrift` |
| `boog` | Telefoontje, dreiging, band die breekt | 56 in 21 | 1 | 1 | Ja | Nee |
| `bouwsel` | Gebouw dat omhoogkomt | 26 in 11 | Nee | 2 | Ja | Nu met `bijschrift` |
| `knal` | Ontploffing en rook | 31 in 9 | 2 | Nee | Ja | Terughoudend gebruiken |
| `rook` | Brand die blijft | 6 in 5 | Nee | Nee | Ja | Nee |
| `zone` | Gebied met gevaar of onzekerheid | 79 in 21 | 4 | 1 | Ja | Nu met de stille rand `ongeveer` |
| `stempel` | Uitkomst of bewering | 55 in 18 | 7 | 10 | Ja | Nu met de naam van de spreker |
| `vlag` | Landen als partij | 12 in 3 | Nee | Nee | Ja | Nee |
| `oordeel` | Landen voor of tegen | 6 in 2 | Nee | Nee | Ja | Nee |
| `sterren` | Europese Unie | 9 in 5 | Nee | Nee | Ja | Nee |
| `luchtfoto` | Een plek voor en na | 29 in 6 | Nee | Nee | Ja | Nee |
| `route` | Trein of weg | 4 in 2 | Nee | Nee | Ja | Nee |
| `netwerk` | Wie bij wie hoort | 2 in 2 | Nee | Nee | Ja | Nee |

`storm`, `meteoren`, `tekens`, `dartbord`, `val` en `front` zijn er ook en blijven voor bijzondere gevallen.

## De 29 geografische effecten

Alle 29 werken, met bron en controle. Waar ze goed voor zijn staat in `docs/map-effects.md`.

| Nr | Naam | Gebruik het voor | Afleveringen vóór 6.1 | In MVP 6 | In MVP 6.1 | Verbetering nodig |
| --- | --- | --- | --- | --- | --- | --- |
| G01 | Country data fill, `waarden` | landen of regio's vergelijken op een relatieve waarde | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G02 | Proportional symbols, `waarden` | absolute aantallen op hun plek | 2 | Nee | Nee | Nee |
| G03 | Geographic numbers, `waarden` | een paar exacte getallen op hun plek | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G04 | Geographic data focus, `waarden` | één land uit een vergelijking lichten en daarna weer alles tonen | 1 | Nee | Nee | Nee |
| G05 | Data flow, `stromen` | geld, goederen of mensen, met een dikte die klopt met de hoeveelheid | 1 | Nee | Nee | Nee |
| G06 | Heatmap, `dichtheid` | waar honderden echte plekken dicht op elkaar liggen | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G07 | Flight route, `reis` | een vlucht tussen twee plekken | 2 | Ja | Ja | Nee |
| G08 | Maritime route, `reis` | een schip of zeeroute, altijd over water | 15 | Nee | Ja | Nee |
| G09 | Ground route, `reis` | een weg of spoorlijn | 6 | Ja | Ja | Nee |
| G10 | Route diversion, `reis` | een nieuwe weg omdat de oude niet meer kan | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G11 | Route interruption, `reis` | een verbinding die wegvalt | Nooit | Nee | Ja | Gedaan, met een versperring en een rij auto's |
| G12 | Multiple connections, `reis` | één plek met banden naar meer plekken | 6 | Ja | Ja | Nee |
| G13 | Area expansion, `ontwikkeling` | een gebied dat groeit | 5 | Nee | Nee | Nee |
| G14 | Area reduction, `ontwikkeling` | een gebied dat krimpt | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G15 | Moving boundary, `ontwikkeling` | een kust, front of gletsjerrand die verschuift | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G16 | Satellite timeline, `satelliet` | een plek die van boven zichtbaar verandert | 11 | Ja | Ja | Nee |
| G17 | Geographic reconstruction, `reconstructie` | wat er waar en in welke volgorde gebeurde | Nooit | Nee | Ja | Nee, nu voor het eerst gebruikt |
| G18 | Infrastructure reveal, `ontwikkeling` | een weg, spoorlijn, dam of landingsbaan die ontstaat | 1 | Nee | Nee | Nee |
| G19 | Disputed territory, `status` | een gebied dat meer partijen claimen | 1 | Nee | Nee | Nee |
| G20 | Controlled territory, `status` | wie een gebied feitelijk in handen heeft | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G21 | Impact radius, `straal` | hoe ver iets is of reikt | 1 | Ja | Ja | Gedaan, met een meetlijn in plaats van een kring |
| G22 | Restricted zone, `status` | een gebied waar je niet in mag | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G23 | Geographic comparison, `vergelijk` | de grootte van een onbekend gebied naast een bekend gebied | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G24 | Volcanic eruption, `vulkaan` | een vulkaan die rookt of uitbarst | 1 | Nee | Nee | Nee |
| G25 | Wildfire, `ontwikkeling` | verbrand gebied volgens een meting | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G26 | Flooding, `ontwikkeling` | ondergelopen gebied volgens een meting | 5 | Nee | Nee | Nee |
| G27 | Earthquake, `beving` | waar een aardbeving was en wat erna kwam | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G28 | Storm track, `stormbaan` | waar een storm was en waar hij heen kan | Nooit | Nee | Nee | Nog beoordelen met nieuws |
| G29 | Weather front, `weerfront` | weer dat omslaat en over een land trekt | Nooit | Nee | Nee | Nog beoordelen met nieuws |

## De 36 visuals boven de kaart

Ze zijn allemaal gebouwd. Wat ze doen en welke gegevens ze vragen staat in `docs/visuals.md`. Ze worden overwogen bij elk storyboard.

| Visual | Voor | Eerder gebruikt | In MVP 6 | In MVP 6.1 |
| --- | --- | --- | --- | --- |
| `video` | actie in beschikbaar beeld | 132 in 19 | 6 | 7 |
| `foto` | één duidelijk fotomoment | 30 in 11 | Nee | Nee |
| `portret` | iemand introduceren | 3 in 3 | Nee | Nee |
| `duo` | twee hoofdpersonen tegenover elkaar | 4 in 4 | Nee | Nee |
| `quote` | een letterlijke uitspraak | 7 in 6 | Nee | Nee |
| `object` | onderdelen van een voorwerp uitleggen | Nooit | Nee | Nee |
| `post` | een bericht op sociale media zelf | 3 in 3 | Nee | Nee |
| `artikel` | één publicatie | 10 in 9 | Nee | Nee |
| `document` | een passage uit een officieel stuk | Nooit | Nee | Nee |
| `bronnen` | verschillende publicaties naast elkaar | Nooit | Nee | Nee |
| `kop` | een onderwerp of begrip aankondigen | 1 in 1 | Nee | Nee |
| `tijdlijn` | de volgorde van gebeurtenissen | 7 in 7 | Nee | Nee |
| `kerncijfer` | één getal waar het om draait | 20 in 13 | Nee | Nee |
| `groei` | verschil tussen twee meetmomenten | 5 in 4 | Nee | Nee |
| `trend` | een ontwikkeling in de tijd | Nooit | Nee | Nee |
| `versus` | twee waarden in dezelfde eenheid | Nooit | Nee | Nee |
| `ranglijst` | volgorde op grootte | 3 in 3 | Nee | Nee |
| `aandeel` | een deel van een groep | 4 in 4 | Nee | Nee |
| `reisroute` | een reis met tussenstops | Nooit | Nee | Nee |
| `omleiding` | het gevolg van een omleiding | Nooit | Nee | Nee |
| `bereik` | afstand rond een plek | Nooit | Nee | Nee |
| `netwerk` | samenwerking of eigendom | Nooit | Nee | Nee |
| `geldstromen` | de verdeling van één bedrag | 1 in 1 | Nee | Nee |
| `schaal` | oppervlaktes vergelijken | Nooit | Nee | Nee |
| `ring` | de samenstelling van één geheel | 1 in 1 | Nee | Nee |
| `raming` | onzekerheid rond een schatting | Nooit | Nee | Nee |
| `intensiteit` | pieken per tijdvak | Nooit | Nee | Nee |
| `waterval` | van beginbedrag naar eindbedrag | Nooit | Nee | Nee |
| `positie` | wie stijgt of daalt | Nooit | Nee | Nee |
| `spreiding` | hoe ver metingen uiteen liggen | Nooit | Nee | Nee |
| `deadline` | tijd tot een vast moment | Nooit | Nee | Nee |
| `mijlpaal` | voortgang naar een doel | Nooit | Nee | Nee |
| `audio` | een geluidsfragment dat ertoe doet | Nooit | Nee | Nee |
| `score` | een wedstrijduitslag | Nooit | Nee | Nee |
| `feitencheck` | een controleerbare bewering toetsen | Nooit | Nee | Nee |
| `scenario` | wat er kan gebeuren na een beslissing | Nooit | Nee | Nee |

In beide versies van deze week is elke visual een clip. Dat past bij dit nieuws: er was geen cijferreeks die een grafiek vroeg en de verklaringen werken beter op de kaart. In MVP 4 en MVP 6 is dat twee keer gewoonte geweest, dus een volgende aflevering hoort `tijdlijn`, `quote` en `duo` echt te overwegen.

## Composities

| Compositie | Eerder gebruikt | In MVP 6 | In MVP 6.1 |
| --- | --- | --- | --- |
| `kaart` | Nooit | Nee | Nee |
| `laag` | 71 in 17 | Nee | Nee |
| `groot` | 39 in 13 | Nee | Nee |
| `midden` | 7 in 6 | Nee | Nee |
| `links` | Nooit | Nee | Nee |
| `rechts` | 2 in 1 | Nee | Nee |
| `held` | 2 in 2 | Nee | Nee |
| `portretcitaat` | Nooit | Nee | Nee |
| `tweetal` | Nooit | Nee | Nee |
| `detail` | 3 in 3 | Nee | Nee |
| `stapel` | Nooit | Nee | Nee |
| `voorwerp` | Nooit | Nee | Nee |
| `compact` | 13 in 5 | Nee | Nee |
| `staand` | 9 in 6 | Nee | Nee |
| `venster` | 47 in 5 | 6 | 7 |

`kaart` telt hier als nooit, omdat alleen de kaart wordt vastgelegd in `alleenKaart`. In de weekaflevering staat elke clip vast in `venster`. Dat blijft zo.

## Camera en controles

| Onderdeel | Beschikbaar | In MVP 6 | Nu |
| --- | --- | --- | --- |
| Automatische camera, 2C.1 | Ja | Ja, zonder merkbare kanteling | Met `kantel` waar een voertuig of gebouw staat |
| Labelplaatsing | Ja | Ja | Houdt ook het bijschrift en de naam boven een stempel vrij |
| Controle van geo-effecten | Ja | Ja | Ongewijzigd, met de meetlijn erbij |
| Controle op voorwerpen | Nee | Nee | `src/objectcontrole.ts`: maat, vrij zicht, kanteling, water en drukte |
| Visuals die aan een plek vastzitten, camera die een voertuig volgt, 3D | Nee, 2C.2 en later | Nee | Blijft gepauzeerd |
