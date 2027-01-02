# Tests en controles

Gedaan op 2 januari 2027.

| Soort | Wat | Uitkomst |
| --- | --- | --- |
| Geteste code | Hele testset op `main` vóór het begin | 211 van 211 |
| Geteste code | Hele testset op deze branch, na MVP 6.3 | 246 van 246, waarvan 18 van de bibliotheek |
| Geteste code | `npx tsc --noEmit` | Geen fouten |
| Berekende uitvoer | Routes over water, platforms op zee, kade op land, koers, maat, horizon, determinisme, pad van de container | Onderdeel van de 18 tests |
| Gerenderde beelden | Zes beelden uit `2027-01-01-wereldweek-mvp6-3`, op `main` en op deze branch | Alle zes byte voor byte gelijk |
| Gerenderde beelden | Alle acht bladen en beelden uit alle zes films | Met het oog bekeken en bijgesteld |
| Gerenderde video | De zes demonstraties | Volledig gerenderd, als losse beelden bekeken |
| Niet gedaan | Een bestaande aflevering of explainer volledig opnieuw renderen | Niet nodig: geen bestaand bronbestand is gewijzigd |

Geen enkele film is op normale snelheid afgespeeld. Het tempo is beoordeeld op losse beelden en op de berekende snelheden.

De explainer staat op een andere branch en is hier niet getest. De bibliotheek gebruikt dezelfde versie van Three.js.

## Op een telefoon

Bekeken op 360 bij 640, 540 bij 960 en 1080 bij 1920.

| Voorwerp | Maat op 360 pixels breed | Silhouet | Onderscheid | Contrast | Let op |
| --- | --- | --- | --- | --- | --- |
| Olietanker | 73 bij 13 | Goed | Goed, vlak dek | Goed op water | Bedekt smalle stroken kust bij een nauwe zeestraat |
| Containerschip | 77 bij 12 | Goed | Goed, aan de stapels | Goed op water | Losse containers zijn niet te tellen, en dat hoeft niet |
| Passagiersvliegtuig | 32 bij 30 | Goed | Goed tegenover drone en straaljager | Matig op de lichte kaart | Het zwakste van de vijf boven land |
| Boorplatform | 38 bij 25 | Goed | Goed, toren en gele poten | Goed | Dekken vallen samen, dat is bedoeld |
| Havenkraan | 67 bij 43 | Goed | Goed | Goed op water en land | Vraagt een gekantelde kaart |

## Proef met een schone kopie

Een verse kloon van deze branch, met alleen de stappen uit `docs/library/README.md` en `docs/library/usage.md`.

| Vraag | Uitkomst |
| --- | --- |
| Installeren met `npm ci` | Gelukt |
| Welke voorwerpen zijn er en wat is goedgekeurd | `scripts/bibliotheek.ts` geeft beide |
| Een 3D-voorwerp met een animatie in een eigen nieuwe compositie zetten | Gelukt, de havenkraan met `overslag` en een rode kraanwagen |
| Een voorwerp op de kaart renderen | Gelukt met `voorbeeld-kaart` |
| Demonstraties opvragen en renderen | Gelukt, ook zonder `REMOTION_BROWSER`. Remotion haalt dan zelf een browser op |
| Typen en tests | Geen fouten, 246 van 246 |

Eén grens: `CLAUDE.md` noemt de bibliotheek nog niet, want dat bestand hoort bij de hoofdontwikkelaar. Een nieuwe sessie vindt haar tot die tijd alleen via `docs/library/` of `scripts/`. Zie punt 9 in `docs/library/integration.md`.
