# Regie

Dit is de ontwerpfilosofie van Nederland in 60 seconden. Ze geldt voor elke nieuwe aflevering, met `"regie": true` en `"werkwijze": 2`. De voorbeelden komen uit de editie van 29 december 2026 en uit de proefscène `afleveringen/proef-den-haag.json`.

## Het uitgangspunt

De kaart is het toneel. Er gebeurt iets op, en dat is altijd het nieuws zelf. Een aflevering waarin alleen de ondertitels bewegen is niet af.

## Kop, stem en beeld hebben elk een eigen taak

- **De kop zegt wat het nieuws is.** Kort, feitelijk en waar zonder geluid. Voorbehouden als mogelijk, voorlopig en zeker zestien horen erin. Twee regels is genoeg.
- **De stem maakt nieuwsgierig.** Pakkend, direct en persoonlijk, met de vaart van entertainmentnieuws. Spreek de kijker aan als dat natuurlijk klinkt. Open met een scherpe vraag, een herkenbare situatie of een verrassend gevolg en geef snel antwoord. Gebruik alleen spanning die de bronnen dragen.
- **Het beeld laat zien wat de stem niet uitlegt.** Zeggen alle drie hetzelfde, dan is er één te veel.

Zo werkt dat bij de Meta-bril.

| Laag | Wat de kijker krijgt |
| --- | --- |
| Kop | Rechter verbiedt verkoop Meta-bril |
| Stem | Zie jij de camera in deze bril? |
| Beeld | De rechtbank blijft zichtbaar op de kaart. Daarnaast opent de productfoto. De kijker mag heel even zelf zoeken, dan pas komt de ring om de lens |
| Gevolg | Bij de dwangsom maakt het venster plaats voor € 100.000 per dag, met vanaf 18 januari erbij |

Bedenk per bericht kort een kijkersvraag, een verrassend feit en een direct gevolg. Leg ze vast in `verhaal` en kies de opening die het best past bij het beeld dat er is. Twee berichten na elkaar openen nooit op dezelfde manier. Het eerste beeld en de eerste zin moeten samen meteen iets interessants vertellen.

## Per bericht, vóór het bouwen

1. Wat is het nieuws in één zin?
2. Wat is de ene zichtbare hoofdhandeling? Beschrijf in `handeling` wat de kijker eerst ziet, wat er verandert en hoe het eindigt.
3. Hoe komt de kijker hier vanaf het vorige bericht? Leg dat vast in `overgang`.
4. Welk beeld staat bij de oorspronkelijke publicatie, en op welk gesproken woord verschijnt het?
5. Welk cijfer of gevolg verdient straks het hele scherm?

Toets het idee door er een andere kop boven te denken. Klopt de scène dan nog steeds, dan is het idee te algemeen. Toets het eindbeeld door de kop en de ondertitels af te dekken. Zie je dan nog wat er gebeurd is, dan werkt de handeling.

| Bericht | Eerst | Verandering | Eindbeeld |
| --- | --- | --- | --- |
| Treinen Den Haag | Twee treinen rijden elkaar tegemoet | Op stil staan ze stil en gaat het licht uit | Eén trein rijdt weg, de andere staat nog |
| Grindwinning Maas | De bocht van 2016 met zijn oude oever | De foto van 2025 schuift eroverheen | Dezelfde bocht met de oude oever als stippellijn en de nieuwe in oranje |
| Temperatuur De Bilt | De reeks bouwt op vanaf 1901 | Bij het genoemde jaar stopt hij en verschijnt de waarde | De hele reeks, met de twee jaren die erbovenuit komen |

## De reis over de kaart

De kaart van Nederland is herkenbaar en de reis naar de plek is snel. De stem begint tijdens de reis al met het nieuws.

- **Doorvliegen** als de volgende plek dichtbij ligt of logisch in dezelfde richting. Van Amsterdam naar Utrecht hoeft Nederland niet eerst helemaal in beeld.
- **Uitzoomen** bij een grote sprong of een plek die de kijker niet meteen herkent. Van Leeuwarden naar Den Haag komt de kustlijn kort in beeld en daalt de camera daarna af. Reken op ruim twee seconden.
- **Beeld** als het bericht beter opent met een foto of grafiek over het hele scherm.

## Vorm bij inhoud

| Het nieuws gaat over | Kies | In het afleveringsbestand |
| --- | --- | --- |
| Een besluit op een plek, een gebouw | Het echte gebouw komt op zijn eigen plek omhoog | `gebouwen` en `luchtfoto` |
| Iets dat uitvalt op veel plaatsen | Lijnen doven één voor één, het getal telt mee | `netwerk` en `cijfer` met `telt` |
| Treinen die stilvallen of terugkomen | Grote grafische treinen op het echte spoor | `route` met `"stijl": "spoorbaan"` en `voertuigen` |
| Een verbroken lucht- of vaarverbinding | Voertuigen op een lijn | `route` met `stilBij` en `herstelBij` |
| Een landschap dat verandert | Twee luchtfoto's over elkaar, met de oude en nieuwe rand | `luchtfoto` met `onthulBij`, `gebied` met `stippellijn` en `lijn` |
| Weer | Sneeuw of regen, vastgezet aan het gebied, met meting of verwachting erbij | `neerslag` |
| Brand | Rook op de plek zelf | `rook` |
| Verschil tussen gebieden | Inkleuring die iets betekent | `gebied` |
| Een ontwikkeling door de tijd | Schermvullende grafiek die opbouwt en stopt op het genoemde jaar | `klimaatstreepjes` met `staven` |
| Een bedrag of gevolg dat de kern is | Het cijfer neemt het scherm over | `cijfer` met `overname`, `per` en `vanaf` |
| Een persoon die iets zegt | Foto met naam en rol op het moment van de uitspraak | `vensters` met `rol` |

## Grafische kaartobjecten

Treinen, vliegtuigen en andere objecten zijn gestileerd en groter dan echt. Op een telefoon zie je meteen wat het is, waar het hoort en wat het doet. Ze hebben een donkere contour met een lichte rand en een vorm die je kent. Kleur vertelt mee. Een rijdende trein is geel met licht, een stilstaande grijs zonder licht.

- Een object dat stilvalt, blijft staan. Het vervaagt niet, want dan lijkt het weg in plaats van stil.
- Toon hooguit twee of drie voertuigen tegelijk, zo groot dat je ze allebei kunt volgen.
- Een specifiek gebouw heeft zijn echte vorm en staat op zijn echte plek.
- Een schematische weergave krijgt een `bijschrift`. Het aantal voertuigen is geen dienstregeling.

## Wereld en scherm

Gebouwen, routes, rook, randen en neerslag gebruiken de `Lens` van de kaart en blijven bij pannen, zoomen en kantelen op hun plek. Koppen, bronnen en ondertitels staan vast op het scherm.

De kaart leeft altijd. `zweef` laat de camera langzaam doorgaan. Kies de beweging bij de handeling.

- **Een vergelijking.** Bij de Maas beweegt de camera subtiel terwijl de foto's wisselen. Beide foto's en de oeverlijnen bewegen exact samen, zodat het verschil in breedte leesbaar blijft.
- **Iets dat stopt.** Houd de camera bijna stil terwijl de trein remt. Beweegt de camera mee, dan zie je de vertraging niet.

Routes, aantallen en posities zijn zo precies als de bron. Een route volgt het echte spoor of ontbreekt. Een luchtfoto die het effect overdrijft, bijvoorbeeld bij hoogwater, valt af.

## Wie krijgt de ruimte

- Kaart en venster staan samen in beeld als de combinatie iets uitlegt. Het venster laat de plek of de handeling vrij. Bij Den Haag opent de foto boven het spoor, zodat beide treinen zichtbaar stil blijven staan.
- Wordt een bedrag, vergelijking of gevolg de kern, dan gaat het venster dicht en neemt dat element de compositie over.
- Een trend of een reeks jaren krijgt meerdere seconden bijna het hele scherm. Bouw op, markeer het verschil en geef tijd om de uitkomst te zien. Toon eenheid, periode, bron, referentieperiode en of iets voorlopig is.
- Er is één hoofdrol per moment. Het einde van de ene beweging leidt naar de volgende.

## Het moment

Elk moment hangt aan een gesproken woord, nooit aan een los tijdstip. Op dat woord is de actie herkenbaar en niet pas begonnen. Op stil staat de trein stil, het remmen begint dus eerder. Bij honderdduizend euro per dag is het hele begrip leesbaar, met `eerder` begint de overgang een fractie voor het woord.

## Beeld uit de publicatie eerst

De eerste keuze is het beeld dat echt bij de berichtgeving staat, ook als dat ouder of algemeen is. Neem dan de context uit het onderschrift over en zet er Archiefbeeld 2021 of Illustratief beeld bij. Een publicatiedatum is nooit een opnamedatum.

Gekozen is niet hetzelfde als vrijgegeven. De gebruiker vraagt zelf toestemming aan de maker of rechthebbende. Tot die er is, staat er in een testversie een proefvenster met dezelfde maat en timing. Een oud archiefbeeld neemt nooit vanzelf de plek in van een recente bronfoto. Komt er toch een ander beeld, dan worden uitsnede, timing, label en ring opnieuw bekeken.

## Stem en geluid

De stem is levendig door de tekst. Wissel lange en korte zinnen af en geef elk bericht een eigen ritme. Bij de gebruikte stem stijgt de toon aan het eind van een vraag duidelijk, dus een echte vraag met een vraagteken werkt. Geef een gevolg een langzamere zin met `voordracht`, een woord extra kracht met `nadruk` en een korte `pauze` voor een onthulling.

Een paar korte geluiden mogen een beweging versterken. Houd het bij twee of drie per bericht. Ze zijn grafisch en opgewekt, dus nooit een nagemaakte brand, trein of sirene. Er is geen muziek. De stem blijft altijd verstaanbaar.

Vier of vijf berichten in hooguit 60 seconden. Te lang betekent schrappen in de tekst, niet sneller praten.

## Controlevragen

1. Vertellen het eerste beeld en de eerste zin samen meteen iets interessants?
2. Klopt elke kop zonder geluid, met het voorbehoud erin?
3. Zie je per bericht met afgedekte kop en ondertitels nog wat er verandert en hoe het eindigt?
4. Blijft alles op de kaart op zijn plek terwijl de camera beweegt?
5. Is er een passage waarin alleen de ondertitel verandert? `python scripts/beweging.py <naam>` wijst ze aan.
6. Krijgt een grafiek of bedrag genoeg ruimte en leestijd?
7. Is elke actie herkenbaar op het woord zelf, blijven labels vrij van de knoppen van Reels en TikTok, en is het hooguit 60 seconden?
8. Staat in het beeldverslag van elk beeld de herkomst, en is duidelijk wat nog op toestemming wacht?
