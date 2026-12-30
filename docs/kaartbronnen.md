# Kaarttechniek en bronnen

## Waarom een eigen globe

De Remotion-skill voor kaarten (`.agents/skills/remotion-maps`) noemt MapLibre als gratis optie zonder sleutel. Dezelfde skill waarschuwt dat een live kaartcamera per frame kan trillen, en raadt bij een kantelende camera een 3D-techniek aan. CesiumJS kan dat, maar haalt tijdens het renderen tegels van een server.

Daarom tekent `src/kaart/Globe.tsx` de aarde zelf in WebGL. Per pixel wordt berekend waar de kijklijn de bol raakt. Vier vaste texturen lopen in elkaar over: wereld, Europa, Noordwest-Europa en Nederland. Er is dus geen wissel tussen een globe en een platte kaart. Grenzen, stippen en plaatsnamen gebruiken dezelfde cameraberekening (`src/kaart/projectie.ts`) en kunnen daardoor niet verschuiven ten opzichte van het beeld.

Alle kaartbestanden staan in `public/kaart`. Tijdens het renderen is geen kaartserver nodig. `scripts/kaartassets.py` maakt ze opnieuw als je de kaart wilt vernieuwen.

## Bronnen en naamsvermelding

| Bestand | Bron | Voorwaarden |
| --- | --- | --- |
| `wereld.jpg`, `europa.jpg` | NASA Blue Marble met reliëf en zeebodem, via NASA EOSDIS GIBS | Vrij te gebruiken, bronvermelding gewenst |
| `regio.jpg`, `nederland.jpg` | Sentinel-2 cloudless 2016, https://cloudless.eox.at, EOX IT Services GmbH | CC BY 4.0, naamsvermelding **verplicht** |
| `grenzen.json`, provincies en kust | CBS en Kadaster, gebiedsindelingen 2025 via PDOK | CC BY 4.0, naamsvermelding **verplicht** |
| `grenzen.json`, andere landen, en `wereld.json` | Natural Earth, bij `wereld.json` de Nederlandse kijk op betwiste grenzen | Publiek domein |
| `atlas.json`, de vectorkaart van het thema NOS | Natural Earth 1:10m, met de Nederlandse kijk op betwiste grenzen | Publiek domein |
| `public/geo`, luchtfoto's | Beeldmateriaal Nederland via PDOK | CC BY 4.0, naamsvermelding **verplicht** |
| `public/geo`, opname van één dag | Copernicus Sentinel-2 L2A, via het open archief op AWS (`scripts/geodata.py opname`) | Vrij te gebruiken, naamsvermelding **verplicht**. Bevat bewerkte Copernicus Sentinel-gegevens van het jaar van de opname |
| `public/geo`, satellietbeeld buitenland | Sentinel-2 cloudless 2016, EOX IT Services GmbH | CC BY 4.0, naamsvermelding **verplicht** |
| `public/geo`, 3D-gebouwen | 3DBAG van TU Delft en 3DGI | CC BY 4.0, naamsvermelding **verplicht** |
| `public/geo`, spoorlijnen | ProRail via PDOK | CC BY 4.0, naamsvermelding **verplicht** |
| `public/geo`, gemeenten en provincies | CBS en Kadaster via PDOK | CC BY 4.0, naamsvermelding **verplicht** |

De bestanden in `public/geo` horen bij één aflevering. Hun bronregel komt vanzelf in de bronnenlijst en in de tekst voor de beschrijving.

Nieuwere jaargangen van Sentinel-2 cloudless hebben een licentie die commercieel gebruik uitsluit. Daarom staat het project vast op 2016.

De zee en de kleuren zijn bewerkt. Het Sentinel-beeld is qua kleur op Blue Marble afgestemd.

Zet deze regel in de beschrijving van elke gepubliceerde video:

> Kaart: NASA Blue Marble. Sentinel-2 cloudless 2016 door EOX IT Services GmbH (bevat bewerkte Copernicus Sentinel-gegevens 2016), CC BY 4.0. Grenzen: CBS, Kadaster en Natural Earth.

Voor een film in het thema NOS is dat:

> Kaart: Natural Earth. Nederlandse provinciegrenzen: CBS, Kadaster, CC BY 4.0.

De juiste regel staat ook onder in de bronnenlijst van elke aflevering.

## Overige onderdelen

- Stem `nl_NL-pim-medium`: dataset CC0. Piper zelf valt onder GPL 3 en wordt alleen als gereedschap gebruikt.
- Lettertypen Barlow, Barlow Condensed en Inter: SIL Open Font License.
- KNMI-meetgegevens: vrij te gebruiken met bronvermelding.
- Remotion is gratis voor individuen en organisaties tot en met drie personen. Daarboven is een licentie nodig, zie https://www.remotion.dev/docs/license.
