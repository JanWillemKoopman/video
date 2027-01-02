# The World Explained

Het tweede format van dit project: een verticale explainer van 60 tot 120 seconden die één vraag beantwoordt. Dit bestand legt vast wat de film ís. Hoe je onderzoekt en schrijft staat in `docs/explainer-editorial.md`, hoe je het in beeld brengt in `docs/explainer-regie.md`. De skill `nieuwe-explainer` geeft de volgorde. Hoe je de bestanden schrijft staat in `docs/explainer-film-schrijven.md`. Alle namen, zinnen en tijden staan in `config/explainer.json`.

**Doelgroep: 14 tot en met 30 jaar**, op TikTok, Instagram Reels en YouTube Shorts. Iemand die niets van het onderwerp weet, kan het volgen. Iemand die er iets van weet, leert nog iets.

| | The World This Week | The World Explained |
| --- | --- | --- |
| Vraag van de kijker | Wat gebeurde er deze week? | Hoe zit dit? |
| Inhoud | Vier berichten | Eén vraag, drie tot zeven hoofdstukken, één antwoord |
| Duur | 88 tot 90 seconden | 60 tot 120, gewoon ongeveer 90 |
| Opening | Serietitel, `titel` | De gebeurtenis zelf, met de vraag erover |
| Overgang | Een vlucht met kop | Een adem, de kaart loopt door |
| Tempo | Rustig, met vaste vensters | Snel, elke één tot twee seconden iets nieuws, zie `docs/explainer-regie.md` |
| Stijl | `NOS`, platte kaart | B3, dezelfde huisstijl met lichte 3D |
| Kaart | Elk bericht begint leeg | Informatie blijft staan en groeit |
| Echte video | 55 tot 70 procent | Hangt af van het onderwerp |
| Einde | "That's the world this week" | Het antwoord, dan "That's the world, explained" |
| Config | `config/format.json`, versie 1 tot 100 | `config/explainer.json`, nu versie 102 |
| Begin | `scripts/nieuw.ts` | `scripts/explainer.ts` |

## Wat de gebruiker zegt

Gewone taal is genoeg. Claude haalt eruit wat het format nodig heeft en vraagt alleen iets als een misverstand tot een verkeerde film zou leiden.

| Opdracht | Wat Claude ermee doet |
| --- | --- |
| Maak een explainer over waarom China Taiwan wil inlijven | Vraag kiezen, onderzoeken, maken. Alles heeft een standaard |
| Maak een explainer van dit artikel: [link] | Het artikel is het vertrekpunt. De vraag komt uit wat het artikel niet uitlegt |
| ... en leg vooral uit wat de economische gevolgen zijn | Dat wordt `invalshoek` en minstens één deelvraag |
| ... van ongeveer 75 seconden | `--duur 75`. De film blijft daar 8 procent omheen |
| ... met een vrouwenstem | Kokoro Heart, alleen voor deze film |
| ... voor mensen die niets van economie weten | `invalshoek`, en leg elk begrip uit |
| ... over het belangrijkste nieuws van deze week, kies zelf | Kies eerst het onderwerp, daarna pas `scripts/explainer.ts`. Maak een korte ranglijst volgens `docs/editorial.md` in het redactiebestand, zonder longlist-bestand. Vraagt de gebruiker om het grootste nieuws, neem dan nummer 1. Laat hij je kiezen wat de meeste uitleg verdient, weeg dat dan ook mee. |
| Maak een nieuwe aflevering, of een nieuwsoverzicht | Dit format niet. De keuze staat in `docs/formatkeuze.md` |

Noemt de gebruiker een feit dat niet klopt, dan gaat het onderzoek voor. Pas de vraag aan en zeg dat bij de oplevering.

Een andere taal dan Engels is nog niet gebouwd. De stemmen, de uitspraak en de teksten in beeld zijn Engels. Vraagt de gebruiker daarom, zeg dat dan vooraf.

## Twee bouwwijzen

**Een nieuwe explainer is altijd een film in stijl B3.** Dat is versie 102, het blok `film` in `config/explainer.json`. Versie 101 was de eerste proef, op de platte kaart van het nieuws. Die blijft werken voor `2027-01-01-explainer-venezuela` en is geen keuze meer voor iets nieuws. Wat alleen bij 101 hoort, staat helemaal onderaan.

| | Film in B3, versie 102, de standaard | Aflevering, versie 101, historisch |
| --- | --- | --- |
| Inhoud, ankers, bronnen | `src/atelier/inhoud/film-<naam>.json` | `afleveringen/<naam>.json` |
| Gesproken tekst | `src/atelier/inhoud/stem-<naam>.json` | In de aflevering |
| Regie in 3D | `src/atelier/films/<naam>-plan.ts` en `<naam>.tsx` | `geo`, `visuals`, `camera` |
| Onderzoek en oordeel | `redactie/explainer-<naam>.md` | `redactie/<naam>.md` |
| Keuring | `src/atelier/filmkeuring.ts` | `src/uitleg.ts` |
| Renderen | `scripts/atelier.ts` | `scripts/render.ts` |

### Zo werkt een film

```bash
node scripts/explainer.ts kerncentrale --vraag "How does a nuclear plant work?" --opdracht "Maak een explainer over hoe een kerncentrale werkt" --aard proces
node scripts/film.ts kerncentrale --meting
node scripts/atelier.ts explainer-kerncentrale --beelden 0,2,5.5 --schaal .5 --uit uitvoer/atelier/kerncentrale
```

- `scripts/film.ts` maakt de stem als de tekst is veranderd, rekent de tijden uit, keurt de film en mengt het geluid. Draai het na elke wijziging. Alleen tijden en keuring, zonder geluid: `node scripts/ateliertijden.ts <naam>`.
- **Elk moment hangt aan een gesproken woord.** In het filmbestand geef je een woord of stilte een naam in `momenten`, `verloop` of `beelden`. `scripts/ateliertijden.ts` rekent daar tijden van. Verander je de tekst, dan schuift alles mee. Typ nooit een tijd in een scène.
- `onthullingen` is het storyboard. Elke regel zegt wat de kijker op dat moment nieuw ziet, met `groot` als het beeld echt van wereld wisselt en `soort` voor nieuws, kaart, 3D of grafiek.
- `hoofdstukken` hebben een `budget` in seconden en `begrijpt`, het inzicht dat de kijker krijgt.
- Elke clip heeft een volledige `herkomst` met `toestemming`. Zonder dat stopt de keuring. De clips zelf staan in `public/beeld/atelier/prive/` en komen nooit in git.
- `node scripts/atelier.ts explainer-<naam> --publicatie` weigert zolang één clip niet is vrijgegeven, een bron, toets of oordeel ontbreekt of het een proef is.
- De schrijfwijze van alles staat in `docs/explainer-film-schrijven.md`.

### Renderen zonder wachten

| Doel | Opdracht |
| --- | --- |
| Een moment | `--beelden 12.4,13 --schaal .5` |
| De hele film snel | `--schaal .3333333 --schaal3d .5 --schaduw .25 --frames <map>` |
| Alleen gewijzigde seconden | dezelfde opdracht met `--opnieuw 58-62,90-91` |
| Definitief | alleen `--frames <nieuwe map>` |

`--frames` bewaart elk beeld. Een afgebroken render gaat dus verder waar hij was, en `rekentijd.txt` laat zien welke seconden het meeste kosten. Gebruik na een wijziging in de tijden altijd een nieuwe map. De schaduw is het duurst, daarna de scènes met veel losse voorwerpen. Een film rekent daarom standaard met een halve schaduwkaart. Op dertien beelden was het verschil met de volle niet te zien, en het scheelt ongeveer een derde van de tijd.

## De vaste vorm

1. **Opening.** Echt beeld van de gebeurtenis of het verschijnsel vanaf het eerste beeld, met de vraag er groot overheen. De stem stelt haar binnen ongeveer twee seconden. ORBIT klinkt eronder en de serienaam staat klein in rood. Is er geen sterk beeld, begin dan met de vraag boven de lichte bol of een voorwerp.
2. **Hoofdstukken.** Drie tot zeven. Elk beantwoordt een deelvraag en maakt nieuwsgierig naar de volgende. Ertussen zit een adem van ongeveer 0,6 seconde, zonder vlucht.
3. **Het antwoord.** In het laatste hoofdstuk, vóór de outro. De vraag komt terug in beeld en het antwoord bouwt zich eronder op.
4. **Outro.** De camera zoomt uit naar de wereldbol, de serietitel, de slotzin, ORBIT en de volgknop. Ongeveer vijf seconden.

## Duur

| Onderwerp | Gewone duur | Voorbeeld |
| --- | --- | --- |
| Eenvoudig | 60 tot 75 seconden | Hoe een tsunami ontstaat |
| Gemiddeld | 75 tot 95 | Waarom de Straat van Hormuz belangrijk is |
| Complex | 95 tot 120 | Een aanval met een voorgeschiedenis en omstreden motieven |

- Een lengte van de gebruiker gaat voor alles.
- Boven 120 seconden redigeer je opnieuw. Blijft het nodig, schrijf de reden dan in het redactiebestand.
- Vul nooit op tot een lengte. Korter dan de band is een vraag, geen fout.
- **Elk hoofdstuk krijgt `budget` vóór het schrijven.** Tussen 7 en 24 seconden is gewoon. Boven 30 hoort een reden, meestal zijn het dan twee hoofdstukken. Reken bij een film met 175 woorden per minuut en tel uitspraken, rust en outro apart. Ongeveer 280 woorden geven 115 seconden.
- Reken origineel geluid, een lijn die zich tekent en een grafiek die gelezen moet worden mee als tijd zonder stem.

## Wat beide formats delen

Kleuren, letters, ondertitel, atlas, stemmen, ORBIT en de regels voor bron en toestemming. De volledige verdeling staat in `docs/ontwikkeling.md`. Een film heeft een eigen camera, eigen vormen, een eigen mix en een eigen render. Deze dingen zijn alleen van de explainer.

| Eigen van de explainer | Bestand |
| --- | --- |
| Namen, zinnen, duur, openingen en verwachtingen | `config/explainer.json` |
| Het herkennen van het format | `src/formaten.ts` |
| Alleen versie 101 | `src/uitleg.ts`, `src/doorloop.ts`, `src/themas/nos/Uitleg.tsx` |
| Films in stijl B3, hun ankers en keuring | `src/atelier/`, met `anker.ts`, `plan.ts` en `filmkeuring.ts` |
| Herbruikbare technieken | `src/atelier/b3/`, index in `docs/explainer-technieken.md` |
| Beginnen, bouwen, renderen, opleveren | `scripts/explainer.ts`, `film.ts`, `atelier.ts`, `filmoplevering.py` |

**Regels die alleen voor het nieuws gelden.** Vier of zes berichten, een nieuwsperiode, de ranglijst als vast bestand, het land noemen in elk bericht, een vlucht met kop tussen berichten, 55 tot 70 procent video, video in elk bericht en twee kaarthandelingen per bericht. Ook niet: een clip altijd in een venster, de kaart rondom zichtbaar, een wereldbol als opening en het vastleggen van clips met `beeld.py kandidaat`. Een film vult het scherm met echt beeld en bewaart de `herkomst` in het eigen bestand.

**Wat uit de nieuwsdocumenten wel geldt**, en meer niet: Eerlijk animeren en Stem en geluid in `docs/regie.md`, het zoeken, kiezen en laten klinken van beeld in `docs/video-first.md`, en Controle van feiten en Te volgen zonder beeld in `docs/editorial.md`. Een getekend mensfiguur mag in een explainer als het een rol of aantal aangeeft, zoals een vakman bij een machine, en nooit een herkenbaar persoon.

## Het format veranderen

Een film leest zijn instellingen uit het blok `film` in `config/explainer.json`. Voor versie 101: zet in `config/explainer.json` een nieuwe versie vooraan, met `versie` één hoger, en laat de oude staan. Een bestaande film houdt zo haar eigen naam en tijden. Serienaam, slotzin en volgzin veranderen is genoeg om de hele serie te hernoemen.

## Versie 101, historisch

Alleen nodig om `2027-01-01-explainer-venezuela` te begrijpen of opnieuw te renderen. Begin hier niets nieuws mee. Die aflevering deelt haar kaart, camera, visuals, mix en render met het nieuws.

### De twee openingen van versie 101

| Opening | Wat je ziet | Wanneer |
| --- | --- | --- |
| `vraag`, standaard | De vraag staat vanaf het eerste beeld groot in beeld, met de serienaam klein in rood erboven. Ze blijft staan terwijl de camera duikt | Bijna altijd. De kijker weet in één seconde wat hij krijgt |
| `merk` | Eerst de serietitel zoals bij The World This Week, na 1,4 seconde wisselt die naar de vraag | Als herkenning van de serie belangrijker is, bijvoorbeeld op een eigen kanaal |

Beide gebruiken dezelfde stem en dezelfde tijden, dus wisselen kost geen nieuwe opname. Met `--opening` bekijk je de andere zonder het afleveringsbestand te veranderen. Dat kan alleen met `--tot` of `--beelden`, want de hele film volgt altijd het bestand.

```bash
node scripts/render.ts <naam> --tot 10 --opening merk --uit uitvoer/opening-merk
```

De opening van The World This Week is hier niet van afgeleid en verandert niet mee.

### Wat er in het bestand staat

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
