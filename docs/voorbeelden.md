# Goede voorbeelden

Scènes die de gebruiker sterk vond of die aantoonbaar werkten. Lees dit bij het visuele plan. Neem het idee over en niet het recept: een volgende aflevering met precies dezelfde scènes is saai.

Elk voorbeeld staat in `afleveringen/<naam>.json` bij het bericht met dat `id`. Zo lees je één bericht:

```bash
jq '.scenes[] | select(.id == "iran") | {zinnen, objecten, geo, visuals, regieplan}' afleveringen/2027-01-01-wereldweek-mvp6-3.json
```

![Zes scènes met alleen eigen beeld](voorbeelden.jpg)

De afbeelding toont alleen eigen grafiek en satellietbeeld van Copernicus. Ze komt uit MVP 6.3, met bovenaan de tankers, de bussen en de afstand, en onderaan de versperring, een instantiekaart en twee partijen na elkaar.

## De kaart vertelt

In de eerste acht rijen is de aflevering `2027-01-01-wereldweek-mvp6-3`.

| Voorbeeld | Bericht | Onderdeel | Wat het doet en waarom het werkt | Opnieuw als | Niet als |
| --- | --- | --- | --- | --- | --- |
| Tankers door Hormuz | `iran` | `reis` met `wijze` op `zee`, route uit `geodata.py zeeroute` | Je ziet hoe smal de doorgang is, zonder venster erboven | Een plek belangrijk is omdat alles erdoor moet | Je van losse schepen de echte koers niet weet en doet alsof |
| Vijf olievaten | `iran` | `aandeel` in `kaartje`, met `teken` op een vat | Eén van de vijf kleurt rood op `fifth`. Een verhouding zonder percentage | Een deel van een geheel, tot ongeveer tien | De delen niet kloppen of het percentage krom is |
| Overleg met vijf landen | `iran` | `reis` met `verbinding`, één lijn per land op zijn woord | Landen komen samen zonder dat er iemand reist | Een top, akkoord of bondgenootschap | Iemand echt onderweg is, dan is het een vlucht |
| Oranje drones | `cuba` | `eenheden` met `vleugeldrone`, `cirkel` | Dezelfde drone als in de clip erna, dus beeld en kaart verwijzen naar elkaar | Het nieuwsbeeld een herkenbaar voorwerp toont | Het type onbekend is |
| Lijn die breekt | `cuba` | `boog` met `breekBij` en een kruis | De drones haalden het niet, in één beweging | Een verbinding, plan of bereik dat niet lukt | Er echt is gevlogen |
| Afstand over het satellietbeeld | `libanon` | `satelliet` en `straal` met `naar` | Een meetlijn zegt hoe dichtbij, en lijkt niet op een inslaggebied | Nabijheid het nieuws is | De plek maar ongeveer bekend is en de afstand klein |
| Versperde weg | `libanon` | `reis` over `land` met `dicht` en `versperring` | Auto's sluiten achter de blokkade aan. Je snapt het zonder woorden | Een weg, grens of brug dichtgaat | Het om een verbod op papier gaat |
| Veertien bussen | `oekraine` | Twee keer `eenheden` met zeven `touringcar` | Twee rijen komen elkaar tegemoet. De schaal staat erbij, 1 bus is ongeveer 100 mensen | Een ruil, evacuatie of grote groep mensen | Je geen aantal hebt |
| De fabriek in Servië | `servie` in `2026-12-17-wereldweek-mvp5-3` | `satelliet` met `"overgang": "schuif"`, `bouwsel`, `knal` | Voor en na vult het scherm en is zelf het bewijs. Uitgewerkt in `docs/editorial.md` | Er twee opnamen van dezelfde satelliet zijn | Het verschil kleiner is dan tien meter |
| De overstroming in Paraguay | `elnino` in `2026-12-30-wereldweek-v5` | Twee keer `satelliet`, met `ontwikkeling` en `textuur` op `water` | Je ziet het water groeien op gemeten gebied | Overstroming, brand of droogte met een meting | Er alleen een verwachting is |

## Mensen en uitspraken

| Voorbeeld | Waar | Onderdeel | Waarom het werkt | Opnieuw als | Niet als |
| --- | --- | --- | --- | --- | --- |
| De kaart van Trump | `cuba` in MVP 6.3 | `uitspraak` met `citaat` en `"portret": "vrijstaand"` | De goedgekeurde vorm. Het gezicht geeft gewicht, de woorden zijn letterlijk | Je letterlijke woorden en een schoon portret hebt | Hij zelf te horen is |
| De kaart van de CIA | `cuba` in MVP 6.3 | `uitspraak` met `instantie` en `via` | Zegt eerlijk dat het langs een omweg naar buiten kwam | Een dienst niets zelf publiceert | Er een eigen verklaring is |
| Oekraïne en Rusland | `oekraine` in MVP 6.3 | Twee keer `instantie` op dezelfde plek, na elkaar | Gelijke vorm voor allebei, dus geen kant krijgt gelijk | Twee partijen elkaar tegenspreken over hetzelfde | De uitspraken over iets anders gaan |
| De thuiskomst | `oekraine` in MVP 6.3 | `video` met `mens`, `pauze` van 3,1 in de zin ervoor | Vijf seconden zonder stem, met eigen geluid en een stille kaart | De gevolgen voor een mens te zien zijn | Iemand herkenbaar kwetsbaar is |

## De film als geheel

| Voorbeeld | Waar | Wat je overneemt |
| --- | --- | --- |
| Rust en vaste vensters | `2026-12-17-wereldweek-mvp5-1` | Eén venster op één plek, de inhoud wisselt met `knippen` |
| Context die je ook hoort | `2026-12-17-wereldweek-mvp5-2` | De stem noemt land, partijen en waarom het telt |
| ORBIT in opening en slot | `2026-12-17-wereldweek-mvp5-3` | Gaat vanzelf |
| Kaart en nieuwsbeeld in evenwicht | `2027-01-01-wereldweek` en `-mvp6-2` | Een clip onderin terwijl de kaart erboven rustig de plek of het verband toont |
| Een kaart die het nieuws naspeelt | `2027-01-01-wereldweek-mvp6-1` | De ambitie, niet de maten. Die waren te groot |
| Kleine, fijne voorwerpen | `2027-01-01-wereldweek-mvp6-2` en `-mvp6-3` | Laat `maat` weg |
| Eén verhaallijn | `iran` in `-mvp6-2` naast `-mvp6-3` | Hetzelfde nieuws, eerst als vijf feiten en daarna als één boodschap |

Een scène die in een volgende aflevering duidelijk beter werkt, mag hier een zwakkere vervangen. Houd de lijst kort.
