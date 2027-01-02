# Renderbelasting

Gemeten op 2 januari 2027 met `node scripts/bibliotheekmeting.ts`. Omgeving: 4 kernen Intel Xeon op 2,1 GHz, 16 GB, geen grafische kaart (WebGL via `swangle`), 1080 bij 1920, één browser. Het getal is de mediaan van 12 frames op de kaart en 6 frames in 3D, na een paar frames opwarmen. Een tweede meting week op de kaart tot 23 procent af en in 3D tot 29 procent. Kleine verschillen zeggen dus niets.

## Op de kaart

| Voorwerpen | Ms per frame, meting 1 | Meting 2 | Seconden per seconde video, meting 2 | Geheugen browser |
| --- | --- | --- | --- | --- |
| 0 | 195 | 234 | 7,0 | 785 MB |
| 1 | 201 | 248 | 7,4 | 783 MB |
| 5 | 269 | 236 | 7,1 | 783 MB |
| 10 | 247 | 269 | 8,1 | 799 MB |
| 25 | 352 | 351 | 10,5 | 781 MB |
| 50 | 368 | 449 | 13,5 | 789 MB |

Tot tien voorwerpen valt de last weg in de ruis. Vijfentwintig kost ruwweg 120 tot 160 ms extra per frame. Geteld over alle 131 scènes in `afleveringen/` tekent een scène met voorwerpen er meestal een tot tien. De drukste, in de eerste dagafleveringen, heeft er 35 over de hele scène.

## In 3D

| Scène | Ms per frame | Seconden per seconde video | Tekenopdrachten | Getekende driehoeken | Geheugen browser |
| --- | --- | --- | --- | --- | --- |
| Lege studio | 1089 | 32,7 | 8 | 198 | 911 MB |
| `oil-tanker` | 1117 | 33,5 | 96 | 137.786 | 944 MB |
| `container-ship` | 1321 | 39,6 | 62 | 145.686 | 947 MB |
| `passenger-aircraft` | 1107 | 33,2 | 82 | 50.190 | 930 MB |
| `offshore-platform` | 1081 | 32,4 | 120 | 91.482 | 935 MB |
| `harbour-crane` | 963 | 28,9 | 102 | 25.614 | 926 MB |
| 5 door elkaar | 1218 | 36,5 | 363 | 413.826 | 987 MB |
| 10 door elkaar | 1368 | 41,0 | 703 | 821.134 | 1036 MB |

Tekenopdrachten en driehoeken tellen de schaduwronde mee. `container-ship` is de tweede meting, de eerste gaf 1623 ms.

**De studio is duur, het voorwerp bijna niet.** Zonder grafische kaart gaat de tijd naar pixels, licht en schaduw. Een detail erbij kost weinig, een tweede `Voorwerp3d` in hetzelfde beeld kost een hele studio extra. Zet meerdere voorwerpen dus in één scène met `maakModel`.

## Hele films

Gemeten tijd voor de demonstraties op 1080 bij 1920 met vier browsers, inclusief bundelen en coderen. Er liep soms ander werk naast. Een tweede keer duurde `voorna` 54 en `niveaus` ongeveer 200 s, dus reken op een ruime marge.

| Film | Lengte | Rendertijd |
| --- | --- | --- |
| `kaartobjecten`, alleen kaart | 26 s | 106 s |
| `voorna`, alleen kaart | 15 s | 29 s |
| `detail`, 3D | 25 s | 283 s |
| `overzicht`, 3D | 28 s | 328 s |
| `niveaus`, kaart en 3D | 17 s | 161 s |
| `haven`, één schip, drie kranen en een kade | 24 s | 740 s |
| Alle acht bladen | | 67 s |

Na `haven` en `kaartobjecten` is de verdeling van het werk over de browsers verbeterd, met een wachtrij van korte blokken. De andere 3D-films zijn daarmee gemaakt, op 306 tot 385 ms per frame.

## Wat de grootste winst gaf

| Schaduwkaart, `oil-tanker` | Ms per frame |
| --- | --- |
| 4096, de eerdere stand | 3099 |
| 2048, de standaard | 1117 tot 1289 |
| 1024 | 733 tot 948 |

Tussen 4096 en 2048 is op de ontwerpbladen geen verschil te zien. Gebruik 1024 voor een proefrender.

## Modellen

| Id | Vlakken op de kaart | Driehoeken in 3D |
| --- | --- | --- |
| `oil-tanker` | 218 | 68.794 |
| `container-ship` | 258 | 72.744 |
| `passenger-aircraft` | 214 | 24.996 |
| `offshore-platform` | 350 | 45.642 |
| `harbour-crane` | 198 | 12.708 |

Toegepast: vaste delen met hetzelfde materiaal gaan samen in één tekenopdracht, alle containers op een schip zijn één opdracht, een kaartmodel wordt één keer gerekend en daarna hergebruikt, en details van een kaartvoorwerp worden pas getekend als ze groot genoeg zijn. Er zijn geen afbeeldingen nodig als textuur.
