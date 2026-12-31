# Van wereldbol tot gebouw

De ambitie van de gebruiker, vastgelegd op 31 december 2026. Dit is een plan. **Er is nog niets van gebouwd en bouwen begint pas als de gebruiker de fase vrijgeeft.** De volgorde staat in `docs/roadmap.md`.

## Het doel

De camera vliegt in één doorlopende beweging van de hele bol naar een werelddeel, land, stad, wijk, straat en een echt gebouw of monument, en kan daar rustig omheen draaien. De omgeving blijft zichtbaar en er kan nieuws boven staan. Het voelt als één wereld.

- **Stijl.** De huidige stijl `NOS` blijft leidend. Rustige kleuren, lichtgrijze gebouwen, herkenbare architectuur, zachte schaduwen, kloppende verhoudingen en beheerste bewegingen. Geen fotorealisme.
- **Wanneer.** Alleen als het gebouw of de beweging de kijker helpt het nieuws te begrijpen. Claude kiest dat later zelf uit de inhoud. Een mooi gebouw is nooit een reden om een onderwerp te kiezen.
- **Voorbeelden van de gebruiker.** Van de bol naar Washington en rond het Witte Huis. Naar de Dam in Amsterdam, met het Nationaal Monument en het Koninklijk Paleis.

## Wat er al is

| Wat | Waar | Stand |
| --- | --- | --- |
| Echte 3D-gebouwen in WebGL, met diepte, gevelstijlen, slagschaduw en een hoofdgebouw in een eigen kleur | `src/kaart/grond.ts`, voorwerp `gebouwen` | Gebruikt in `2026-12-29-v3`, met 595 gebouwen en 58.995 driehoeken op de Zuidas |
| Gebouwen ophalen op adres, met dakvorm en hoogte | `geodata.py gebouwen`, uit 3DBAG | Werkt, alleen in Nederland |
| Een camera die kantelt tot 60 graden en om zijn doel draait | `kanteling` en `draaiing` in `src/kaart/camera.ts` | Werkt met de hand, gebruikt tot 270 meter breed. De automatische camera gebruikt het niet |
| Rekenen met hoogte boven de grond | `bolHoog` in `src/kaart/projectie.ts` | Werkt |
| Geen trilling op straatniveau | Elk stuk grond heeft een eigen nulpunt in kilometers | Werkt |
| Luchtfoto's in stappen van ruim naar scherp | `geodata.py luchtfoto`, uit PDOK | Werkt, alleen in Nederland |
| Satellietbeeld dat op tijd in de kaart oplost | `src/kaart/satellietzicht.ts` | Werkt overal, scherp tot ongeveer 4 kilometer breed |
| Schematische gebouwen, zoals een fabriek, stadion, parlement en ambassade | `gebouwVlakken` in `src/kaart/vormen.ts` | Werkt, getekend op een canvas en zonder echte diepte |

Gemeten op 31 december 2026 in de stijl NOS, 120 frames van 1080 bij 1920 in één browser, met een draai van 70 graden om de rechtbank op de Zuidas.

| | Zonder gebouwen | Met 595 gebouwen |
| --- | --- | --- |
| Rendertijd | 5,5 s | 22,4 s |
| Geheugen, hoogste stand | 1,8 GB | 3,1 GB |

De gebouwen, de kanteling en de draai werken dus al in de huidige stijl. Een frame kost wel vier keer zoveel tijd. Wat opvalt in beeld is dat straten, water en groen ontbreken, dat de gebouwen blauwgrijs zijn in plaats van lichtgrijs en dat de schaduw hard is. Het label is nog dat van de oude voorwerpen.

Het grootste gat zit tussen 4 kilometer en 300 meter buiten Nederland. Daar is nu geen kaart, geen scherp beeld en geen gebouw.

## Oordeel over de tien vragen

**1. Wat kan binnen de huidige architectuur?** Alles op hoofdlijnen. De bol, het satellietbeeld en de gebouwen gebruiken al dezelfde lens. Er is geen andere kaartmotor nodig. Drie dingen vragen echt nieuwe techniek, namelijk straten en water op stadsniveau, een detailniveau per afstand en labels die weten of ze achter een gebouw staan.

**2. Wat is er al?** De tabel hierboven. Een eerste versie van 3D-stad bestaat dus voor Nederland.

**3. Wat moet er nog komen?**

| Fase | Te bouwen |
| --- | --- |
| 2C.5 | Een ophaler voor straten, water, parken en gebouwen buiten Nederland. Een lichte stijl voor stratenkaart en gebouwen. Lucht en nevel bij een gekantelde camera. Terrein waar het niet vlak is. De afdaling van bol naar straat |
| 2C.6 | Een register en een vast modelformaat, een ophaler die modellen verkleint en controleert, plaatsing op de meter en de terugval |
| 2C.7 | Een baan om een doel, een rij standen per shot, een controle dat de camera niet door een gebouw gaat, en het uitlichten en vervagen van gebouwen |

**4. Lokaal en zonder betaalde diensten?** Ja, vrijwel helemaal. Straten, gebouwen en hoogtes zijn open data die één keer wordt opgehaald en daarna in de aflevering vastligt. Alleen zeer herkenbare monumenten kunnen geld of handwerk kosten.

**5. Welke bronnen?** Gecontroleerd op 31 december 2026. Kijk de voorwaarden bij de bouw opnieuw na.

| Bron | Goed voor | Voorwaarden en beperking |
| --- | --- | --- |
| Overture Maps | De hele wereld: gebouwen, straten, water, groen. Per vak op te halen als GeoParquet. De uitgave van december 2026 is vanuit deze omgeving bereikbaar | Gebouwen onder ODbL, met naamsvermelding van OpenStreetMap. Hoogtes ontbreken vaak en omtrekken uit satellietbeeld zijn minder precies |
| OpenStreetMap | Bekende gebouwen in delen, met dakvorm en hoogte (`building:part`, `roof:shape`) | ODbL. De openbare Overpass-dienst was vanuit deze omgeving niet te bereiken, gebruik dus een uittreksel |
| 3DBAG | Nederland, met echte dakvormen | CC BY 4.0. Al in gebruik |
| PDOK | Nederland, luchtfoto's | CC BY 4.0. Al in gebruik |
| Copernicus DEM, 30 meter | Heuvels en dalen | Vrij met naamsvermelding. Bereikbaar |
| Stadsmodellen van overheden | Een stad die vaker terugkomt | Verschilt. Washington heeft een model uit 2024 onder CC BY 4.0, maar de Secret Service laat het gebied rond het Witte Huis weghalen. Juist dat gebouw zit er dus waarschijnlijk niet goed in |
| GlobalBuildingAtlas | Hoogtes voor bijna alle gebouwen op aarde | De modellen zijn CC BY-NC. Alleen te gebruiken als de video's nooit geld opleveren, dus niet als basis |
| Google 3D Tiles | Ziet er het best uit | Niet gebruiken. Opslaan is niet toegestaan, een promotievideo mag hooguit 30 seconden duren en een render is dan niet te herhalen. Het past ook niet bij de stijl |

**6. Hoe komen we aan herkenbare modellen?** In deze volgorde.

1. Uit open gebouwdelen. Dat geeft voor veel bekende gebouwen genoeg herkenning.
2. Zelf opbouwen in code uit openbare maten en foto's. Past het best bij de stijl, heeft geen vreemde licentie en blijft klein. Reken op handwerk per gebouw.
3. Een bestaand model met een vrije licentie, omgezet naar één vast formaat (glTF) en verkleind.
4. Geen model. Dan komt er een grijs blok met de echte omtrek en hoogte, of het schematische gebouw met het label Schematic. Nooit een verzonnen gevel als echt.

Een model van een recent gebouw kan zelf auteursrecht raken. In Frankrijk geldt de vrijheid om gebouwen af te beelden niet voor commercieel gebruik en de nachtverlichting van de Eiffeltoren is apart beschermd. Het register krijgt daarom een veld voor gebruiksvoorwaarden, en de gebruiker geeft zo'n model vrij, net als een foto.

**7. Hoe blijven rendertijd en geheugen beheersbaar?**

- Vooraf uitsnijden en verkleinen, niet tijdens de render. Een straal van ongeveer 800 meter met details, daarbuiten alleen blokken en daarna niets.
- Een grens per plek, om te beginnen 60.000 driehoeken en 5 MB aan geodata. De Zuidas zit met 58.995 driehoeken en 2,3 MB net op die grens.
- Alles op één WebGL-doek, met samengevoegde gebouwen per laag. Alleen laden in het bericht waar de plek voorkomt.
- Elke nieuwe stap wordt gemeten naast de vorige versie, met tijd en geheugen in het verslag. De render gebruikt nu al bijna 10 GB met vier browsers tegelijk op een machine van 16 GB. Daar zit dus de echte grens.

**8. Welke beperkingen zijn te verwachten?**

- Herkenbaarheid. Een lichtgrijs blok met de juiste hoogte is nog geen Capitool.
- De data verschilt sterk per land. Oorlogsgebieden en arme landen hebben weinig hoogtes, en juist daar speelt veel nieuws.
- Data loopt achter. Een verwoest gebouw staat er nog. Bij zulk nieuws moet de datum van de gegevens in beeld, en reconstructie van schade vraagt eigen bronnen.
- Tijd. Van de bol naar een gebouw en weer terug kost al gauw zes tot acht seconden van een bericht van 16 tot 22. Hooguit één keer per aflevering.
- Zachte schaduwen in de softwarerender zijn duur. Een vooraf berekende schaduw per plek is waarschijnlijk de oplossing.

**9. Welke keuzes gelden nu al?** Deze regels gelden vanaf fase 2C.2, zodat er later niets over hoeft.

| Keuze | Waarom |
| --- | --- |
| Een plek krijgt ruimte voor een hoogte in meters, standaard nul | Een foto uit 2C.2 kan later aan een dak vastzitten |
| Eén lens voor alles, `maakLens` en `bolHoog`. Geen tweede camera of kaartmotor | De overgang van bol naar straat blijft naadloos |
| In 2C.3 krijgt een shot een rij standen over de tijd, los van wat hij volgt | Een baan om een gebouw is dan dezelfde techniek |
| Kanteling en draaiing blijven gewone onderdelen van een stand en worden meegenomen in de sleutel en de controles | De automatische camera kan ze later kiezen |
| Hoe zichtbaar een laag is, hangt af van de breedte van het beeld, zoals bij `satellietzicht.ts` | Dezelfde regel werkt voor stratenkaart en gebouwen |
| Geodata wordt vooraf opgehaald en vastgelegd, met bron, datum en licentie. Nooit tijdens de render | Een film blijft te herhalen |
| De controle op het scherm kijkt naar het resultaat en niet naar de kaartlaag | Zij werkt straks ook voor 3D |

**10. Klopt de volgorde?** Grotendeels, met één aanpassing. Een stad zonder afdaling is niet te beoordelen. Daarom krijgt 2C.5 de afdaling, de kanteling en de terugweg erbij. 2C.7 bevat dan de bewegingen om een gebouw heen en het uitlichten. De visuele regie als laatste in 2C.8 klopt, want die kan alleen kiezen uit wat er is.

Binnen 2C.5 komt eerst een kleine proef met de Dam in Amsterdam. Daar bestaan de data en de techniek al. Pas als die proef er goed uitziet en binnen het geheugen past, volgt Washington.

## De camerabewegingen

De achttien namen van de gebruiker, teruggebracht tot vijf technieken. Zo ontstaat er geen los systeem per naam.

| Techniek | Namen | Fase |
| --- | --- | --- |
| Een pad van ver naar dichtbij en terug, met kanteling onderweg | Globe to Street, Aerial Descent, Street Approach, Building Push-in, Perspective Tilt, Street to Globe | 2C.5 |
| Gebouwen die opkomen | City Reveal, Building Reveal. Het opkomen zelf bestaat al | 2C.5 |
| Een baan om een doel | Landmark Orbit, Roof Reveal | 2C.7 |
| Uitlichten en aanwijzen | Landmark Highlight, Surrounding Fade, Building Annotation, Infrastructure Highlight | 2C.7 |
| Montage met andere onderdelen | Building to Media, Multiple Locations, Landmark Comparison | 2C.7, met de verankering uit 2C.2 |

Area Reconstruction hoort er los naast. Het is geen beweging maar een gebied op twee momenten, en vraagt controleerbare gegevens van voor en na.

## Het register van gebouwen

Elk model in de Landmark Library krijgt minstens deze velden.

| Veld | Waarvoor |
| --- | --- |
| Naam, plaats en land | Vinden vanuit een nieuwsbericht |
| Lengtegraad, breedtegraad, hoogte van de grond, richting en schaal | Op de juiste plek en maat |
| Bestand, aantal driehoeken, versies per afstand | Geheugen en detail |
| Werkelijk of schematisch | Het label in beeld |
| Bron, maker, licentie, link en datum | Naamsvermelding en controle |
| Gebruiksvoorwaarden van het gebouw zelf en vrijgave door de gebruiker | Publiceren |
| Terugval | Wat er komt als het model ontbreekt |

De eerste lijst van de gebruiker: Witte Huis, Capitool, Kremlin, Eiffeltoren, Europees Parlement, Binnenhof en het Nationaal Monument op de Dam. Daarnaast algemene modellen voor bruggen, havens, vliegvelden, kerncentrales en fabrieken.

## Bronnen van dit onderzoek

- Overture, [gebouwen](https://docs.overturemaps.org/guides/buildings) en [naamsvermelding](https://docs.overturemaps.org/attribution)
- OpenStreetMap, [Simple 3D Buildings](https://wiki.openstreetmap.org/wiki/Simple_3D_Buildings) en [naamsvermelding](https://osmfoundation.org/wiki/Attribution)
- [GlobalBuildingAtlas](https://essd.copernicus.org/articles/17/6647/2025/) en de [licentie van de modellen](https://huggingface.co/datasets/vitrobot/GBA.LoD1/blob/main/README.md)
- Google, [regels voor Map Tiles](https://developers.google.com/maps/documentation/tile/policies)
- Washington, [Buildings 3D Scene 2024](https://catalog.data.gov/dataset/buildings-3d-scene-2024)
- [Panoramavrijheid in Frankrijk en Duitsland](https://dandi.media/en/freedom-panorama-france-germany/), een secundaire bron
