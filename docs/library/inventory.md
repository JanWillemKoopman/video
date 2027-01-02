# Inventarisatie

Stand van 2 januari 2027, op `main` na MVP 6.3 en op `claude/explainer-1-0` bij commit `eca55d9`. De hele lijst met functie, instellingen, beperkingen en gebruik staat in `docs/library/inventory-table.md`. Blad A toont hem als beeld.

## Samenvatting

| Groep | Aantal | Oordeel |
| --- | --- | --- |
| Voorwerpen op de kaart | 29 | Werken en zijn goed te hergebruiken, maar alleen klein. Geen 3D. De tekening loopt uiteen van verfijnd (touringcar, auto, werf) tot blokkig (schip, ambassade, haven) |
| Geografische effecten | 29 | Werken, met bron en controle. Alleen via een afleveringsbestand |
| Visuals | 37 | Werken, gebonden aan de stijl en de klok van het nieuws |
| Effecten | 16 | Werken. `docs/effects.md` noemt er 17, want E21 is geen los effect maar het veld `bij` |
| Composities | 16 | Werken, inclusief C01, alleen de kaart |
| Onderdelen van de explainer | 15 | Alleen op `claude/explainer-1-0`. Twaalf voorwerpen en drie hele scènes |
| Nieuw in deze bibliotheek | 6 | Vijf referentieobjecten en de losse container |

## Indeling naar beschikbaarheid

- **Volledig beschikbaar.** De 29 kaartvoorwerpen, 29 geografische effecten, 37 visuals, 16 effecten en 16 composities op `main`.
- **Gedeeltelijk.** De vijf referentieobjecten: af en getest, maar nog zonder goedkeuring en zonder koppeling aan het afleveringsbestand.
- **Gebonden aan één verhaal.** `azadi`, `vleugeldrone` en de drie scènes van de explainer: stad met terrein, wereldbol en doorsnede van het olieveld.
- **Alleen op een andere branch.** Alles met `b3-` in de catalogus.
- **Verouderd.** `src/themas/default/`, alleen nog voor historische afleveringen. De voorwerpen `tanker`, `schip`, `vliegtuig` en `haven` hebben nu een opvolger, maar blijven nodig voor oude films.
- **Ontbreekt.** Zie `docs/library/roadmap.md`.

## Wat opviel

1. **Veel is nooit gebruikt.** Van de 29 kaartvoorwerpen komen er 7 in geen enkele aflevering voor: helikopter, tank, chip, bal, datacentrum, ambassade en haven. Van de geografische effecten zijn dat er 13 en van de visuals 21 van de 37. De tanker zit in 17 van de 33 bestanden.
2. **Vinden was het probleem.** De middelen stonden verdeeld over vijf documenten en vijf registers, zonder zoekwoorden. Wie zocht op containerschip of havenkraan vond niets, terwijl `haven` een kraan heeft.
3. **Dubbel ontwikkeld.** Er waren drie tankers (kaart, B3 en nu deze) en drie vliegtuigen. De routes `G07` en `G10` lijken op de visuals `reisroute` en `omleiding`. Het document bestaat als visual en in B3.
4. **Plat tegen ruimtelijk.** De kaart tekent in Canvas 2D, de explainer in Three.js. Een voorwerp van de ene kant was aan de andere kant niet bruikbaar.

## Gevonden beperking in bestaande code

`ligtIn` in `src/geo/rekenen.ts` telt een gebied dat over 180 graden oosterlengte loopt ook mee aan de andere kant van de wereld. Door de Aleoeten geldt een punt als 2,05 O 51,64 N daardoor als land. `src/objectcontrole.ts` controleert zonder eerst naar het omhullende vak te kijken en kan een schip in de zuidelijke Noordzee zo ten onrechte afkeuren. Dit is niet gewijzigd, want het is gedeelde code.
