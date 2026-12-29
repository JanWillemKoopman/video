# Regie

Dit is de ontwerpfilosofie van Nederland in 60 seconden. Ze geldt voor elke aflevering met `"regie": true`.

## Het uitgangspunt

De kaart is het toneel. Er gebeurt iets op, en dat is altijd het nieuws zelf. Een aflevering waarin alleen de ondertitels bewegen is niet af.

## Per bericht, vóór het bouwen

1. Wat is het nieuws in één zin?
2. Wat moet de kijker zien? Een plek, handeling, verandering, vergelijking, ontwikkeling of reactie.
3. Wat is het sterkste eerste beeld?
4. Welke drie of vier zichtbare veranderingen vertellen dit verhaal samen?
5. Welke echte foto of clip hoort erbij, en op welk gesproken woord?

Het antwoord staat in `idee` en `draaiboek`. Toets het idee door er een andere kop boven te denken. Klopt de scène dan nog steeds, dan is het idee te algemeen.

## Vorm bij inhoud

| Het nieuws gaat over | Kies | In het afleveringsbestand |
| --- | --- | --- |
| Een besluit op een plek, een gebouw | Het echte gebouw komt op zijn eigen plek omhoog | `gebouwen` en `luchtfoto` |
| Iets dat uitvalt op veel plaatsen | Lijnen doven één voor één, het getal telt mee | `netwerk` en `cijfer` met `telt` |
| Trein, vliegtuig, schip, een verbroken verbinding | Voertuigen op de echte lijn die stilvallen of terugkomen | `route` met `stilBij` en `herstelBij` |
| Een landschap dat verandert | Twee luchtfoto's van verschillende jaren over elkaar | `luchtfoto` met `onthulBij` |
| Weer | Sneeuw of regen, vastgezet aan het gebied, met meting of verwachting erbij | `neerslag` |
| Brand | Rook op de plek zelf | `rook` |
| Verschil tussen gebieden | Inkleuring die iets betekent | `gebied` |
| Een ontwikkeling door de tijd | Schermvullende grafiek die opbouwt en stopt op het genoemde jaar | `klimaatstreepjes` met `staven` |
| Een persoon die iets zegt | Foto met naam en rol op het moment van de uitspraak | `vensters` |

Een sterke reeks krijgt het hele scherm. Toon periode, eenheid, bron en referentieperiode, en laat de reeks aan het eind staan zodat de kijker de conclusie zelf ziet.

## Vaste regels

- **Wereld en scherm zijn gescheiden.** Gebouwen, routes, rook en neerslag gebruiken de `Lens` van de kaart en blijven bij pannen, zoomen en kantelen op hun plek. Koppen, bronnen en ondertitels staan vast op het scherm.
- **Alleen wat klopt.** Een route volgt het echte spoor of ontbreekt. Voertuigen zijn een verbeelding en geen dienstregeling. Een luchtfoto die het effect overdrijft, bijvoorbeeld bij hoogwater, valt af.
- **Elk bericht heeft een echte foto of clip.** Een bronkaart telt niet mee. Is er niets bruikbaars, zoek dan een contextfoto van de plek. Lukt dat ook niet, kies een ander bericht en meld de vervanging.
- **Eén hoofdrol per moment.** Het einde van de ene beweging leidt naar de volgende. Een venster laat het onderwerp op de kaart vrij.
- **Wissel de opening af.** Begin het ene bericht op de kaart, het volgende met beeld over het hele scherm en een ander met een grafiek.
- **Beweging volgt het woord.** Elk moment hangt aan een gesproken woord, nooit aan een los tijdstip.
- **Ook een rustig shot leeft.** `zweef` laat de camera langzaam doorgaan, foto's schuiven licht.
- **Tempo.** Vier of vijf berichten in hooguit 60 seconden, 10 tot 14 seconden per bericht. Te lang betekent schrappen in de tekst, niet sneller praten.

## De maatstaf

Een uitspraak van een rechtbank in veertien seconden. De camera is al onderweg naar de buurt. Op het woord rechtbank verschijnt de contour en komt het gebouw omhoog, met het label ernaast. Vanaf die plek opent de foto van hetzelfde gebouw. Op de zin over het gevolg staat het bedrag groot in beeld. Dezelfde plek loopt door van kaart naar gebouw naar foto naar gevolg.

## Zes controlevragen

1. Gebeurt er in de eerste seconde al iets dat bij het openingsnieuws hoort?
2. Heeft elk bericht een eigen handeling en een echte foto of clip?
3. Blijft alles op de kaart op zijn plek terwijl de camera beweegt?
4. Is er een passage waarin alleen de ondertitel verandert? `python scripts/beweging.py <naam>` wijst ze aan.
5. Krijgt een grafiek genoeg ruimte en leestijd?
6. Vallen de beelden op het juiste woord, blijven labels vrij van de knoppen van Reels en TikTok, en is het hooguit 60 seconden?
