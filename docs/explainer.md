# The World Explained

Het tweede format van dit project: een verticale explainer van 60 tot 120 seconden die één vraag beantwoordt. Dit bestand legt vast wat de film ís. Hoe je onderzoekt en schrijft staat in `docs/explainer-editorial.md`, hoe je het in beeld brengt in `docs/explainer-regie.md`. De skill `nieuwe-explainer` geeft de volgorde. Alle namen, zinnen en tijden staan in `config/explainer.json`.

| | The World This Week | The World Explained |
| --- | --- | --- |
| Vraag van de kijker | Wat gebeurde er deze week? | Hoe zit dit? |
| Inhoud | Vier berichten | Eén vraag, drie tot zeven hoofdstukken, één antwoord |
| Duur | 88 tot 90 seconden | 60 tot 120, gewoon ongeveer 90 |
| Opening | Serietitel, `titel` | De vraag, `vraag`. Of de serietitel met de vraag erna, `merk` |
| Overgang | Een vlucht met kop | Een adem, de kaart loopt door |
| Kaart | Elk bericht begint leeg | Informatie blijft staan en groeit |
| Echte video | 55 tot 70 procent | Hangt af van het onderwerp |
| Einde | "That's the world this week" | Het antwoord, dan "That's the world, explained" |
| Config | `config/format.json`, versie 1 tot 100 | `config/explainer.json`, versie vanaf 101 |
| Begin | `scripts/nieuw.ts` | `scripts/explainer.ts` |

## Wat de gebruiker zegt

Gewone taal is genoeg. Claude haalt eruit wat het format nodig heeft en vraagt alleen iets als een misverstand tot een verkeerde film zou leiden.

| Opdracht | Wat Claude ermee doet |
| --- | --- |
| Maak een explainer over waarom China Taiwan wil inlijven | Vraag kiezen, onderzoeken, maken. Alles heeft een standaard |
| Maak een explainer van dit artikel: [link] | Het artikel is het vertrekpunt. De vraag komt uit wat het artikel niet uitlegt |
| ... en leg vooral uit wat de economische gevolgen zijn | Dat wordt `invalshoek` en minstens één deelvraag |
| ... van ongeveer 75 seconden | `selectie.duur`. De film blijft daar 8 procent omheen |
| ... met een vrouwenstem | Kokoro Heart, alleen voor deze film |
| ... voor mensen die niets van economie weten | `invalshoek`, en zwaardere eisen aan `voorkennis` |
| ... over het belangrijkste nieuws van deze week, kies zelf | Kies eerst het onderwerp, daarna pas `scripts/explainer.ts`. Maak een korte ranglijst volgens `docs/editorial.md` in `redactie/<naam>.md`, zonder longlist-bestand. Vraagt de gebruiker om het grootste nieuws, neem dan nummer 1. Laat hij je kiezen wat de meeste uitleg verdient, weeg dat dan ook mee. Zet `keuze.door` van de hoofdstukken op `claude` |
| Maak een nieuwe aflevering, of een nieuwsoverzicht | Dit format niet. De keuze staat in `docs/formatkeuze.md` |

Noemt de gebruiker een feit dat niet klopt, dan gaat het onderzoek voor. Pas de vraag aan en zeg dat bij de oplevering.

Een andere taal dan Engels is nog niet gebouwd. De stemmen, de uitspraak en de teksten in beeld zijn Engels. Vraagt de gebruiker daarom, zeg dat dan vooraf.

## De vaste vorm

1. **Opening.** De wereldbol en ORBIT, zonder venster, foto of grafiek in de eerste drie seconden. De stem begint met de centrale vraag, rond 1,4 seconde. De camera duikt intussen naar de plek.
2. **Hoofdstukken.** Drie tot zeven. Elk beantwoordt een deelvraag en maakt nieuwsgierig naar de volgende. Ertussen zit een adem van ongeveer 0,6 seconde, zonder vlucht.
3. **Het antwoord.** In het laatste hoofdstuk, vóór de outro. De vraag komt terug in beeld en het antwoord bouwt zich eronder op (`slotkaart`).
4. **Outro.** De camera zoomt uit naar de wereldbol, de serietitel, de slotzin, ORBIT en de volgknop. Ongeveer vijf seconden.

### De twee openingen

| Opening | Wat je ziet | Wanneer |
| --- | --- | --- |
| `vraag`, standaard | De vraag staat vanaf het eerste beeld groot in beeld, met de serienaam klein in rood erboven. Ze blijft staan terwijl de camera duikt | Bijna altijd. De kijker weet in één seconde wat hij krijgt |
| `merk` | Eerst de serietitel zoals bij The World This Week, na 1,4 seconde wisselt die naar de vraag | Als herkenning van de serie belangrijker is, bijvoorbeeld op een eigen kanaal |

Beide gebruiken dezelfde stem en dezelfde tijden, dus wisselen kost geen nieuwe opname. Met `--opening` bekijk je de andere zonder het afleveringsbestand te veranderen. Dat kan alleen met `--tot` of `--beelden`, want de hele film volgt altijd het bestand.

```bash
node scripts/render.ts <naam> --tot 10 --opening merk --uit uitvoer/opening-merk
```

De opening van The World This Week is hier niet van afgeleid en verandert niet mee.

## Duur

| `uitleg.omvang` | Gewone duur | Voorbeeld |
| --- | --- | --- |
| `eenvoudig` | 60 tot 75 seconden | Hoe een tsunami ontstaat |
| `gemiddeld` | 75 tot 95 | Waarom de Straat van Hormuz belangrijk is |
| `complex` | 95 tot 120 | Een aanval met een voorgeschiedenis en omstreden motieven |

- Een lengte van de gebruiker gaat voor alles.
- Boven 120 seconden redigeer je opnieuw. Blijft het nodig, dan hoort de reden in `selectie.duurReden`. Zonder die reden maakt `scripts/stem.ts` geen stem.
- Vul nooit op tot een lengte. Korter dan de band is een vraag, geen fout.
- **Elk hoofdstuk krijgt `budget` vóór het schrijven.** Tussen 7 en 24 seconden is gewoon. Boven 30 hoort een reden, meestal zijn het dan twee hoofdstukken. `node scripts/tijdsbudget.ts <naam>` rekent uit hoeveel woorden er passen. De schatting vóór de stem is met `spraakPerZin` in `config/explainer.json` geijkt op één film. Kijk na de volgende film of dat getal nog klopt.
- Reken origineel geluid, een lijn die zich tekent en een grafiek die gelezen moet worden mee als tijd zonder stem.

## Wat er in het bestand staat

`soort` blijft `nieuws`, want alle strenge regels voor bronnen, beeld en toestemming gelden ook hier. `formaat` vanaf 101 maakt er een explainer van. Het blok `uitleg` is nieuw en staat met uitleg per veld in `src/uitleg.ts`.

| Veld | Waarvoor |
| --- | --- |
| `vraag`, `regels` | De centrale vraag. De eerste zin van de stem is precies deze vraag |
| `antwoord`, `antwoordBij` | Het beoogde antwoord, en het woord waarop de stem het geeft |
| `structuur`, `aard`, `omvang` | De opbouw, het soort onderwerp en de ingewikkeldheid |
| `voorkennis`, `deelvragen`, `navertellen` | Wat de kijker mist, wat elk hoofdstuk beantwoordt en wat hij onthoudt |
| `onzeker`, `beweringen` | Wat open blijft, en elke belangrijke bewering met haar hardheid en bronnen |
| `slotkaart` | De vraag en het antwoord samen in beeld aan het eind |
| `invalshoek` | Alleen wat de gebruiker zelf extra vroeg |

Een scène is een hoofdstuk. `wissel.soort` is `door`, behalve hoogstens één keer als het verhaal echt naar een ander werelddeel springt.

## Wat beide formats delen

Kaart, camera, visuals, effecten, geografische effecten, composities, vensters, stem, ondertitel, ORBIT, mix, beeldregister, toestemming, render en controles zijn dezelfde code en dezelfde documenten. Alleen deze dingen zijn eigen.

| Eigen van de explainer | Bestand |
| --- | --- |
| Namen, zinnen, duur, openingen en verwachtingen | `config/explainer.json` |
| Het herkennen van het format | `src/formaten.ts` |
| Het blok `uitleg` en zijn regels | `src/uitleg.ts` |
| De kaart die doorloopt tussen hoofdstukken | `src/doorloop.ts` |
| De vraag en het antwoord in beeld | `src/themas/nos/Uitleg.tsx` |
| Een nieuw bestand klaarzetten | `scripts/explainer.ts` |

**Regels die alleen voor het nieuws gelden.** Vier of zes berichten, een nieuwsperiode, de ranglijst als vast bestand, het land noemen in elk bericht, een vlucht met kop tussen berichten, 55 tot 70 procent video, video in elk bericht en twee kaarthandelingen per bericht. Al het andere in `docs/regie.md`, `docs/visual-direction.md`, `docs/video-first.md` en de bibliotheken geldt voor beide.

## Het format veranderen

Zet in `config/explainer.json` een nieuwe versie vooraan, met `versie` één hoger, en laat de oude staan. Een bestaande film houdt zo haar eigen naam en tijden. Serienaam, slotzin en volgzin veranderen is genoeg om de hele serie te hernoemen.
