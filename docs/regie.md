# Regie

De smaak van Nederland in 60 seconden. Dit bestand helpt kiezen. Het format en de beeldrechten staan in `CLAUDE.md`, de volgorde van het werk in de skill `nieuwe-aflevering`.

## Het uitgangspunt

De kaart is een plek waar iets gebeurt, en dat is altijd het nieuws zelf. Vier berichten in een minuut geven elk bericht ruimte voor één zichtbaar verhaal. Een aflevering waarin alleen de ondertitels bewegen is niet af.

## Drie voorbeelden die de maat geven

Neem het principe over en niet de vorm. Een nieuw onderwerp krijgt zijn eigen beeld.

| Voorbeeld | Wat je ziet | Principe voor elk onderwerp |
| --- | --- | --- |
| **Treinen bij Den Haag** in `proef-den-haag` | Twee grote treinen rijden, vallen stil en één vertrekt weer | Laat de verandering gebeuren in plaats van hem te melden. Houd één toneel aan, met weinig en grote objecten, en laat begin en eind samen de conclusie vertellen |
| **Rechtbank Amsterdam** in `2026-12-29-v3` | De camera reist naar de Zuidas, het gebouw komt omhoog, de foto opent, het bedrag volgt | Ga van plek naar object naar gevolg. Elke stap komt uit de vorige voort, zodat de kijker nooit opnieuw hoeft te zoeken |
| **Temperatuur in De Bilt** in `2026-12-29-v3` | 126 jaren bouwen op, het genoemde jaar licht op, daarna de hele reeks | Is het verschil zelf het nieuws, geef het dan het hele scherm. Bouw op, stop op het genoemde punt en laat de uitkomst staan |

## Kop, stem en beeld hebben elk een eigen taak

- **De kop zegt wat het nieuws is.** Kort, feitelijk en waar zonder geluid. Voorbehouden als mogelijk, voorlopig en zeker zestien blijven staan. Twee regels is genoeg.
- **De stem maakt nieuwsgierig.** Persoonlijk en spannend, met een scherpe vraag, een herkenbare situatie of een verrassend gevolg. Het antwoord volgt snel. Gebruik alleen spanning die de bronnen dragen.
- **Het beeld laat zien wat de stem niet uitlegt.** Zeggen alle drie hetzelfde, dan is er één te veel.

| Laag | Voorbeeld Meta-bril |
| --- | --- |
| Kop | Rechter verbiedt verkoop Meta-bril |
| Stem | Zie jij de camera in deze bril? |
| Beeld | De productfoto opent, de kijker zoekt even zelf, dan pas komt de ring om de lens |
| Gevolg | Het venster maakt plaats voor € 100.000 per dag, met vanaf 18 januari erbij |

## De vier berichten als één aflevering

- **De opening** is het bericht met de sterkste combinatie van nieuwswaarde, eerste zin en eerste beeld. Alleen groot nieuws met een zwak beeld opent niet vanzelf.
- **De inhoud kiest de vorm.** Geografie draagt een kaartvlucht, een productdetail een close-up en een opvallende ontwikkeling een grote grafiek. Vier verschillende scènetypen is geen doel. Lijken twee berichten onbedoeld op elkaar, pas dan de opening aan die het minst bij zijn inhoud past.
- **De tijd volgt de inhoud.** Een aankondiging kan in negen seconden. Een vergelijking die de kijker moet kunnen lezen krijgt er twintig.
- **Eén moment om zelf te ontdekken.** Kies waar de kijker even mag zoeken, bijvoorbeeld naar een lens in een bril, een bewegend voertuig of het verschil tussen twee jaren. De stem laat daar ruimte.
- **Het slot** is de conclusie van het vierde bericht. De film heeft geen los eindscherm.

## Eén hoofdhandeling per bericht

Beschrijf wat de kijker eerst ziet, wat er verandert en hoe het eindigt. Toets het idee op twee manieren.

- Zet er een andere kop boven. Klopt de scène dan nog steeds, dan is het idee te algemeen.
- Dek kop en ondertitels af. Zie je dan niet wat er gebeurde, dan werkt de handeling niet.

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
| Een detail aan een product of plek | Close-up die naar het detail toe beweegt | `vensters` met `naar` en `kring` |
| Een prijs, aantal of ander verschil | Schermvullende staven die op het genoemde woord hun waarde tonen | `grafiek` |
| Temperatuur door de jaren | Schermvullende reeks die stopt op het genoemde jaar | `klimaatstreepjes` met `staven` |
| Een bedrag of gevolg dat de kern is | Het cijfer neemt het scherm over | `cijfer` met `overname`, `per` en `vanaf` |
| Een persoon die iets zegt | Portret met naam en rol op het moment van de uitspraak | `vensters` met `rol` |

## De reis over de kaart

De stem vertelt tijdens de reis al nieuws. Kies per overgang wat de kijker helpt.

- **Doorreizen** als de volgende plek dichtbij ligt of logisch in dezelfde richting.
- **Uitzoomen** bij een grote sprong of een plek die de kijker niet meteen herkent. De kustlijn komt kort in beeld en de camera daalt daarna af. Reken op ruim twee seconden.
- **Direct op het beeld** als een foto of grafiek het bericht beter opent dan een plaats.

## Grafische kaartobjecten

Gebouwen, treinen, vliegtuigen en lokale effecten zijn gestileerd en groter dan echt. Op een telefoon zie je meteen wat het is, waar het hoort en wat het doet.

- Ze hebben een donkere contour met een lichte rand. Kleur vertelt mee. Een rijdende trein is geel met licht, een stilstaande grijs zonder licht.
- Wat stilvalt, blijft staan. Vervagen leest als verdwijnen.
- Toon hooguit twee of drie voertuigen tegelijk, zo groot dat je ze allebei kunt volgen.
- Een specifiek gebouw heeft zijn echte vorm en staat op zijn echte plek.
- Alles op de kaart blijft bij pannen, zoomen en kantelen op zijn plek. Koppen, bronnen en ondertitels staan vast op het scherm.
- Routes, aantallen en posities zijn zo precies als de bron. Een schematische weergave krijgt een `bijschrift`. Een luchtfoto die het effect overdrijft, bijvoorbeeld bij hoogwater, valt af.

## Beweging heeft een taak

Beweging onthult iets, volgt iets, vergelijkt twee situaties of leidt de blik naar een detail. Kun je de taak niet noemen, kies dan een andere beweging. Er is steeds iets in beweging, en na elke onthulling krijgt de kijker tijd om het resultaat te zien.

- **Bij een vergelijking** beweegt de camera subtiel en bewegen beide beelden met hun lijnen exact samen.
- **Bij iets dat stopt** blijft de camera bijna stil, anders zie je de vertraging niet.
- Er is één hoofdrol per moment. Het einde van de ene beweging leidt naar de volgende.

## Wie krijgt de ruimte

- Kaart en venster staan samen in beeld als de combinatie iets uitlegt. Het venster laat de plek of handeling vrij.
- Vraagt het verhaal om één beeld, dan krijgt dat het hele scherm.
- Bij een bedrag vormen waarde, eenheid en frequentie samen het hoofdbeeld, zoals € 100.000 per dag.
- Een grafiek krijgt meerdere seconden bijna het hele scherm, met eenheid, periode, bron en eventuele voorlopige status. Staven beginnen bij nul.

## Het moment

Elk moment hangt aan een gesproken woord. Op dat woord is de actie herkenbaar en niet pas begonnen. Op stil staat de trein stil, het remmen begint dus eerder. Bij honderdduizend euro per dag is het hele begrip leesbaar.

## Bronbeeld

Het beeld dat de redactie zelf koos is de eerste keuze, ook als het ouder of algemeen is. Neem dan de datering en context uit het onderschrift over en zet er Archiefbeeld 2021 of Illustratief beeld bij. Een publicatiedatum is nooit een opnamedatum.

## Stem en geluid

- De nieuwslezer is levendig door de tekst. Wissel lange en korte zinnen af en geef elk bericht een eigen ritme.
- Een echte vraag met een vraagteken klinkt bij deze stem ook als een vraag. Geef een gevolg een langzamere zin, een woord extra kracht en een onthulling een korte pauze ervoor.
- Klopt het tempo niet, verander dan eerst de formulering, daarna de uitspraak en dan de montage. Sneller praten is geen oplossing.
- Een paar korte geluiden versterken een beweging, hooguit twee of drie per bericht. Ze zijn herkenbaar grafisch, dus nooit een nagemaakte brand, trein of sirene. Er is geen muziek en de stem blijft altijd verstaanbaar.

## Controlevragen

1. Vertellen het eerste beeld en de eerste zin samen meteen iets interessants?
2. Klopt elke kop zonder geluid, met het voorbehoud erin?
3. Zie je per bericht met afgedekte kop en ondertitels wat er verandert en hoe het eindigt?
4. Voelen de vier berichten verschillend, omdat hun inhoud verschilt?
5. Is er een moment waarop de kijker zelf iets mag ontdekken, en genoeg tijd om een grafiek of bedrag te lezen?
6. Blijft alles op de kaart op zijn plek terwijl de camera beweegt, en heeft elke beweging een taak?
7. Is elke actie herkenbaar op het woord zelf en blijven labels vrij van de knoppen van Reels en TikTok?
