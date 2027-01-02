# Kaartobjecten

De herkenbare voorwerpen en gebouwen voor op de kaart. Lees deze lijst bij het visuele plan, vóór het zoeken naar clips. Hoe je kiest, staat in `docs/visual-direction.md`. Routes, gebieden en cijfers staan in `docs/map-effects.md`.

## Wat er is

Zet voorwerpen met `eenheden` (groep), `aanval` (baan met inslag), of `reis` in `geo` (route met bron). Gebouwen gaan met `bouwsel`.

| Naam | Hoe | Past bij | Let op |
| --- | --- | --- | --- |
| `tanker` | `eenheden`, `reis` | Olie, zeestraat, blokkade | Kantel 30 tot 40. Vaart alleen over een zeeroute uit `geodata.py` |
| `schip` | `eenheden`, `reis` | Handel, marine in algemene zin | Zelfde regels |
| `vliegtuig` | `eenheden`, `reis` | Reizen, diplomatie, evacuatie | Van boven goed. Gepland bezoek stopt vóór de bestemming |
| `jet` | `eenheden`, `aanval` | Luchtmacht, aanval | Noem nooit een type |
| `helikopter` | `eenheden` | Redding, leger | Nog nooit in een aflevering gebruikt |
| `drone` | `eenheden`, `aanval` | Aanval of verkenning met drones | Van boven goed |
| `vleugeldrone` | `eenheden` | Een drone met één vleugel, zoals op de beelden uit Havana | Gebruik alleen als het nieuwsbeeld dit type toont |
| `raket` | `aanval` | Raketaanval | Laat hem pas bij de plek verschijnen als de route onbekend is |
| `touringcar` | `eenheden`, `reis` | Gevangenenruil, evacuatie | De gewone keuze voor mensen vervoeren. Zeg waar één bus voor staat |
| `bus` | `eenheden`, `reis` | Stadsvervoer | Kleiner en platter dan de touringcar |
| `auto`, `vrachtwagen`, `politieauto`, `tank`, `trein` | `eenheden`, `reis` behalve de tank | Verkeer, goederen, politie, leger, spoor | Kantel 25 tot 40 |
| `versperring` | `reis` met `dicht.voorwerp`, of `eenheden` | Weg, grens of brug dicht | Auto's sluiten er vanzelf achter aan |
| `munt`, `doos`, `chip`, `bal` | `eenheden` | Geld, hulpgoederen, techniek, sport | Geen plek of route laten lijken |
| `fabriek`, `werf`, `haven`, `datacentrum` | `bouwsel` | Industrie, scheepswerf, handel, techniek | Algemeen gebouw, dus Illustration in het bijschrift |
| `parlement`, `ambassade`, `stad`, `stadion` | `bouwsel` | Besluiten, diplomatie, een stad, sport | Zelfde |
| `azadi` | `bouwsel` | Teheran | Het enige echte herkenningspunt. Gebruik het alleen voor Teheran |

Alles wat een voorwerp op de kaart verder kan doen, staat in de bibliotheek in `docs/verhaal.md`.

## Maat en stand

- Minstens 0.085 van de schermbreedte voor een groep en 0.12 tot 0.24 voor een hoofdrol. Onder 0.065 stopt de render.
- Zet bij voertuigen en gebouwen `kantel` in `toon` van de camera. Van recht boven is een bus een streep.
- Laat een voorwerp verschijnen op een woord ná de aankomst van de camera, nooit op `begin`. Het is zo groot als het scherm breed is en hangt anders reusachtig over de bol.
- Raakt een `aanval` één stad, zet dan `spreidingDoel` klein. Zo blijven de toestellen uit elkaar en vallen de inslagen toch daar.
- Laat hooguit twee soorten voorwerpen tegelijk bewegen en geef ze minstens anderhalve seconde vrij beeld.
- Elk voorwerp heeft een `bijschrift` dat zegt hoe zeker het is, zie Herkomst en zekerheid in `docs/map-effects.md`.

## Een nieuw voorwerp

Bouw er alleen een als een bericht het nodig heeft en niets in de lijst klopt. Teken het in `src/kaart/vormen.ts`, in de stijl van de andere: wit of een rustige kleur, een donkere rand, een zijkant voor diepte en een zachte schaduw. Zet de naam in `src/kaart/verhaalsoorten.ts` en in deze tabel. Geen getekende mensen, losse huisjes, emoji of iconen.

## Wat er nog niet is

Nu op te lossen met wat er staat, of later te bouwen als het nieuws erom vraagt.

| Soort | Ontbreekt | Nu |
| --- | --- | --- |
| Luchtvaart | Vrachtvliegtuig | `vliegtuig` |
| Scheepvaart | Containerschip, marineschip, kleine boot, veerboot | `schip`, met de naam in het bijschrift. Een bootvluchteling nooit met een vrachtschip |
| Hulpdiensten | Ambulance, brandweerwagen | Echte clip |
| Gebouwen | School, ziekenhuis, luchthaven, energiecentrale, brug, woongebouw | `markeringen` met onderregel, of satellietbeeld |
| Energie | Pijpleiding, stroomkabel | `reis` zonder voertuig, met `dicht` bij een onderbreking |
| Mensen | Menigte, evacuatie, vluchtelingen | Echte clip, `touringcar`, of `stromen` met cijfers |
| Natuur | Waterstand, regengebied | `ontwikkeling`, `stormbaan`, `weerfront`, `beving`, `vulkaan` uit `docs/map-effects.md` |

Eerste kandidaten voor later zijn het containerschip, het marineschip, de kleine boot, de ambulance en de brug. Ze komen in veel wereldnieuws terug.
