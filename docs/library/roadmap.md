# Roadmap van de bibliotheek

Dit is een plan. Niets hieronder is gebouwd, behalve wat onder Aanwezig staat.

## Per categorie

| Categorie | Aanwezig | Gedeeltelijk | Ontbreekt | Meeste waarde | Eenvoudig | Complex |
| --- | --- | --- | --- | --- | --- | --- |
| Luchtvaart | Passagiersvliegtuig | Straaljager, drones, helikopter, alleen kaart. Transportvliegtuig in B3 | Vrachtvliegtuig, luchthaven, landingsbaan | Helikopter, straaljager in 3D | Vrachtvliegtuig uit het passagiersvliegtuig | Luchthaven |
| Scheepvaart | Olietanker, containerschip | Vrachtschip, alleen kaart | Marineschip, onderzeeër, vissersboot, veerboot, kleine boot, sluis | Marineschip, kleine boot | Kleine boot, veerboot | Sluis met water |
| Wegverkeer | Auto, touringcar, versperring, alleen kaart | Vrachtwagen, bus, politieauto en trein zijn blokkig | Ambulance, brandweerwagen, bestelbus, file als geheel | Vrachtwagen, ambulance | Vrachtwagen met de bestaande container | Lange file met rijgedrag |
| Gebouwen en infrastructuur | Havenkraan | Fabriek, parlement, stad, ambassade, stadion, alleen kaart | Ziekenhuis, school, woonhuis, appartementen, brug, tunnel, spoorweg, distributiecentrum | Appartementen, ziekenhuis, brug | Woonhuis, appartementen, kantoor | Brug en tunnel op echte plek |
| Energie | Boorplatform | Jaknikker en boortoren in B3 | Pijpleiding, raffinaderij, kerncentrale, windturbine, zonnepanelen, batterij, mast, transformator, stuwdam | Pijpleiding, kerncentrale, windturbine, mast | Windturbine, mast, zonnepanelen | Raffinaderij, stuwdam |
| Technologie | Geen | Chip en datacentrum, alleen kaart | Smartphone, laptop, server, serverkast, glasvezel, zeekabel, satelliet, zendmast | Serverkast met datacentrum, zeekabel | Serverkast, satelliet, zendmast | Chip van dichtbij |
| Mensen en maatschappij | Geen | Vakman als telteken in B3, `stromen` met cijfers | Groepen, demonstratie, evacuatie, hulpverleners, reizigers | Groep mensen als telteken | Telteken in groepen | Geloofwaardige figuren. Echt beeld is vaak eerlijker |
| Natuur en klimaat | Natuureffecten G24 tot en met G29 op de kaart | Terrein in B3 | Bomen, rivier, ijsberg, gletsjer, droogte, vulkaan in 3D | Overstroming in doorsnede | Bomen | Water en vuur in 3D |
| Economie en data | Container | Munt en doos op de kaart, olievat en telveld in B3, grafieken als visual | Goudstaaf, geldbiljet, fysieke staafgrafiek, Sankeydiagram | Fysieke staafgrafiek van containers of vaten | Goudstaaf, staafgrafiek | Sankeydiagram met echte cijfers |
| Technische uitleg | Uitlichten, verbergen, platform in een blok zee | Doorsnede van het olieveld in B3 | Exploded view, stromende vloeistof, energie, productieketen | Stromende vloeistof in een buis | Stroom langs een lijn | Doorsnede van een schip |

## Eerste tien

Gekozen op hoe vaak het onderwerp in wereldnieuws terugkomt, met de gemelde tekorten in `docs/kaartobjecten.md`.

1. Marineschip
2. Vrachtwagen met container
3. Pijpleiding met stroom en onderbreking
4. Kleine boot, zonder mensen erin als het over vluchtelingen gaat
5. Helikopter
6. Ambulance
7. Appartementengebouw, heel. Schade alleen naar echt beeld
8. Kerncentrale
9. Hoogspanningsmast met transformatorstation
10. Serverkast met datacentrum

## Voorstel voor versie 1.1

1. De hoofdontwikkelaar beoordeelt de vijf voorwerpen en koppelt de kaart aan het afleveringsbestand.
2. De gedeelde B3-code krijgt één plek, zie `docs/library/integration.md`, en de vijftien onderdelen van de explainer verhuizen naar de catalogus.
3. Daarna één samenhangend pakket van vier: marineschip, vrachtwagen met container, pijpleiding en helikopter. De eerste drie hergebruiken romp, container en buizen uit versie 1.0.
