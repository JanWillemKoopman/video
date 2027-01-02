# Praktijktest van de automatische camera, 31 december 2026

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

`2026-12-30-wereldweek-v4` tegenover `2026-12-30-wereldweek-v3`. Tekst, stem, woordtijden, ondertitels, beelden, bronnen en volgorde zijn gelijk. Een test bewaakt dat. Alleen de camera verschilt, met twee gevolgen daarvan: het geluid van een vlucht is zachter en het water bij Asunción golft duidelijker. Hoe de camera werkt, staat in `docs/camera.md`.

## Uitkomst

| Gemeten over de hele film | v3, met de hand | v4, automatisch |
| --- | --- | --- |
| Standen in het bestand | 17 met de hand | 13 uitgerekend, 0 met de hand |
| Onderwerp vrij en groot genoeg, van de tijd dat de camera stilstaat | 88% | 98% |
| Langste tijd dat het onderwerp niet goed te zien is | 3,7 s | 0,9 s |
| Camerabewegingen binnen de berichten | 14 | 10 |
| Fouten | 2 | 0 |
| Waarschuwingen | 4 | 1 |

De maatstaf is van hetzelfde systeem dat de camera kiest. De score van v4 is dus geen onafhankelijk oordeel. De twee fouten van v3 zijn wel met het blote oog te zien: Kyiv stond anderhalve seconde achter de foto, en de camera bewoog terwijl het satellietbeeld van november naar december ging.

## Per shot

| Bericht | Vanaf | Mogelijkheden | Breedte | Handwerk |
| --- | --- | --- | --- | --- |
| Cuba | begin | CAM06, CAM11, CAM12 | 1.383 km | Geen |
| Cuba | "Fighter" | CAM07, CAM12, CAM14 | 6,4 km | Geen |
| Cuba | "Cuba calls" | CAM06, CAM09, CAM11, CAM15 | 1.941 km | Geen |
| Paraguay | begin | CAM07, CAM12 | 16,3 km | Geen |
| Paraguay | "This was" | CAM08, CAM12, CAM13 | 27,9 km | Geen |
| Paraguay | "It's linked" | CAM01, CAM05, CAM08, CAM15 | 14.200 km | Geen |
| Oekraïne | begin | CAM03, CAM12 | 2.112 km | Geen |
| Oekraïne | "Russia and" | CAM06, CAM10, CAM12 | 1.075 km | Geen |
| Oekraïne | "But" | CAM05, CAM11, CAM16 | 1.579 km | Geen |
| Jemen | begin | CAM04, CAM09, CAM11, CAM12 | 3.065 km | Geen |
| Jemen | "that controls" | CAM05, CAM11, CAM12, CAM14 | 470 km | Geen |
| Jemen | "They've again" | CAM05, CAM10, CAM11, CAM15 | 1.850 km | Geen |
| Jemen | "That's the short" | CAM01, CAM06, CAM10, CAM15 | 11.779 km | Geen |

Geen handwerk betekent geen enkele stand en geen `toon`. Er zijn tijdens de proef wel regels in het systeem zelf verbeterd, zie Wat er onderweg misging. Die regels gelden voor elke film.

## Per verhaal

| Verhaal | Beter dan v3 | Niet beter of slechter |
| --- | --- | --- |
| Cuba | Florida blijft bij de eerste zin in beeld. De werf en de foto staan elk vrij. Drie rustige standen in plaats van vier | De zoom van land naar werf is groot en gaat snel, net als in v3 |
| Paraguay | Eén kader voor november en december, muurvast | De film opent meteen op Asunción. Zuid-Amerika is alleen tijdens de vlucht te zien |
| Oekraïne | Kyiv is te zien bij de gevangenenruil. Bij de raketten staat het hele land in beeld | De eerste seconde valt een deel van Oekraïne achter de kop, en het land staat daar kleiner dan in v3. Bij 0:47 en 0:50 raken "350 Ukrainians" en "Belarus" elkaar net. In v3 stonden ze los. Dat is de prijs voor een zichtbaar Kyiv |
| Jemen | De havens staan samen groot in beeld, waar v3 bijna anderhalf keer zo ver weg stond. De bol draait door terwijl de route verschijnt | Het verschil met v3 is hier het kleinst |

## Nieuwe situaties

`scripts/camerademo.ts` toont twaalf situaties die in geen aflevering voorkomen, zonder één coördinaat voor de camera. Er waren geen fouten.

| Situatie | Uitslag |
| --- | --- |
| Klein eiland, Malta | Goed. Sicilië staat erbij, zodat je ziet waar het ligt |
| Groot land, Rusland, over de datumgrens | Goed |
| Lang en smal land, Chili | Goed |
| Benelux | Goed |
| Moskou naast een groot portret | Goed. De stad staat vrij boven het portret, met de grens van Rusland als houvast |
| Route van Johannesburg naar São Paulo | Goed |
| Griekenland achter een visual die krimpt en verhuist | Goed. De camera staat meteen goed voor de eindmaat van de foto en hoeft niet te bewegen. Zolang de foto groot is, is 93% van het land te zien |
| Twee satellietbeelden van de Maas | Goed. Buiten Nederland heeft het beeld een wit stuk, want de opname houdt daar op |
| Fiji en Samoa, aan weerszijden van de datumgrens | Goed |
| Van detail naar bol, Rotterdam | Redelijk, oordeel 0,63. Een stad op een hele bol blijft een stip |
| Van werelddeel naar land naar stad, Nairobi | Beschreven met `toon`. Het middelste shot staat maar 1,1 seconde stil, want de zin is kort |
| Longyearbyen, bij de pool | Goed |

Getest en bewust onmogelijk: Madrid en Wellington samen op één bol. Het systeem meldt dat als fout.

## Wat er onderweg misging

| Gezien | Oorzaak | Oplossing |
| --- | --- | --- |
| De namen rond Belarus lagen over elkaar | De camera kende alleen de punten en niet de ruimte van hun namen | De namen tellen mee, op dezelfde plek als in de film |
| De camera kwam nauwelijks dichterbij van Kenia naar Nairobi | Beide standen waren los van elkaar goed | Na een land komt een stad minstens 2,2 keer dichterbij |
| Moskou verdween in heel Rusland | Het land telde altijd mee als omgeving | Alleen landen tot 1.300 kilometer straal zijn omgeving |
| Kreta en Sardinië vielen buiten hun land | Alles op afstand gold als ver weg | Flinke eilanden mogen verder weg liggen |
| De filmcontrole vond drie momenten waarop alleen de ondertitel bewoog | De nieuwe camera stond rustiger dan de oude | Een bol draait door en het water golft duidelijker. De controle zelf is niet aangepast |
| Het geluid van een vlucht zat 7 dB van een woord, de grens is 9 | De camera vertrekt nu vlak voor het woord | Dat geluid is bij de automatische camera 30 procent zachter |

## Controles

| Controle | Uitslag |
| --- | --- |
| `npm test` en `npx tsc --noEmit` | 123 tests geslaagd, geen typefouten |
| `controle.py` op v4 | 23 keer OK, geen fouten |
| `beweging.py` | Geen passage waarin alleen de ondertitel beweegt |
| `geluid.py --controle` | Elk woord minstens 9 dB boven de geluiden |
| Oude afleveringen | De camerapaden van alle 17 zijn gelijk gebleven. Negen ervan bewaakt een vaste test |
| Referentie v3 | Bestand onveranderd, zelfde sha256 als voor deze fase |
| Rendertijd | 349 en 332 s, v3 deed 352 s |
| Geheugen, hoogste stand | 8,5 GB, v3 9,4 GB |
| Herhaalbaarheid | De berekende camera is bij elke keer rekenen gelijk. Twee volledige renders van v4 tonen hetzelfde, maar zijn niet tot op de pixel gelijk. Het grootste verschil is 39 dB, compressieruis tijdens de zoom over Havana. Een fragment van v3 had hetzelfde soort ruis, dus dat is niet nieuw |
| Telefoonformaat | De film is per seconde bekeken op 180 pixels breed en zestien momenten op 360 |
| Publiceren | Niet gedaan. Alle foto's en clips zijn nog concept en wachten op vrijgave |

v3 is één keer gemeten, dus het kleine verschil in tijd zegt niets. De camera maakt een render in elk geval niet trager. Bewegend beeld is beoordeeld met reeksen stilstaande beelden en metingen, niet door naar de film met geluid te kijken.

## Antwoord op de vragen

1. **Is de video beter geworden?** Ja, op Oekraïne en Paraguay duidelijk, want daar zijn twee echte fouten weg. Cuba is rustiger. Jemen was al goed en is ongeveer gelijk. De eindindruk van de film verandert minder dan de cijfers doen vermoeden.
2. **Welke bewegingen leveren het meest op?** Uitzoomen van detail naar geheel (CAM15), het vaste kader bij satellietbeelden (CAM13) en de uitsnede die rekent met de foto (CAM12).
3. **Welke voegen weinig toe?** CAM02 kwam in de aflevering niet voor en alleen in de demonstratie. CAM05 en CAM08 zijn technisch hetzelfde, net als CAM09 en CAM10. CAM16 werd één keer gebruikt.
4. **Hoeveel instellingen waren er nodig?** Zeventien standen met vijf of meer getallen in v3. Nu nul.
5. **Hoeveel shots zijn automatisch bruikbaar?** Alle dertien, waarvan één met een waarschuwing.
6. **Welke vragen nog handwerk?** Geen in deze film. Een aanloop van werelddeel naar stad moet je beschrijven, omdat de tekst dat niet zegt.
7. **Werkt het bij nieuwe situaties?** Bij tien van de twaalf goed zonder iets te beschrijven. Rotterdam op de bol is matig en Nairobi vroeg om `toon`.
8. **Blijven de belangrijkste locaties zichtbaar?** Bijna altijd. Oekraïne ligt één seconde deels achter de kop.
9. **Werken camera en composities samen?** Ja, de camera volgt elke compositie. Andersom nog niet: hij noemt een betere plek voor een visual en verandert hem niet.
10. **Past de opbouw bij 2C.2 tot en met 2C.5?** (Nummering van voor 31 december, de visuele regie heet nu 2C.8.) Ja. 2C.3 vraagt het meeste, want een shot heeft nu één stand en moet dan een rij standen krijgen.
11. **Wat moet eerst?** Namen die elkaar raken. In 2C.2 komen er lijnen en beelden bij, dus dan wordt het drukker. Los dat op in de plaatsing van namen, voordat er meer op de kaart komt.
12. **Volgende stap?** Eerst deze film op een telefoon beoordelen, met Oekraïne vanaf 0:41 en de draaiende bol vanaf 0:34 en 1:18. Daarna 2C.2, te beginnen met één vorm: een foto die uit zijn plek komt en ernaar terugkeert.

# De afronding van fase 2C.1

Op 31 december 2026 keurde de gebruiker de architectuur en de richting goed en vroeg om één laatste ronde. Nulmeting is v4, het resultaat is `2026-12-30-wereldweek-v5`. Stem, tekst, beelden, bronnen en lengte zijn gelijk, een test bewaakt dat.

## Wat er structureel is veranderd

| Probleem in v4 | Oorzaak | Oplossing voor elke aflevering |
| --- | --- | --- |
| "350 Ukrainians" lag 5,4 seconde over "Belarus" | Namen en getallen werden apart geplaatst en de camera schatte hun maat | Eén plaatsing vooraf voor de hele film, met de letterbreedtes uit de browser. Elk label houdt één kant |
| Een satellietbeeld zweefde als wazig vak boven de kaart | Het beeld verdween pas op een vaste afstand | Het lost op voordat een rand in beeld komt. Waar de opname verder reikt, ligt er een ruimer beeld van dezelfde dag onder |
| Het cijfer van 98% kwam van het systeem zelf | De controle rekende met dezelfde formules | Tijdens de render meet de browser waar alles staat. Een los script keurt dat en de beeldpunten |

De regels, de grenzen en wat een mens moet beoordelen staan in `docs/camera.md`.

## Gemeten op het scherm

| Controle van `schermcontrole.py` over de hele film | v4 | v5 |
| --- | --- | --- |
| Fouten | 7 | 0 |
| Waarvan labels over iets anders heen | 2 | 0 |
| Waarvan de rand van een satellietbeeld | 5 | 0 |
| Waarschuwingen | 6 | 1 |

## De automatische camera nog eens bekeken

| Moment | Oordeel |
| --- | --- |
| Cuba, 13 tot 15 s | Beter. Van de haven via een ruimer beeld naar de kaart, zonder vak |
| Paraguay, 25 tot 30 s | Goed. De camera staat stil tijdens de vergelijking en het beeld wordt niet anders geschaald |
| De bol, 34 tot 39 s | Goed. Asunción ligt dicht bij de rand van de bol maar blijft te lezen |
| Oekraïne, 41 tot 51 s | Beter. Vanaf 45 seconden ruimer, zodat elk label los staat en het begin en eind van elke lijn te zien is |
| Jemen, 78 tot 83 s | Goed. Beide routes en hun eindpunten zijn helemaal te zien |

Rond 0:42 staat Oekraïne nog één seconde deels achter de kop. Dat is zo gelaten. De kop zegt zelf "Ukraine", het rode land steekt eronder uit en staat daarna helemaal vrij. Het land kleiner maken of een extra beweging toevoegen kost meer rust dan het oplevert.

## Tien moeilijke situaties

Gerenderd met `node scripts/camerademo.ts --set labels --film` en daarna los gekeurd. Nul fouten, twee waarschuwingen.

| Situatie | Uitslag |
| --- | --- |
| Zeven Balkanlanden | Alle namen los van elkaar |
| Vijf steden in de Randstad | Goed |
| Lange namen, zoals Sri Jayawardenepura Kotte | Goed |
| Drie cijfers bij Port Sudan | Goed, een ervan met een lijn |
| Malta | Goed |
| Een foto over een deel van Italië | Goed |
| Drie routes met cijfers naar Algiers | Goed |
| Satellietbeeld van de Maas naar de kaart en terug | Goed. De kaart zelf is van zo dichtbij wel leeg |
| Namen tijdens een beweging van Lissabon naar Wenen | Goed. Na Barcelona staat de camera maar 0,8 seconde stil |
| Twaalf steden in het Ruhrgebied | Elf blijven staan. Gelsenkirchen wijkt na 1,8 seconde en de stip van Mülheim ligt achter de naam Essen |

## Controles

| Controle | Uitslag |
| --- | --- |
| `npm test` en `npx tsc --noEmit` | 134 tests geslaagd, waarvan 11 nieuw voor deze ronde, geen typefouten |
| `controle.py`, `beweging.py`, `geluid.py --controle` op v5 | Geen fouten |
| Oude afleveringen | De camerapaden van alle 17 films van voor fase 2C.1 zijn gelijk |
| v4 opnieuw gerenderd | Zelfde film. Laagste overeenkomst 40,8 dB, dat is compressieruis |
| Standen met de hand in v5 | 0 van 13 |
| Telefoonformaat | Tien momenten op 360 bij 640 bekeken, alle namen zijn te lezen |

| Kosten, zelfde machine en zelfde dag | v4 | v5 |
| --- | --- | --- |
| Rendertijd | 255 s | 260 tot 275 s |
| Geheugen, hoogste stand | 9,2 GB | 9,6 tot 9,8 GB |

Het meten van het scherm zit in beide tijden. De eerdere 349 en 332 seconden van v4 komen van een andere dag en zijn dus niet te vergelijken.

## Wat er onderweg misging

De losse controle vond ook fouten in dit werk zelf. Het vlak van "Belarus" was te hoog, omdat de hoogte van een later bijschrift meetelde. De spatie tussen letters werd verkeerd gerekend. En op 3 van de 2649 frames mat de browser voordat de pagina een breedte had, waardoor hij sprongen meldde die er niet waren. Alle drie zijn hersteld.

## Wat overblijft

- Pijlen, schepen, gekleurde landen en lijnen op de kaart ziet de losse controle niet. Of het prettig kijkt ook niet. Dat blijft kijken door een mens.
- "about 90 km²" staat er 1,6 seconde en maakt dan plaats voor de video.
- Houdt een satellietopname vlak naast de plek op, dan neemt de kaart het vroeg over. Van dichtbij is die kaart leeg. Fase 2C.5 vult dat gat.
- De film is beoordeeld met reeksen stilstaande beelden en metingen, niet door naar bewegend beeld met geluid te kijken.
