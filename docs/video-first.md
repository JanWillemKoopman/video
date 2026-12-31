# VIDEO FIRST

Echt bewegend nieuwsbeeld draagt de film. De kaart legt uit waar het is, hoe het samenhangt en waarom het ertoe doet. Dit is sinds 31 december 2026 de vaste richtlijn van de gebruiker voor elke nieuwe aflevering.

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
| Berichten met echte video | 4 van 4, minstens 3 |
| Verschillende fragmenten per bericht | 2 of 3, als ze er zijn |
| Echte video als belangrijkste beeld | 50 tot 60 procent van de nieuwstijd |
| Eerste nieuwsbeeld van een bericht | Binnen 3 seconden |

`node scripts/beeldverdeling.ts <naam>` meet dit per frame, zonder dubbel te tellen, en zegt per bericht wat er mist. Een foto met een zoom, een kaart, een satellietbeeld of een bewegende grafiek telt nooit als video. Een clip kleiner dan 13 procent van het scherm telt als zichtbaar, maar niet als belangrijkste beeld.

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
- **Monteer eerlijk.** Een snede zegt dat twee dingen bij elkaar horen. Zet nooit een oorzaak naast een gevolg dat ergens anders vandaan komt.

Leg elk fragment vast met `beeld.py kandidaat`: het adres, de maker, de publicatie en opname, de plek met `--locatie`, de tijdcodes en wat er is nagekeken met `--verificatie`. Is het bestand al op maat gesneden, geef dan `--geknipt` mee. De toestemming staat vanzelf op nog te vragen.

## In beeld

| Vorm | Breedte | Wanneer |
| --- | --- | --- |
| `groot` | 92 procent | Het sterkste beeld van een bericht. Mag in elk bericht één keer |
| `laag` | 81 procent | Beeld en kaart zijn even belangrijk |
| `staand` | 69 procent, tot de helft van de hoogte | Telefoonbeeld, gezichten, rook en andere hoge beelden |
| `compact` | 61 procent | De kaart vertelt het verhaal en het beeld loopt door |

- De kaart blijft rondom zichtbaar en de ondertitel blijft op zijn plek. Een video vult nooit het hele scherm en wordt geen vast vlak.
- Zet `focus` op waar het gebeurt en bekijk of niemand wordt afgesneden.
- Een video mag met `dan` van plaats en maat veranderen en loopt dan door.

**Snijden binnen één venster.** Met `knippen` op een `video` wisselt het beeld op een woord, zonder dat het venster weggaat. Zo voelt het als montage.

```json
{"soort": "video", "beeld": "vuur", "bij": "begin", "tot": "Now", "titel": "Zaporizhzhia, Ukraine", "uitleg": "29 Dec",
 "knippen": [
  {"bij": "Russian strikes", "beeld": "kleuter", "titel": "Kindergarten in Kyiv", "uitleg": "30 Dec"},
  {"bij": "And Ukrainian", "beeld": "lgov", "titel": "Bus in Lgov, Russia", "uitleg": "30 Dec"}
 ]}
```

Hooguit drie sneden per venster. Elk fragment heeft zijn eigen titel, datum, `focus` en credit. Een venster met sneden heeft geen effect en verandert niet van plaats.

## Montage

- Begin waar het kan met beeld en stem tegelijk op de gebeurtenis. Zeg niet wat je al ziet, zeg wat je niet kunt zien.
- Laat een fragment meestal 2,5 tot 5 seconden lopen. Zonder snede of iets nieuws op de kaart is 5 seconden de grens, `src/ritme.ts` bewaakt dat.
- Een lopende clip telt als beweging, dus de kaart hoeft er dan niet ook nog iets naast te doen. Laat haar liever rustig de plek aanwijzen.
- Wissel af op inhoud: beeld, kaart, een tweede beeld, uitleg, een cijfer, terug naar beeld. Geef de vier berichten elk een andere opbouw. Drie sneden achter elkaar in het ene bericht vragen om één lang beeld in het andere.
- Gun een gezicht rust met een `rustpunt`.

## Geluid

Een clip staat zonder geluid, tenzij het geluid zelf iets vertelt, zoals water, vuur of een menigte. Gebruik dan `bronGeluid` en geef het minstens een halve seconde zonder stem.

- Luister of lees na of er geen muziek of verslaggever in zit. Bij twijfel blijft de clip stil.
- Houd `onderStem` rond 0.13. `python scripts/geluid.py --controle <naam>` meet of de stem overal ruim erboven blijft.
- De toestemming moet ook het geluid dekken.

## Teststatus

Gebruikt in `2026-12-31-wereldweek`, met twaalf fragmenten in vier berichten. `knippen`, `compact` en `staand` zijn daar getest in NOS. De cijfers staan in `redactie/2026-12-31-wereldweek.md`.

`npm test` bewaakt de meting, de sneden en de ritmegrens in `tests/video.test.ts`.
