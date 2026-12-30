# Roadmap

Wat dit project uiteindelijk moet worden en waar het nu staat. Lees dit aan het begin van een sessie die aan het systeem zelf werkt. De regels voor een aflevering staan in de andere documenten.

**Het doel.** De gebruiker geeft een dag, week of een paar artikelen op. Claude maakt daar zelfstandig een verticale nieuwsvideo van die snel en spannend kijkt, waarin elk feit klopt en elk beeld iets toevoegt. Claude is daarbij redacteur, datajournalist, vormgever en regisseur tegelijk. De gebruiker regelt de toestemming voor beeld en publiceert.

## Status

| Betekenis | |
| --- | --- |
| Gepland | Alleen beschreven |
| In ontwikkeling | Er is code, maar nog niet alles werkt |
| Gebouwd | Alles werkt en de automatische tests slagen |
| Getest | Ook bekeken met echt nieuws of echt materiaal |

| Fase | Onderwerp | Status op 30 december 2026 |
| --- | --- | --- |
| 1 | Visualisatiebibliotheek | Gebouwd. 14 van de 36 vormen getest, waarvan 12 in een aflevering |
| 1.5 | Kwaliteit en optimalisatie | Getest |
| 2A | Algemene effecten | Getest. 11 van de 17 ook in een aflevering |
| 2A.5 | Dynamische compositie en visuele regie | Getest in NOS. 8 van de 12 composities ook in een aflevering. Goedgekeurd door de gebruiker |
| 2B | Geografische effecten | Getest. 25 van de 29 met echte gegevens, waarvan 12 in een aflevering. Praktijktest gedaan met een internationale weekaflevering. Wacht op het oordeel van de gebruiker |
| 2C | Geavanceerde visuele effecten | Gepland |
| 3 | Intelligente regie en montage | Gepland. De keuze per zin en de controle op één aandachtspunt bestaan al |
| 4 | Sound design | Gepland. Drie vaste accenten bestaan al |
| 5 | Automatische kwaliteitscontrole | Gepland. Losse controles bestaan al |
| 6 | Volledig geautomatiseerde productie | Gepland |

Bouw alleen aan de fase die de gebruiker heeft vrijgegeven. Werk dit bestand bij als een fase begint, verandert of klaar is. Noem iets pas gebouwd als het werkt.

## Fase 1. Visualisatiebibliotheek

- **Doel.** Vaste vormen waarmee elk soort nieuws te vertellen is, los boven de kaart.
- **Gerealiseerd.** 36 vormen naar ontwerp van een designer van de gebruiker, in `NOS` en `default`. Keuze per zin met reden, controle op rekenwerk en herhaling, en een proefbank.
- **Open.** 22 vormen zijn alleen met voorbeelddata bekeken. De stand per vorm staat in `docs/visuals.md`.
- **Keuzes.** De kaart vult altijd het hele scherm. Eén hoofdvisual tegelijk, sinds fase 2A.5 met hooguit één tweede ernaast. Een ontbrekend gegeven wordt nooit verzonnen, dan komt er een andere vorm.

## Fase 1.5. Kwaliteit en optimalisatie

- **Doel.** Alles wat er is, moet te lezen zijn en niets mag een verkeerd verband leggen.
- **Gerealiseerd.** Netto leestijd per visual. Een vaste wissel tussen berichten, waarbij oude landen, namen en pijlen weg zijn voordat het nieuwe beeld komt. Getallen zonder tussenwaarden. Zichtbaar verschil tussen citaat, vertaling, samenvatting, prognose en schatting. Lange credits lopen door op een tweede regel.
- **Beperkingen.** Of iets prettig leest, blijft een oordeel. De leestijd is een vuistregel en geen onderzoek met kijkers.
- **Keuzes.** De norm voor leestijd bleef gelijk en de meting werd strenger. De nieuwe wissel geldt alleen voor afleveringen met `visuals`, zodat oudere films niet veranderen.

## Fase 2A. Algemene effecten

- **Doel.** De aandacht sturen in elk soort beeld, met effecten die losstaan van een onderwerp.
- **Gerealiseerd.** Zeventien effecten, een demonstratie met echt materiaal en regels voor de keuze. Alles staat in `docs/effects.md`.
- **Open.** E03, E04, E08, E11, E16 en E18 wachten op een aflevering waarin ze inhoudelijk passen. Forceer dat niet.
- **Beperkingen.** Een kring volgt de foto en niet een bewegend voorwerp in een clip. Zet de clip daarom stil. Een uitknipsel vraagt een foto met een duidelijke persoon.
- **Keuzes.** Eén lijst `effecten` in plaats van losse velden per vorm. De opbouw van een grafiek is geen effect maar een woord per onderdeel. Oudere schrijfwijzen blijven werken.

## Fase 2A.5. Dynamische compositie en visuele regie

- **Doel.** Visuals niet meer altijd op dezelfde plek, maar waar en zo groot als het moment vraagt, en van plaats veranderend als het verhaal verschuift.
- **Gerealiseerd.** Twaalf composities in één tabel, verplaatsen op een gesproken woord, een tweede visual die meebeweegt, bescherming van plekken op de kaart met de echte camera, controles in het echte beeld, een demonstratie en regels voor de keuze. Alles staat in `docs/compositions.md`.
- **Open.** C05, C09, C10 en C12 wachten op een aflevering waarin ze inhoudelijk passen.
- **Beperkingen.** Teksthoogte is vooraf een schatting. In Default wijken kaartnamen niet uit.
- **Keuzes.** De compositie staat in het afleveringsbestand en de render kiest nooit zelf. Geen vrije coördinaten per visual, want dan wordt elke aflevering een eigen ontwerp. Zonder `compositie` blijft alles op de vaste plek, zodat eerdere films gelijk blijven.
- **Voor 2B.** De kaartlaag moet voortaan weten waar een visual staat. `kaartruimte.ts` geeft die plek per frame.
- **Voor 2C.** Een visual die aan een plek op de kaart vastzit, en een echt masker van het gezicht.

## Fase 2B. Geografische effecten

- **Doel.** De kaart vertelt steeds vaker zelf wat er gebeurt.
- **Gerealiseerd.** Veertien soorten die samen 29 effecten maken, met één bron voor cijfers, verplichte herkomst, labels voor wat niet gemeten is, een controle op lijnen en vlakken vóór de render, en zes nieuwe manieren om geodata op te halen. Alles staat in `docs/map-effects.md`.

| Werkpakket | Effecten | Gebouwd | Met echte gegevens | In een aflevering |
| --- | --- | --- | --- | --- |
| 2B.1 Cijfers | G01 tot en met G06 | 6 van 6 | 6 | G02, G04, G05 |
| 2B.2 Routes | G07 tot en met G12 | 6 van 6 | 3, G07, G10 en G11 alleen technisch | G08, G09, G12 |
| 2B.3 Tijd | G13 tot en met G18 | 6 van 6 | 6 | G13, G16, G18 |
| 2B.4 Grenzen | G19 tot en met G23 | 5 van 5 | 5 | G19 |
| 2B.5 Natuur | G24 tot en met G29 | 6 van 6 | 5, G29 alleen technisch | G24, G26 |

- **Open.** 17 effecten wachten op een aflevering waarin ze inhoudelijk passen. Forceer dat niet.
- **Beperkingen.** Satellietbeeld heeft 10 meter per pixel en hangt af van bewolking. Een zeeroute is altijd een aanname. Voor fronten, luchtruim en lopende branden ontbreekt meestal een vrije en actuele omtrek. In Default wijken gewone kaartnamen niet uit.
- **Keuzes.** Tussen twee metingen wordt niets verzonnen, dus een gebied wisselt en vloeit niet, tenzij er Schematic bij staat. Een absoluut aantal mag niet in een kleurvlak. Eén tekenlaag voor beide thema's. De controle meet de getekende vorm en niet alleen het middelpunt.
- **Voor 2C.** Elk effect heeft een plek per frame, dus een foto of staaf kan daar later aan vastzitten. De drie dingen die nu het meest ontbreken, zijn een foto die op haar plek landt, een camera die een route volgt en een kaartvorm die overgaat in een grafiek.

## Praktijktest na fase 2B

`2026-12-30-wereldweek`, de eerste aflevering van The World in 60 Seconds, op 30 december 2026. Verslag in `docs/praktijktest-2b-2026-12-30.md`.

- **Gedaan.** Een ranglijst op nieuwswaarde vóór het zoeken naar beeld, een laatste controle van het nieuws en acht punten voor het vergelijken van cijfers. Vastgelegd in `docs/editorial.md` en bewaakt door de render.
- **Hersteld.** Woordtijden bij aan elkaar geplakte woorden, bruin water en plekken op de rand van twee satellietopnamen.
- **Geleerd.** Geen moment liep vast op een ontbrekend effect. De meeste tijd ging naar het met de hand kiezen van 21 camerastanden.
- **Advies voor 2C.** Eerst een camera die zelf een uitsnede voorstelt, dan beeld dat aan een plek vastzit, dan een camera die volgt. Nieuwe losse effecten zijn nu niet nodig. De gebruiker beslist.

## Montageproef vóór fase 2C

`2026-12-30-wereldweek-v2`, op 30 december 2026. De gebruiker veranderde de volgorde van 2C. Eerst de montage, daarna pas de automatische camera en nieuwe kaarteffecten. Verslag in `docs/praktijktest-montage-2026-12-30.md`.

- **Gedaan.** Een vaste intro, een vaste wissel tussen berichten, een outro met de volgknop erin, en rustpunten. Vier berichten in 89 seconden. `NOS` is de enige actieve stijl.
- **Status.** Gebouwd en bekeken in de volledige film. Het geluid is gemeten en niet beluisterd. Wacht op het oordeel van de gebruiker.
- **Open.** Of 80 tot 90 seconden met vier berichten de vaste lengte wordt. Zolang de gebruiker dat niet zegt, blijft de gewone grens staan en is `selectie.duur` een uitzondering.

## Fase 2C. Geavanceerde visuele effecten

- **Volgorde.** Wacht op het oordeel over de montageproef. Begin niet uit jezelf met de automatische camera of nieuwe kaarteffecten.
- **Doel.** Beeld, illustratie, 3D en kaart in elkaar laten overlopen.
- **Mogelijkheden.** Een foto die op haar echte plek op de kaart landt. Een staaf die uit een land omhoogkomt. Een uitgeknipte persoon of voorwerp groot voor de kaart, met diepte. Een visual die overgaat in de volgende als ze over hetzelfde gaan. Een kring die een bewegend voorwerp in een clip volgt.
- **Hangt af van.** Fase 2A en 2B. De kaart blijft ook dan het hele scherm vullen.

## Fase 3. Intelligente regie en montage

- **Doel.** Claude bepaalt zelf hoe elk verhaal het best wordt verteld en gemonteerd.
- **Gewenst.** Verhaallijn, tempo, visuele hiërarchie, beeldselectie, cameraregie, afwisseling en de samenwerking tussen kaart, vormen en effecten.
- **Geleerd.** De vaste plek onderin viel op als patroon. Dat is opgelost in fase 2A.5. Een beeld dat blijft staan en van rol verandert, bindt zinnen beter dan steeds een nieuw beeld.
- **Bestaat al.** De vragen per zin, `waarom`, `alleenKaart`, de ritmecontrole en de melding bij twee aandachtspunten.
- **Hangt af van.** Genoeg afleveringen om te zien wat werkt. Document wordt `docs/direction.md`. De regels uit `docs/regie.md`, `docs/visuals.md`, `docs/effects.md` en `docs/compositions.md` komen daar dan samen.

## Fase 4. Sound design

- **Doel.** Subtiele geluiden die bij beeld en stem passen.
- **Bestaat al.** `woosh`, `tik` en `puls`, gemengd onder de stem, met een meting van de afstand tot de stem. Regels in `docs/regie.md`.
- **Beperking.** Claude kan geluid meten en niet beluisteren. De gebruiker blijft hier de beoordelaar. Document wordt `docs/audio.md`.

## Fase 5. Automatische kwaliteitscontrole

- **Doel.** De video zelf beoordelen en waar mogelijk verbeteren vóór de oplevering.
- **Bestaat al.** `npm test`, `src/ritme.ts`, `scripts/overzicht.ts`, `scripts/controle.py`, `scripts/beweging.py` en `scripts/kijkblad.py`.
- **Mogelijkheden.** Overlap meten in echte beelden, kleinste letter per beeld, en afwijkingen tussen script en beeld. Document wordt `docs/quality-control.md`.

## Fase 6. Volledig geautomatiseerde productie

- **Doel.** Van gekozen artikelen tot een gemonteerde video.
- **Bestaat al.** De skill `nieuwe-aflevering` en de render op GitHub.
- **Blijft bij de gebruiker.** Toestemming voor beeld en het publiceren. Document wordt `docs/production.md`. Tot die tijd is de skill de enige beschrijving van de productie.
