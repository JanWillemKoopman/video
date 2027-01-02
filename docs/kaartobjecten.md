# Kaartobjecten

De herkenbare voorwerpen en gebouwen voor op de kaart. Lees deze lijst bij het visuele plan, vóór het zoeken naar clips. Hoe je kiest, staat in `docs/visual-direction.md`. Routes, gebieden en cijfers staan in `docs/map-effects.md`.

## Wat er is

Zet voorwerpen met `eenheden` (groep), `aanval` (baan met inslag), of `reis` in `geo` (route met bron). Gebouwen gaan met `bouwsel`.

| Naam | Hoe | Past bij | Let op |
| --- | --- | --- | --- |
| `tanker` | `eenheden`, `reis` | Olie, zeestraat, blokkade | Kantel 30 tot 40. Vaart alleen over een zeeroute uit `geodata.py` |
| `schip` | `eenheden`, `reis` | Handel, marine in algemene zin | Zelfde regels |
| `vliegtuig` | `eenheden`, `reis` | Reizen, diplomatie, evacuatie | Van boven goed. Nooit voor een aangekondigd bezoek, gebruik dan een `verbinding` |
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
| `azadi` | `bouwsel` | Teheran | Alleen voor Teheran, en alleen als er geen echt beeld van de stad is. Een clip werkt beter |

Alles wat een voorwerp op de kaart verder kan doen, staat in de bibliotheek in `docs/verhaal.md`.

## Maat en stand

**Laat `maat` weg.** Het systeem kiest dan de gewone maat van de klasse, en elk voorwerp oogt even zwaar naast de andere. De grenzen staan bij `kaart.schaal` in `config/format.json`, het rekenwerk in `src/kaart/schaal.ts`.

| Klasse | Wat erin valt | Oogt op een telefoon |
| --- | --- | --- |
| Klein | Een groep of stroom: bussen, auto's, meer schepen, vijf of meer toestellen | 20 van de 360 pixels |
| Middel | Eén voertuig, tot vier toestellen, een versperring | 31 |
| Groot | Een gebouw dat zelf het onderwerp is. Hooguit één of twee per film | 54 |

- Wijk alleen af als het voorwerp naast het beeld of de labels niet klopt, en bekijk beide maten in de kaart. Vlak buiten de klasse volgt een vraag, ver erbuiten stopt de render.
- Zet om een voorwerp heen ruimte vrij voor namen en lijnen. Kies liever `spreiding` of een andere plek dan een andere maat.
- Rand en schaduw zijn vanzelf fijn: een haarlijn en een zachte schaduw met licht van linksboven, verder weg bij een toestel in de lucht en dichtbij op de grond. Teken nooit zelf een dikke witte rand.
- Kies `kleur` rustig en met contrast. Wit valt weg op de kaart, grijsblauw niet. Een kleur uit het echte beeld, zoals het oranje van een drone, helpt herkennen.
- Zet bij voertuigen en gebouwen `kantel` in `toon` van de camera. Van recht boven is een bus een streep.
- Laat een voorwerp verschijnen op een woord ná de aankomst van de camera, nooit op `begin`. Het is zo groot als het scherm breed is en hangt anders reusachtig over de bol.
- Raakt een `aanval` één stad, zet dan `spreidingDoel` klein. Zo blijven de toestellen uit elkaar en vallen de inslagen toch daar.
- Laat hooguit twee soorten voorwerpen tegelijk bewegen en geef ze minstens anderhalve seconde vrij beeld.
- Een auto in een rij krijgt vanzelf een rustige eigen kleur. Laat `voertuigkleur` daar dus weg.
- Een gebouw aan zee, zoals `werf` of `haven`, draai je met `richting` tot het water aan de goede kant ligt. Zet de camera schuin en kijk of de naam ernaast vrij blijft.
- Elk voorwerp heeft een `bijschrift` dat zegt hoe zeker het is, zie Herkomst en zekerheid in `docs/map-effects.md`.

## Een nieuw voorwerp

Dit is ontwikkelwerk en hoort niet bij een productie. Bouw er alleen een als een bericht het nodig heeft en niets in de lijst klopt. Teken het in `src/kaart/vormen.ts`, in de stijl van de andere: wit of een rustige kleur, een donkere rand, een zijkant voor diepte en een zachte schaduw. Zet de naam in `src/kaart/verhaalsoorten.ts` en in deze tabel. Geen getekende mensen, losse huisjes, emoji of iconen.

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
