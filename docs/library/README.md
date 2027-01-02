# The World Graphics Library

Herbruikbare grafische voorwerpen voor The World This Week (`news`) en The World Explained (`explainer`). Lees deze pagina en zoek daarna in de catalogus. Meer heb je voor één voorwerp niet nodig.

**Zoek altijd eerst, bouw daarna pas.**

```bash
node scripts/bibliotheek.ts zoek "explainer over de Straat van Hormuz"
node scripts/bibliotheek.ts toon oil-tanker
node scripts/bibliotheek.ts lijst --type object
```

De catalogus kent alles wat er is: de voorwerpen van de bibliotheek, de 29 oudere kaartvoorwerpen, de geografische effecten, visuals, effecten en composities, en wat alleen op de branch van de explainer staat.

## Wat er in versie 1.0 zit

| Id | Voorwerp | Op de kaart | In 3D | Status |
| --- | --- | --- | --- | --- |
| `oil-tanker` | Olietanker | ja | ja | `review` |
| `container-ship` | Containerschip, leeg tot vol | ja | ja | `review` |
| `passenger-aircraft` | Passagiersvliegtuig | ja | ja | `review` |
| `offshore-platform` | Boorplatform, met onderstel tot de zeebodem | ja | ja | `review` |
| `harbour-crane` | Havenkraan, met overslag van een container | ja | ja | `review` |
| `container` | Losse zeecontainer | nee | ja | `review` |

**`review` betekent nog niet voor productie.** De hoofdontwikkelaar keurt goed, zie `docs/library/integration.md`. Geen enkele aflevering gebruikt deze voorwerpen vanzelf.

## Kiezen

| Situatie | Uitvoering | Ingang |
| --- | --- | --- |
| Klein op de wereldkaart, route, nieuws | `map`, getekend in Canvas 2D | `src/library/kaart.ts` |
| Groot in beeld, draaien, onderdelen aanwijzen, explainer | `detailed`, in Three.js op ware grootte | `src/library/drie.ts` |

`kaart.ts` laadt geen Three.js. Een nieuwsvideo wordt er dus niet zwaarder van.

## Verder lezen

| Vraag | Bestand |
| --- | --- |
| Hoe gebruik, beweeg of test ik een voorwerp, en hoe voeg ik er een toe? | `docs/library/usage.md` |
| Hoe zit de catalogus in elkaar? | `docs/library/catalog.md` |
| Hoe moet een voorwerp eruitzien? | `docs/library/design-principles.md` |
| Welke demonstraties en bladen zijn er? | `docs/library/examples.md` |
| Wat kost het bij het renderen? | `docs/library/performance.md` |
| Wat was er al? | `docs/library/inventory.md` en `docs/library/inventory-table.md` |
| Wat is getest? | `docs/library/tests.md` |
| Hoe komt dit in de productie? | `docs/library/integration.md` |
| Wat komt hierna? | `docs/library/roadmap.md` |

## Opbouw

| Map | Bevat |
| --- | --- |
| `src/library/objects/` | Per voorwerp `<id>.map.ts` voor de kaart en `<id>.ts` voor 3D |
| `src/library/geography/` | Het tekenen op de kaart: vormen, volgorde, schaduw, route en `Kaartlaag` |
| `src/library/materials/` | Het palet, de varianten en de 3D-materialen |
| `src/library/animations/` | Bewegingen die los van een voorwerp te gebruiken zijn, nu de overslag van een container |
| `src/library/shared/` | De gezamenlijke interface `Model`, `Voorwerp3d`, studio, water en zeebodem. `b3/` is een kopie van de stijl van de explainer |
| `src/library/catalog/` | De catalogus en het zoeken |
| `src/library/demos/` | Demonstraties en ontwerpbladen |

Buiten deze mappen staan alleen `scripts/bibliotheek.ts`, `scripts/bibliotheekfilm.ts`, `scripts/bibliotheekmeting.ts` en `tests/bibliotheek.test.ts`.
