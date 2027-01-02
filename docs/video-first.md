# VIDEO FIRST

Elk bericht heeft echt bewegend nieuwsbeeld. De kaart vertelt het verhaal, de video laat zien wat er echt gebeurt. Dit is sinds 31 december 2026 de vaste richtlijn van de gebruiker voor elke nieuwe aflevering.

De kijker moet voelen dat hij naar een gemonteerde nieuwsproductie kijkt, met mensen, actie en gevolgen, en niet naar een kaart met plaatjes.

## Eerst het nieuws

De keuze van de berichten staat vast voordat het zoeken naar beeld begint, zie `docs/editorial.md`. Beeld bepaalt nooit welk nieuws we brengen. Heeft groot nieuws weinig video, dan vertellen kaart, foto en cijfers het.

## Wat de voorkeur heeft

1. Video van de gebeurtenis zelf, van deze week
2. Video van de gevolgen
3. Omstanders en betrokkenen
4. Persconferenties, verklaringen en interviews
5. Betrouwbaar archief, met `"label": "File"` en een datum
6. Foto's
7. Grafieken, documenten en andere visuals

Gebruik de volgorde met verstand. Een goede foto van de gebeurtenis is beter dan een clip die niets laat zien.

## Streefwaarden

Ze staan in `config/format.json` onder `beeld` en houden een render nooit tegen.

| | Streven |
| --- | --- |
| Berichten met echte video | 4 van 4 |
| Verschillende fragmenten per bericht | 2 tot 4, als ze er zijn |
| Echte video in beeld | Meestal 55 tot 70 procent van de nieuwstijd, het liefst 58 tot 65 |
| Eerste nieuwsbeeld van een bericht | Binnen 3 seconden |

`node scripts/beeldverdeling.ts <naam>` meet dit per frame, zonder dubbel te tellen, en zegt per bericht wat er mist. Een foto met een zoom, een kaart, een satellietbeeld of een bewegende grafiek telt nooit als video. Vanaf versie 3 van het format telt elke clip die te zien is, want een klein venster is dan een bewuste keuze. Hoe groot hij staat, meet `node scripts/regie.ts` apart. In oudere afleveringen telt een clip kleiner dan 13 procent van het scherm niet als belangrijkste beeld.

De gebruiker heeft deze waarden op 31 december 2026 bijgesteld, na de eerste aflevering met VIDEO FIRST. Het blijven richtlijnen. Een sterk bericht kan met minder video beter zijn.

**Het visuele plan van de kaart gaat vooraf aan het zoeken naar clips**, zie `docs/visual-direction.md`. Een passage waarin de kaart het sterkst vertelt, krijgt geen clip omdat die er toevallig is. Andersom gaat een sterke clip niet weg om ruimte te maken voor een animatie.

**Het percentage keurt nooit een film af.** Minder mag als de kaart, een satellietvergelijking of een grafiek het verhaal beter vertelt, zoals in `2026-12-17-wereldweek-mvp5-1` met 54 procent. Meer mag als het nieuwsbeeld uitzonderlijk sterk is. Voeg geen clip toe om een getal te halen.

Haal je een waarde niet, schrijf dan in de redactie waarom. Vul het percentage nooit met beeld dat misleidt, niet klopt of niets toevoegt. Zit je erboven, controleer dan of de kaart nog genoeg uitlegt.

## Zoeken

Zoek per bericht bij minstens vier soorten bronnen, met de plaats, de datum en het werkwoord, in het Engels en in de taal van het land. Stop niet bij de eerste foto.

| Waar | Wat werkte op 31 december 2026 |
| --- | --- |
| NOS | De pagina `nos.nl/video/...` heeft een adres van de clip in de gegevens van de pagina. Vaak ruw beeld met een duidelijke credit. Let op ingebrande Nederlandse ondertitels |
| Al Jazeera | `aljazeera.com/video/newsfeed`, korte staande clips en telefoonbeeld |
| Euronews | De reeks No Comment. Ruw beeld zonder stem, met echt geluid |
| Lokale omroep | WPLG in Miami had de beveiligingscamera uit Havana die de grote redacties niet hadden |
| BBC | Leesbaar met `yt-dlp`, wel vaak met een verslaggever in beeld |
| Officieel | Hulpdiensten, ministeries, UN, legers. Noem in beeld wie het maakte |

`python scripts/beeld.py artikel <adres>` toont de clips op een pagina en `bekijk` maakt een blad met tijdcodes. Vraagt een site om een inlog of betaling of weigert hij, stop daar dan. Omzeil niets en schrijf op dat het niet lukte.

## Het fragment kiezen

Bekijk elke clip met `bekijk --stap 0.5` en kies het stuk waarin het gebeurt.

- **Wel.** Het moment zelf, een zichtbare reactie, een overzicht vanuit de lucht, een detail dat iets vertelt, het gevolg.
- **Niet.** De titels en intro van een ander, presentatoren in de studio, algemeen beeld, een stuk waarin niets gebeurt, ingebrande ondertitels die onze tekst in de weg staan, beeld zonder zekere plek of datum.
- **Kijk het eerste en laatste halve seconde per frame na.** Clips van omroepen lopen vaak over in het volgende beeld of eindigen in zwart.
- **Spaar mensen.** Geen gruwelijke details. Geen herkenbare privépersoon in een kwetsbaar moment, zoals iemand die huilt of gered wordt. De kijkers zijn vanaf 14 jaar.
- **Een datum is geen bijzaak.** Is de opnamedatum onbekend, schrijf dan `Published 27 Dec`. Zegt de stem iets over vandaag, laat dan geen ouder beeld lopen alsof het van vandaag is.
- **Monteer eerlijk.** Een snede zegt dat twee dingen bij elkaar horen. Zet nooit een oorzaak naast een gevolg dat ergens anders vandaan komt. Loop daarom elke snede na met de vraag welk verband de kijker legt, en of een bron dat bevestigt. Staat dat niet vast, zet er dan de kaart tussen, praat in het meervoud of zeg het in beeld. In `2026-12-31-wereldweek-mvp3-def` volgt een kapitein op een brandend schip dat misschien niet van hem is. De stem zegt daar `Ships are burning` en bij hem staat `May be another ship`.

Leg elk fragment vast met `beeld.py kandidaat`. Noem met `--rechthebbende` wie het beeld maakte als dat een ander is dan de omroep die het toont, en met `--voorwaarden` wat je over het gebruik tegenkwam. Verder horen erbij het adres, de maker, de publicatie en opname, de plek met `--locatie`, de tijdcodes en wat er is nagekeken met `--verificatie`. Is het bestand al op maat gesneden, geef dan `--geknipt` mee. De toestemming staat vanzelf op nog te vragen. Is het bestand uit een groter beeld gesneden, zet dan met de hand `uitsnedeBron` erbij, het vak in pixels van de bron, en bij een stilstaand beeld uit een clip `stilstand` met de tijdcode. Dan is precies dezelfde uitsnede later weer te maken.

## In beeld

Elke clip staat in compositie `venster`. De maten, de plekken en de vragen per clip staan in `docs/visual-direction.md` onder Vensters. Zonder keuze is dat 72 procent van de breedte, middenonder. Een andere maat of plek heeft een reden nodig.

- **Veel video betekent niet dat hij groot is.** Lang te zien is iets anders dan groot in beeld. Te klein mag ook niet, want op een telefoon moeten gezichten en handelingen te herkennen zijn.
- De kaart blijft rondom zichtbaar en de ondertitel blijft op zijn plek. Een video vult nooit het hele scherm en wordt geen vast vlak.
- Zet `focus` op waar het gebeurt en bekijk of niemand wordt afgesneden. Haal met `zoom` het onderwerp dichterbij voordat je het venster groter maakt.
- **Laat de kaart meedoen met wat het venster toont.** Een schip in beeld en zijn route op de kaart, een politicus en de landen die hij noemt, een overstroming en het gebied, een prijs en de weg van de goederen. Alleen een rood land achter een venster is te weinig als dat twee berichten na elkaar gebeurt.
- **Het venster blijft staan en de inhoud wisselt.** Zet clips die op elkaar volgen in `knippen`. Alleen met een goede reden verandert een venster met `dan` één keer per bericht van maat of plek.

Eerdere afleveringen gebruiken `groot` (92 procent), `laag` (81), `staand` (69) en `compact` (61). Die vormen blijven voor hen bestaan.

**Snijden binnen één venster.** Met `knippen` op een `video` wisselt het beeld op een woord, zonder dat het venster weggaat. Zo voelt het als montage.

```json
{"soort": "video", "beeld": "vuur", "bij": "begin", "tot": "Now", "titel": "Zaporizhzhia, Ukraine", "uitleg": "29 Dec",
 "knippen": [
  {"bij": "Russian strikes", "beeld": "kleuter", "titel": "Kindergarten in Kyiv", "uitleg": "30 Dec"},
  {"bij": "And Ukrainian", "beeld": "lgov", "titel": "Bus in Lgov, Russia", "uitleg": "30 Dec"}
 ]}
```

Hooguit vier sneden per venster. Dat waren er drie, maar juist een venster dat blijft staan en vaker van inhoud wisselt is rustiger dan een tweede venster openen. Elk fragment heeft zijn eigen titel, datum, `focus` en credit. Een venster met sneden heeft geen effect en verandert niet van plaats.

## Montage

- Begin een bericht waar het kan met beeld en stem tegelijk op de gebeurtenis. De opening van de film is de uitzondering. Zeg niet wat je al ziet, zeg wat je niet kunt zien.
- Laat een fragment meestal 2,5 tot 5 seconden lopen. Zonder snede of iets nieuws op de kaart is 5 seconden de grens, `src/ritme.ts` bewaakt dat.
- Een lopende clip telt als beweging, dus de kaart hoeft er dan niet ook nog iets naast te doen. Laat haar liever rustig de plek aanwijzen.
- Wissel af op inhoud: beeld, kaart, een tweede beeld, uitleg, een cijfer, terug naar beeld. Geef de vier berichten elk een andere opbouw. Drie sneden achter elkaar in het ene bericht vragen om één lang beeld in het andere.
- Gun een gezicht rust met een `rustpunt`.

## Origineel geluid

Beeld met zijn eigen geluid voelt echt. Beoordeel daarom de geluidsband van elk fragment en leg met `--hoorbaar` vast wat erop staat.

1. **Wat staat erop.** Laat spraakherkenning meelezen met `python scripts/beeld.py luister <adres> --van 0:30 --tot 0:40`, na `pip install -r requirements-redactie.txt`. Kijk ook naar het spectrum, want muziek herkent dat niet. Claude kan niet luisteren, dus schrijf op wat is gemeten en wat een mens nog moet horen.
2. **Geschikt.** Water, vuur, wind, een motor, een menigte, hulpverleners, een omhelzing. Het hoort bij precies dit beeld.
3. **Niet geschikt.** Een nieuwslezer of verslaggever, muziek, bijna stilte. Dan blijft de clip stil. Twijfel is ook nee.

Gebruik `bronGeluid` op een van deze manieren.

| Manier | Hoe |
| --- | --- |
| Het beeld begint zelf | Laat de clip starten in de stilte vóór de zin, met een `pauze` van 0.5 tot 1 seconde in de zin ervoor |
| Eronder | `onderStem` rond 0.13. De stem drukt het geluid vanzelf weg en het komt terug als ze zwijgt |
| De stem zwijgt | Een `rustpunt`, of een uitspraak van een betrokkene |

- Voeg nooit een geluid van een gebeurtenis toe dat niet bij de clip hoort. Bij een knal gaat het volume omlaag, niet omhoog.
- `python scripts/geluid.py --controle <naam>` meet of de stem overal ruim erboven blijft en hoelang elk geluid vrij te horen is. De render stopt als de mix vervormt.
- **Geen achtergrondmuziek.** Onder de berichten klinken alleen het echte geluid en de vaste accenten. ORBIT hoort bij de intro en de outro. Zit er al muziek onder een clip, laat hem dan stil of schrijf bij `--hoorbaar` hoe zacht ze is.
- De toestemming moet ook het geluid dekken.

## Uitspraken van betrokkenen

Zoek bij elk bericht naar één zin van iemand die erbij was. Bij voorkeur één tot drie per film, en geen is beter dan een zwakke. Wat je zoekt duurt één tot vier seconden en vertelt iets wat de nieuwslezer niet kan, zoals angst, opluchting of wat iemand deed.

- **Wie.** Een ooggetuige, hulpverlener, bemanningslid of woordvoerder. Liever niet een politicus die een bewering herhaalt. Geen kind en geen slachtoffer op een kwetsbaar moment.
- **In context.** Lees wat ervoor en erna wordt gezegd. Verandert de betekenis door te knippen, gebruik de zin dan niet. Schrijf dat in `context` en de woorden in de eigen taal in `letterlijk`.
- **Alleen wat vaststaat.** `beeld.py luister` leest een stuk drie keer, met een andere knip. Doe dat altijd bij een vreemde taal. Gebruik alleen de woorden die steeds terugkomen en vertaal niets wat er maar één keer uitkwam. In `2026-12-31-wereldweek-mvp3` viel zo het woord `right` weg.
- **Vertaling.** Zet de taal in `taal`. In beeld staat dan `Translated from Spanish`. Engels krijgt `Original voice`. Laat een vertaling uit spraakherkenning nakijken door iemand die de taal spreekt, en zet dat bij de open punten.
- **Naam en functie** staan in `titel` en `uitleg` van de clip. Is de naam onbekend, schrijf dan wat iemand is, zoals `Eyewitness in Havana`.

```json
{"tekst": "It's just euphoria.", "origineel": {"beeld": "euforie", "van": 0.6, "duur": 1.2, "taal": "Ukrainian",
 "letterlijk": "Просто ейфорія така.", "context": "Antwoord op de vraag hoe hij zich voelt na zijn vrijlating, zin is heel gebruikt."}}
```

De nieuwslezer zwijgt dan, de clip klinkt op het niveau van de stem en de ondertitel krijgt een donkere balk met aanhalingstekens. De render stopt als de clip geen geluid heeft, te vroeg stopt of meer dan 0,12 seconde naast de ondertitel loopt.

## Teststatus

Gebruikt in `2026-12-31-wereldweek`, met twaalf fragmenten in vier berichten. `knippen`, `compact` en `staand` zijn daar getest in NOS. De cijfers staan in `redactie/2026-12-31-wereldweek.md`. Origineel geluid, uitspraken, de directe opening en de vaste stem zijn getest in `2026-12-31-wereldweek-mvp3-def`.

Origineel geluid en drie uitspraken zijn getest in `2026-12-31-wereldweek-mvp3`, met metingen en stilstaande beelden. Of het goed klinkt, moet een mens beoordelen.

Ook gebruikt in `2026-12-10-wereldweek`, met zestien fragmenten en drie uitspraken in vier berichten. De bevindingen staan in `docs/mvp4-praktijktest-3.md`.

`npm test` bewaakt de meting, de sneden en de ritmegrens in `tests/video.test.ts`, en de uitspraken en tijden in `tests/geluid.test.ts`.
