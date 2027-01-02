# Demonstraties en bladen

Alles komt uit de echte componenten. Render met `node scripts/bibliotheekfilm.ts <id>`.

| Id | Toont | Duur |
| --- | --- | --- |
| `overzicht` | De vijf voorwerpen, rondom en van dichtbij | 28 s |
| `kaartobjecten` | De vijf op de wereldkaart, op de goedgekeurde maat, los en samen | 26 s |
| `detail` | Wat een explainer ermee kan: laadpunt, laden, landingsgestel, platform tot de zeebodem, kraan | 25 s |
| `haven` | Een containerschip komt aan en een kraan zet één container op de kade | 24 s |
| `niveaus` | De kaartuitvoering boven de 3D-uitvoering, met wat erbij komt en wat wegblijft | 17 s |
| `voorna` | De oude tekening boven de nieuwe, zelfde maat, hoek en tijd | 15 s |
| `voorbeeld-kaart`, `voorbeeld-3d` | Het kleinste voorbeeld, begin hier | 4 s |
| `belasting` | De meetscène | 2 s |
| `werkblad-kaart`, `werkblad-<id>` | Werkbladen tijdens het ontwerpen | 4 en 6 s |

| Blad | Toont |
| --- | --- |
| `blad-a-inventaris` | Alles in de catalogus |
| `blad-b-objecten` | De vijf voorwerpen naast elkaar |
| `blad-c-detailniveaus` | Kaart naast 3D, met aantallen vlakken en driehoeken |
| `blad-d-perspectieven` | Boven, opzij, schuin, dichtbij en op de kaart |
| `blad-e-materialen` | Kleuren, materialen, schaduwen en varianten |
| `blad-f-telefoon` | Beelden van 360 bij 640 pixels, op ware grootte |
| `blad-g-voor-en-na` | Oud naast nieuw |
| `blad-h-haven` | Acht momenten uit de haven |

De havenscène staat in `src/library/demos/haven.tsx` en het rekenwerk in `havenplan.ts`. Gebruik hem als voorbeeld voor een eigen scène met meer voorwerpen.

Alle routes, de haven en de kade zijn schematisch. Geen demonstratie toont een echte reis of gebeurtenis.
