# MVP 6.2, grafische verfijning

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

Gemaakt op 2 januari 2027. De aflevering is `2027-01-01-wereldweek-mvp6-2`, over dezelfde week en dezelfde vier berichten als MVP 6 en MVP 6.1. De zinnen, feiten en keuzes staan in `redactie/2027-01-01-wereldweek-mvp6-2.md`.

**Het oordeel.** MVP 6.2 oogt rustiger en volwassener dan MVP 6.1 en vertelt op de kaart bijna evenveel. De uitspraakkaarten zijn de grootste stap vooruit. Het zwakste stuk is het midden van Iran, waar de kaart negen seconden stil is en twee clips dezelfde man tonen.

**Hoe dit is beoordeeld.** De film is niet op normaal tempo afgespeeld en het geluid is niet beluisterd. Het beeld is bekeken als stilstaande beelden van twee per seconde en op losse momenten op ware grootte. Geluid, timing en overlap zijn gemeten.

## Wat er in MVP 6.1 misging

| Wat | Oorzaak |
| --- | --- |
| Te grote voorwerpen | `config/format.json` had alleen een ondergrens, en de documentatie vroeg bij een hoofdrol om 0,12 tot 0,24 van het scherm. Niets keek naar het aantal of de functie |
| Ongelijke maten | `maat` gold per eenheid van het model, terwijl modellen tot 1,3 eenheid groot zijn |
| Stickereffect | De witte rand groeide mee met de maat. De schaduw was één hard silhouet, ver van het voorwerp |
| Speels verschijnen | Voorwerpen sprongen vanaf de helft van hun maat in beeld |
| Zwart-witte balken | De documentatie schreef een stempel per partij voor. De bestaande `quote`, `portret` en `duo` vullen het hele scherm en bedekken de kaart, dus ze pasten niet |
| `seven / hundred` | De ondertitel kende alleen zwakke woordjes en geen getallen of namen |

## Meting

| | MVP 6 | MVP 6.1 | MVP 6.2 |
| --- | --- | --- | --- |
| Hele film | 94,1 s | 95,2 s | 94,9 s |
| Cuba, Iran | 25,5 en 25,9 s | 25,4 en 26,7 s | 25,4 en 26,2 s |
| Libanon, Oekraïne | 19,7 en 18,1 s | 19,8 en 18,5 s | 19,8 en 18,7 s |
| Outro | 5,0 s | 4,8 s | 4,8 s |
| Woorden van de nieuwslezer | 184 | 195 | 192 |
| Spreeksnelheid per minuut | 158 | 161 | 161 |
| Echt nieuwsbeeld in de nieuwstijd | 68%, 60,3 s | 54%, 48,9 s | 58%, 52,3 s |
| Videofragmenten | 17 | 16 | 19 |
| Originele uitspraken | 2 | 2 | 2 |
| Inhoudelijke kaartanimaties | 4 | 11 | 9 |
| Bewegende objecten | 11 | 29 | 24 |
| Soorten bewegende objecten | 3 | 5 | 4 |
| Camerabewegingen | 12 | 16 | 16 |
| Tekstlabels op de kaart | 10 | 17 | 6 |
| Locatiemarkeringen | 17 | 15 | 23 |
| Uitspraakkaarten | 0 | 0 | 4 |
| Uitspraken tegelijk in beeld | 2 stempels | 3 balken | 1 |
| Kaart legt alleen uit | 24,4 s | 41,5 s | 22,6 s |
| Kaart en video leggen samen uit | 37,3 s | 25,4 s | 32,7 s |
| Langst niets inhoudelijks op de kaart | 9,2 s | 9,1 s | 12,6 s, vanaf 8,8 s, met Trump aan het woord |
| Thuiskomst van de gevangenen | 5,0 s | 3,0 s | 3,8 s |
| Venster verandert bewegend van maat of plek | 0 en 0 | 0 en 0 | 0 en 0 |
| Fouten in de filmcontroles | 0 | 0 | 0 |
| Waarschuwingen, scherm en camera | 1 en 0 | 2 en 1 | 1 en 1 |
| LET OP over de beeldverdeling | 0 | 2 | 0 |
| Geslaagde tests | 189 | 201 | 211 |
| Rendertijd | 348 s | 362 s | 360 s |
| Geheugen van de hele omgeving, hoogste stand | Niet gemeten | Niet gemeten | 11,3 GB, vóór de render 1,2 GB |
| Productietijd tot de definitieve film | Niet vergelijkbaar | 66 minuten | 50 minuten, met de bouw van code |
| Tokenverbruik | Niet beschikbaar | Niet beschikbaar | Niet beschikbaar |

| Voorwerp | MVP 6.1 | MVP 6.2 | Verandering | Gemeten in beeld |
| --- | --- | --- | --- | --- |
| Oranje drone | 0,130 | 0,085 | -35% | Nee |
| Grijze drone | 0,120 | 0,092 | -23% | Nee |
| Scheepswerf | 0,240 | 0,150 | -38% | Nee |
| Tanker | 0,150 | 0,125 | -17% | -18% |
| Bus | 0,125 | 0,100 | -20% | -21% |
| Auto en versperring | gelijk | gelijk | 0% | Nee |
| Azaditoren en vliegtuigen | 0,240 en 5 stuks | weg | | |

**Waar de getallen vandaan komen.** Duur, regie en beeldaandeel rekenen `scripts/regie.ts` en `scripts/beeldverdeling.ts` uit de afleveringsbestanden en de woordtijden, voor alle drie met dezelfde code. Maten komen uit de instelling. Bus en tanker zijn ook in pixels gemeten. Fouten en waarschuwingen komen uit de gerenderde film. Tijdens de geheugenmeting liepen er ook tests, dus de render zelf gebruikte minder.

**De waarschuwingen.** `Havana` verhuist op 6,5 seconde van onder de werf naar boven de stad en is 0,13 seconde weg. In beeld oogt dat als een gewone wissel. `Beiroet` staat op 52,8 seconden 1,1 seconde deels achter de kop. Dat was in MVP 6.1 ook zo en is niet opgelost.

**Een controle is aangepast.** `scripts/controle.py` eiste dat de ondertitel letterlijk gelijk was aan de stem. Nu getallen bewust in cijfers staan, was dat onjuist. Elk ander woord moet nog steeds exact kloppen.

## De vragen van de gebruiker

1. **Professioneler dan 6.1?** Ja, naar mijn oordeel. Vooral door de uitspraakkaarten en de dunne randen.
2. **Rust van MVP 6 terug?** Grotendeels. De voorwerpen en teksten zijn rustig. Er zijn nog vier camerabewegingen meer dan in MVP 6.
3. **Animaties behouden?** Ja, 9 tegen 11. Weg zijn de Azaditoren en de vliegtuigen. Dat valt binnen jouw 8 tot 12.
4. **Wat was te groot?** De werf, de Azaditoren en de oranje drones. De bussen stonden te dicht op de rand.
5. **Hoeveel kleiner?** Zie de tabel: 17 tot 38 procent.
6. **Herkenbaar op een telefoon?** Ja op 360 bij 640 voor drones, tankers, bussen en werf. De auto's zijn klein en worden pas duidelijk door de versperring.
7. **Best geslaagd?** De oranje drones naast de echte drone, en de twee groepen bussen.
8. **Wat kan beter?** De auto's bij Beiroet lijken nog op blokjes. De werf heeft een vierkante grondplaat die op zee doorloopt.
9. **Wat verwijderen?** De rook en ring bij de aanval op Kyiv. Het nieuwsbeeld eronder zegt het al.
10. **Welke kaart als standaard?** Het citaat met vrijstaand portret voor een bekend gezicht. Is er geen goede foto om uit te knippen, dan het ronde portret. De instantiekaart voor alle andere verklaringen.
11. **Cuba A of B?** B. Het gezicht is groter, de kaart blijft ernaast open en Cuba krijgt een eigen nieuwsbeeld als antwoord.
12. **Stapel weg?** Ja. Nooit meer dan één uitspraak tegelijk, en een stempel met een naam stopt voortaan de render.
13. **Citaat en samenvatting te onderscheiden?** Ja. Alleen een citaat heeft aanhalingstekens en rood. Een standpunt heeft blauw en `In our words`. Die laatste kaart zit niet in de film, alleen op het ontwerpblad.
14. **Samenwerking kaart en beeld beter?** Ja, van 25,4 naar 32,7 seconden. MVP 6 had meer.
15. **Genoeg nieuwsbeeld terug?** 3,4 seconden erbij en 58 procent. Dat is de onderkant van je voorkeur en iets minder dan de vier tot zes seconden die je vroeg. Meer kon niet zonder een kaartuitleg of uitspraak weg te halen.
16. **Menselijke momenten?** De thuiskomst kreeg 0,8 seconde extra, minder dan de één tot twee die je vroeg. Er zit nu wel 1,9 seconde zonder stem in, met omgevingsgeluid. De markt in Teheran is nieuw.
17. **Journalistiek opgelost?** De kaart noemt dat het CIA-oordeel via media en functionarissen kwam. Het protest heet `a day earlier`. Het getal 4.007 is weg. Het overleg is een band en geen reis. De bronnenlijst noemt nu alle kaartgegevens, ook OpenStreetMap.
18. **Nog onzeker?** De herkomst van de brandende tanker, één woord van Trump, de vertaling uit het Farsi, de precieze dag van de beelden uit Teheran en de plek van de aanval bij Beiroet.
19. **Ondertitels beter?** Ja. `Each side freed / 700 prisoners of war.` Getallen, namen en ontkenningen blijven bij elkaar, met vier tests.
20. **Overbodigs weg?** Elf tekstlabels, de toren, vijf vliegtuigen en alle zwart-witte balken.
21. **Permanent aangepast?** Versie 9 van het format, met maatklassen, tekenstijl, uitspraakkaart en woordgroepen. De regels staan in de skill en de regiedocumenten.
22. **Automatisch in een nieuwe sessie?** De instellingen wel, gecontroleerd in een schone kopie. Of een nieuwe sessie ook even goed kiest, is een verwachting.
23. **Eerdere afleveringen gelijk?** Ja, 16 beelden uit vier films zijn pixel voor pixel gelijk, waaronder MVP 6 en 6.1. De overige films zijn alleen met de tests gecontroleerd.
24. **Explainer onafhankelijk?** Ja. Alles hangt aan versie 9 van het nieuwsformat. De explainer heeft versie 101 en een eigen bestand.
25. **Conflicten?** Ja, drie, alleen in documentatie: `CLAUDE.md`, `docs/map-effects.md` en `docs/roadmap.md`. De code voegt zonder conflict samen, maar die samenvoeging is niet getest.
26. **Productietijd straks?** Weinig extra. Een portret uitknippen kost een paar minuten. Maten kiezen hoeft niet meer.
27. **Drie volgende verbeteringen?** Een eigen kaartverhaal tijdens het midden van Iran, plaatsnamen die wijken voor een voorwerp, en beter nieuwsbeeld met meer mensen.
28. **Meer techniek nodig?** Nee. De winst zit nu in nieuwskeuze, beeld en tekst.
29. **Redenen om niet te mergen?** Alleen dat jij de film nog niet hebt beoordeeld en dat de drie conflicten met de explainer opgelost moeten worden bij wie als tweede komt.
30. **Klaar voor een nieuwe praktijktest?** Ja. Die hoort in een nieuwe sessie, met één korte opdracht en ander nieuws.
