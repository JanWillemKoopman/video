# MVP 4, praktijktest 1

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

The World This Week, 18 tot en met 24 december 2026. Gemaakt op 31 december 2026 in een nieuwe sessie met alleen een opdracht. De aflevering heet `2026-12-24-wereldweek`. De nieuwskeuze, het storyboard en het oordeel per bericht staan in `redactie/2026-12-24-wereldweek.md`.

## Uitkomst

De film is volledig gemonteerd en gerenderd, zonder nieuwe code. Alle automatische controles slagen. Toestemming voor de 23 fragmenten staat nog open, dus dit is een conceptversie.

| | |
| --- | --- |
| Duur | 85,5 seconden |
| Echte video | 59,6 seconden, 70 procent van de film en 74 procent van het nieuws |
| Fragmenten | 23, in alle vier de berichten |
| Uitspraken | 2, een in het Hebreeuws en een in het Spaans |
| `controle.py` | Alles klopt, 0 fouten |
| `schermcontrole.py` | 0 fouten, 0 waarschuwingen |
| `beweging.py` | Geen passage waarin alleen de ondertitel beweegt |
| `npm test` en `tsc` | 155 van de 155 tests geslaagd, geen typefouten |
| Camera | 93 procent van de rusttijd het onderwerp vrij, geen stand met de hand |

## Tijd en tokens

De klok van de container is de bron voor de tijd. Tijden en tokens per stap komen uit het logboek van de sessie. `Opdrachten` is de tijd waarin een opdracht liep, zoals downloaden, zoeken, de stem en de render. `Rest` is lezen, denken en schrijven, met de reactietijd van het model erin. Die twee zijn niet verder te splitsen. Pure wachttijd is dus niet apart gemeten, behalve bij de renders hieronder.

| Onderdeel | Verstreken | Opdrachten | Rest | Tokens geschreven | Nieuw | Cache |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Opstarten en inlezen | 0:31 | 0:11 | 0:20 | 3.046 | 196.009 | 670.995 |
| 2. Nieuwsonderzoek en selectie | 4:48 | 1:26 | 3:22 | 18.830 | 191.680 | 2.148.912 |
| 3. Feitencontrole | 0:29 | 0:12 | 0:17 | 2.787 | 26.062 | 314.325 |
| 4. Zoeken en beoordelen van video | 10:37 | 7:31 | 3:06 | 19.333 | 121.158 | 3.376.087 |
| 5. Downloaden en voorbereiden van beeld | 6:52 | 3:54 | 2:58 | 28.061 | 240.294 | 2.442.907 |
| 6 en 7. Script, visualisaties en effecten | 2:09 | 0:09 | 2:00 | 13.675 | 6.888 | 255.067 |
| 8. Voice-over en audio, met inkorten van de tekst | 5:47 | 4:49 | 0:58 | 10.247 | 41.685 | 1.709.714 |
| 9. Montage en cameraregie | 13:11 | 10:48 | 2:23 | 18.388 | 63.305 | 5.781.298 |
| 10 en 11. Render 1 en controles | 5:01 | 4:18 | 0:43 | 3.855 | 140.533 | 1.264.694 |
| 9. Correcties na controle | 3:27 | 2:47 | 0:40 | 6.542 | 30.460 | 1.629.783 |
| 10. Render 2 | 4:05 | 3:48 | 0:17 | 3.690 | 8.291 | 989.768 |
| 11. Controles en eindredactie | 2:22 | 1:52 | 0:30 | 1.929 | 8.126 | 508.653 |
| 9. Clip en uitspraak verbeterd | 2:33 | 2:14 | 0:19 | 3.326 | 13.687 | 802.943 |
| 10 en 11. Render 3, controles en verslag | 5:48 | 4:25 | 1:23 | 12.156 | 25.842 | 1.697.576 |
| **12. Totaal** | **67:40** | 48:24 | 19:16 | 145.865 | 1.114.020 | 23.592.722 |

- **Tegelijk.** Script en regie zijn samen gedaan. Tijdens de renders zijn het redactieverslag, de nieuwscontrole en dit verslag gemaakt. De rijen hierboven overlappen niet en tellen op tot het totaal.
- **Feitencontrole.** De 29 seconden zijn alleen het aparte blok. Veel feiten zijn al tijdens het nieuwsonderzoek en later bij het schrijven nagekeken. De echte tijd is dus hoger en niet los te meten.
- **Beeld voorbereiden.** Hier zit ook het zoeken in naar de clips van Euronews No Comment, die de eerste keuze voor de opening vervingen.
- **Renders.** Drie volledige renders van 232, 227 en 245 seconden. Daarvoor werd de render vier keer gestart en meteen door een controle tegengehouden.
- **Tokens.** `Nieuw` is invoer die voor het eerst gelezen werd. `Cache` is eerder gelezen invoer die bij elke stap opnieuw meetelt en veel goedkoper is. Het verbruik van zoekopdrachten zelf en van de samenvatting halverwege staat mogelijk niet volledig in het logboek.
- **Einde van de meting.** De tabel loopt tot en met de laatste controles. Vastleggen in git en het slotbericht zitten er niet in.

## Antwoorden

**1. Kon de aflevering zelfstandig gemaakt worden?** Ja. Er is geen vraag gesteld en geen code aangepast. Toestemming, een luistertest en een controle van de twee vertalingen blijven mensenwerk.

**2. Wat kostte de meeste tijd?** De montage met alle correcties, daarna de renders met hun controles en het zoeken naar video. Zie de tabel.

**3. Wat kostte de meeste tokens?** De montage kostte in totaal de meeste tokens, vooral omdat elke kleine stap alle eerdere informatie opnieuw meeneemt. Aan zelf geschreven tekst kostte het voorbereiden van beeld het meest.

**4. Wat moest er met de hand gecorrigeerd worden?**

| Punt | Hoe gevonden | Oplossing |
| --- | --- | --- |
| Tekst bijna tien seconden te lang | Gemeten stem, 94,7 seconden | In drie rondes ingekort |
| Eerste brandclip had geen geluid van de brand | Meting van het geluid | Vervangen door No Comment |
| Rustpunten iets langer dan drie seconden | De render stopte | Pauzes ingekort |
| Ondertitel liep 0,17 seconde voor op de bewoner uit Bolivia | De render stopte | Clip eerder gestart |
| De naam Iran versprong en drie namen knipperden | Schermcontrole na de eerste render | Namen per shot laten beginnen en eindigen |
| Een stempel bedekte de zevende tanker | Zelf gezien | Stempel boven de schepen gezet |
| Vijf frames met de presentatrice van Tagesschau bij de kerstboom | Zelf gezien, geen controle zag het | Clip 0,3 seconde later geknipt |
| `Hamas` klonk als Hormuz | Spraakherkenning op de eigen film | Klankschrift bij die zin |
| Verkeerde maker bij de vrachtschepen | Zelf gezien in het beeldverslag | Herkomst verbeterd |

**5. Welke functies werkten onvoldoende?**

- Niets controleert of er binnen een geknipte clip nog een snede of een studiobeeld zit. Dat leverde de ernstigste fout op.
- De eigen stem wordt niet op verstaanbaarheid nagekeken. `voordracht.py` meet alleen toon en tempo.
- Ritme en gelijkloop van een uitspraak worden pas gemeld als de volledige render begint, één probleem per keer.
- Springende namen zijn pas te zien na een volledige render van bijna vier minuten.
- De schatting van de duur was lager dan de echte stem, 92,8 tegen 94,7 seconden.
- `render.ts` schrijft direct naar het eindbestand. Een controle die te vroeg start, vindt dan een half bestand. Dat gebeurde hier twee keer.

**6. Welke informatie ontbrak in de repository?**

- Dat een stempel niet lager kan komen dan de zone voor namen. `dy` doet daaronder niets en meldt dat niet.
- Dat een naam die over een camerabeweging heen blijft staan, kan verspringen, en dat je hem dan per shot opsplitst.
- Hoe je tijd en tokens per onderdeel meet. Dat blijkt uit het logboek van de sessie te kunnen.

**7. Welke drie verbeteringen versnellen het meest?**

1. Eén snelle controle vóór de render, die ritme, geluid, uitspraken, namen en stempels in één keer nakijkt. Dat had hier vier gestopte starts en waarschijnlijk één volledige render gescheeld.
2. Een controle op elke clip bij het vastleggen, die sneden binnen het fragment meldt en het eerste en laatste beeld toont. Dat had de derde render gescheeld.
3. Een vaste stap in `stem.ts` die de eigen stem laat uitschrijven en afwijkende woorden meldt.

Dit zijn voorstellen. Er is niets van gebouwd.

**8. Eerlijk oordeel.** Een goede conceptversie en nog geen film om blind te plaatsen.

- **Sterk.** De opening met de brand bij het Rode Kruis. Het echte luchtalarm in Kuwait, waar de nieuwslezer zwijgt. De bewoner in Bolivia en de geredde mijnwerkers als slot. Wat niet zeker is, staat er in beeld bij. De tankerbeelden hebben het label `Not verified` en de vrachtschepen `Illustrative`.
- **Minder sterk.** Het slot van Oekraïne heeft 3,8 seconden alleen een kaart. In Israël zit veel in weinig tijd en komt het antwoord pas na 17 seconden. Bericht 1 en 2 openen allebei met een feit. Video zit met 74 procent boven het streven van 55 tot 70, waardoor de kaart in Israël weinig doet.
- **Kwetsbaar.** Dertien van de 23 fragmenten komen uit uitzendingen van ARD. Dat maakt de toestemming overzichtelijk, maar de oorspronkelijke makers zijn daar vaak niet genoemd.
- **Niet zelf te beoordelen.** Of de stem prettig klinkt, of het geluid op een telefoon in balans is, en of de vertalingen precies zijn.

## Openstaande punten na de vergelijking

Gevonden bij het naast elkaar leggen van de drie praktijktests op 31 december 2026. Nog niet hersteld. Doe dat vóór deze aflevering wordt gebruikt.

| Moment | Wat er niet klopt | Wat er moet gebeuren |
| --- | --- | --- |
| Rond 0:28, zeven tankers | Ze staan bij elkaar in de Golf van Oman, zonder label dat het schematisch is. De aanvallen waren verspreid, van Basra tot Fujairah | Op de gemelde plekken zetten, of een label geven |
| Dezelfde zin | 16 december valt buiten de week van 18 tot en met 24 december. De datum wordt wel genoemd | Kiezen of dit cijfer in deze week thuishoort |
| "Paraguay declared a climate emergency." | Paraguay riep officieel een "climate catastrophe" uit | De zin en de stem aanpassen |
| De 26 geredde mijnwerkers in Bolivia | De film noemt niet dat er ook één mijnwerker omkwam | Toevoegen in de stem of in beeld |

Aflevering `2026-12-17-wereldweek` noemt voor dezelfde recorddag minstens acht tankers. Beide getallen hebben een eigen bron.
