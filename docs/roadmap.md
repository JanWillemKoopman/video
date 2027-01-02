# Roadmap

Wat dit project uiteindelijk moet worden en waar het nu staat. Lees dit aan het begin van een sessie die aan het systeem zelf werkt. De regels voor een aflevering staan in de andere documenten. Het traject van de explainer staat apart in `docs/roadmap-explainer.md`.

**Het doel.** De gebruiker geeft een dag, week of een paar artikelen op. Claude maakt daar zelfstandig een verticale nieuwsvideo van die snel en spannend kijkt, waarin elk feit klopt en elk beeld iets toevoegt. Claude is daarbij redacteur, datajournalist, vormgever en regisseur tegelijk. De gebruiker regelt de toestemming voor beeld en publiceert.

## Status

| Betekenis | |
| --- | --- |
| Gepland | Alleen beschreven |
| Gepauzeerd | Beschreven en bewaard. De gebruiker geeft aan wanneer het verdergaat |
| In ontwikkeling | Er is code, maar nog niet alles werkt |
| Gebouwd | Alles werkt en de automatische tests slagen |
| Getest | Ook bekeken met echt nieuws of echt materiaal |

| Fase | Onderwerp | Status op 2 januari 2027 |
| --- | --- | --- |
| 1 | Visualisatiebibliotheek | Gebouwd. 18 van de 37 vormen getest, alle 18 ook in een aflevering |
| 1.5 | Kwaliteit en optimalisatie | Getest |
| 2A | Algemene effecten | Getest. 11 van de 17 ook in een aflevering |
| 2A.5 | Dynamische compositie en visuele regie | Getest in NOS. 8 van de 12 composities ook in een aflevering. Goedgekeurd door de gebruiker |
| 2B | Geografische effecten | Getest. 25 van de 29 met echte gegevens, waarvan 13 in een aflevering. Praktijktest en montageproef gedaan met een internationale weekaflevering |
| Basisformat | The World This Week, `docs/format.md` | Vastgesteld door de gebruiker op 30 december 2026. Gebouwd en getest met `2026-12-30-wereldweek-v3` |
| 2C.1 | Automatische camera en uitsnede | Architectuur en richting goedgekeurd door de gebruiker op 31 december 2026. Afgerond met een ronde voor labels, satellietovergangen en een controle op het scherm, getest met `2026-12-30-wereldweek-v5` |
| **MVP** | **Eerste productieversie. Zo goed mogelijke video's met de techniek die er is, `docs/video-first.md`** | **Loopt sinds 31 december 2026. MVP 3, 4 en 5 zijn af. De vorm van de vaste productieversie voor conceptafleveringen staat vast** |
| MVP 5 | Visuele regie, kaartanimaties en montage, `docs/visual-direction.md` | **Afgerond op 1 januari 2027** met versie 5.2, op tak `claude/mvp-5-visuele-regie`. Zie `docs/mvp5-praktijktest.md` |
| MVP 5.1 | Visuele rust, grotere vensters en opening A, `docs/visual-direction.md` | Gemaakt op 1 januari 2027 op dezelfde tak. De gebruiker keurde de visuele richting definitief goed. Zie `docs/mvp5-1-praktijktest.md` |
| MVP 5.2 | Ruime speelduur en een tekst die zonder beeld te volgen is, `docs/format.md` en `docs/editorial.md` | Getest op 1 januari 2027 met `2026-12-17-wereldweek-mvp5-2`. Zie `docs/mvp5-2-afronding.md` |
| MVP 5.3 | De audio-identiteit ORBIT, de mix en eenvoudiger gesproken Engels, `docs/audio-branding.md` | Getest op 1 januari 2027 met `2026-12-17-wereldweek-mvp5-3`. Het oordeel van de gebruiker volgt. Zie `docs/mvp5-3-verslag.md` |
| MVP 6 | Volledig zelfstandige productie vanuit één korte opdracht | Geslaagd volgens de gebruiker op 1 januari 2027, met `2027-01-01-wereldweek` |
| MVP 6.1 | Visueel vertellen met de wereldkaart, `docs/visual-direction.md` en `docs/kaartobjecten.md` | Getest op 1 januari 2027 met `2027-01-01-wereldweek-mvp6-1`. Het oordeel van de gebruiker volgt. Zie `docs/mvp6-1-verslag.md` |
| MVP 6.2 | Grafische verfijning en uitspraakkaarten, `docs/visuals.md` en `docs/kaartobjecten.md` | **Goedgekeurd door de gebruiker op 2 januari 2027** als basis voor de serie, en samengevoegd met `main`. Getest met `2027-01-01-wereldweek-mvp6-2` |
| MVP 6.3 | Eén boodschap per bericht, namen op hun plek en alle keuzes vastgelegd, `docs/productieformat-the-world-this-week.md` | Gebouwd en getest op 2 januari 2027 met `2027-01-01-wereldweek-mvp6-3`, op tak `claude/mvp-6-3-productieformat`. Het oordeel van de gebruiker volgt. Zie `docs/mvp6-3-verslag.md` |
| MVP 7 | Drie onafhankelijke praktijktests, `docs/mvp7-evaluatie.md` | Gepland. Begint pas als de gebruiker dat zegt |
| MVP 4 | Onafhankelijke praktijktests, drie afleveringen in nieuwe sessies | Af en beoordeeld door de gebruiker op 1 januari 2027. `2026-12-24-wereldweek`, `2026-12-17-wereldweek` en `2026-12-10-wereldweek`, met een verslag per test in `docs/mvp4-praktijktest-1.md`, `-2.md` en `-3.md` |
| The World Explained | Het tweede format, met een eigen traject | Zie `docs/roadmap-explainer.md` |
| 2C.2 | Foto's, clips en andere visuals die aan een plek vastzitten | Gepauzeerd tijdens de MVP. Het plan blijft staan |
| 2C.3 | Een camera die een route, voorwerp of gebeurtenis volgt | Gepauzeerd |
| 2C.4 | Kaartvormen die overgaan in een grafiek, uit dezelfde gegevens | Gepauzeerd |
| 2C.5 | 3D-steden en straatniveau, met de afdaling van de bol naar de straat | Gepauzeerd, `docs/3d-wereld.md` |
| 2C.6 | 3D Landmark Library, herkenbare gebouwen en monumenten | Gepauzeerd, `docs/3d-wereld.md` |
| 2C.7 | Cinematografische 3D-camera, om een gebouw heen | Gepauzeerd, `docs/3d-wereld.md` |
| 2C.8 | Visuele regie die camera, compositie en kaart samen kiest | Gepauzeerd. Heette tot 31 december 2026 fase 2C.5 |
| 3 | Automatische regie en montage van de hele film | Gepauzeerd. De keuze per zin en de controle op één aandachtspunt bestaan al |
| 4A | Stem, uitspraak, intonatie en audiokwaliteit | Gepauzeerd. De stemmen voor nu zijn gekozen, zie `docs/regie.md`. Betaalde stemmen zoals ElevenLabs, andere externe generatoren en een koppeling via MCP of API blijven een mogelijkheid voor later |
| 4B | Eigen muziek, geluidseffecten en mix | Deels gedaan. De eigen tune is ORBIT, zie `docs/audio-branding.md`. Verdere geluidseffecten zijn gepauzeerd |
| 5 | Het hele productieproces automatisch, met kwaliteitscontrole | Gepauzeerd. Losse controles bestaan al |

Bouw alleen aan de fase die de gebruiker heeft vrijgegeven. Werk dit bestand bij als een fase begint, verandert of klaar is. Noem iets pas gebouwd als het werkt.

## Fase 1. Visualisatiebibliotheek

- **Doel.** Vaste vormen waarmee elk soort nieuws te vertellen is, los boven de kaart.
- **Gerealiseerd.** 36 vormen naar ontwerp van een designer van de gebruiker, in `NOS` en `default`. Keuze per zin met reden, controle op rekenwerk en herhaling, en een proefbank.
- **Open.** 19 vormen zijn alleen met voorbeelddata bekeken. De stand per vorm staat in `docs/visuals.md`.
- **Keuzes.** De kaart vult altijd het hele scherm. Eén hoofdvisual tegelijk, sinds fase 2A.5 met hooguit één tweede ernaast. Een ontbrekend gegeven wordt nooit verzonnen, dan komt er een andere vorm.

## Fase 1.5. Kwaliteit en optimalisatie

- **Doel.** Alles wat er is, moet te lezen zijn en niets mag een verkeerd verband leggen.
- **Gerealiseerd.** Netto leestijd per visual. Een vaste wissel tussen berichten, waarbij oude landen, namen en pijlen weg zijn voordat het nieuwe beeld komt. Getallen zonder tussenwaarden. Zichtbaar verschil tussen citaat, vertaling, samenvatting, prognose en schatting. Lange credits lopen door op een tweede regel.
- **Beperkingen.** Of iets prettig leest, blijft een oordeel. De leestijd is een vuistregel en geen onderzoek met kijkers.
- **Keuzes.** De norm voor leestijd bleef gelijk en de meting werd strenger. De nieuwe wissel geldt alleen voor afleveringen met `visuals`, zodat oudere films niet veranderen.

## Fase 2A. Algemene effecten

- **Doel.** De aandacht sturen in elk soort beeld, met effecten die losstaan van een onderwerp.
- **Gerealiseerd.** Zeventien effecten, een demonstratie met echt materiaal en regels voor de keuze. Alles staat in `docs/effects.md`.
- **Open.** E03, E04, E08, E11, E16 en E18 wachten op een aflevering waarin ze inhoudelijk passen. Overweeg ze bij elk visueel plan.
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

- **Open.** De effecten zonder aflevering in hun status in `docs/map-effects.md` wachten op passend nieuws. Overweeg ze bij elk visueel plan.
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
- **Status.** Goedgekeurd door de gebruiker. De lengte en vorm zijn daarna vastgelegd in het basisformat.

## Het basisformat vóór fase 2C

`2026-12-30-wereldweek-v3`, op 30 december 2026. Verslag in `docs/basisformat-2026-12-30.md`.

- **Gedaan.** De serienaam The World This Week. Vier berichten in 80 tot 90 seconden. Naam en getallen in één bestand met versies, een script dat een nieuwe aflevering klaarzet, een vlucht die vanzelf de afstand volgt en een tabel die elke gemeten tijd naast de richtlijn zet.
- **Keuzes.** De duur is een richtlijn en alleen het maximum stopte de render, tot MVP 5.2 dat veranderde. Een oude aflevering houdt haar eigen naam en duur.
- **Later te vereenvoudigen, nu nog niet doen.** Er is één actieve stijl. Deze onderdelen zijn er alleen nog voor oude films.
  - `src/themas/default/`, `src/lagen/` op `Verhaal.tsx` en `uitsnede.ts` na, en `src/thema.ts`.
  - `vensters`, `kaartjes`, `opening`, `afsluiting`, `draaiboek` en de grafieken van werkwijze 1 en 2 in `src/aflevering.ts`, `src/plan.ts`, `src/ritme.ts` en `src/geluid.ts`.
  - De themakeuze in `src/themas/namen.ts` en `scripts/thema.py`, en de plekken per thema in `src/themas/vakken.ts`.
  - De satellietachtergrond van `default`, die alleen daar het hele scherm vult.
  - De eenvoudigste weg is de oude films als bestand bewaren en de code daarna in één keer weghalen. Dan zijn ze niet meer opnieuw te renderen. Dat is een keuze van de gebruiker.

## MVP – Eerste productieversie.

- **Doel.** Ontdekken hoe goed het eindproduct kan worden met wat er nu is. Een aantrekkelijke, professioneel gemonteerde nieuwsvideo, geen nieuwe techniek.
- **Waarom.** De gebruiker vond op 31 december 2026 dat we te diep de techniek ingingen en dat er veel te weinig echt videomateriaal in de films zat. In `2026-12-30-wereldweek-v5` was dat 9 procent van de nieuwstijd.
- **Wat er verandert.** VIDEO FIRST is de vaste richtlijn, zie `docs/video-first.md`. Nieuwswaarde blijft bepalen wat we brengen.
- **Wat er is gebouwd.** Alleen wat de montage direct nodig had: sneden binnen één videovenster (`knippen`), de vormen `compact` en `staand`, de meting `scripts/beeldverdeling.ts` en een ritmecontrole die een lopende clip als beweging telt.
- **MVP 3, stem, origineel geluid en regie. Af op 31 december 2026.** Gemaakt op dezelfde vier berichten, zodat het verschil eerlijk te horen en te zien is. De definitieve conceptversie is `2026-12-31-wereldweek-mvp3-def`.
  - **Gekozen door de gebruiker.** Kokoro Fenrir als standaardstem en Kokoro Heart op verzoek. De directe opening, elke week anders ingevuld. Geen achtergrondmuziek. De outro met de grote serietitel blijft.
  - **Vast voor elke aflevering.** Origineel geluid per clip beoordelen, zoeken naar een uitspraak van een betrokkene, variatie in vensters, 55 tot 70 procent video, geen onbedoeld verband tussen twee beelden, tijdcodes in het beeldverslag uit de film zelf en de rechthebbende naast de omroep.
  - **Voor later, geen eigen fase.** Meer variatie in de overgangen, zoals hoe ver de camera uitzoomt en wanneer kop, beeld en geluid beginnen.
- **MVP 4, onafhankelijke praktijktests. Alle drie de tests zijn gemaakt op 31 december 2026.** Drie nieuwe afleveringen, elk in een eigen nieuwe sessie met alleen een korte opdracht. Zo blijkt of alle kennis in deze repository staat.
  - **Voorstel voor de weken.** 18 tot en met 24, 11 tot en met 17 en 4 tot en met 10 december 2026. De regels voor een eerdere week staan in `docs/editorial.md`.
  - **Verslagen.** `docs/mvp4-praktijktest-1.md` over 18 tot en met 24 december, `docs/mvp4-praktijktest-2.md` over 11 tot en met 17 december en `docs/mvp4-praktijktest-3.md` over 4 tot en met 10 december. Test 1 heeft vier openstaande punten die eerst hersteld moeten worden, zie het slot van dat verslag.
  - **Wat we meten.** Nieuwsselectie, kwaliteit en vindbaarheid van video, vertelwijze, keuze van visuals, samenspel van video en kaart, stem, afwisseling, betrouwbaarheid van de montage, hoeveelheid handwerk, productietijd en of de sessie zonder hulp verder kwam. Elke sessie schrijft dat in haar redactieverslag, ook wat er misging.
- **MVP 5, visuele regie, kaartanimaties en montage. Gemaakt op 1 januari 2027.** Dezelfde week van 11 tot en met 17 december opnieuw geregisseerd als `2026-12-17-wereldweek-mvp5`, met versie 3 van het format.
  - **Gekozen door de gebruiker.** Opening met de wereldbol en geen venster in de eerste twee seconden. Kleinere vensters in vier maten. Een kaart die zelf uitlegt, in drie rollen. Overgangen die verschillen. Geen nieuwe stemmen, geen muziek en geen nieuwe techniek buiten wat de montage nodig had.
  - **Wat er is gebouwd.** Drie openingen, compositie `venster`, vier soorten overgang met twee geluiden, `regieplan`, een controle op herhaling in de ranglijst, de bus als voorwerp, het vat in `aandeel` en de meting `scripts/regie.ts`.
  - **Voor later.** Een overgang die vanuit een schip of route vertrekt, een automatische camera die zelf kantelt voor voorwerpen, en een plek op de kaart die een stad of fabriek herkenbaar tekent zonder losse illustratie.
- **MVP 5.1, visuele rust. Gemaakt op 1 januari 2027.** Dezelfde week nog een keer, als `2026-12-17-wereldweek-mvp5-1`, met versie 4 van het format.
  - **Gekozen door de gebruiker.** Opening A, `titel`, is definitief. Grotere vensters met 72 procent als gewone maat, middenonder als vaste plek en één stabiel venster per reeks. De kaartanimaties van MVP 5 blijven.
  - **Wat er is gebouwd.** De regels voor vensters per versie in het format, een titelbalk boven het beeld, de meting en controle van vensterbeweging en een scheidingslijn die over het scherm loopt.
- **MVP 5.2, de redactionele afronding. Gemaakt op 1 januari 2027.** Dezelfde week als `2026-12-17-wereldweek-mvp5-2`, met versie 5 van het format. Dit is de laatste verfijning van MVP 5.
  - **Gekozen door de gebruiker.** De visuele richting van 5.1 blijft. Geen harde grens meer op de lengte. De stem noemt zelf het land en de partijen. Twee vaste toetsen, Alleen luisteren en Alleen kijken. Het percentage video keurt nooit een film af.
  - **Wat er is gebouwd.** Een ruime duur met een reden in `selectie.duurReden`, `scripts/gesproken.ts` en namen op de kaart die wijken voor het label boven een venster.
- **MVP 5.3, audio-identiteit en afronding van het format. Gemaakt op 1 januari 2027.** Dezelfde week als `2026-12-17-wereldweek-mvp5-3`, met versie 6 van het format.
  - **Gekozen door de gebruiker.** ORBIT in intro en outro, geleverd als twee geluidsbestanden. Geen muziek onder het nieuws. Het liefst 80 tot 90 seconden. Korte gesproken zinnen die ook werken voor wie Engels als tweede taal heeft. Het bericht over Servië is het referentievoorbeeld.
  - **Wat er is gebouwd.** `audiobranding` in de aflevering, `config/audio-branding.json`, een mix in stereo, een outro die aan de volgknop hangt en de controle `scripts/branding.py`.
- **Redactionele lengte. Gemaakt op 1 januari 2027, tussen MVP 5.3 en MVP 6.** Geen nieuwe aflevering, wel versie 7 van het format.
  - **Gekozen door de gebruiker.** Een streefduur van 88 tot 90 seconden en 18 tot 23 seconden als ideaal per bericht. Het zijn richtlijnen en geen grens voor de render. Langer kan met een inhoudelijke reden.
  - **Wat er is gebouwd.** Een tijdsbudget per bericht, `scripts/tijdsbudget.ts`, een controle in `scripts/stem.ts` vóór de opname en een schatting die op de echte opnames is geijkt. Getest op de bestaande afleveringen, nog niet met een nieuwe week.
  - **Voor later.** Een apart explainerformat voor achtergrondverhalen. Nog niet vrijgegeven om te bouwen.
- **MVP 6, volledig zelfstandige productie. Geslaagd op 1 januari 2027.** Een nieuwe sessie vanaf `main` kreeg alleen de opdracht om een aflevering te maken, zonder uitleg uit eerdere gesprekken. Dat werd `2027-01-01-wereldweek`.
  - Claude kiest de vier berichten, onderzoekt de bronnen, zoekt beeld, maakt script, stem en montage en levert de hele conceptaflevering op.
  - Daarna beoordelen we of de kwaliteit te herhalen is. Alle films van MVP 5 gingen over dezelfde week, dus dat is nog niet bewezen.
- **MVP 6.1, visueel vertellen met de wereldkaart. Gemaakt op 1 januari 2027.** Dezelfde week als MVP 6, als `2027-01-01-wereldweek-mvp6-1`, met versie 8 van het format.
  - **Gekozen door de gebruiker.** De kaart moet een onderscheidend deel van de serie worden en zelf nieuws vertellen, met herkenbare voorwerpen. Twee tot drie betekenisvolle animaties per bericht en acht tot twaalf per film als richtlijn. De rust, de vensters en het echte beeld van MVP 6 blijven.
  - **Wat er is gebouwd.** Het visuele plan vóór het zoeken naar beeld, drie niveaus, `bijschrift`, `kantel`, de meetlijn, de versperring met een rij auto's, vijf vormen, een stempel met de naam van de spreker en de controle op voorwerpen.
  - **Voor later.** De ontbrekende voorwerpen staan in `docs/kaartobjecten.md`. Bouw ze pas als een bericht ze nodig heeft.
- **MVP 6.2, grafische verfijning. Gemaakt op 2 januari 2027.** Dezelfde week, als `2027-01-01-wereldweek-mvp6-2`, met versie 9 van het format. Het verslag staat in `docs/mvp6-2-verslag.md`.
  - **Gekozen door de gebruiker.** De hoeveelheid en functie van de animaties uit MVP 6.1, met de schaal en rust van MVP 6. Geen zwart-witte uitspraakbalken, geen gestapelde verklaringen, één duidelijk punt om naar te kijken. Liefst 58 tot 65 procent echt beeld.
  - **Wat er is gebouwd.** Drie maatklassen met een boven- en ondergrens, dunne randen en zachte schaduwen, de uitspraakkaart in drie vormen, compositie `kaartje`, de kijkvolgorde en ondertitels die getallen en namen bij elkaar houden.
  - **Voor later.** Plaatsnamen van de kaart die vanzelf wijken voor een voorwerp, en een vorm voor verkeer dat fijner is dan een rij auto's.
- **MVP 6.3, het productieformat afronden. Gemaakt op 2 januari 2027.** Dezelfde week, als `2027-01-01-wereldweek-mvp6-3`, met versie 10 van het format.
  - **Gekozen door de gebruiker.** De vorm van MVP 6.2 ligt vast, met de uitspraakkaart van Cuba B. Een nieuwe sessie moet het met één zin kunnen. De repository mag er niet ingewikkelder van worden.
  - **Wat er is gebouwd.** Namen die in hun eigen land of aan een lijn staan, twee verbeterde voorwerpen, tijd per soort beeld, vragen over herhaling en het menselijke moment, documenten die uit de montage komen, één zip als oplevering, een kortere skill en `CLAUDE.md`, en een index van alle keuzes.
- **MVP 7, drie onafhankelijke praktijktests. Gepland.** Drie nieuwe sessies maken elk een aflevering over een andere week met alleen "Maak een nieuwe aflevering van The World This Week." Het formulier staat in `docs/mvp7-evaluatie.md`.
  - Daarna pas aanpassen, en alleen wat in meer dan één test misging. De plannen voor minder productietijd en tokens horen hierbij: los bewezen knelpunten op en houd de kwaliteit gelijk.
- **Ideeën na MVP 7. Niet vrijgegeven.** Een kaartnaam die wijkt voor een voorwerp, een eigen tekening voor verkeer van dichtbij, een controle op logo's die in een clip gebrand zijn, een tweede afbeelding bij `voorna` in de filmcontrole, en een datumcontrole die naar het beeld zelf kijkt en niet alleen naar de bron.
- **De explainer samenvoegen.** De tak `claude/explainer-1-0` verandert ook `CLAUDE.md`, de skill en enkele documenten. Houd bij een conflict de korte tekst van `main` en voeg alleen de regels over de formatkeuze toe. Een overzicht van code hoort in `docs/ontwikkeling.md`. Draai daarna `npm ci` en alle tests.
- **Later, in deze volgorde te kiezen door de gebruiker.** Een betaalde stem, geavanceerde kaarttechnieken, fase 2C.2 en verder, de 3D-wereld met straatniveau en de overige plannen hieronder.
- **Alles vanaf 2C.2 staat stil.** De plannen hieronder en in `docs/3d-wereld.md` blijven bewaard. Begin er pas aan als de gebruiker dat zegt.
- **Klaar als.** De gebruiker een aflevering goed genoeg vindt om te plaatsen en de toestemming voor beeld een vaste route heeft.

## Fase 2C. Kaart, camera en visuals in elkaar

De onderdelen 2C.2 tot en met 2C.8 zijn sinds 31 december 2026 gepauzeerd voor de MVP.

- **Doel.** De wereldkaart, de camera, de geografische objecten en de visuals erboven werken als één beeld.
- **De indeling is op 30 december 2026 door de gebruiker gemaakt en op 31 december uitgebreid met de 3D-wereld.** De visuele regie schoof daardoor van 2C.5 naar 2C.8. Het plan, het oordeel en de bronnen voor 3D staan in `docs/3d-wereld.md`.

| Onderdeel | Wat | Heeft nodig |
| --- | --- | --- |
| 2C.1 | De aflevering zegt wat er te zien moet zijn, het systeem kiest de uitsnede, de shots en de beweging | Fase 2B en het basisformat |
| 2C.2 | Een foto of clip die uit haar echte plek komt en ernaar terugkeert, met een zichtbare lijn tussen plek en visual | De plek van een onderwerp per frame en de vrije ruimte, uit 2C.1 |
| 2C.3 | Een camera die een route, schip of front volgt | Het shotplan uit 2C.1, met een rij standen per shot. Een controle dat begin en eind van de route bekend blijven |
| 2C.4 | Een staaf die uit een land omhoogkomt en een kaartvorm die een grafiek wordt | Eén bron voor cijfers uit 2B, een stilstaande camera uit 2C.1 en de verankering uit 2C.2 |
| 2C.5 | Echte straten, water en gebouwen rond een plek in het nieuws, en één doorlopende afdaling van de bol naar de straat en terug. Eerst een kleine proef met de Dam in Amsterdam | De gebouwen en de kantelende camera die er al zijn, de laagwissel uit 2C.1 en de plek met hoogte uit 2C.2 |
| 2C.6 | Een register met herkenbare gebouwen, hun plek, schaal, bron en voorwaarden, en een terugval als een model ontbreekt | De omgeving uit 2C.5, want een monument staat nooit in het niets |
| 2C.7 | Rustig om een gebouw heen, uitlichten, omgeving laten vervagen en overgaan naar beeld | De rij standen uit 2C.3, de modellen uit 2C.6 en de verankering uit 2C.2 |
| 2C.8 | Per zin de beste combinatie van camera, compositie, kaartanimatie, 3D en visual | Alles hierboven, en het cijfer per shot uit 2C.1 |

- **Volgorde.** 2C.2 en 2C.3 kunnen los van elkaar en 2C.4 heeft 2C.2 nodig. 2C.4 en 2C.5 hangen niet van elkaar af en mogen wisselen. 2C.8 komt als laatste.
- **Nu al rekening mee houden.** Zeven keuzes voor 2C.2 en 2C.3 houden de weg naar 3D open. Ze staan bij vraag 9 in `docs/3d-wereld.md`.
- **De grens met fase 3.** 2C.8 kiest hoe één zin in beeld komt. Fase 3 gaat over de hele film: verhaallijn, tempo, afwisseling en beeldkeuze.
- **Nog een plek zoeken.** Een persoon groot voor de kaart, met diepte. Dat hoort bij 2C.2 als het beeld aan een plek vastzit.

### Fase 2C.1. Automatische camera

- **Gerealiseerd.** Zestien mogelijkheden met drie technieken, een camera die rekent met de echte plek en maat van elke visual, vier niveaus van belang, een controle over de hele film, een technische weergave en een demonstratie met twaalf nieuwe situaties. Alles staat in `docs/camera.md`, het verslag in `docs/praktijktest-2c1-2026-12-30.md`.
- **Keuzes.** De camera wordt vooraf uitgerekend en in de aflevering vastgelegd, zodat de render niets kiest. Oude films houden tot op het frame hun eigen camera, bewaakt door een test. Een beweging kost punten, zodat stilstaan de gewone keuze is.
- **Afronding.** Na het oordeel van de gebruiker op v4. Namen en getallen worden samen geplaatst en raken elkaar niet meer, een satellietbeeld lost op voordat zijn rand in beeld komt en een losse controle kijkt naar het gerenderde scherm. Verslag onderaan `docs/praktijktest-2c1-2026-12-30.md`.
- **Beperkingen.** De camera volgt geen bewegend voorwerp en kiest zelf geen andere compositie, hij noemt er alleen een. Of een beweging mooi is, blijft een oordeel van de kijker.

- **Klein punt met voorrang.** Getekende raketten en vliegtuigen krijgen nog geen label Schematic, routes wel.
- **Blijft gelden.** De kaart blijft het hele scherm vullen en de intro, overgang en outro veranderen niet.

## Fase 3. Automatische visuele regie en montage

- **Doel.** Claude bepaalt zelf hoe elk verhaal het best wordt verteld en gemonteerd.
- **Gewenst.** Verhaallijn, tempo, visuele hiërarchie, beeldselectie, afwisseling en de samenwerking tussen kaart, vormen en effecten.
- **Geleerd.** De vaste plek onderin viel op als patroon. Dat is opgelost in fase 2A.5. Een beeld dat blijft staan en van rol verandert, bindt zinnen beter dan steeds een nieuw beeld.
- **Bestaat al.** De vragen per zin, `waarom`, `alleenKaart`, rustpunten, de ritmecontrole en de melding bij twee aandachtspunten.
- **Hangt af van.** Genoeg afleveringen om te zien wat werkt. Document wordt `docs/direction.md`. De regels uit `docs/regie.md`, `docs/visuals.md`, `docs/effects.md` en `docs/compositions.md` komen daar dan samen.

## Fase 4A. Stem

- **Doel.** Een stem die natuurlijk klinkt, namen goed zegt en de intonatie van het verhaal volgt.
- **Bestaat al.** Een vaste Piper-stem, woordtijden, een speelrichting per zin, een meting van de voordracht en klankschrift in `config/uitspraak-en.json`.
- **Geleerd.** Met spraakherkenning is te meten of een woord verstaanbaar is. Zes woorden zijn daar beter van geworden, zie `docs/basisformat-2026-12-30.md`. Voor plaatsnamen die de herkenner niet kent, zegt die meting niets.
- **Begin met.** Luisteren door de gebruiker, een vergelijking van stemmen en die meting als vaste stap.

## Fase 4B. Muziek en geluid

- **Doel.** Een eigen, originele tune, zachte achtergrondmuziek en geluiden die bij beeld en stem passen.
- **Gedaan.** De tune is ORBIT, sinds MVP 5.3. Achtergrondmuziek onder het nieuws wil de gebruiker voorlopig niet.
- **Bestaat al.** `woosh`, `tik` en `puls`, gemengd onder de stem, met een meting van de afstand tot de stem. Regels in `docs/regie.md`.
- **Beperking.** Claude kan geluid meten en niet beluisteren. De gebruiker blijft hier de beoordelaar. Het document is `docs/audio-branding.md`.

## Fase 5. Het hele productieproces automatisch

- **Doel.** Van één opdracht tot een gemonteerde video die zichzelf controleert en waar mogelijk verbetert.
- **Bestaat al.** De skill `nieuwe-aflevering`, `scripts/nieuw.ts`, de render op GitHub, `npm test`, `src/ritme.ts`, `scripts/overzicht.ts`, `scripts/controle.py`, `scripts/beweging.py` en `scripts/kijkblad.py`.
- **Mogelijkheden.** Overlap meten in echte beelden, kleinste letter per beeld, afwijkingen tussen script en beeld, en een controle op flitsen en drukte.
- **Blijft bij de gebruiker.** Toestemming voor beeld en het publiceren. Documenten worden `docs/quality-control.md` en `docs/production.md`. Tot die tijd is de skill de enige beschrijving van de productie.

De indeling hierboven is op 30 december 2026 door de gebruiker vastgesteld. De eerdere fase 4 is gesplitst in 4A en 4B en de eerdere fasen 5 en 6 zijn samen fase 5. Oudere verslagen gebruiken nog de oude nummers.
