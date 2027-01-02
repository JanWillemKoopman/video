# Catalogus

`src/library/catalog/index.ts` is de bron, in TypeScript zodat fouten bij het typen opvallen. `node scripts/bibliotheek.ts json` geeft alles als JSON.

| Bestand | Bevat |
| --- | --- |
| `src/library/catalog/soorten.ts` | De velden van een item |
| `src/library/catalog/objecten.ts` | De voorwerpen van de bibliotheek |
| `src/library/catalog/bestaand.ts` | Alles van vóór de bibliotheek, rechtstreeks uit de bestaande registers. Een nieuw effect of een nieuwe visual staat er dus vanzelf in |
| `src/library/catalog/elders.ts` | Onderdelen die alleen op de branch van de explainer staan, met de branch erbij |

## Zoeken

`zoek` vergelijkt de woorden van de opdracht met naam, zoekwoorden en onderwerpen, in het Nederlands en Engels. Voorwerpen staan vóór algemene effecten en een verouderd voorwerp noemt zijn opvolger. Het is een woordenlijst en geen taalmodel. Levert een opdracht niets op, probeer dan het voorwerp zelf of `lijst`.

De acht proefopdrachten staan als test in `tests/bibliotheek.test.ts`. De eerste treffers zijn:

| Opdracht | Eerste vijf treffers |
| --- | --- |
| Maak een explainer over het belang van de Straat van Hormuz | `oil-tanker`, `G08`, `G11`, `tanker` |
| Maak een nieuwsitem over een containerschip dat vertraging heeft bij het Suezkanaal | `container-ship`, `G10`, `G08`, `oil-tanker`, `G11` |
| Maak een explainer over hoe wereldhandel werkt | `container`, `oil-tanker`, `G05`, `G12`, `container-ship` |
| Maak een explainer over de winning van olie op zee | `offshore-platform`, `container-ship`, `b3-barrel`, `b3-glass`, `oil-tanker` |
| Maak een nieuwsitem over internationale luchtvaart | `passenger-aircraft`, `G07`, `G12` |
| Maak een explainer over containeroverslag in een haven | `container`, `harbour-crane`, `haven`, `container-ship` |
| Maak een explainer over stijgende olieprijzen | `G08`, `b3-barrel`, `b3-pumpjack`, `offshore-platform`, `oil-tanker` |
| Maak een geografische uitleg van de internationale scheepvaart | `container-ship`, `oil-tanker`, `G08`, `b3-fleet`, `schip` |

## Status

| Status | Betekenis |
| --- | --- |
| `experimental` | In ontwikkeling of op een andere branch. Niet gebruiken |
| `review` | Af en getest, wacht op een visueel oordeel. Wel te bekijken, nog niet in een productie |
| `approved` | Goedgekeurd door de hoofdontwikkelaar. `approved` staat dan op `true` |
| `deprecated` | Alleen nog voor oude afleveringen |

Zet alleen mogelijkheden in de catalogus die echt werken. Een test controleert unieke ids, bestaande bestanden, bestaande niveaus en de status van nieuwe voorwerpen.
